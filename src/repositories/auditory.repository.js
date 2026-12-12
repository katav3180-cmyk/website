const Auditory = require("../models/Auditory");

async function findById(id) {
  return Auditory.findById(id).populate("softwareIds", "name version category");
}

async function findRawById(id) {
  return Auditory.findById(id);
}

async function findPaginated({ filter, sort, skip, limit }) {
  const [items, total] = await Promise.all([
    Auditory.find(filter)
      .populate("softwareIds", "name version category")
      .sort(sort)
      .skip(skip)
      .limit(limit),
    Auditory.countDocuments(filter),
  ]);
  return { items, total };
}

async function create(data) {
  const created = await Auditory.create(data);
  return findById(created._id);
}

async function updateById(id, data) {
  return Auditory.findByIdAndUpdate(id, data, {
    new: true,
    runValidators: true,
  }).populate("softwareIds", "name version category");
}

async function removeSoftwareFromAll(softwareId) {
  return Auditory.updateMany(
    { softwareIds: softwareId },
    { $pull: { softwareIds: softwareId } }
  );
}

async function deleteById(id) {
  return Auditory.findByIdAndDelete(id);
}

module.exports = {
  findById,
  findRawById,
  findPaginated,
  create,
  updateById,
  removeSoftwareFromAll,
  deleteById,
};
