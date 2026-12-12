const AppError = require("../errors/AppError");
const auditoryRepository = require("../repositories/auditory.repository");
const softwareRepository = require("../repositories/software.repository");
const recordRepository = require("../repositories/record.repository");
const {
  parseSort,
  buildMeta,
  escapeRegex,
} = require("../validators/common.validator");

async function ensureSoftwareIdsExist(softwareIds) {
  if (!Array.isArray(softwareIds) || softwareIds.length === 0) {
    return [];
  }
  const uniqueIds = Array.from(new Set(softwareIds));
  const found = await softwareRepository.findByIds(uniqueIds);
  if (found.length !== uniqueIds.length) {
    const foundSet = new Set(found.map((s) => String(s._id)));
    const missing = uniqueIds.filter((id) => !foundSet.has(id));
    throw new AppError(
      400,
      "Вказано неіснуючі ідентифікатори ПЗ",
      missing.map((id) => ({
        field: "body.softwareIds",
        message: `ПЗ з id ${id} не знайдено`,
      }))
    );
  }
  return uniqueIds;
}

function serializeAuditory(doc) {
  const obj = doc.toJSON();
  const populated = Array.isArray(obj.softwareIds) ? obj.softwareIds : [];
  const software = populated
    .filter((item) => item && typeof item === "object" && item.name)
    .map((item) => ({
      id: item.id || String(item._id),
      name: item.name,
      version: item.version,
      category: item.category,
    }));

  const softwareIds = populated.map((item) =>
    item && typeof item === "object" ? item.id || String(item._id) : String(item)
  );

  return {
    ...obj,
    softwareIds,
    software,
  };
}

async function listAuditories(query) {
  const { page, limit, sort, roomNumber, softwareId, search } = query;
  const filter = {};

  if (roomNumber) {
    filter.roomNumber = roomNumber;
  }
  if (softwareId) {
    filter.softwareIds = softwareId;
  }
  if (search) {
    const regex = new RegExp(escapeRegex(search), "i");
    filter.$or = [
      { roomNumber: regex },
      { name: regex },
      { specialization: regex },
      { responsiblePerson: regex },
    ];
  }

  const skip = (page - 1) * limit;
  const { items, total } = await auditoryRepository.findPaginated({
    filter,
    sort: parseSort(sort),
    skip,
    limit,
  });

  return {
    data: items.map(serializeAuditory),
    meta: buildMeta({ page, limit, total }),
  };
}

async function getAuditoryById(id) {
  const auditory = await auditoryRepository.findById(id);
  if (!auditory) {
    throw new AppError(404, "Аудиторію не знайдено");
  }
  return serializeAuditory(auditory);
}

async function createAuditory(body) {
  const softwareIds = await ensureSoftwareIdsExist(body.softwareIds);
  try {
    const created = await auditoryRepository.create({
      ...body,
      softwareIds,
    });
    return serializeAuditory(created);
  } catch (err) {
    if (err.code === 11000) {
      throw new AppError(409, "Аудиторія з таким номером уже існує", [
        { field: "body.roomNumber", message: "Номер аудиторії вже зайнятий" },
      ]);
    }
    throw err;
  }
}

async function replaceAuditory(id, body) {
  const softwareIds = await ensureSoftwareIdsExist(body.softwareIds);
  try {
    const updated = await auditoryRepository.updateById(id, {
      ...body,
      softwareIds,
    });
    if (!updated) {
      throw new AppError(404, "Аудиторію не знайдено");
    }
    return serializeAuditory(updated);
  } catch (err) {
    if (err.code === 11000) {
      throw new AppError(409, "Аудиторія з таким номером уже існує", [
        { field: "body.roomNumber", message: "Номер аудиторії вже зайнятий" },
      ]);
    }
    throw err;
  }
}

async function updateAuditory(id, body) {
  const patch = { ...body };
  if (patch.softwareIds !== undefined) {
    patch.softwareIds = await ensureSoftwareIdsExist(patch.softwareIds);
  }
  try {
    const updated = await auditoryRepository.updateById(id, patch);
    if (!updated) {
      throw new AppError(404, "Аудиторію не знайдено");
    }
    return serializeAuditory(updated);
  } catch (err) {
    if (err.code === 11000) {
      throw new AppError(409, "Аудиторія з таким номером уже існує", [
        { field: "body.roomNumber", message: "Номер аудиторії вже зайнятий" },
      ]);
    }
    throw err;
  }
}

async function deleteAuditory(id) {
  const deleted = await auditoryRepository.deleteById(id);
  if (!deleted) {
    throw new AppError(404, "Аудиторію не знайдено");
  }
  await recordRepository.deleteByAuditoryId(id);
}

module.exports = {
  listAuditories,
  getAuditoryById,
  createAuditory,
  replaceAuditory,
  updateAuditory,
  deleteAuditory,
};
