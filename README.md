# KEFK — API системи бронювання комп'ютерних аудиторій

REST API та вебзастосунок для обліку комп'ютерних аудиторій, встановленого програмного забезпечення (ПЗ) та бронювання пар викладачами.

> Рефакторинг під вимоги виробничої практики (NoSQL / MongoDB, шарова архітектура, JWT-автентифікація, валідація за схемою, OpenAPI/Swagger, автотести Postman, Docker & Production deploy).

---

## 1. Ресурси та зв'язки (MongoDB)

| Ресурс | Колекція | Основні поля | Зв'язки |
| :--- | :--- | :--- | :--- |
| **Users** | `users` | `fullName`, `email` (unique), `passwordHash` (приховано), `role` (`user` \| `admin`), `createdAt`, `updatedAt` | Власник `records` |
| **Software** | `software` | `name`, `version` (unique пара `name+version`), `category`, `description`, `createdBy` | Використовується в `auditories.softwareIds` |
| **Auditories** | `auditories` | `roomNumber` (unique), `name`, `specialization`, `responsiblePerson`, `capacity`, `softwareIds[]` | Посилається на `software`; використовується в `records.auditoryId` |
| **Records** | `records` | `date` (`YYYY-MM-DD`), `pairNumber` (`1..4`), `auditoryId`, `userId`, `notes` (unique слот `date+pairNumber+auditoryId`) | Посилається на `auditories` і `users` (`userId` береться лише з JWT) |

---

## 2. Ролі та правила доступу

- **`user`** (створюється завжди при реєстрації `POST /api/auth/register`):
  - перегляд і оновлення власного профілю (`/api/auth/me`);
  - перегляд списків та деталей `software` і `auditories`;
  - повний CRUD **лише над власними** записами `records` (спроба прочитати/змінити/видалити чужий запис → `403 Forbidden`);
  - перегляд зайнятості слотів календаря (`GET /api/records/schedule`).
- **`admin`** (створюється виключно через захищений seed-скрипт `npm run seed:admin`):
  - усі права `user`;
  - керування користувачами (`/api/users`);
  - повний CRUD над `software`, `auditories` та будь-якими `records`.

---

## 3. Таблиця маршрутів API

Усі захищені маршрути вимагають заголовок `Authorization: Bearer <JWT>`.

### Службові
| Метод | Шлях | Доступ | Опис |
| :--- | :--- | :--- | :--- |
| `GET` | `/health` | Публічний | Стан сервера та підключення до MongoDB |
| `GET` | `/docs` | Публічний | Інтерактивна документація Swagger UI (OpenAPI 3.0) |
| `GET` | `/docs/openapi.json` | Публічний | Специфікація OpenAPI у форматі JSON |

### Автентифікація та користувачі
| Метод | Шлях | Доступ | Опис |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Публічний | Реєстрація користувача (завжди роль `user`) → `201` |
| `POST` | `/api/auth/login` | Публічний | Вхід (однакова помилка `401` для невірного email/пароля) → `200` |
| `GET` | `/api/auth/me` | `user`, `admin` | Профіль поточного користувача |
| `PATCH` | `/api/auth/me` | `user`, `admin` | Оновлення власного `fullName` |
| `GET` | `/api/users` | `admin` | Список користувачів (пагінація, сортування, фільтри) |
| `GET` | `/api/users/:id` | `admin` | Деталі користувача |
| `PATCH` | `/api/users/:id` | `admin` | Зміна ролі / `fullName` користувача |
| `DELETE` | `/api/users/:id` | `admin` | Видалення користувача (крім себе) → `204` |

### Програмне забезпечення (`/api/software`)
| Метод | Шлях | Доступ | Опис |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/software` | `user`, `admin` | Список ПЗ (`page`, `limit`, `sort`, `category`, `search`) |
| `GET` | `/api/software/:id` | `user`, `admin` | Одне ПЗ за ID |
| `POST` | `/api/software` | `admin` | Створити ПЗ → `201` |
| `PUT` | `/api/software/:id` | `admin` | Повна заміна ПЗ → `200` |
| `PATCH` | `/api/software/:id` | `admin` | Часткове оновлення ПЗ → `200` |
| `DELETE` | `/api/software/:id` | `admin` | Видалити ПЗ (і прибрати з усіх аудиторій) → `204` |

### Аудиторії (`/api/auditories`)
| Метод | Шлях | Доступ | Опис |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/auditories` | `user`, `admin` | Список аудиторій (`page`, `limit`, `sort`, `roomNumber`, `softwareId`, `search`) |
| `GET` | `/api/auditories/:id` | `user`, `admin` | Деталі аудиторії з переліком ПЗ |
| `POST` | `/api/auditories` | `admin` | Створити аудиторію → `201` |
| `PUT` | `/api/auditories/:id` | `admin` | Повна заміна аудиторії → `200` |
| `PATCH` | `/api/auditories/:id` | `admin` | Часткове оновлення (включно з `softwareIds`) → `200` |
| `DELETE` | `/api/auditories/:id` | `admin` | Видалити аудиторію (та пов'язані записи) → `204` |

### Записи бронювання (`/api/records`)
| Метод | Шлях | Доступ | Опис |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/records/schedule` | `user`, `admin` | Зайняті слоти календаря (`from`, `to`, `auditoryId`) |
| `GET` | `/api/records` | `user` (свої), `admin` (усі) | Список бронювань (`page`, `limit`, `sort`, `date`, `auditoryId`, `pairNumber`, `userId`) |
| `GET` | `/api/records/:id` | власник, `admin` | Деталі бронювання |
| `POST` | `/api/records` | `user`, `admin` | Створити бронювання (`userId` лише з JWT; дубль слоту → `409`) → `201` |
| `PUT` | `/api/records/:id` | власник, `admin` | Повна заміна бронювання → `200` |
| `PATCH` | `/api/records/:id` | власник, `admin` | Часткове оновлення бронювання → `200` |
| `DELETE` | `/api/records/:id` | власник, `admin` | Видалити бронювання → `204` |

---

## 4. Єдиний формат відповідей та статуси

- Одиночний об'єкт: `{ "data": { ... } }` (`200`, `201`)
- Список із пагінацією: `{ "data": [ ... ], "meta": { "page": 1, "limit": 20, "total": 42, "totalPages": 3 } }` (`200`)
- Видалення: порожнє тіло (`204 No Content`)
- Помилка (без stack trace): `{ "error": { "message": "...", "details": [ ... ] } }` (`400`, `401`, `403`, `404`, `409`, `413`, `500`)

---

## 5. План робіт (етапи)

1. Аудит і контракт API (цей документ).
2. Каркас застосунку та шари (`app.js`, `server.js`, `AppError`, `errorHandler`, `notFound`, обробка битого JSON).
3. Конфігурація (`.env.example`, перевірка env при старті) та MongoDB/Mongoose моделі + Docker Compose з MongoDB.
4. Валідація всіх вхідних даних (Zod) + пагінація, фільтри, дозволені поля сортування.
5. Автентифікація (bcrypt + JWT), ролі (`user`/`admin`), контроль власника + повний CRUD усіх ресурсів.
6. Безпека (`helmet`, `cors`, ліміт тіла `413`, безпечний журнал без секретів, `/health`, graceful shutdown).
7. Документація OpenAPI 3.0 + Swagger UI на `/docs`.
8. Колекція Postman з автотестами для `Local` і `Production`.
9. Оновлення веб-клієнта (`public/*.html`) під новий API.
10. Фінальна перевірка, інструкція розгортання на MongoDB Atlas + хостинг, фінальний `README.md`.
