const SESSION_KEY = "kefkSession";
const THEME_KEY = "kefk-theme";

const DAY_NAMES_UA = [
  "Неділя",
  "Понеділок",
  "Вівторок",
  "Середа",
  "Четвер",
  "П'ятниця",
  "Субота",
];
const MONTH_UA_GEN = [
  "січня",
  "лютого",
  "березня",
  "квітня",
  "травня",
  "червня",
  "липня",
  "серпня",
  "вересня",
  "жовтня",
  "листопада",
  "грудня",
];

export function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function getSession() {
  try {
    return JSON.parse(localStorage.getItem(SESSION_KEY)) || null;
  } catch {
    return null;
  }
}

export function setSession(session) {
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

export function clearSession() {
  localStorage.removeItem(SESSION_KEY);
}

function formatApiError(payload, fallback) {
  if (!payload || !payload.error) return fallback;
  const { message, details } = payload.error;
  if (Array.isArray(details) && details.length > 0) {
    return `${message}: ${details.map((d) => d.message).join("; ")}`;
  }
  return message || fallback;
}

export async function apiFetch(
  path,
  { method = "GET", body = null, authRequired = true } = {}
) {
  const session = getSession();
  if (authRequired && !session?.token) {
    throw new Error("Необхідно увійти в систему");
  }

  const headers = {};
  if (session?.token) {
    headers.Authorization = `Bearer ${session.token}`;
  }
  const options = { method, headers };
  if (body !== null) {
    headers["Content-Type"] = "application/json";
    options.body = JSON.stringify(body);
  }

  const res = await fetch(path, options);

  if (res.status === 204) {
    return { data: null, meta: null };
  }

  const contentType = res.headers.get("content-type") || "";
  const payload = contentType.includes("application/json")
    ? await res.json().catch(() => null)
    : null;

  if (!res.ok) {
    if (res.status === 401 && authRequired) {
      clearSession();
    }
    throw new Error(
      formatApiError(payload, `Помилка сервера: ${res.status} ${res.statusText}`)
    );
  }

  return payload || { data: null, meta: null };
}

export async function loginWithPassword(email, password) {
  const { data } = await apiFetch("/api/auth/login", {
    method: "POST",
    body: { email, password },
    authRequired: false,
  });

  const session = {
    token: data.token,
    id: data.user.id,
    email: data.user.email,
    name: data.user.fullName,
    role: data.user.role,
  };
  setSession(session);
  return { user: data.user, session };
}

export async function registerWithPassword(fullName, email, password) {
  const { data } = await apiFetch("/api/auth/register", {
    method: "POST",
    body: { fullName, email, password },
    authRequired: false,
  });

  const session = {
    token: data.token,
    id: data.user.id,
    email: data.user.email,
    name: data.user.fullName,
    role: data.user.role,
  };
  setSession(session);
  return { user: data.user, session };
}

export function logoutUser() {
  clearSession();
}

export async function syncSessionProfile() {
  const session = getSession();
  if (!session?.token) return null;
  try {
    const { data: user } = await apiFetch("/api/auth/me");
    if (!user) return session;
    const updated = {
      ...session,
      id: user.id,
      email: user.email,
      name: user.fullName,
      role: user.role,
    };
    setSession(updated);
    return updated;
  } catch {
    return getSession();
  }
}

// --- ТЕМА ---
export function applyTheme(dark) {
  document.body.classList.toggle("dark-theme", dark);
  const sun = document.getElementById("themeIconSun");
  const moon = document.getElementById("themeIconMoon");
  if (sun) sun.style.display = dark ? "none" : "";
  if (moon) moon.style.display = dark ? "" : "none";
  localStorage.setItem(THEME_KEY, dark ? "dark" : "light");
}

export function toggleTheme() {
  applyTheme(!document.body.classList.contains("dark-theme"));
}

export function initTheme() {
  applyTheme(localStorage.getItem(THEME_KEY) === "dark");
  const btn = document.getElementById("themeToggle");
  if (btn && !btn.dataset.themeBound) {
    btn.dataset.themeBound = "1";
    btn.addEventListener("click", toggleTheme);
  }
}

// --- ШАПКА ПРОФІЛЮ ---
let _outsideDropdownHandler = null;

export function renderAuthHeader({
  onLoginClick = null,
  onMyBookingsClick = null,
  onLogout = null,
  showThemeItem = true,
  showAdminLink = true,
  showMyBookings = true,
} = {}) {
  const session = getSession();
  const btn = document.getElementById("openLogin");
  const wrap = document.getElementById("authWrap");
  if (!btn || !wrap) return;

  const old = document.getElementById("userDropdown");
  if (old) old.remove();
  if (_outsideDropdownHandler) {
    document.removeEventListener("click", _outsideDropdownHandler);
    _outsideDropdownHandler = null;
  }

  if (session) {
    const displayName = session.name || session.email || "Користувач";
    btn.className = "home-avatar-btn";
    btn.innerHTML = `
      <span class="home-avatar-letter">${escapeHtml(displayName.charAt(0).toUpperCase())}</span>
      <span class="home-avatar-name">${escapeHtml(displayName)}</span>
      <svg class="home-avatar-chevron" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
        <polyline points="6 9 12 15 18 9"/>
      </svg>`;
    btn.title = displayName;

    const canUseBookings =
      showMyBookings &&
      (session.role === "teacher" || session.role === "admin");

    const drop = document.createElement("div");
    drop.id = "userDropdown";
    drop.className = "user-dropdown";
    drop.innerHTML = `
      <div class="user-dropdown-info">
        <div class="user-dropdown-name">${escapeHtml(displayName)}</div>
        <div class="user-dropdown-login">${escapeHtml(session.email || "")}</div>
      </div>
      ${
        session.role === "pending"
          ? `<a href="auth.html" class="user-dropdown-item">
              ⏳ Очікує підтвердження
            </a>`
          : ""
      }
      ${
        showThemeItem
          ? `<button class="user-dropdown-item home-theme-menu-item" id="dropTheme">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <circle cx="12" cy="12" r="5"/>
                <line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/>
                <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/>
                <line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/>
                <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>
              </svg>
              Змінити тему
            </button>`
          : ""
      }
      ${
        showAdminLink && session.role === "admin"
          ? `<a href="admin.html" class="user-dropdown-item">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><line x1="9" y1="3" x2="9" y2="21"/><line x1="15" y1="3" x2="15" y2="21"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="3" y1="15" x2="21" y2="15"/>
              </svg>
              Панель адміністратора
            </a>`
          : ""
      }
      ${
        canUseBookings
          ? `<button class="user-dropdown-item" id="dropMyBookings">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
              Мої записи
            </button>`
          : ""
      }
      <button class="user-dropdown-item danger" id="dropLogout">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
        Вийти
      </button>`;
    wrap.appendChild(drop);

    btn.onclick = (e) => {
      e.preventDefault();
      e.stopPropagation();
      drop.classList.toggle("open");
    };

    const dropTheme = drop.querySelector("#dropTheme");
    if (dropTheme) {
      dropTheme.onclick = () => {
        drop.classList.remove("open");
        toggleTheme();
      };
    }

    const myBtn = drop.querySelector("#dropMyBookings");
    if (myBtn) {
      myBtn.onclick = () => {
        drop.classList.remove("open");
        if (onMyBookingsClick) onMyBookingsClick();
      };
    }

    drop.querySelector("#dropLogout").onclick = () => {
      logoutUser();
      if (onLogout) onLogout();
      else location.reload();
    };

    _outsideDropdownHandler = (e) => {
      if (!wrap.contains(e.target)) {
        drop.classList.remove("open");
      }
    };
    setTimeout(() => {
      document.addEventListener("click", _outsideDropdownHandler);
    }, 0);
  } else {
    btn.className = "nav-btn secondary-btn";
    btn.textContent = "Вхід";
    btn.title = "";
    btn.style.textDecoration = "none";
    btn.onclick = (e) => {
      e.preventDefault();
      if (onLoginClick) onLoginClick();
    };
  }
}

// --- ІНІЦІАЛІЗАЦІЯ МОДАЛКИ ВХОДУ / РЕЄСТРАЦІЇ ---
export function bindAuthModal({ onSuccess } = {}) {
  let mode = "login";
  const overlay = document.getElementById("loginOverlay");
  const titleEl = document.getElementById("authModalTitle");
  const nameWrap = document.getElementById("authNameWrap");
  const nameInput = document.getElementById("authFullName");
  const emailInput = document.getElementById("authEmail");
  const passInput = document.getElementById("authPassword");
  const submitBtn = document.getElementById("authSubmitBtn");
  const switchBtn = document.getElementById("authSwitchBtn");
  const errEl = document.getElementById("loginError");

  if (!overlay || !submitBtn) return;

  function setMode(nextMode) {
    mode = nextMode;
    errEl.style.display = "none";
    if (mode === "register") {
      titleEl.textContent = "Реєстрація";
      nameWrap.style.display = "flex";
      submitBtn.textContent = "Зареєструватися";
      switchBtn.textContent = "Вже маєте акаунт? Увійти";
    } else {
      titleEl.textContent = "Вхід до системи";
      nameWrap.style.display = "none";
      submitBtn.textContent = "Увійти";
      switchBtn.textContent = "Немає акаунту? Зареєструватися";
    }
  }

  window.openLogin = () => {
    setMode("login");
    overlay.style.display = "flex";
    setTimeout(() => emailInput?.focus(), 40);
  };

  window.closeLogin = () => {
    overlay.style.display = "none";
    errEl.style.display = "none";
  };

  switchBtn.onclick = (e) => {
    e.preventDefault();
    setMode(mode === "login" ? "register" : "login");
  };

  async function handleSubmit() {
    errEl.style.display = "none";
    const email = emailInput.value.trim();
    const password = passInput.value;
    const fullName = nameInput ? nameInput.value.trim() : "";

    try {
      const result =
        mode === "register"
          ? await registerWithPassword(fullName, email, password)
          : await loginWithPassword(email, password);
      window.closeLogin();
      passInput.value = "";
      if (onSuccess) await onSuccess(result);
    } catch (e) {
      errEl.textContent = e.message;
      errEl.style.display = "block";
    }
  }

  window.submitLogin = handleSubmit;
  submitBtn.onclick = handleSubmit;
  passInput.onkeydown = (e) => {
    if (e.key === "Enter") handleSubmit();
  };
}

// --- МОДАЛКА "МОЇ ЗАПИСИ" ---
function formatBookingsCount(n) {
  return `${n} ${n === 1 ? "запис" : n >= 2 && n <= 4 ? "записи" : "записів"}`;
}

export async function openMyBookingsModal({ onLoginRequired, onDeleted } = {}) {
  const session = getSession();
  if (!session) {
    if (onLoginRequired) onLoginRequired();
    return;
  }

  const drop = document.getElementById("userDropdown");
  if (drop) drop.classList.remove("open");

  const listEl = document.getElementById("myBookingsList");
  const countEl = document.getElementById("myBookingsCount");
  const overlay = document.getElementById("myBookingsOverlay");
  if (!listEl || !countEl || !overlay) return;

  let records = [];
  try {
    const query =
      session.role === "admin"
        ? `/api/records?limit=100&sort=date&userId=${encodeURIComponent(session.id)}`
        : "/api/records?limit=100&sort=date";
    const res = await apiFetch(query);
    records = res.data || [];
  } catch (e) {
    listEl.innerHTML = `<p class="mb-empty">${escapeHtml(e.message)}</p>`;
    countEl.textContent = "0 записів";
    overlay.style.display = "flex";
    return;
  }

  const mine = [...records].sort(
    (a, b) =>
      String(a.date).localeCompare(String(b.date)) ||
      Number(a.pairNumber) - Number(b.pairNumber)
  );

  countEl.textContent = formatBookingsCount(mine.length);
  listEl.innerHTML = "";

  if (!mine.length) {
    listEl.innerHTML = '<p class="mb-empty">У вас ще немає бронювань</p>';
  } else {
    mine.forEach((b) => {
      const d = new Date(b.date + "T00:00:00");
      const dateLabel = `${DAY_NAMES_UA[d.getDay()]}, ${d.getDate()} ${MONTH_UA_GEN[d.getMonth()]} ${d.getFullYear()} р.`;
      const roomNum = b.auditory?.roomNumber || b.auditoryId;

      const item = document.createElement("div");
      item.className = "mb-item";
      item.innerHTML =
        `<div class="mb-info">` +
        `<div class="mb-date">${escapeHtml(dateLabel)}</div>` +
        `<div class="mb-meta">` +
        `<span class="mb-pair">` +
        `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>` +
        `${escapeHtml(b.pairNumber)} пара</span>` +
        `<span class="mb-room">` +
        `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>` +
        `Ауд. ${escapeHtml(roomNum)}</span>` +
        `</div></div>` +
        `<button class="mb-delete-btn" title="Видалити">` +
        `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4h6v2"/></svg>` +
        `</button>`;

      item.querySelector(".mb-delete-btn").addEventListener("click", async () => {
        try {
          await apiFetch("/api/records/" + encodeURIComponent(b.id), {
            method: "DELETE",
          });
        } catch (err) {
          alert(err.message || "Помилка видалення");
          return;
        }
        item.style.transition = "opacity 0.2s, transform 0.2s";
        item.style.opacity = "0";
        item.style.transform = "translateX(16px)";
        setTimeout(() => {
          item.remove();
          const remaining = listEl.querySelectorAll(".mb-item").length;
          countEl.textContent = formatBookingsCount(remaining);
          if (!remaining) {
            listEl.innerHTML =
              '<p class="mb-empty">У вас ще немає бронювань</p>';
          }
          if (onDeleted) onDeleted();
        }, 200);
      });

      listEl.appendChild(item);
    });
  }

  overlay.style.display = "flex";
}

export function closeMyBookingsModal() {
  const overlay = document.getElementById("myBookingsOverlay");
  if (overlay) overlay.style.display = "none";
}
