const Record = require("../models/Record");

async function findById(id) {
  return Record.findById(id)
    .populate("auditoryId", "roomNumber name")
    .populate("userId", "fullName email role");
}

async function findRawById(id) {
  return Record.findById(id);
}

async function findPaginated({ filter, sort, skip, limit }) {
  const [items, total] = await Promise.all([
    Record.find(filter)
      .populate("auditoryId", "roomNumber name")
      .populate("userId", "fullName email role")
      .sort(sort)
      .skip(skip)
      .limit(limit),
    Record.countDocuments(filter),
  ]);
  return { items, total };
}

async function findSchedule(filter) {
  return Record.find(filter)
    .populate("auditoryId", "roomNumber name")
    .populate("userId", "fullName")
    .sort({ date: 1, pairNumber: 1 });
}

async function create(data) {
  const created = await Record.create(data);
  return findById(created._id);
}

async function updateById(id, data) {
  return Record.findByIdAndUpdate(id, data, {
    new: true,
    runValidators: true,
  })
    .populate("auditoryId", "roomNumber name")
    .populate("userId", "fullName email role");
}

async function deleteById(id) {
  return Record.findByIdAndDelete(id);
}

async function deleteByAuditoryId(auditoryId) {
  return Record.deleteMany({ auditoryId });
}

async function deleteByUserId(userId) {
  return Record.deleteMany({ userId });
}

module.exports = {
  findById,
  findRawById,
  findPaginated,
  findSchedule,
  create,
  updateById,
  deleteById,
  deleteByAuditoryId,
  deleteByUserId,
};
