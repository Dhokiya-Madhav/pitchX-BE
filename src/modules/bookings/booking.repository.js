const query = require("../../config/query");

exports.getBookingsDetailByIds = async (bookingIds) => {
  if (!bookingIds || bookingIds.length === 0) return [];
  const placeholders = bookingIds.map((_, i) => `$${i + 1}`).join(", ");
  const sql = `
    SELECT
      b.id AS booking_id,
      b.status,
      s.date AS slot_date,
      s.start_time,
      s.end_time,
      g.name AS ground_name,
      g.address AS ground_address,
      g.price_per_hour
    FROM bookings b
    JOIN slots s ON b.slot_id = s.id
    JOIN grounds g ON s.ground_id = g.id
    WHERE b.id IN (${placeholders})
  `;
  const result = await query(sql, bookingIds);
  return result.rows;
};

exports.getBookingsForUser = async (userId) => {
  const sql = `
    SELECT
      b.id AS booking_id,
      b.status,
      b.created_at,
      g.id AS ground_id,
      g.name AS ground_name,
      g.address AS ground_address,
      s.date AS slot_date,
      s.start_time,
      s.end_time,
      g.price_per_hour
    FROM bookings b
    JOIN slots s ON b.slot_id = s.id
    JOIN grounds g ON s.ground_id = g.id
    WHERE b.user_id = $1
    ORDER BY s.date DESC, s.start_time DESC
  `;
  const result = await query(sql, [userId]);
  return result.rows;
};

exports.createBooking = async (client, { userId, slotId }) => {
  const sql = `
    INSERT INTO bookings (user_id, slot_id, status)
    VALUES ($1, $2, 'BOOKED')
    RETURNING *
  `;

  const result = await client.query(sql, [userId, slotId]);
  return result.rows[0];
};

exports.cancelBooking = async (client, bookingId) => {
  const sql = `
    UPDATE bookings
    SET status = 'CANCELLED'
    WHERE id = $1
    RETURNING *
  `;

  const result = await client.query(sql, [bookingId]);
  return result.rows[0];
};

/** Hours × rate; if end_time <= start_time, treat as next calendar day (matches FE slotPricing). */
const SLOT_BOOKED_REVENUE_EXPR = `(EXTRACT(EPOCH FROM (
    s.end_time - s.start_time + CASE
      WHEN s.end_time <= s.start_time THEN INTERVAL '24 hours'
      ELSE INTERVAL '0'
    END
  )) / 3600.0) * g.price_per_hour`;

exports.getOwnerBookings = async (ownerId, filters = {}) => {
  const conditions = ["g.owner_id = $1"];
  const params = [ownerId];
  let p = 2;

  if (filters.groundId) {
    conditions.push(`g.id = $${p}`);
    params.push(filters.groundId);
    p += 1;
  }
  if (filters.date) {
    conditions.push(`s.date = $${p}`);
    params.push(filters.date);
    p += 1;
  }

  const where = conditions.join(" AND ");

  const sql = `
    SELECT 
      b.id AS booking_id,
      b.status,
      b.created_at,

      u.id AS user_id,
      u.name AS user_name,
      u.phone AS user_phone,

      g.id AS ground_id,
      g.name AS ground_name,
      g.price_per_hour,

      s.date,
      s.start_time,
      s.end_time

    FROM bookings b
    JOIN users u ON b.user_id = u.id
    JOIN slots s ON b.slot_id = s.id
    JOIN grounds g ON s.ground_id = g.id

    WHERE ${where}

    ORDER BY s.date DESC, s.start_time DESC
  `;

  const result = await query(sql, params);
  return result.rows;
};

exports.getOwnerDashboardStats = async (ownerId) => {
  const statsSql = `
    SELECT
      (SELECT COUNT(*)::int FROM grounds WHERE owner_id = $1) AS total_grounds,

      (SELECT COUNT(*)::int
       FROM bookings b
       JOIN slots s ON b.slot_id = s.id
       JOIN grounds g ON s.ground_id = g.id
       WHERE g.owner_id = $1 AND b.status = 'BOOKED'
      ) AS total_bookings,

      (SELECT COUNT(*)::int
       FROM slots s
       JOIN grounds g ON s.ground_id = g.id
       WHERE g.owner_id = $1 AND s.date >= CURRENT_DATE
      ) AS active_slots,

      (SELECT COALESCE(SUM(${SLOT_BOOKED_REVENUE_EXPR}), 0)
       FROM bookings b
       JOIN slots s ON b.slot_id = s.id
       JOIN grounds g ON s.ground_id = g.id
       WHERE g.owner_id = $1 AND b.status = 'BOOKED'
      ) AS revenue
  `;

  const byGroundSql = `
    SELECT
      g.id AS ground_id,
      g.name AS ground_name,
      COUNT(*)::int AS booking_count,
      COALESCE(SUM(${SLOT_BOOKED_REVENUE_EXPR}), 0) AS revenue
    FROM bookings b
    JOIN slots s ON b.slot_id = s.id
    JOIN grounds g ON s.ground_id = g.id
    WHERE g.owner_id = $1 AND b.status = 'BOOKED'
    GROUP BY g.id, g.name
    ORDER BY g.name ASC
  `;

  const [statsRes, byGroundRes] = await Promise.all([
    query(statsSql, [ownerId]),
    query(byGroundSql, [ownerId]),
  ]);

  return {
    ...statsRes.rows[0],
    revenue_by_ground: byGroundRes.rows,
  };
};