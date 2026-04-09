const query = require("../../config/query");

exports.createUser = async ({ name, email, phone, password }) => {
  const sql = `
    INSERT INTO users (name, email, phone, password, is_owner)
    VALUES ($1, $2, $3, $4, false)
    RETURNING id, name, email, phone, is_owner
  `;

  const result = await query(sql, [name, email, phone, password]);
  return result.rows[0];
};

exports.findUserByEmail = async (email) => {
  const result = await query(
    `SELECT * FROM users WHERE email = $1`,
    [email]
  );
  return result.rows[0];
};

exports.findUserByEmailForLogin = async (email) => {
  const result = await query(
    `SELECT * FROM users WHERE email = $1 AND is_owner = false`,
    [email]
  );
  return result.rows[0];
};

exports.findProfileById = async (id) => {
  const result = await query(
    `SELECT id, name, email, phone, is_owner FROM users WHERE id = $1`,
    [id]
  );
  return result.rows[0];
};

exports.updatePasswordById = async (id, hashedPassword) => {
  const result = await query(
    `UPDATE users SET password = $2 WHERE id = $1 RETURNING id`,
    [id, hashedPassword],
  );
  return result.rows[0] || null;
};

exports.updateProfileById = async (id, { name, phone, email }) => {
  if (email !== undefined) {
    const result = await query(
      `UPDATE users SET name = $2, phone = $3, email = $4 WHERE id = $1
       RETURNING id, name, email, phone, is_owner`,
      [id, name, phone, email],
    );
    return result.rows[0] || null;
  }
  const result = await query(
    `UPDATE users SET name = $2, phone = $3 WHERE id = $1
     RETURNING id, name, email, phone, is_owner`,
    [id, name, phone],
  );
  return result.rows[0] || null;
};