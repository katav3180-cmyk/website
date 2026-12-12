const User = require("../models/User");

async function findById(id) {
  return User.findById(id);
}

async function findByEmail(email, { includePassword = false } = {}) {
  const query = User.findOne({ email: String(email).toLowerCase().trim() });
  if (includePassword) {
    query.select("+passwordHash");
  }
  return query;
}

async function findPaginated({ filter, sort, skip, limit }) {
  const [items, total] = await Promise.all([
    User.find(filter).sort(sort).skip(skip).limit(limit),
    User.countDocuments(filter),
  ]);
  return { items, total };
}

async function create(data) {
  return User.create(data);
}

async function updateById(id, data) {
  return User.findByIdAndUpdate(id, data, {
    new: true,
    runValidators: true,
  });
}

async function deleteById(id) {
  return User.findByIdAndDelete(id);
}

module.exports = {
  findById,
  findByEmail,
  findPaginated,
  create,
  updateById,
  deleteById,
};
