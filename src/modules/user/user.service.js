const bcrypt = require("bcrypt");
const userRepo = require("./user.repository");
const { sendWelcomeMail } = require("../../utils/mailer");
const jwt = require("jsonwebtoken");

exports.signup = async (data) => {
  const existing = await userRepo.findUserByEmail(data.email);

  if (existing) {
    throw new Error("Email already registered");
  }

  const hashedPassword = await bcrypt.hash(data.password, 10);

  const user = await userRepo.createUser({
    ...data,
    password: hashedPassword
  });

  // send welcome email
  await sendWelcomeMail(user.email, user.name);

  return user;
};

exports.login = async ({ email, password }) => {
  const user = await userRepo.findUserByEmailForLogin(email);

  if (!user) {
    throw new Error("User not found");
  }

  const isMatch = await bcrypt.compare(password, user.password);

  if (!isMatch) {
    throw new Error("Invalid credentials");
  }

  const token = jwt.sign(
    { id: user.id, is_owner: false },
    process.env.JWT_SECRET,
    { expiresIn: "7d" }
  );

  return {
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone
    }
  };
};

exports.getProfile = async (userId) => {
  const profile = await userRepo.findProfileById(userId);
  if (!profile) {
    throw new Error("User not found");
  }
  return profile;
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

exports.updateProfile = async (userId, body) => {
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const phone = typeof body.phone === "string" ? body.phone.trim() : "";

  if (!name) {
    throw new Error("Name is required");
  }

  let emailToSet = undefined;
  if (body.email !== undefined && body.email !== null) {
    const em = String(body.email).trim().toLowerCase();
    if (!em) {
      throw new Error("Invalid email address");
    }
    if (!EMAIL_RE.test(em)) {
      throw new Error("Invalid email address");
    }
    const existing = await userRepo.findUserByEmail(em);
    if (existing && String(existing.id) !== String(userId)) {
      throw new Error("Email already in use");
    }
    emailToSet = em;
  }

  const updated = await userRepo.updateProfileById(userId, {
    name,
    phone,
    email: emailToSet,
  });
  if (!updated) {
    throw new Error("User not found");
  }
  return updated;
};