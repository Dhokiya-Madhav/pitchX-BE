const crypto = require("crypto");
const bcrypt = require("bcrypt");
const userRepo = require("./user.repository");
const passwordResetRepo = require("./passwordReset.repository");
const { sendPasswordResetEmail } = require("../../utils/mailer");

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LEN = 8;
const GENERIC_FORGOT_MESSAGE =
  "If an account exists for this email, you will receive reset instructions.";

function hashToken(raw) {
  return crypto.createHash("sha256").update(String(raw), "utf8").digest("hex");
}

function expiryDate() {
  const mins = parseInt(process.env.PASSWORD_RESET_EXPIRES_MINUTES || "60", 10);
  const safeMins = Number.isFinite(mins) && mins > 0 ? mins : 60;
  return new Date(Date.now() + safeMins * 60 * 1000);
}

exports.requestForgotPassword = async (rawEmail) => {
  const email = typeof rawEmail === "string" ? rawEmail.trim().toLowerCase() : "";
  if (!email || !EMAIL_RE.test(email)) {
    const err = new Error("Invalid email address");
    err.code = "INVALID_EMAIL";
    throw err;
  }

  const user = await userRepo.findUserByEmail(email);

  const response = {
    success: true,
    message: GENERIC_FORGOT_MESSAGE,
  };

  if (!user) {
    return response;
  }

  await passwordResetRepo.deleteUnusedForUser(user.id);

  const rawToken = crypto.randomBytes(32).toString("base64url");
  const tokenHash = hashToken(rawToken);
  await passwordResetRepo.insertToken({
    userId: user.id,
    tokenHash,
    expiresAt: expiryDate(),
  });

  const base = String(process.env.FRONTEND_URL || "http://localhost:5173").replace(
    /\/$/,
    "",
  );
  const resetUrl = `${base}/auth/reset-password?token=${encodeURIComponent(rawToken)}`;

  try {
    await sendPasswordResetEmail(user.email, {
      name: user.name,
      resetUrl,
    });
  } catch (e) {
    console.error("Password reset email failed:", e?.message || e);
  }

  return response;
};

exports.validateResetToken = async (rawToken) => {
  const token =
    typeof rawToken === "string" && rawToken.trim().length > 0 ? rawToken.trim() : "";
  if (!token) {
    const err = new Error("Invalid or expired reset link.");
    err.code = "INVALID_TOKEN";
    throw err;
  }
  const tokenHash = hashToken(token);
  const row = await passwordResetRepo.findActiveByTokenHash(tokenHash);
  if (!row) {
    const err = new Error("Invalid or expired reset link.");
    err.code = "INVALID_TOKEN";
    throw err;
  }
  return { valid: true };
};

exports.resetPasswordWithToken = async (rawToken, newPassword) => {
  const token =
    typeof rawToken === "string" && rawToken.trim().length > 0 ? rawToken.trim() : "";
  if (!token) {
    const err = new Error("Invalid or expired reset link.");
    err.code = "INVALID_TOKEN";
    throw err;
  }

  const pwd =
    typeof newPassword === "string" ? newPassword : String(newPassword ?? "");
  if (pwd.length < MIN_PASSWORD_LEN) {
    const err = new Error(
      `Password must be at least ${MIN_PASSWORD_LEN} characters`,
    );
    err.code = "WEAK_PASSWORD";
    throw err;
  }

  const tokenHash = hashToken(token);
  const row = await passwordResetRepo.findActiveByTokenHash(tokenHash);
  if (!row) {
    const err = new Error("Invalid or expired reset link.");
    err.code = "INVALID_TOKEN";
    throw err;
  }

  const hashedPassword = await bcrypt.hash(pwd, 10);
  const updated = await userRepo.updatePasswordById(row.user_id, hashedPassword);
  if (!updated) {
    const err = new Error("Invalid or expired reset link.");
    err.code = "INVALID_TOKEN";
    throw err;
  }

  await passwordResetRepo.markUsedById(row.id);
  await passwordResetRepo.deleteUnusedForUser(row.user_id);

  return {
    success: true,
    message: "Password updated. You can sign in.",
  };
};
