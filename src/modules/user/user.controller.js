const userService = require("./user.service");
const passwordResetService = require("./passwordReset.service");

exports.signup = async (req, res) => {
  try {
    const user = await userService.signup(req.body);

    res.status(201).json({
      success: true,
      data: user
    });
  } catch (err) {
    res.status(400).json({
      success: false,
      message: err.message
    });
  }
};

exports.login = async (req, res) => {
  try {
    const data = await userService.login(req.body);

    res.json({
      success: true,
      data
    });
  } catch (err) {
    res.status(401).json({
      success: false,
      message: err.message
    });
  }
};

exports.getProfile = async (req, res) => {
  try {
    const userId = req.user.id;
    const data = await userService.getProfile(userId);
    res.json({ success: true, data });
  } catch (err) {
    const status = err.message === "User not found" ? 404 : 500;
    res.status(status).json({ success: false, message: err.message });
  }
};

exports.updateProfile = async (req, res) => {
  try {
    const userId = req.user.id;
    const data = await userService.updateProfile(userId, req.body);
    res.json({ success: true, data });
  } catch (err) {
    const msg = err.message;
    if (
      msg === "Name is required" ||
      msg === "Invalid email address" ||
      msg === "Email already in use"
    ) {
      return res.status(400).json({ success: false, message: msg });
    }
    const status = msg === "User not found" ? 404 : 500;
    res.status(status).json({ success: false, message: msg });
  }
};

exports.forgotPassword = async (req, res) => {
  try {
    const result = await passwordResetService.requestForgotPassword(req.body?.email);
    res.json(result);
  } catch (err) {
    if (err.code === "INVALID_EMAIL") {
      return res.status(400).json({
        success: false,
        message: err.message,
      });
    }
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.validateResetToken = async (req, res) => {
  try {
    const data = await passwordResetService.validateResetToken(req.body?.token);
    res.json({ success: true, data });
  } catch (err) {
    if (err.code === "INVALID_TOKEN") {
      return res.status(400).json({ success: false, message: err.message });
    }
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.resetPassword = async (req, res) => {
  try {
    const result = await passwordResetService.resetPasswordWithToken(
      req.body?.token,
      req.body?.password,
    );
    res.json(result);
  } catch (err) {
    if (err.code === "INVALID_TOKEN" || err.code === "WEAK_PASSWORD") {
      return res.status(400).json({ success: false, message: err.message });
    }
    res.status(500).json({ success: false, message: err.message });
  }
};