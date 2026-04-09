const query = require("../../config/query");

exports.deleteUnusedForUser = async (userId) => {
  await query(
    `DELETE FROM password_reset_tokens WHERE user_id = $1 AND used_at IS NULL`,
    [userId],
  );
};

exports.insertToken = async ({ userId, tokenHash, expiresAt }) => {
  const result = await query(
    `INSERT INTO password_reset_tokens (user_id, token_hash, expires_at)
     VALUES ($1, $2, $3)
     RETURNING id, user_id, expires_at, used_at`,
    [userId, tokenHash, expiresAt],
  );
  return result.rows[0];
};

exports.findActiveByTokenHash = async (tokenHash) => {
  const result = await query(
    `SELECT id, user_id, token_hash, expires_at, used_at
     FROM password_reset_tokens
     WHERE token_hash = $1
       AND used_at IS NULL
       AND expires_at > NOW()`,
    [tokenHash],
  );
  return result.rows[0] || null;
};

exports.markUsedById = async (id) => {
  await query(
    `UPDATE password_reset_tokens SET used_at = NOW() WHERE id = $1`,
    [id],
  );
};
