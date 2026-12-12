const userService = require("../services/user.service");
const asyncHandler = require("../utils/asyncHandler");
const {
  sendData,
  sendPaginated,
  sendNoContent,
} = require("../utils/response");

const listUsers = asyncHandler(async (req, res) => {
  const { data, meta } = await userService.listUsers(req.query);
  return sendPaginated(res, data, meta);
});

const getUserById = asyncHandler(async (req, res) => {
  const user = await userService.getUserById(req.params.id);
  return sendData(res, user, 200);
});

const updateUser = asyncHandler(async (req, res) => {
  const user = await userService.updateUser(req.params.id, req.body, req.user);
  return sendData(res, user, 200);
});

const deleteUser = asyncHandler(async (req, res) => {
  await userService.deleteUser(req.params.id, req.user);
  return sendNoContent(res);
});

module.exports = {
  listUsers,
  getUserById,
  updateUser,
  deleteUser,
};
