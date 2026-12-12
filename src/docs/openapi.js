const openApiSpec = {
  openapi: "3.0.3",
  info: {
    title: "KEFK — API системи бронювання комп'ютерних аудиторій",
    version: "2.0.0",
    description:
      "REST API для управління комп'ютерними аудиторіями, програмним забезпеченням та бронюваннями пар. Використовує MongoDB, JWT-автентифікацію, Zod-валідацію та єдиний формат відповідей.",
  },
  servers: [
    {
      url: "/",
      description: "Поточний сервер (Local або Production)",
    },
  ],
  tags: [
    { name: "System", description: "Службові ендпоінти" },
    { name: "Auth", description: "Реєстрація, вхід та профіль користувача" },
    { name: "Users", description: "Керування користувачами (тільки admin)" },
    { name: "Software", description: "Довідник програмного забезпечення" },
    { name: "Auditories", description: "Комп'ютерні аудиторії та встановлене ПЗ" },
    { name: "Records", description: "Бронювання пар в аудиторіях" },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: "http",
        scheme: "bearer",
        bearerFormat: "JWT",
        description: "Введіть JWT-токен, отриманий із POST /api/auth/login або /api/auth/register",
      },
    },
    parameters: {
      IdParam: {
        name: "id",
        in: "path",
        required: true,
        description: "24-символьний MongoDB ObjectId",
        schema: { type: "string", pattern: "^[a-fA-F0-9]{24}$", example: "675a1c2e9f1b2c3d4e5f6a7b" },
      },
      PageParam: {
        name: "page",
        in: "query",
        schema: { type: "integer", minimum: 1, default: 1 },
        description: "Номер сторінки (від 1)",
      },
      LimitParam: {
        name: "limit",
        in: "query",
        schema: { type: "integer", minimum: 1, maximum: 100, default: 20 },
        description: "Кількість елементів на сторінці (1..100)",
      },
    },
    schemas: {
      ErrorDetail: {
        type: "object",
        properties: {
          field: { type: "string", example: "body.email" },
          message: { type: "string", example: "Некоректний формат email" },
        },
      },
      ErrorResponse: {
        type: "object",
        required: ["error"],
        properties: {
          error: {
            type: "object",
            required: ["message", "details"],
            properties: {
              message: { type: "string", example: "Помилка валідації вхідних даних" },
              details: {
                type: "array",
                items: { $ref: "#/components/schemas/ErrorDetail" },
              },
            },
          },
        },
      },
      PaginationMeta: {
        type: "object",
        properties: {
          page: { type: "integer", example: 1 },
          limit: { type: "integer", example: 20 },
          total: { type: "integer", example: 42 },
          totalPages: { type: "integer", example: 3 },
        },
      },
      HealthData: {
        type: "object",
        properties: {
          status: { type: "string", enum: ["ok", "degraded"], example: "ok" },
          uptimeSeconds: { type: "integer", example: 120 },
          timestamp: { type: "string", format: "date-time" },
          database: { type: "string", example: "connected" },
        },
      },
      User: {
        type: "object",
        properties: {
          id: { type: "string", example: "675a1c2e9f1b2c3d4e5f6a7b" },
          fullName: { type: "string", example: "Іваненко Олександр Петрович" },
          email: { type: "string", format: "email", example: "ivanenko@kadet.ukr.education" },
          role: { type: "string", enum: ["pending", "teacher", "admin"], example: "teacher" },
          createdAt: { type: "string", format: "date-time" },
          updatedAt: { type: "string", format: "date-time" },
        },
      },
      RegisterInput: {
        type: "object",
        required: ["fullName", "email", "password"],
        additionalProperties: false,
        properties: {
          fullName: { type: "string", minLength: 2, maxLength: 120, example: "Петренко Юлія Олександрівна" },
          email: { type: "string", format: "email", example: "petrenko@kadet.ukr.education" },
          password: { type: "string", minLength: 8, maxLength: 128, example: "StrongPass123!" },
        },
      },
      LoginInput: {
        type: "object",
        required: ["email", "password"],
        additionalProperties: false,
        properties: {
          email: { type: "string", format: "email", example: "admin@kadet.ukr.education" },
          password: { type: "string", example: "ChangeMeStrongPass123!" },
        },
      },
      AuthResult: {
        type: "object",
        properties: {
          token: { type: "string", example: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..." },
          user: { $ref: "#/components/schemas/User" },
        },
      },
      UserPatchInput: {
        type: "object",
        additionalProperties: false,
        properties: {
          fullName: { type: "string", minLength: 2, maxLength: 120 },
          role: { type: "string", enum: ["pending", "teacher", "admin"] },
        },
      },
      Software: {
        type: "object",
        properties: {
          id: { type: "string", example: "675a1c2e9f1b2c3d4e5f6a7c" },
          name: { type: "string", example: "Visual Studio Code" },
          version: { type: "string", example: "1.96" },
          category: { type: "string", example: "IDE" },
          description: { type: "string", example: "Редактор вихідного коду" },
          createdBy: { type: "string", example: "675a1c2e9f1b2c3d4e5f6a7b" },
          createdAt: { type: "string", format: "date-time" },
          updatedAt: { type: "string", format: "date-time" },
        },
      },
      SoftwareCreateInput: {
        type: "object",
        required: ["name", "version"],
        additionalProperties: false,
        properties: {
          name: { type: "string", minLength: 1, maxLength: 100, example: "Visual Studio Code" },
          version: { type: "string", minLength: 1, maxLength: 50, example: "1.96" },
          category: { type: "string", maxLength: 80, example: "IDE" },
          description: { type: "string", maxLength: 500, example: "Редактор коду для розробки ПЗ" },
        },
      },
      SoftwareReplaceInput: {
        type: "object",
        required: ["name", "version", "category", "description"],
        additionalProperties: false,
        properties: {
          name: { type: "string", minLength: 1, maxLength: 100, example: "Visual Studio Code" },
          version: { type: "string", minLength: 1, maxLength: 50, example: "1.97" },
          category: { type: "string", minLength: 1, maxLength: 80, example: "IDE" },
          description: { type: "string", maxLength: 500, example: "Оновлена версія редактора" },
        },
      },
      SoftwarePatchInput: {
        type: "object",
        additionalProperties: false,
        properties: {
          name: { type: "string", minLength: 1, maxLength: 100 },
          version: { type: "string", minLength: 1, maxLength: 50 },
          category: { type: "string", minLength: 1, maxLength: 80 },
          description: { type: "string", maxLength: 500 },
        },
      },
      Auditory: {
        type: "object",
        properties: {
          id: { type: "string", example: "675a1c2e9f1b2c3d4e5f6a7d" },
          roomNumber: { type: "string", example: "82" },
          name: { type: "string", example: "Лаб. програмування" },
          specialization: { type: "string", example: "Розробка ПЗ" },
          responsiblePerson: { type: "string", example: "Аушев Максим Олександрович" },
          capacity: { type: "integer", example: 18 },
          softwareIds: { type: "array", items: { type: "string" } },
          software: {
            type: "array",
            items: {
              type: "object",
              properties: {
                id: { type: "string" },
                name: { type: "string" },
                version: { type: "string" },
                category: { type: "string" },
              },
            },
          },
          createdAt: { type: "string", format: "date-time" },
          updatedAt: { type: "string", format: "date-time" },
        },
      },
      AuditoryCreateInput: {
        type: "object",
        required: ["roomNumber", "name"],
        additionalProperties: false,
        properties: {
          roomNumber: { type: "string", minLength: 1, maxLength: 20, example: "82" },
          name: { type: "string", minLength: 1, maxLength: 120, example: "Лаб. програмування" },
          specialization: { type: "string", maxLength: 160, example: "Розробка ПЗ" },
          responsiblePerson: { type: "string", maxLength: 120, example: "Аушев Максим Олександрович" },
          capacity: { type: "integer", minimum: 1, maximum: 200, example: 18 },
          softwareIds: { type: "array", items: { type: "string" }, example: [] },
        },
      },
      AuditoryReplaceInput: {
        type: "object",
        required: [
          "roomNumber",
          "name",
          "specialization",
          "responsiblePerson",
          "capacity",
          "softwareIds",
        ],
        additionalProperties: false,
        properties: {
          roomNumber: { type: "string", example: "82" },
          name: { type: "string", example: "Лаб. програмування" },
          specialization: { type: "string", example: "Розробка ПЗ" },
          responsiblePerson: { type: "string", example: "Аушев Максим Олександрович" },
          capacity: { type: "integer", minimum: 1, maximum: 200, example: 20 },
          softwareIds: { type: "array", items: { type: "string" } },
        },
      },
      AuditoryPatchInput: {
        type: "object",
        additionalProperties: false,
        properties: {
          roomNumber: { type: "string", minLength: 1, maxLength: 20 },
          name: { type: "string", minLength: 1, maxLength: 120 },
          specialization: { type: "string", maxLength: 160 },
          responsiblePerson: { type: "string", maxLength: 120 },
          capacity: { type: "integer", minimum: 1, maximum: 200 },
          softwareIds: { type: "array", items: { type: "string" } },
        },
      },
      Record: {
        type: "object",
        properties: {
          id: { type: "string", example: "675a1c2e9f1b2c3d4e5f6a7e" },
          date: { type: "string", example: "2026-12-15" },
          pairNumber: { type: "integer", minimum: 1, maximum: 4, example: 2 },
          notes: { type: "string", example: "Практична робота №4" },
          auditoryId: { type: "string", example: "675a1c2e9f1b2c3d4e5f6a7d" },
          auditory: {
            type: "object",
            nullable: true,
            properties: {
              id: { type: "string" },
              roomNumber: { type: "string" },
              name: { type: "string" },
            },
          },
          userId: { type: "string", example: "675a1c2e9f1b2c3d4e5f6a7b" },
          user: {
            type: "object",
            nullable: true,
            properties: {
              id: { type: "string" },
              fullName: { type: "string" },
              email: { type: "string" },
              role: { type: "string" },
            },
          },
          createdAt: { type: "string", format: "date-time" },
          updatedAt: { type: "string", format: "date-time" },
        },
      },
      RecordCreateInput: {
        type: "object",
        required: ["date", "pairNumber", "auditoryId"],
        additionalProperties: false,
        properties: {
          date: { type: "string", pattern: "^\\d{4}-\\d{2}-\\d{2}$", example: "2026-12-15" },
          pairNumber: { type: "integer", minimum: 1, maximum: 4, example: 2 },
          auditoryId: { type: "string", example: "675a1c2e9f1b2c3d4e5f6a7d" },
          notes: { type: "string", maxLength: 300, example: "Лабораторна робота" },
          targetUserId: {
            type: "string",
            description: "Опціонально (лише для admin): ID підтвердженого користувача, на якого створюється бронювання. Для teacher повертає 403.",
            example: "675a1c2e9f1b2c3d4e5f6a7b",
          },
        },
      },
      RecordReplaceInput: {
        type: "object",
        required: ["date", "pairNumber", "auditoryId", "notes"],
        additionalProperties: false,
        properties: {
          date: { type: "string", pattern: "^\\d{4}-\\d{2}-\\d{2}$", example: "2026-12-16" },
          pairNumber: { type: "integer", minimum: 1, maximum: 4, example: 3 },
          auditoryId: { type: "string", example: "675a1c2e9f1b2c3d4e5f6a7d" },
          notes: { type: "string", maxLength: 300, example: "Перенесено на середу" },
          targetUserId: { type: "string", description: "Опціонально (лише для admin): перепризначити власника запису" },
        },
      },
      RecordPatchInput: {
        type: "object",
        additionalProperties: false,
        properties: {
          date: { type: "string", pattern: "^\\d{4}-\\d{2}-\\d{2}$" },
          pairNumber: { type: "integer", minimum: 1, maximum: 4 },
          auditoryId: { type: "string" },
          notes: { type: "string", maxLength: 300 },
          targetUserId: { type: "string", description: "Опціонально (лише для admin): перепризначити власника запису" },
        },
      },
      ScheduleSlot: {
        type: "object",
        properties: {
          id: { type: "string" },
          date: { type: "string", example: "2026-12-15" },
          pairNumber: { type: "integer", example: 2 },
          auditoryId: { type: "string" },
          roomNumber: { type: "string", example: "82" },
          userName: { type: "string", example: "Іваненко Олександр" },
          isMine: { type: "boolean", example: true },
        },
      },
    },
    responses: {
      BadRequest: {
        description: "Некоректні вхідні дані або невалідний JSON (400)",
        content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } },
      },
      Unauthorized: {
        description: "Відсутній, недійсний або прострочений JWT токен (401)",
        content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } },
      },
      Forbidden: {
        description: "Недостатньо прав або спроба доступу до чужих даних (403)",
        content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } },
      },
      NotFound: {
        description: "Ресурс не знайдено (404)",
        content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } },
      },
      Conflict: {
        description: "Конфлікт унікальності / дублікат запису (409)",
        content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } },
      },
      PayloadTooLarge: {
        description: "Перевищено ліміт розміру тіла запиту (413)",
        content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } },
      },
    },
  },
  paths: {
    "/health": {
      get: {
        tags: ["System"],
        summary: "Перевірка стану сервера та MongoDB",
        responses: {
          200: {
            description: "Сервер і база даних працюють",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: { data: { $ref: "#/components/schemas/HealthData" } },
                },
              },
            },
          },
          503: { description: "База даних недоступна" },
        },
      },
    },

    "/api/auth/register": {
      post: {
        tags: ["Auth"],
        summary: "Реєстрація нового користувача (створює роль pending до схвалення адміном)",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/RegisterInput" },
            },
          },
        },
        responses: {
          201: {
            description: "Користувача створено, повертається JWT та профіль",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: { data: { $ref: "#/components/schemas/AuthResult" } },
                },
              },
            },
          },
          400: { $ref: "#/components/responses/BadRequest" },
          403: { $ref: "#/components/responses/Forbidden" },
          409: { $ref: "#/components/responses/Conflict" },
          413: { $ref: "#/components/responses/PayloadTooLarge" },
        },
      },
    },

    "/api/auth/login": {
      post: {
        tags: ["Auth"],
        summary: "Вхід за email та паролем",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/LoginInput" },
            },
          },
        },
        responses: {
          200: {
            description: "Успішний вхід",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: { data: { $ref: "#/components/schemas/AuthResult" } },
                },
              },
            },
          },
          400: { $ref: "#/components/responses/BadRequest" },
          401: { $ref: "#/components/responses/Unauthorized" },
          413: { $ref: "#/components/responses/PayloadTooLarge" },
        },
      },
    },

    "/api/auth/me": {
      get: {
        tags: ["Auth"],
        summary: "Отримати профіль поточного користувача",
        security: [{ bearerAuth: [] }],
        responses: {
          200: {
            description: "Профіль користувача",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: { data: { $ref: "#/components/schemas/User" } },
                },
              },
            },
          },
          401: { $ref: "#/components/responses/Unauthorized" },
        },
      },
      patch: {
        tags: ["Auth"],
        summary: "Оновити власне ПІБ",
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["fullName"],
                additionalProperties: false,
                properties: {
                  fullName: { type: "string", minLength: 2, maxLength: 120, example: "Петренко Юлія" },
                },
              },
            },
          },
        },
        responses: {
          200: {
            description: "Профіль оновлено",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: { data: { $ref: "#/components/schemas/User" } },
                },
              },
            },
          },
          400: { $ref: "#/components/responses/BadRequest" },
          401: { $ref: "#/components/responses/Unauthorized" },
        },
      },
    },

    "/api/users": {
      get: {
        tags: ["Users"],
        summary: "Список користувачів (тільки admin)",
        security: [{ bearerAuth: [] }],
        parameters: [
          { $ref: "#/components/parameters/PageParam" },
          { $ref: "#/components/parameters/LimitParam" },
          {
            name: "sort",
            in: "query",
            schema: { type: "string", default: "-createdAt", example: "fullName" },
            description: "Дозволені поля: fullName, email, role, createdAt (з опціональним '-')",
          },
          { name: "role", in: "query", schema: { type: "string", enum: ["pending", "teacher", "admin"] } },
          { name: "search", in: "query", schema: { type: "string" } },
        ],
        responses: {
          200: {
            description: "Пагінований список користувачів",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    data: { type: "array", items: { $ref: "#/components/schemas/User" } },
                    meta: { $ref: "#/components/schemas/PaginationMeta" },
                  },
                },
              },
            },
          },
          400: { $ref: "#/components/responses/BadRequest" },
          401: { $ref: "#/components/responses/Unauthorized" },
          403: { $ref: "#/components/responses/Forbidden" },
        },
      },
    },

    "/api/users/{id}": {
      get: {
        tags: ["Users"],
        summary: "Отримати користувача за ID (тільки admin)",
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: "#/components/parameters/IdParam" }],
        responses: {
          200: {
            description: "Дані користувача",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: { data: { $ref: "#/components/schemas/User" } },
                },
              },
            },
          },
          400: { $ref: "#/components/responses/BadRequest" },
          401: { $ref: "#/components/responses/Unauthorized" },
          403: { $ref: "#/components/responses/Forbidden" },
          404: { $ref: "#/components/responses/NotFound" },
        },
      },
      patch: {
        tags: ["Users"],
        summary: "Оновити роль або ПІБ користувача (тільки admin)",
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: "#/components/parameters/IdParam" }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/UserPatchInput" },
            },
          },
        },
        responses: {
          200: {
            description: "Користувача оновлено",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: { data: { $ref: "#/components/schemas/User" } },
                },
              },
            },
          },
          400: { $ref: "#/components/responses/BadRequest" },
          401: { $ref: "#/components/responses/Unauthorized" },
          403: { $ref: "#/components/responses/Forbidden" },
          404: { $ref: "#/components/responses/NotFound" },
        },
      },
      delete: {
        tags: ["Users"],
        summary: "Видалити користувача та його бронювання (тільки admin)",
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: "#/components/parameters/IdParam" }],
        responses: {
          204: { description: "Користувача видалено" },
          400: { $ref: "#/components/responses/BadRequest" },
          401: { $ref: "#/components/responses/Unauthorized" },
          403: { $ref: "#/components/responses/Forbidden" },
          404: { $ref: "#/components/responses/NotFound" },
        },
      },
    },

    "/api/software": {
      get: {
        tags: ["Software"],
        summary: "Список програмного забезпечення (пагінація, фільтри, сортування)",
        security: [{ bearerAuth: [] }],
        parameters: [
          { $ref: "#/components/parameters/PageParam" },
          { $ref: "#/components/parameters/LimitParam" },
          {
            name: "sort",
            in: "query",
            schema: { type: "string", default: "name" },
            description: "Дозволені поля: name, version, category, createdAt",
          },
          { name: "category", in: "query", schema: { type: "string" } },
          { name: "search", in: "query", schema: { type: "string" } },
        ],
        responses: {
          200: {
            description: "Список ПЗ",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    data: { type: "array", items: { $ref: "#/components/schemas/Software" } },
                    meta: { $ref: "#/components/schemas/PaginationMeta" },
                  },
                },
              },
            },
          },
          400: { $ref: "#/components/responses/BadRequest" },
          401: { $ref: "#/components/responses/Unauthorized" },
        },
      },
      post: {
        tags: ["Software"],
        summary: "Додати нове ПЗ (тільки admin)",
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/SoftwareCreateInput" },
            },
          },
        },
        responses: {
          201: {
            description: "ПЗ створено",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: { data: { $ref: "#/components/schemas/Software" } },
                },
              },
            },
          },
          400: { $ref: "#/components/responses/BadRequest" },
          401: { $ref: "#/components/responses/Unauthorized" },
          403: { $ref: "#/components/responses/Forbidden" },
          409: { $ref: "#/components/responses/Conflict" },
          413: { $ref: "#/components/responses/PayloadTooLarge" },
        },
      },
    },

    "/api/software/{id}": {
      get: {
        tags: ["Software"],
        summary: "Отримати ПЗ за ID",
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: "#/components/parameters/IdParam" }],
        responses: {
          200: {
            description: "Дані ПЗ",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: { data: { $ref: "#/components/schemas/Software" } },
                },
              },
            },
          },
          400: { $ref: "#/components/responses/BadRequest" },
          401: { $ref: "#/components/responses/Unauthorized" },
          404: { $ref: "#/components/responses/NotFound" },
        },
      },
      put: {
        tags: ["Software"],
        summary: "Повна заміна ПЗ (тільки admin)",
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: "#/components/parameters/IdParam" }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/SoftwareReplaceInput" },
            },
          },
        },
        responses: {
          200: {
            description: "ПЗ замінено",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: { data: { $ref: "#/components/schemas/Software" } },
                },
              },
            },
          },
          400: { $ref: "#/components/responses/BadRequest" },
          401: { $ref: "#/components/responses/Unauthorized" },
          403: { $ref: "#/components/responses/Forbidden" },
          404: { $ref: "#/components/responses/NotFound" },
          409: { $ref: "#/components/responses/Conflict" },
        },
      },
      patch: {
        tags: ["Software"],
        summary: "Часткове оновлення ПЗ (тільки admin)",
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: "#/components/parameters/IdParam" }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/SoftwarePatchInput" },
            },
          },
        },
        responses: {
          200: {
            description: "ПЗ оновлено",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: { data: { $ref: "#/components/schemas/Software" } },
                },
              },
            },
          },
          400: { $ref: "#/components/responses/BadRequest" },
          401: { $ref: "#/components/responses/Unauthorized" },
          403: { $ref: "#/components/responses/Forbidden" },
          404: { $ref: "#/components/responses/NotFound" },
          409: { $ref: "#/components/responses/Conflict" },
        },
      },
      delete: {
        tags: ["Software"],
        summary: "Видалити ПЗ та прибрати його з усіх аудиторій (тільки admin)",
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: "#/components/parameters/IdParam" }],
        responses: {
          204: { description: "ПЗ видалено" },
          400: { $ref: "#/components/responses/BadRequest" },
          401: { $ref: "#/components/responses/Unauthorized" },
          403: { $ref: "#/components/responses/Forbidden" },
          404: { $ref: "#/components/responses/NotFound" },
        },
      },
    },

    "/api/auditories": {
      get: {
        tags: ["Auditories"],
        summary: "Список аудиторій (пагінація, фільтри, сортування)",
        security: [{ bearerAuth: [] }],
        parameters: [
          { $ref: "#/components/parameters/PageParam" },
          { $ref: "#/components/parameters/LimitParam" },
          {
            name: "sort",
            in: "query",
            schema: { type: "string", default: "roomNumber" },
            description: "Дозволені поля: roomNumber, name, capacity, createdAt",
          },
          { name: "roomNumber", in: "query", schema: { type: "string" } },
          { name: "softwareId", in: "query", schema: { type: "string" } },
          { name: "search", in: "query", schema: { type: "string" } },
        ],
        responses: {
          200: {
            description: "Список аудиторій",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    data: { type: "array", items: { $ref: "#/components/schemas/Auditory" } },
                    meta: { $ref: "#/components/schemas/PaginationMeta" },
                  },
                },
              },
            },
          },
          400: { $ref: "#/components/responses/BadRequest" },
          401: { $ref: "#/components/responses/Unauthorized" },
        },
      },
      post: {
        tags: ["Auditories"],
        summary: "Створити аудиторію (тільки admin)",
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/AuditoryCreateInput" },
            },
          },
        },
        responses: {
          201: {
            description: "Аудиторію створено",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: { data: { $ref: "#/components/schemas/Auditory" } },
                },
              },
            },
          },
          400: { $ref: "#/components/responses/BadRequest" },
          401: { $ref: "#/components/responses/Unauthorized" },
          403: { $ref: "#/components/responses/Forbidden" },
          409: { $ref: "#/components/responses/Conflict" },
          413: { $ref: "#/components/responses/PayloadTooLarge" },
        },
      },
    },

    "/api/auditories/{id}": {
      get: {
        tags: ["Auditories"],
        summary: "Отримати аудиторію за ID",
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: "#/components/parameters/IdParam" }],
        responses: {
          200: {
            description: "Дані аудиторії",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: { data: { $ref: "#/components/schemas/Auditory" } },
                },
              },
            },
          },
          400: { $ref: "#/components/responses/BadRequest" },
          401: { $ref: "#/components/responses/Unauthorized" },
          404: { $ref: "#/components/responses/NotFound" },
        },
      },
      put: {
        tags: ["Auditories"],
        summary: "Повна заміна аудиторії (тільки admin)",
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: "#/components/parameters/IdParam" }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/AuditoryReplaceInput" },
            },
          },
        },
        responses: {
          200: {
            description: "Аудиторію замінено",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: { data: { $ref: "#/components/schemas/Auditory" } },
                },
              },
            },
          },
          400: { $ref: "#/components/responses/BadRequest" },
          401: { $ref: "#/components/responses/Unauthorized" },
          403: { $ref: "#/components/responses/Forbidden" },
          404: { $ref: "#/components/responses/NotFound" },
          409: { $ref: "#/components/responses/Conflict" },
        },
      },
      patch: {
        tags: ["Auditories"],
        summary: "Часткове оновлення аудиторії (тільки admin)",
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: "#/components/parameters/IdParam" }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/AuditoryPatchInput" },
            },
          },
        },
        responses: {
          200: {
            description: "Аудиторію оновлено",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: { data: { $ref: "#/components/schemas/Auditory" } },
                },
              },
            },
          },
          400: { $ref: "#/components/responses/BadRequest" },
          401: { $ref: "#/components/responses/Unauthorized" },
          403: { $ref: "#/components/responses/Forbidden" },
          404: { $ref: "#/components/responses/NotFound" },
          409: { $ref: "#/components/responses/Conflict" },
        },
      },
      delete: {
        tags: ["Auditories"],
        summary: "Видалити аудиторію та її бронювання (тільки admin)",
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: "#/components/parameters/IdParam" }],
        responses: {
          204: { description: "Аудиторію видалено" },
          400: { $ref: "#/components/responses/BadRequest" },
          401: { $ref: "#/components/responses/Unauthorized" },
          403: { $ref: "#/components/responses/Forbidden" },
          404: { $ref: "#/components/responses/NotFound" },
        },
      },
    },

    "/api/records/schedule": {
      get: {
        tags: ["Records"],
        summary: "Отримати зайняті слоти для календаря",
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: "from", in: "query", schema: { type: "string", example: "2026-12-01" } },
          { name: "to", in: "query", schema: { type: "string", example: "2026-12-31" } },
          { name: "auditoryId", in: "query", schema: { type: "string" } },
        ],
        responses: {
          200: {
            description: "Список зайнятих слотів",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    data: { type: "array", items: { $ref: "#/components/schemas/ScheduleSlot" } },
                  },
                },
              },
            },
          },
          400: { $ref: "#/components/responses/BadRequest" },
          401: { $ref: "#/components/responses/Unauthorized" },
        },
      },
    },

    "/api/records": {
      get: {
        tags: ["Records"],
        summary: "Список бронювань (teacher бачить лише свої, admin — усі)",
        security: [{ bearerAuth: [] }],
        parameters: [
          { $ref: "#/components/parameters/PageParam" },
          { $ref: "#/components/parameters/LimitParam" },
          {
            name: "sort",
            in: "query",
            schema: { type: "string", default: "-date" },
            description: "Дозволені поля: date, pairNumber, createdAt",
          },
          { name: "date", in: "query", schema: { type: "string", example: "2026-12-15" } },
          { name: "from", in: "query", schema: { type: "string" } },
          { name: "to", in: "query", schema: { type: "string" } },
          { name: "auditoryId", in: "query", schema: { type: "string" } },
          { name: "pairNumber", in: "query", schema: { type: "integer", minimum: 1, maximum: 4 } },
          { name: "userId", in: "query", schema: { type: "string" }, description: "Фільтр за користувачем (лише для admin)" },
        ],
        responses: {
          200: {
            description: "Пагінований список бронювань",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    data: { type: "array", items: { $ref: "#/components/schemas/Record" } },
                    meta: { $ref: "#/components/schemas/PaginationMeta" },
                  },
                },
              },
            },
          },
          400: { $ref: "#/components/responses/BadRequest" },
          401: { $ref: "#/components/responses/Unauthorized" },
        },
      },
      post: {
        tags: ["Records"],
        summary: "Створити бронювання (teacher — лише за себе з JWT; admin — за себе або за targetUserId)",
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/RecordCreateInput" },
            },
          },
        },
        responses: {
          201: {
            description: "Бронювання створено",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: { data: { $ref: "#/components/schemas/Record" } },
                },
              },
            },
          },
          400: { $ref: "#/components/responses/BadRequest" },
          401: { $ref: "#/components/responses/Unauthorized" },
          403: { $ref: "#/components/responses/Forbidden" },
          404: { $ref: "#/components/responses/NotFound" },
          409: { $ref: "#/components/responses/Conflict" },
          413: { $ref: "#/components/responses/PayloadTooLarge" },
        },
      },
    },

    "/api/records/{id}": {
      get: {
        tags: ["Records"],
        summary: "Отримати бронювання за ID (власник або admin)",
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: "#/components/parameters/IdParam" }],
        responses: {
          200: {
            description: "Деталі бронювання",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: { data: { $ref: "#/components/schemas/Record" } },
                },
              },
            },
          },
          400: { $ref: "#/components/responses/BadRequest" },
          401: { $ref: "#/components/responses/Unauthorized" },
          403: { $ref: "#/components/responses/Forbidden" },
          404: { $ref: "#/components/responses/NotFound" },
        },
      },
      put: {
        tags: ["Records"],
        summary: "Повна заміна бронювання (власник або admin)",
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: "#/components/parameters/IdParam" }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/RecordReplaceInput" },
            },
          },
        },
        responses: {
          200: {
            description: "Бронювання замінено",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: { data: { $ref: "#/components/schemas/Record" } },
                },
              },
            },
          },
          400: { $ref: "#/components/responses/BadRequest" },
          401: { $ref: "#/components/responses/Unauthorized" },
          403: { $ref: "#/components/responses/Forbidden" },
          404: { $ref: "#/components/responses/NotFound" },
          409: { $ref: "#/components/responses/Conflict" },
        },
      },
      patch: {
        tags: ["Records"],
        summary: "Часткове оновлення бронювання (власник або admin)",
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: "#/components/parameters/IdParam" }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/RecordPatchInput" },
            },
          },
        },
        responses: {
          200: {
            description: "Бронювання оновлено",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: { data: { $ref: "#/components/schemas/Record" } },
                },
              },
            },
          },
          400: { $ref: "#/components/responses/BadRequest" },
          401: { $ref: "#/components/responses/Unauthorized" },
          403: { $ref: "#/components/responses/Forbidden" },
          404: { $ref: "#/components/responses/NotFound" },
          409: { $ref: "#/components/responses/Conflict" },
        },
      },
      delete: {
        tags: ["Records"],
        summary: "Видалити бронювання (власник або admin)",
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: "#/components/parameters/IdParam" }],
        responses: {
          204: { description: "Бронювання видалено" },
          400: { $ref: "#/components/responses/BadRequest" },
          401: { $ref: "#/components/responses/Unauthorized" },
          403: { $ref: "#/components/responses/Forbidden" },
          404: { $ref: "#/components/responses/NotFound" },
        },
      },
    },
  },
};

module.exports = openApiSpec;
