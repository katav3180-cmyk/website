const recordService = require("../services/record.service");
const asyncHandler = require("../utils/asyncHandler");
const {
  sendData,
  sendPaginated,
  sendNoContent,
} = require("../utils/response");

const listRecords = asyncHandler(async (req, res) => {
  const { data, meta } = await recordService.listRecords(req.query, req.user);
  return sendPaginated(res, data, meta);
});

const getSchedule = asyncHandler(async (req, res) => {
  const slots = await recordService.getSchedule(req.query, req.user);
  return sendData(res, slots, 200);
});

const getRecordById = asyncHandler(async (req, res) => {
  const item = await recordService.getRecordById(req.params.id, req.user);
  return sendData(res, item, 200);
});

const createRecord = asyncHandler(async (req, res) => {
  const item = await recordService.createRecord(req.body, req.user);
  return sendData(res, item, 201);
});

const replaceRecord = asyncHandler(async (req, res) => {
  const item = await recordService.replaceRecord(
    req.params.id,
    req.body,
    req.user
  );
  return sendData(res, item, 200);
});

const updateRecord = asyncHandler(async (req, res) => {
  const item = await recordService.updateRecord(
    req.params.id,
    req.body,
    req.user
  );
  return sendData(res, item, 200);
});

const deleteRecord = asyncHandler(async (req, res) => {
  await recordService.deleteRecord(req.params.id, req.user);
  return sendNoContent(res);
});

module.exports = {
  listRecords,
  getSchedule,
  getRecordById,
  createRecord,
  replaceRecord,
  updateRecord,
  deleteRecord,
};
