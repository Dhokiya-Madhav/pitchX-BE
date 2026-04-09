const query = require("../../config/query");

/**
 * Slot pricing comes only from `grounds.price_per_hour` (joined in SELECT AS price).
 * No `slots.price` column is required.
 */

async function selectSlotRowForApi(slotId) {
  const r = await query(
    `
    SELECT
      s.id,
      s.ground_id,
      s.date,
      s.start_time,
      s.end_time,
      g.price_per_hour AS price,
      (b.id IS NOT NULL) AS is_booked
    FROM slots s
    INNER JOIN grounds g ON s.ground_id = g.id
    LEFT JOIN bookings b ON b.slot_id = s.id AND b.status = 'BOOKED'
    WHERE s.id = $1
    `,
    [slotId],
  );
  return r.rows[0];
}

exports.listSlotsByGroundId = async (groundId, date) => {
  const values = [groundId];
  let dateClause = "";
  if (date) {
    values.push(date);
    dateClause = `AND s.date = $2::date`;
  }
  const sql = `
    SELECT
      s.id,
      s.ground_id,
      s.date,
      s.start_time,
      s.end_time,
      g.price_per_hour AS price,
      (b.id IS NOT NULL) AS is_booked
    FROM slots s
    INNER JOIN grounds g ON s.ground_id = g.id
    LEFT JOIN bookings b ON b.slot_id = s.id AND b.status = 'BOOKED'
    WHERE s.ground_id = $1 ${dateClause}
    ORDER BY s.date ASC, s.start_time ASC
  `;
  const result = await query(sql, values);
  return result.rows;
};

exports.createSlot = async ({ groundId, date, startTime, endTime }) => {
  const sql = `
    INSERT INTO slots (ground_id, date, start_time, end_time)
    VALUES ($1, $2::date, $3::time, $4::time)
    RETURNING id
  `;

  const result = await query(sql, [groundId, date, startTime, endTime]);
  const id = result.rows[0].id;
  return selectSlotRowForApi(id);
};

exports.updateSlot = async ({ id, date, startTime, endTime }) => {
  const sql = `
    UPDATE slots
    SET
      date = $1::date,
      start_time = $2::time,
      end_time = $3::time
    WHERE id = $4
    RETURNING id
  `;

  await query(sql, [date, startTime, endTime, id]);
  return selectSlotRowForApi(id);
};

exports.deleteSlot = async (id) => {
  const sql = `
    DELETE FROM slots
    WHERE id = $1
    RETURNING *
  `;

  const result = await query(sql, [id]);
  return result.rows[0];
};
