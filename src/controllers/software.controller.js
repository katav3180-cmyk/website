const softwareService = require("../services/software.service");
const asyncHandler = require("../utils/asyncHandler");
const {
  sendData,
  sendPaginated,
  sendNoContent,
} = require("../utils/response");

const listSoftware = asyncHandler(async (req, res) => {
  const { data, meta } = await softwareService.listSoftware(req.query);
  return sendPaginated(res, data, meta);
});

const getSoftwareById = asyncHandler(async (req, res) => {
  const item = await softwareService.getSoftwareById(req.params.id);
  return sendData(res, item, 200);
});

const createSoftware = asyncHandler(async (req, res) => {
  const item = await softwareService.createSoftware(req.body, req.user);
  return sendData(res, item, 201);
});

const replaceSoftware = asyncHandler(async (req, res) => {
  const item = await softwareService.replaceSoftware(req.params.id, req.body);
  return sendData(res, item, 200);
});

const updateSoftware = asyncHandler(async (req, res) => {
  const item = await softwareService.updateSoftware(req.params.id, req.body);
  return sendData(res, item, 200);
});

const deleteSoftware = asyncHandler(async (req, res) => {
  await softwareService.deleteSoftware(req.params.id);
  return sendNoContent(res);
});

module.exports = {
  listSoftware,
  getSoftwareById,
  createSoftware,
  replaceSoftware,
  updateSoftware,
  deleteSoftware,
};
