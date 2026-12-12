# KEFK — REST API системи бронювання комп'ютерних аудиторій

Професійний REST API та вебзастосунок для обліку комп'ютерних аудиторій, програмного забезпечення та бронювання пар на базі **Node.js + Express + MongoDB (Mongoose) + JWT + Zod + OpenAPI 3.0**.

---

## Архітектура проєкту

```text
├── src/
│   ├── config/          # Валідація .env (Zod) та підключення до MongoDB
│   ├── errors/          # Клас прикладної помилки AppError
│   ├── middlewares/     # JWT auth, authorize, validate, errorHandler, notFound, requestLogger
│   ├── models/          # Mongoose-схеми: User, Software, Auditory, Record
│   ├── repositories/    # Шар доступу до даних (єдиний шар із запитами до MongoDB)
│   ├── services/        # Бізнес-логіка, хешування паролів, перевірка прав та власника
│   ├── controllers/     # Тонкі HTTP-контролери (без запитів до БД)
│   ├── validators/      # Схеми Zod (POST/PUT/PATCH body, params, query + білі списки sort)
│   ├── routes/          # Маршрути Express (/api/auth, /api/users, /api/software, /api/auditories, /api/records)
│   ├── docs/            # Специфікація OpenAPI 3.0.3 (Swagger UI на /docs)
│   ├── scripts/         # Захищений seed-скрипт для створення адміністратора (seedAdmin.js)
│   ├── app.js           # Конфігурація Express (helmet, cors, body limit, routes, Swagger)
│   └── server.js        # Точка запуску, підключення БД та graceful shutdown
├── public/              # Веб-клієнт (HTML/CSS/JS)
├── postman/             # Колекція Postman (55 тестів) + середовища Local і Production
├── .env.example         # Шаблон змінних середовища (без секретів)
├── Dockerfile           # Production-образ на Node 20 Alpine
└── docker-compose.yml   # Локальний запуск (MongoDB 7 + App)
```

---

## Ресурси, ролі та формат відповідей

### Пов'язані ресурси (MongoDB)
- **Users** (`users`): `fullName`, `email` (unique), `passwordHash` (bcrypt, приховано), `role` (`pending` | `teacher` | `admin`).
- **Software** (`software`): `name`, `version` (unique пара), `category`, `description`, `createdBy` → `User`.
- **Auditories** (`auditories`): `roomNumber` (unique), `name`, `specialization`, `responsiblePerson`, `capacity`, `softwareIds[]` → `Software`.
- **Records** (`records`): `date` (`YYYY-MM-DD`), `pairNumber` (`1..4`), `auditoryId` → `Auditory`, `userId` → `User` (завжди з JWT), `notes`; унікальний індекс `(date, pairNumber, auditoryId)` виключає подвійне бронювання.

### Ролі та права доступу
- **`pending`** (створюється завжди при `POST /api/auth/register`): очікує підтвердження адміністратором; доступний лише власний профіль `/api/auth/me` (доступ до бронювань/аудиторій/ПЗ повертає `403`).
- **`teacher`** (призначається адміністратором після схвалення заявки через `PATCH /api/users/:id`): перегляд `software`/`auditories`, перегляд розкладу `/api/records/schedule`, повний CRUD **лише над власними** `records` (спроба передати `targetUserId` або змінити чужий запис → `403`).
- **`admin`** (створюється лише через `npm run seed:admin`): підтвердження `pending` → `teacher`, керування `/api/users`, повний CRUD над `software`, `auditories` та будь-якими `records`, а також можливість бронювати аудиторію від імені будь-якого підтвердженого користувача (`targetUserId`).

### Єдиний формат відповідей та статуси
- Успіх (об'єкт): `{ "data": { ... } }` (`200`, `201`)
- Успіх (список із пагінацією): `{ "data": [ ... ], "meta": { "page": 1, "limit": 20, "total": 42, "totalPages": 3 } }` (`200`)
- Видалення: порожнє тіло (`204 No Content`)
- Помилка (без stack trace): `{ "error": { "message": "...", "details": [ ... ] } }` (`400`, `401`, `403`, `404`, `409`, `413`, `500`)

---

## Таблиця змінних середовища

Скопіюйте `.env.example` у `.env` та заповніть значення:

| Змінна | Обов'язкова | За замовчуванням | Опис |
| :--- | :---: | :--- | :--- |
| `NODE_ENV` | Ні | `development` | Режим роботи (`development`, `production`, `test`) |
| `PORT` | Ні | `3000` | Порт HTTP-сервера |
| `MONGODB_URI` | **Так** | — | Рядок підключення до MongoDB (`mongodb://...` або `mongodb+srv://...`) |
| `JWT_SECRET` | **Так** | — | Секрет підпису JWT (щонайменше 16 символів; для production — окремий 32+ символьний ключ) |
| `JWT_EXPIRES_IN` | Ні | `24h` | Термін дії JWT-токена (наприклад, `12h`, `24h`, `7d`) |
| `BCRYPT_ROUNDS` | Ні | `10` | Кількість раундів хешування bcrypt (`8..14`) |
| `CORS_ORIGIN` | Ні | `http://localhost:3000` | Дозволені Origin через кому |
| `BODY_LIMIT` | Ні | `100kb` | Максимальний розмір тіла запиту (перевищення → `413`) |
| `ALLOWED_EMAIL_DOMAIN` | Ні | *(порожньо)* | Опціональне обмеження домену email при реєстрації (наприклад, `@kadet.ukr.education`) |
| `SEED_ADMIN_NAME` | Для seed | `System Administrator` | ПІБ адміністратора для `npm run seed:admin` |
| `SEED_ADMIN_EMAIL` | Для seed | — | Email адміністратора |
| `SEED_ADMIN_PASSWORD` | Для seed | — | Пароль адміністратора (мін. 8 символів) |

---

## Локальний запуск

### Варіант 1 — через Docker Compose (рекомендовано, MongoDB піднімається автоматично)
```powershell
# 1. Скопіюйте шаблон і задайте свої секрети (JWT_SECRET, SEED_ADMIN_*)
Copy-Item .env.example .env

# 2. Зберіть та запустіть MongoDB + застосунок
docker compose up -d --build

# 3. Створіть першого адміністратора всередині контейнера
docker compose exec app npm run seed:admin

# 4. Перевірте стан та документацію
curl.exe http://localhost:3000/health
```
Після запуску доступні:
- **Swagger UI (OpenAPI 3.0):** `http://localhost:3000/docs`
- **Healthcheck:** `http://localhost:3000/health`
- **Веб-інтерфейс:** `http://localhost:3000/`
- **JWT Helper:** `http://localhost:3000/login.html`

Зупинка: `docker compose down` (або `docker compose down -v`, щоб очистити локальну БД).

### Варіант 2 — локально без Docker (Node.js 20+ та запущена MongoDB)
```powershell
npm install
npm run seed:admin
npm start
```

---

## Тестування в Postman (Local і Production)

У папці `postman/` знаходяться готові файли:
- `postman/KEFK_API.postman_collection.json` — **61 автотест у 6 групах**:
  1. Службові запити (`/health`, `/docs/openapi.json`, `404`, битий JSON `400`, перевищення ліміту `413`);
  2. Автентифікація (вхід адміна, реєстрація `pending`, перевірка блокування `pending` `403`, схвалення адміном у `teacher`, дубль `409`, однакова помилка `401`, `/me`);
  3. Основні сценарії CRUD (`software`, `auditories`, `records` від себе і від адміна за `targetUserId`, пагінація, фільтри, сортування, конфлікти `409`);
  4. Валідація (по 3+ некоректні запити на кожен ресурс → `400`);
  5. Права доступу та власник (`401`, `403` на адмін-роути, `targetUserId` від викладача і чужі записи, `400` на самовидалення);
  6. Автоматичне прибирання всіх створених тестових даних (`204` і перевірка `404`).
- `postman/Local.postman_environment.json`
- `postman/Production.postman_environment.json`

### Як запустити:
1. Імпортуйте колекцію та обидва середовища в Postman.
2. Переконайтеся, що `adminEmail` і `adminPassword` у вибраному середовищі відповідають створеному через `npm run seed:admin` адміну.
3. Відкрийте **Collection Runner** → оберіть середовище **KEFK — Local** (або **KEFK — Production**) → **Run**.
4. Очікуваний результат: **`Failed: 0`**.

---

## Розгортання на Production (MongoDB Atlas + Render / Railway)

1. **MongoDB Atlas:**
   - Створіть окрему базу (наприклад `kefk_prod`) та окремого користувача БД із правами лише на цю базу (`readWrite` на `kefk_prod`).
   - Додайте IP хостингу (або `0.0.0.0/0` для хмарних PaaS) у Network Access.
2. **Хостинг (Render / Railway / Fly.io):**
   - Підключіть репозиторій (гілку `practice` або після мерджу — `main`) із типом **Docker** (`Dockerfile` у корені).
   - У панелі Environment Variables хостингу задайте:
     - `NODE_ENV=production`
     - `MONGODB_URI=<рядок Atlas для kefk_prod>`
     - `JWT_SECRET=<новий криптографічно стійкий ключ 32+ символи, відмінний від локального>`
     - `JWT_EXPIRES_IN=24h`
     - `CORS_ORIGIN=https://<ваш-production-домен>`
     - `BODY_LIMIT=100kb`
3. **Створення першого адміністратора на Production:**
   - Запустіть одноразово через Shell/Job у панелі хостингу (або локально з prod `MONGODB_URI` та `SEED_ADMIN_*`):
     ```bash
     npm run seed:admin
     ```
   - Після створення адміна приберіть `SEED_ADMIN_PASSWORD` зі змінних середовища хостингу.
4. **Посилання на Production:**
   - **API / Web:** `https://<ваш-домен>` *(оновіть після деплою)*
   - **Swagger UI:** `https://<ваш-домен>/docs`
   - **Healthcheck:** `https://<ваш-домен>/health`
