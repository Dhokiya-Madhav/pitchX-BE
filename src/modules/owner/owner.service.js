const bcrypt = require("bcrypt");
const ownerRepo = require("./owner.repository");
const jwt = require("jsonwebtoken");


exports.createOwner = async (data) => {
  const hashedPassword = await bcrypt.hash(data.password, 10);

  return ownerRepo.createOwner({
    ...data,
    password: hashedPassword
  });
};

exports.loginOwner = async ({ email, password }) => {
  const owner = await ownerRepo.findOwnerByEmail(email);

  if (!owner) throw new Error("Owner not found");

  const isMatch = await bcrypt.compare(password, owner.password);

  if (!isMatch) throw new Error("Invalid credentials");

  const token = jwt.sign(
    { id: owner.id, is_owner: true },
    process.env.JWT_SECRET,
    { expiresIn: "7d" }
  );

  return { ...owner,token };
};