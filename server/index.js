const admin = require("firebase-admin");
const express = require("express");
const path = require("path");
const chalk = require("chalk");

// --- Налаштування Firebase через змінні оточення або локальний файл ---
let serviceAccount;
const envKey = process.env.FIREBASE_PRIVATE_KEY;

if (envKey && envKey.includes("-----BEGIN PRIVATE KEY-----")) {
  serviceAccount = {
    project_id: process.env.FIREBASE_PROJECT_ID,
    private_key: envKey
      .replace(/\\n/g, "\n")
      .replace(/\\r/g, "")
      .trim()
      .replace(/^["']|["']$/g, ""),
    client_email: process.env.FIREBASE_CLIENT_EMAIL,
  };
} else {
  try {
    const configPath = path.resolve(__dirname, "..", "serviceAccountKey.json");
    serviceAccount = require(configPath);
  } catch (err) {
    console.error(chalk.red("❌ ERROR: Firebase credentials not found!"));
    console.error(
      chalk.yellow(
        "Ensure FIREBASE_PRIVATE_KEY is set in environment variables or serviceAccountKey.json exists locally."
      )
    );
    process.exit(1);
  }
}

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
});

const ALLOWED_EMAIL_DOMAIN =
  process.env.ALLOWED_EMAIL_DOMAIN || "@kadet.ukr.education";
const PUBLIC_DIR = path.resolve(__dirname, "..", "public");
const db = admin.firestore();

const app = express();
app.use(express.json());

// --- Логування запитів ---
app.use((req, res, next) => {
  const start = Date.now();
  res.on("finish", () => {
    const duration = Date.now() - start;
    const status = res.statusCode;
    const color =
      status >= 500 ? chalk.red : status >= 400 ? chalk.yellow : chalk.green;

    console.log(
      `${chalk.gray(`[${new Date().toLocaleTimeString()}]`)} ` +
        `${chalk.bold.magenta(req.method)} ${chalk.cyan(req.originalUrl)} ` +
        `${color(status)} ${chalk.gray(`(${duration}ms)`)}`
    );
  });
  next();
});

// Статична роздача ЛИШЕ з папки public/ (секрети та код сервера недоступні)
app.use(express.static(PUBLIC_DIR));

// --- Middleware для перевірки автентифікації та ролі ---
const checkRole = (allowedRoles) => {
  return async (req, res, next) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res
        .status(401)
        .json({ error: "Відсутній або невірний токен авторизації" });
    }

    const idToken = authHeader.split("Bearer ")[1];

    try {
      const decodedToken = await admin.auth().verifyIdToken(idToken);
      const { uid, email, name } = decodedToken;

      const userRef = db.collection("users").doc(uid);
      const userDoc = await userRef.get();

      if (!userDoc.exists) {
        if (!email || !email.endsWith(ALLOWED_EMAIL_DOMAIN)) {
          return res.status(403).json({
            error: `Доступ дозволено лише для домену ${ALLOWED_EMAIL_DOMAIN}`,
          });
        }

        const usersSnapshot = await db.collection("users").limit(1).get();
        const isFirstUser = usersSnapshot.empty;

        const userData = {
          uid,
          email,
          fullName: name || "Користувач",
          role: isFirstUser ? "admin" : "pending",
          createdAt: admin.firestore.FieldValue.serverTimestamp(),
        };
        await userRef.set(userData);
        console.log(
          chalk.yellow(
            `[DB] Створено користувача: ${email} (${uid}) з роллю ${userData.role}`
          )
        );
        req.user = userData;
      } else {
        req.user = { uid, ...userDoc.data() };
      }

      if (allowedRoles.includes(req.user.role)) {
        return next();
      }

      return res
        .status(403)
        .json({ error: `Ваша роль (${req.user.role}) не має доступу` });
    } catch (err) {
      return res.status(401).json({ error: "Недійсний токен" });
    }
  };
};

// --- Healthcheck ---
app.get("/health", (req, res) => {
  res.json({ status: "ok" });
});

// --- Документація API ---
const apiDocs = `
<!DOCTYPE html>
<html lang="uk">
<head>
    <meta charset="UTF-8">
    <title>Kadet API Documentation</title>
    <style>
        body { font-family: sans-serif; line-height: 1.6; max-width: 820px; margin: 40px auto; padding: 20px; color: #333; }
        h1 { color: #2c3e50; border-bottom: 2px solid #eee; }
        .endpoint { background: #f9f9f9; padding: 15px; margin-bottom: 16px; border-radius: 8px; border-left: 5px solid #3498db; }
        .method { font-weight: bold; color: #fff; padding: 3px 8px; border-radius: 4px; display: inline-block; margin-right: 10px; }
        .get { background: #61affe; } .post { background: #49cc90; } .patch { background: #fca130; } .delete { background: #f93e3e; }
        code { background: #eee; padding: 2px 5px; border-radius: 4px; font-family: monospace; }
        .role { font-size: 0.9em; color: #7f8c8d; font-style: italic; }
    </style>
</head>
<body>
    <h1>Документація Kadet API</h1>
    <p>Захищені запити потребують заголовка <code>Authorization: Bearer &lt;ID_TOKEN&gt;</code></p>
    <p><a href="/login" target="_blank">👉 Отримати токен (вхід через Firebase)</a></p>

    <div class="endpoint">
        <span class="method get">GET</span> <code>/health</code>
        <p class="role">Доступ: публічний</p>
        <p>Перевірка стану сервера.</p>
    </div>

    <div class="endpoint">
        <span class="method get">GET</span> <code>/me</code> | <span class="method patch">PATCH</span> <code>/me</code>
        <p class="role">Доступ: admin, teacher, pending</p>
        <p>Отримання профілю поточного користувача або оновлення власного <code>fullName</code>.</p>
    </div>

    <div class="endpoint">
        <span class="method get">GET</span> <code>/users</code>
        <p class="role">Доступ: admin</p>
        <p>Повертає список усіх користувачів системи.</p>
    </div>

    <div class="endpoint">
        <span class="method patch">PATCH</span> <code>/users/role/:id</code>
        <p class="role">Доступ: admin</p>
        <p>Змінює роль користувача. Тіло: <code>{ "role": "admin" | "teacher" | "pending" }</code></p>
    </div>

    <div class="endpoint">
        <span class="method delete">DELETE</span> <code>/users/:id</code>
        <p class="role">Доступ: admin</p>
        <p>Видаляє користувача з Firestore та Firebase Auth (крім самого себе).</p>
    </div>

    <div class="endpoint">
        <span class="method get">GET</span> <code>/software</code>
        <p class="role">Доступ: admin, teacher</p>
        <p>Повертає список усього зареєстрованого ПЗ.</p>
    </div>

    <div class="endpoint">
        <span class="method post">POST</span> <code>/software</code> | <span class="method delete">DELETE</span> <code>/software/:id</code>
        <p class="role">Доступ: admin</p>
        <p>Додає/оновлює ПЗ (<code>{ "id", "name", "version" }</code>) або видаляє його (разом із прив'язками до аудиторій).</p>
    </div>

    <div class="endpoint">
        <span class="method get">GET</span> <code>/auditory</code>
        <p class="role">Доступ: admin, teacher</p>
        <p>Повертає список усіх аудиторій.</p>
    </div>

    <div class="endpoint">
        <span class="method post">POST</span> <code>/auditory</code> | <span class="method patch">PATCH</span> <code>/auditory/:id</code> | <span class="method delete">DELETE</span> <code>/auditory/:id</code>
        <p class="role">Доступ: admin</p>
        <p>Створення, редагування (<code>roomNumber</code>, <code>name</code>, <code>specialization</code>, <code>responsiblePerson</code>, <code>softwareIds</code>) та видалення аудиторій.</p>
    </div>

    <div class="endpoint">
        <span class="method get">GET</span> <code>/records</code>
        <p class="role">Доступ: admin, teacher</p>
        <p>Повертає всі записи бронювання.</p>
    </div>

    <div class="endpoint">
        <span class="method post">POST</span> <code>/records</code>
        <p class="role">Доступ: admin, teacher</p>
        <p>Створює бронювання (<code>{ "id", "auditoryId", "data", "number" }</code>) із перевіркою відсутності конфлікту слоту. Адмін може передати <code>targetUserId</code> і <code>targetUserName</code>.</p>
    </div>

    <div class="endpoint">
        <span class="method delete">DELETE</span> <code>/records/:id</code>
        <p class="role">Доступ: admin, teacher (тільки власні)</p>
        <p>Видаляє запис. Викладачі можуть видаляти лише власні бронювання.</p>
    </div>
</body>
</html>
`;

app.get("/docs", (req, res) => {
  res.send(apiDocs);
});

// --- ПРОФІЛЬ ПОТОЧНОГО КОРИСТУВАЧА ---
app.get("/me", checkRole(["admin", "teacher", "pending"]), (req, res) => {
  res.json(req.user);
});

app.patch("/me", checkRole(["admin", "teacher", "pending"]), async (req, res) => {
  try {
    const fullName =
      typeof req.body.fullName === "string" ? req.body.fullName.trim() : "";
    if (!fullName || fullName.length > 120) {
      return res.status(400).json({ error: "Некоректне значення ПІБ" });
    }
    await db.collection("users").doc(req.user.uid).update({ fullName });
    res.json({ status: "updated", fullName });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// --- КОРИСТУВАЧІ (тільки Адмін) ---
app.get("/users", checkRole(["admin"]), async (req, res) => {
  try {
    const snapshot = await db.collection("users").get();
    const users = snapshot.docs.map((doc) => ({ uid: doc.id, ...doc.data() }));
    res.json(users);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.patch("/users/role/:id", checkRole(["admin"]), async (req, res) => {
  try {
    const { role } = req.body;
    if (!["admin", "teacher", "pending"].includes(role)) {
      return res.status(400).json({ error: "Невірна роль" });
    }
    await db.collection("users").doc(req.params.id).update({ role });
    console.log(
      chalk.cyan(`[ADMIN] Роль користувача ${req.params.id} змінена на ${role}`)
    );
    res.json({ status: "success" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.delete("/users/:id", checkRole(["admin"]), async (req, res) => {
  try {
    if (req.params.id === req.user.uid) {
      return res
        .status(400)
        .json({ error: "Неможливо видалити власний акаунт адміністратора" });
    }

    await db.collection("users").doc(req.params.id).delete();
    try {
      await admin.auth().deleteUser(req.params.id);
    } catch (authErr) {
      if (authErr.code !== "auth/user-not-found") {
        throw authErr;
      }
    }

    console.log(chalk.red(`[ADMIN] Користувача видалено: ${req.params.id}`));
    res.json({ status: "deleted" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// --- ПРОГРАМНЕ ЗАБЕЗПЕЧЕННЯ (SOFTWARE) ---
app.get("/software", checkRole(["admin", "teacher"]), async (req, res) => {
  try {
    const snapshot = await db.collection("software").get();
    const software = snapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    }));
    res.json(software);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post("/software", checkRole(["admin"]), async (req, res) => {
  try {
    const { name, version, id } = req.body;
    if (!id || !name || !version) {
      return res
        .status(400)
        .json({ error: "Поля 'id', 'name' та 'version' є обов'язковими" });
    }
    await db
      .collection("software")
      .doc(String(id))
      .set({
        id: String(id),
        name: String(name).trim(),
        version: String(version).trim(),
      });
    console.log(chalk.green(`[DB] ПЗ збережено: ${name} (v${version})`));
    res.status(201).json({ status: "created" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.delete("/software/:id", checkRole(["admin"]), async (req, res) => {
  try {
    const swId = req.params.id;
    await db.collection("software").doc(swId).delete();

    // Прибираємо видалене ПЗ з усіх аудиторій, де воно було вказане
    const audSnap = await db
      .collection("auditory")
      .where("softwareIds", "array-contains", swId)
      .get();

    if (!audSnap.empty) {
      const batch = db.batch();
      audSnap.docs.forEach((doc) => {
        batch.update(doc.ref, {
          softwareIds: admin.firestore.FieldValue.arrayRemove(swId),
        });
      });
      await batch.commit();
    }

    console.log(chalk.red(`[DB] Видалено ПЗ: ${swId}`));
    res.json({ status: "deleted" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// --- АУДИТОРІЇ (AUDITORY) ---
app.get("/auditory", checkRole(["admin", "teacher"]), async (req, res) => {
  try {
    const snapshot = await db.collection("auditory").get();
    res.json(snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() })));
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post("/auditory", checkRole(["admin"]), async (req, res) => {
  try {
    const roomNumber =
      typeof req.body.roomNumber === "string"
        ? req.body.roomNumber.trim()
        : String(req.body.roomNumber || "").trim();
    const name =
      typeof req.body.name === "string" ? req.body.name.trim() : "";
    const specialization =
      typeof req.body.specialization === "string"
        ? req.body.specialization.trim()
        : "";
    const responsiblePerson =
      typeof req.body.responsiblePerson === "string"
        ? req.body.responsiblePerson.trim()
        : "";

    if (!roomNumber) {
      return res.status(400).json({ error: "Номер аудиторії обов'язковий" });
    }

    const docRef = await db.collection("auditory").add({
      roomNumber,
      name,
      specialization,
      responsiblePerson,
      softwareIds: [],
    });
    console.log(chalk.green(`[DB] Аудиторію створено: ${roomNumber}`));
    res.status(201).json({ id: docRef.id, status: "created" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.patch("/auditory/:id", checkRole(["admin"]), async (req, res) => {
  try {
    const { roomNumber, name, specialization, responsiblePerson, softwareIds } =
      req.body;
    const updateData = {};
    if (roomNumber !== undefined)
      updateData.roomNumber = String(roomNumber).trim();
    if (name !== undefined) updateData.name = String(name).trim();
    if (specialization !== undefined)
      updateData.specialization = String(specialization).trim();
    if (responsiblePerson !== undefined)
      updateData.responsiblePerson = String(responsiblePerson).trim();
    if (Array.isArray(softwareIds)) updateData.softwareIds = softwareIds;

    if (Object.keys(updateData).length === 0) {
      return res.status(400).json({ error: "Немає полів для оновлення" });
    }

    await db.collection("auditory").doc(req.params.id).update(updateData);
    res.json({ status: "updated" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.delete("/auditory/:id", checkRole(["admin"]), async (req, res) => {
  try {
    await db.collection("auditory").doc(req.params.id).delete();
    console.log(chalk.red(`[DB] Видалено аудиторію: ${req.params.id}`));
    res.json({ status: "deleted" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// --- ЗАПИСИ БРОНЮВАННЯ (RECORDS) ---
app.get("/records", checkRole(["admin", "teacher"]), async (req, res) => {
  try {
    const snapshot = await db.collection("records").get();
    const records = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
    res.json(records);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post("/records", checkRole(["admin", "teacher"]), async (req, res) => {
  try {
    const data = typeof req.body.data === "string" ? req.body.data.trim() : "";
    const number = String(req.body.number || "").trim();
    const auditoryId = String(req.body.auditoryId || "").trim();
    const id =
      (req.body.id && String(req.body.id).trim()) ||
      `rec_${Date.now()}_${Math.floor(Math.random() * 1000)}`;

    if (!data || !number || !auditoryId) {
      return res.status(400).json({
        error: "Поля 'data', 'number' та 'auditoryId' є обов'язковими",
      });
    }

    let targetUserId = req.user.uid;
    let targetUserName = req.user.fullName || "Викладач";

    if (
      req.user.role === "admin" &&
      req.body.targetUserId &&
      req.body.targetUserName
    ) {
      targetUserId = String(req.body.targetUserId);
      targetUserName = String(req.body.targetUserName);
    }

    const recordData = {
      id,
      data,
      number,
      auditoryId,
      userId: targetUserId,
      userName: targetUserName,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
    };

    // Атомарна перевірка відсутності подвійного бронювання на той самий слот
    const conflict = await db.runTransaction(async (tx) => {
      const dayQuery = db.collection("records").where("data", "==", data);
      const daySnap = await tx.get(dayQuery);
      const alreadyBooked = daySnap.docs.some((doc) => {
        const d = doc.data();
        return (
          String(d.auditoryId) === auditoryId && String(d.number) === number
        );
      });

      if (alreadyBooked) {
        return true;
      }

      tx.set(db.collection("records").doc(id), recordData);
      return false;
    });

    if (conflict) {
      return res.status(409).json({
        error: `Аудиторія ${auditoryId} на ${number} пару (${data}) вже заброньована`,
      });
    }

    console.log(
      chalk.green(
        `[DB] Запис створено: ${data}, пара ${number}, ауд. ${auditoryId} (${id})`
      )
    );
    res.status(201).json({ status: "created", id });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.delete("/records/:id", checkRole(["admin", "teacher"]), async (req, res) => {
  try {
    const docRef = db.collection("records").doc(req.params.id);
    const doc = await docRef.get();

    if (!doc.exists) {
      return res.status(404).json({ error: "Запис не знайдено" });
    }

    const record = doc.data();

    if (req.user.role !== "admin" && record.userId !== req.user.uid) {
      return res.status(403).json({
        error: "Доступ заборонено: ви можете видаляти лише власні записи",
      });
    }

    await docRef.delete();
    console.log(chalk.red(`[DB] Видалено запис: ${req.params.id}`));
    res.json({ status: "deleted" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// --- HTML сторінки ---
app.get("/login", (req, res) => {
  res.sendFile(path.join(PUBLIC_DIR, "login.html"));
});

app.get("/", (req, res) => {
  res.sendFile(path.join(PUBLIC_DIR, "zero.html"));
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(chalk.bold.green(`\n🚀 Сервер успішно запущено на порту ${PORT}!`));
  console.log(
    chalk.white("Документація доступна тут: ") +
      chalk.bold.blue(`http://localhost:${PORT}/docs`)
  );
  console.log(chalk.gray("--------------------------------------------------\n"));
});
