const AppError = require("../errors/AppError");
const userRepository = require("../repositories/user.repository");
const recordRepository = require("../repositories/record.repository");
const {
  parseSort,
  buildMeta,
  escapeRegex,
} = require("../validators/common.validator");

async function listUsers(query) {
  const { page, limit, sort, role, search } = query;
  const filter = {};

  if (role) {
    filter.role = role;
  }
  if (search) {
    const regex = new RegExp(escapeRegex(search), "i");
    filter.$or = [{ fullName: regex }, { email: regex }];
  }

  const skip = (page - 1) * limit;
  const { items, total } = await userRepository.findPaginated({
    filter,
    sort: parseSort(sort),
    skip,
    limit,
  });

  return {
    data: items.map((u) => u.toJSON()),
    meta: buildMeta({ page, limit, total }),
  };
}

async function getUserById(id) {
  const user = await userRepository.findById(id);
  if (!user) {
    throw new AppError(404, "Користувача не знайдено");
  }
  return user.toJSON();
}

async function updateUser(id, data, actor) {
  if (id === actor.id && data.role && data.role !== actor.role) {
    throw new AppError(400, "Неможливо змінити власну роль адміністратора");
  }

  const updated = await userRepository.updateById(id, data);
  if (!updated) {
    throw new AppError(404, "Користувача не знайдено");
  }
  return updated.toJSON();
}

async function deleteUser(id, actor) {
  if (id === actor.id) {
    throw new AppError(400, "Неможливо видалити власний акаунт адміністратора");
  }

  const deleted = await userRepository.deleteById(id);
  if (!deleted) {
    throw new AppError(404, "Користувача не знайдено");
  }

  await recordRepository.deleteByUserId(id);
}

module.exports = {
  listUsers,
  getUserById,
  updateUser,
  deleteUser,
};
