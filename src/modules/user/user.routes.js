const express = require("express");
const router = express.Router();
const userController = require("./user.controller");
const auth = require("../../middlewares/auth.middleware");

router.post("/signup", userController.signup);
router.post("/login", userController.login);
router.post("/forgot-password", userController.forgotPassword);
router.post("/reset-password/validate", userController.validateResetToken);
router.post("/reset-password", userController.resetPassword);
router.get("/me", auth(), userController.getProfile);
router.patch("/me", auth(), userController.updateProfile);

module.exports = router;