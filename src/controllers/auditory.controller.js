const auditoryService = require("../services/auditory.service");
const asyncHandler = require("../utils/asyncHandler");
const {
  sendData,
  sendPaginated,
  sendNoContent,
} = require("../utils/response");

const listAuditories = asyncHandler(async (req, res) => {
  const { data, meta } = await auditoryService.listAuditories(req.query);
  return sendPaginated(res, data, meta);
});

const getAuditoryById = asyncHandler(async (req, res) => {
  const item = await auditoryService.getAuditoryById(req.params.id);
  return sendData(res, item, 200);
});

const createAuditory = asyncHandler(async (req, res) => {
  const item = await auditoryService.createAuditory(req.body);
  return sendData(res, item, 201);
});

const replaceAuditory = asyncHandler(async (req, res) => {
  const item = await auditoryService.replaceAuditory(req.params.id, req.body);
  return sendData(res, item, 200);
});

const updateAuditory = asyncHandler(async (req, res) => {
  const item = await auditoryService.updateAuditory(req.params.id, req.body);
  return sendData(res, item, 200);
});

const deleteAuditory = asyncHandler(async (req, res) => {
  await auditoryService.deleteAuditory(req.params.id);
  return sendNoContent(res);
});

module.exports = {
  listAuditories,
  getAuditoryById,
  createAuditory,
  replaceAuditory,
  updateAuditory,
  deleteAuditory,
};
