const query = require("../../config/query");

/** `images` should be the TEXT (or compatible) value: a single `data:image/...;base64,...` string, not `["…"]`. */

exports.createGround = async ({
  name,
  city_id,
  address,
  pricePerHour,
  ownerId,
  description,
  images
}) => {
  const sql = `
    INSERT INTO grounds 
    (name, city_id, address, price_per_hour, owner_id, description, images)
    VALUES ($1, $2, $3, $4, $5, $6, $7)
    RETURNING *
  `;

  const values = [
    name,
    city_id,
    address,
    pricePerHour,
    ownerId,
    description,
    images
  ];

  const result = await query(sql, values);
  return result.rows[0];
};

exports.updateGround = async ({
  id,
  name,
  cityId,
  address,
  pricePerHour,
  description,
  images,
  ownerId
}) => {
  const sql = `
    UPDATE grounds
    SET 
      name = $1,
      city_id = $2,
      address = $3,
      price_per_hour = $4,
      description = $5,
      images = $6,
      updated_at = NOW()
    WHERE id = $7 AND owner_id = $8
    RETURNING *
  `;

  const values = [
    name,
    cityId,
    address,
    pricePerHour,
    description,
    images,
    id,
    ownerId
  ];

  const result = await query(sql, values);
  return result.rows[0];
};

exports.deleteGround = async ({ id, ownerId }) => {
  const sql = `
    DELETE FROM grounds
    WHERE id = $1 AND owner_id = $2
    RETURNING *
  `;

  const result = await query(sql, [id, ownerId]);
  return result.rows[0];
};

exports.getGrounds = async ({ cityId, minPrice, maxPrice, rating, limit }) => {
  let conditions = [];
  let values = [];
  let index = 1;

  if (cityId) {
    conditions.push(`g.city_id = $${index++}`);
    values.push(cityId);
  }

  if (minPrice) {
    conditions.push(`g.price_per_hour >= $${index++}`);
    values.push(minPrice);
  }

  if (maxPrice) {
    conditions.push(`g.price_per_hour <= $${index++}`);
    values.push(maxPrice);
  }

  let limitClause = "";
  let limitVal = null;
  if (limit != null && limit !== "") {
    const n = parseInt(String(limit), 10);
    if (Number.isFinite(n) && n > 0) {
      limitVal = Math.min(n, 100);
      limitClause = ` LIMIT $${index}`;
      values.push(limitVal);
    }
  }

  let whereClause = conditions.length
    ? `WHERE ${conditions.join(" AND ")}`
    : "";

  const sql = `
    SELECT 
      g.*,
      COALESCE(AVG(r.star), 0) AS rating
    FROM grounds g
    LEFT JOIN ratings r ON r.ground_id = g.id
    ${whereClause}
    GROUP BY g.id
    ${rating ? `HAVING COALESCE(AVG(r.star),0) >= ${Number(rating)}` : ""}
    ORDER BY rating DESC
    ${limitClause}
  `;

  const result = await query(sql, values);
  return result.rows;
};

exports.getGroundByIdPublic = async (id) => {
  const sql = `
    SELECT
      g.*,
      COALESCE(
        (SELECT AVG(r.star)::float FROM ratings r WHERE r.ground_id = g.id),
        0
      ) AS rating
    FROM grounds g
    WHERE g.id = $1
  `;
  const result = await query(sql, [id]);
  return result.rows[0] || null;
};

exports.getGroundsByOwnerId = async (ownerId) => {
  const sql = `
    SELECT
      g.*,
      COALESCE(
        (SELECT AVG(r.star)::float FROM ratings r WHERE r.ground_id = g.id),
        0
      ) AS rating
    FROM grounds g
    WHERE g.owner_id = $1
    ORDER BY g.id DESC
  `;
  const result = await query(sql, [ownerId]);
  return result.rows;
};

exports.getGroundByIdForOwner = async (id, ownerId) => {
  const sql = `
    SELECT
      g.*,
      COALESCE(
        (SELECT AVG(r.star)::float FROM ratings r WHERE r.ground_id = g.id),
        0
      ) AS rating
    FROM grounds g
    WHERE g.id = $1 AND g.owner_id = $2
  `;
  const result = await query(sql, [id, ownerId]);
  return result.rows[0] || null;
};