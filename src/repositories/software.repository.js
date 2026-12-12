const Software = require("../models/Software");

async function findById(id) {
  return Software.findById(id);
}

async function findByIds(ids) {
  return Software.find({ _id: { $in: ids } });
}

async function findPaginated({ filter, sort, skip, limit }) {
  const [items, total] = await Promise.all([
    Software.find(filter).sort(sort).skip(skip).limit(limit),
    Software.countDocuments(filter),
  ]);
  return { items, total };
}

async function create(data) {
  return Software.create(data);
}

async function replaceById(id, data) {
  return Software.findByIdAndUpdate(id, data, {
    new: true,
    runValidators: true,
    overwrite: false,
  });
}

async function updateById(id, data) {
  return Software.findByIdAndUpdate(id, data, {
    new: true,
    runValidators: true,
  });
}

async function deleteById(id) {
  return Software.findByIdAndDelete(id);
}

module.exports = {
  findById,
  findByIds,
  findPaginated,
  create,
  replaceById,
  updateById,
  deleteById,
};
