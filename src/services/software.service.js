const AppError = require("../errors/AppError");
const softwareRepository = require("../repositories/software.repository");
const auditoryRepository = require("../repositories/auditory.repository");
const {
  parseSort,
  buildMeta,
  escapeRegex,
} = require("../validators/common.validator");

async function listSoftware(query) {
  const { page, limit, sort, category, search } = query;
  const filter = {};

  if (category) {
    filter.category = new RegExp(`^${escapeRegex(category)}$`, "i");
  }
  if (search) {
    const regex = new RegExp(escapeRegex(search), "i");
    filter.$or = [
      { name: regex },
      { version: regex },
      { category: regex },
      { description: regex },
    ];
  }

  const skip = (page - 1) * limit;
  const { items, total } = await softwareRepository.findPaginated({
    filter,
    sort: parseSort(sort),
    skip,
    limit,
  });

  return {
    data: items.map((s) => s.toJSON()),
    meta: buildMeta({ page, limit, total }),
  };
}

async function getSoftwareById(id) {
  const software = await softwareRepository.findById(id);
  if (!software) {
    throw new AppError(404, "Програмне забезпечення не знайдено");
  }
  return software.toJSON();
}

async function createSoftware(body, actor) {
  try {
    const created = await softwareRepository.create({
      ...body,
      createdBy: actor.id,
    });
    return created.toJSON();
  } catch (err) {
    if (err.code === 11000) {
      throw new AppError(
        409,
        "ПЗ із такою назвою та версією вже існує",
        [{ field: "body.version", message: "Дублікат комбінації name + version" }]
      );
    }
    throw err;
  }
}

async function replaceSoftware(id, body) {
  try {
    const updated = await softwareRepository.replaceById(id, body);
    if (!updated) {
      throw new AppError(404, "Програмне забезпечення не знайдено");
    }
    return updated.toJSON();
  } catch (err) {
    if (err.code === 11000) {
      throw new AppError(409, "ПЗ із такою назвою та версією вже існує");
    }
    throw err;
  }
}

async function updateSoftware(id, body) {
  try {
    const updated = await softwareRepository.updateById(id, body);
    if (!updated) {
      throw new AppError(404, "Програмне забезпечення не знайдено");
    }
    return updated.toJSON();
  } catch (err) {
    if (err.code === 11000) {
      throw new AppError(409, "ПЗ із такою назвою та версією вже існує");
    }
    throw err;
  }
}

async function deleteSoftware(id) {
  const deleted = await softwareRepository.deleteById(id);
  if (!deleted) {
    throw new AppError(404, "Програмне забезпечення не знайдено");
  }
  await auditoryRepository.removeSoftwareFromAll(id);
}

module.exports = {
  listSoftware,
  getSoftwareById,
  createSoftware,
  replaceSoftware,
  updateSoftware,
  deleteSoftware,
};
