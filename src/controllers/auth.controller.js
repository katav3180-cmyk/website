const authService = require("../services/auth.service");
const asyncHandler = require("../utils/asyncHandler");
const { sendData } = require("../utils/response");

const register = asyncHandler(async (req, res) => {
  const result = await authService.register(req.body);
  return sendData(res, result, 201);
});

const login = asyncHandler(async (req, res) => {
  const result = await authService.login(req.body);
  return sendData(res, result, 200);
});

const getMe = asyncHandler(async (req, res) => {
  const profile = await authService.getMe(req.user.id);
  return sendData(res, profile, 200);
});

const updateMe = asyncHandler(async (req, res) => {
  const profile = await authService.updateMe(req.user.id, req.body);
  return sendData(res, profile, 200);
});

module.exports = {
  register,
  login,
  getMe,
  updateMe,
};
