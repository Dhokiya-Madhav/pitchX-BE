const slotRepo = require("./slot.repository");
const query = require("../../config/query");

exports.listSlotsForGround = async ({ groundId, date }) => {
  if (!groundId) {
    throw new Error("groundId is required");
  }
  const g = await query(`SELECT id FROM grounds WHERE id = $1`, [groundId]);
  if (!g.rows.length) {
    throw new Error("Ground not found");
  }
  const dateFilter =
    date && String(date).trim().length > 0 ? String(date).trim() : null;
  return slotRepo.listSlotsByGroundId(groundId, dateFilter);
};

exports.createSlot = async (data, ownerId) => {
  const ground = await query(
    `SELECT id FROM grounds WHERE id = $1 AND owner_id = $2`,
    [data.groundId, ownerId]
  );

  if (!ground.rows.length) {
    throw new Error("Unauthorized ground access");
  }

  return slotRepo.createSlot(data);
};

exports.updateSlot = async (data, ownerId) => {
  const slotCheck = await query(
    `
    SELECT s.id
    FROM slots s
    JOIN grounds g ON s.ground_id = g.id
    WHERE s.id = $1 AND g.owner_id = $2
    `,
    [data.id, ownerId]
  );

  if (!slotCheck.rows.length) {
    throw new Error("Unauthorized slot access");
  }

  return slotRepo.updateSlot(data);
};

exports.deleteSlot = async (slotId, ownerId) => {
  const check = await query(
    `
    SELECT s.id, b.id as booking_id
    FROM slots s
    JOIN grounds g ON s.ground_id = g.id
    LEFT JOIN bookings b ON b.slot_id = s.id AND b.status = 'BOOKED'
    WHERE s.id = $1 AND g.owner_id = $2
    `,
    [slotId, ownerId]
  );

  if (!check.rows.length) {
    throw new Error("Unauthorized or slot not found");
  }

  if (check.rows[0].booking_id) {
    throw new Error("Cannot delete booked slot");
  }

  return slotRepo.deleteSlot(slotId);
};
