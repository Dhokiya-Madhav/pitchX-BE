const query = require("../../config/query");

exports.createOwner = async ({ name, email, phone, password }) => {
  const sql = `
    INSERT INTO users (name, email, phone, password, is_owner)
    VALUES ($1, $2, $3, $4, true)
    RETURNING id, name, email, phone, is_owner
  `;

  const result = await query(sql, [name, email, phone, password]);
  return result.rows[0];
};

exports.findOwnerByEmail = async (email) => {
  const result = await query(
    `SELECT * FROM users WHERE email = $1 AND is_owner = true`,
    [email]
  );
  return result.rows[0];
};