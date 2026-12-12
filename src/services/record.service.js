const AppError = require("../errors/AppError");
const recordRepository = require("../repositories/record.repository");
const auditoryRepository = require("../repositories/auditory.repository");
const userRepository = require("../repositories/user.repository");
const { parseSort, buildMeta } = require("../validators/common.validator");

function serializeRecord(doc) {
  const obj = doc.toJSON();
  const auditoryObj =
    obj.auditoryId && typeof obj.auditoryId === "object"
      ? obj.auditoryId
      : null;
  const userObj =
    obj.userId && typeof obj.userId === "object" ? obj.userId : null;

  return {
    id: obj.id,
    date: obj.date,
    pairNumber: obj.pairNumber,
    notes: obj.notes || "",
    auditoryId: auditoryObj ? auditoryObj.id || String(auditoryObj._id) : String(obj.auditoryId),
    auditory: auditoryObj
      ? {
          id: auditoryObj.id || String(auditoryObj._id),
          roomNumber: auditoryObj.roomNumber,
          name: auditoryObj.name,
        }
      : null,
    userId: userObj ? userObj.id || String(userObj._id) : String(obj.userId),
    user: userObj
      ? {
          id: userObj.id || String(userObj._id),
          fullName: userObj.fullName,
          email: userObj.email,
          role: userObj.role,
        }
      : null,
    createdAt: obj.createdAt,
    updatedAt: obj.updatedAt,
  };
}

function assertOwnership(rawRecord, actor) {
  const ownerId = String(rawRecord.userId);
  if (actor.role !== "admin" && ownerId !== actor.id) {
    throw new AppError(
      403,
      "Доступ заборонено: ви можете працювати лише зі своїми бронюваннями"
    );
  }
}

async function ensureAuditoryExists(auditoryId) {
  const aud = await auditoryRepository.findRawById(auditoryId);
  if (!aud) {
    throw new AppError(404, "Вказану аудиторію не знайдено", [
      { field: "body.auditoryId", message: "Аудиторії не існує" },
    ]);
  }
  return aud;
}

async function listRecords(query, actor) {
  const { page, limit, sort, date, from, to, auditoryId, pairNumber, userId } =
    query;
  const filter = {};

  // Звичайний користувач бачить ТІЛЬКИ свої записи
  if (actor.role !== "admin") {
    filter.userId = actor.id;
  } else if (userId) {
    filter.userId = userId;
  }

  if (date) {
    filter.date = date;
  } else if (from || to) {
    filter.date = {};
    if (from) filter.date.$gte = from;
    if (to) filter.date.$lte = to;
  }

  if (auditoryId) {
    filter.auditoryId = auditoryId;
  }
  if (pairNumber !== undefined) {
    filter.pairNumber = pairNumber;
  }

  const skip = (page - 1) * limit;
  const { items, total } = await recordRepository.findPaginated({
    filter,
    sort: parseSort(sort),
    skip,
    limit,
  });

  return {
    data: items.map(serializeRecord),
    meta: buildMeta({ page, limit, total }),
  };
}

async function getSchedule(query, actor) {
  const { from, to, auditoryId } = query;
  const filter = {};

  if (from || to) {
    filter.date = {};
    if (from) filter.date.$gte = from;
    if (to) filter.date.$lte = to;
  }
  if (auditoryId) {
    filter.auditoryId = auditoryId;
  }

  const items = await recordRepository.findSchedule(filter);
  return items.map((doc) => {
    const obj = doc.toJSON();
    const aud = obj.auditoryId;
    const usr = obj.userId;
    const ownerId = usr && typeof usr === "object" ? usr.id : String(usr);

    return {
      id: obj.id,
      date: obj.date,
      pairNumber: obj.pairNumber,
      auditoryId: aud && typeof aud === "object" ? aud.id : String(aud),
      roomNumber: aud && typeof aud === "object" ? aud.roomNumber : null,
      userName: usr && typeof usr === "object" ? usr.fullName : "Користувач",
      isMine: ownerId === actor.id,
    };
  });
}

async function getRecordById(id, actor) {
  const raw = await recordRepository.findRawById(id);
  if (!raw) {
    throw new AppError(404, "Запис бронювання не знайдено");
  }
  assertOwnership(raw, actor);

  const populated = await recordRepository.findById(id);
  return serializeRecord(populated);
}

async function resolveRecordOwnerId(targetUserId, actor) {
  // За замовчуванням власник ЗАВЖДИ береться з JWT-токена
  if (!targetUserId) {
    return actor.id;
  }

  if (actor.role !== "admin") {
    throw new AppError(
      403,
      "Лише адміністратор може бронювати аудиторію від імені іншого користувача"
    );
  }

  const targetUser = await userRepository.findById(targetUserId);
  if (!targetUser) {
    throw new AppError(404, "Вказаного користувача не знайдено", [
      { field: "body.targetUserId", message: "Користувача не існує" },
    ]);
  }
  if (targetUser.role === "pending") {
    throw new AppError(
      400,
      "Неможливо створити бронювання для непідтвердженого користувача (pending)",
      [{ field: "body.targetUserId", message: "Користувач ще не підтверджений" }]
    );
  }

  return String(targetUser._id);
}

async function createRecord(body, actor) {
  await ensureAuditoryExists(body.auditoryId);
  const ownerId = await resolveRecordOwnerId(body.targetUserId, actor);

  try {
    const created = await recordRepository.create({
      date: body.date,
      pairNumber: body.pairNumber,
      auditoryId: body.auditoryId,
      notes: body.notes || "",
      userId: ownerId,
    });
    return serializeRecord(created);
  } catch (err) {
    if (err.code === 11000) {
      throw new AppError(
        409,
        "Ця аудиторія на вказану дату та пару вже заброньована"
      );
    }
    throw err;
  }
}

async function replaceRecord(id, body, actor) {
  const raw = await recordRepository.findRawById(id);
  if (!raw) {
    throw new AppError(404, "Запис бронювання не знайдено");
  }
  assertOwnership(raw, actor);
  await ensureAuditoryExists(body.auditoryId);

  const updatePayload = {
    date: body.date,
    pairNumber: body.pairNumber,
    auditoryId: body.auditoryId,
    notes: body.notes,
  };
  if (body.targetUserId !== undefined) {
    updatePayload.userId = await resolveRecordOwnerId(body.targetUserId, actor);
  }

  try {
    const updated = await recordRepository.updateById(id, updatePayload);
    return serializeRecord(updated);
  } catch (err) {
    if (err.code === 11000) {
      throw new AppError(
        409,
        "Ця аудиторія на вказану дату та пару вже заброньована"
      );
    }
    throw err;
  }
}

async function updateRecord(id, body, actor) {
  const raw = await recordRepository.findRawById(id);
  if (!raw) {
    throw new AppError(404, "Запис бронювання не знайдено");
  }
  assertOwnership(raw, actor);

  const updatePayload = { ...body };
  delete updatePayload.targetUserId;

  if (body.auditoryId) {
    await ensureAuditoryExists(body.auditoryId);
  }
  if (body.targetUserId !== undefined) {
    updatePayload.userId = await resolveRecordOwnerId(body.targetUserId, actor);
  }

  try {
    const updated = await recordRepository.updateById(id, updatePayload);
    return serializeRecord(updated);
  } catch (err) {
    if (err.code === 11000) {
      throw new AppError(
        409,
        "Ця аудиторія на вказану дату та пару вже заброньована"
      );
    }
    throw err;
  }
}

async function deleteRecord(id, actor) {
  const raw = await recordRepository.findRawById(id);
  if (!raw) {
    throw new AppError(404, "Запис бронювання не знайдено");
  }
  assertOwnership(raw, actor);

  await recordRepository.deleteById(id);
}

module.exports = {
  listRecords,
  getSchedule,
  getRecordById,
  createRecord,
  replaceRecord,
  updateRecord,
  deleteRecord,
};
