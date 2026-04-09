const pool = require("../../config/db");
const bookingRepo = require("./booking.repository");
const userRepo = require("../user/user.repository");
const { sendBookingConfirmationEmail } = require("../../utils/mailer");
const { slotSubtotalRupees, formatTimeShort } = require("../../utils/slotPricing");

const MAX_SLOTS_PER_REQUEST = 20;

function normalizeSlotDate(d) {
  if (d == null) return "";
  if (d instanceof Date) return d.toISOString().split("T")[0];
  const s = String(d);
  return s.includes("T") ? s.split("T")[0] : s.slice(0, 10);
}

async function sendBookingConfirmationSafe(userId, bookings) {
  try {
    const profile = await userRepo.findProfileById(userId);
    if (!profile?.email) return;

    const ids = bookings.map((b) => b.id);
    const rows = await bookingRepo.getBookingsDetailByIds(ids);
    if (!rows.length) return;

    const items = rows.map((r) => {
      const st = formatTimeShort(r.start_time);
      const et = formatTimeShort(r.end_time);
      const amt = slotSubtotalRupees(st, et, r.price_per_hour);
      return {
        groundName: String(r.ground_name ?? ""),
        date: normalizeSlotDate(r.slot_date),
        startTime: st,
        endTime: et,
        amountRupees: amt,
      };
    });
    const total = items.reduce((a, it) => a + it.amountRupees, 0);
    await sendBookingConfirmationEmail(
      profile.email,
      String(profile.name ?? "Player"),
      items,
      total,
    );
  } catch (err) {
    console.error(
      "Booking confirmation email failed:",
      err?.message || err,
    );
  }
}

exports.bookSlots = async ({ userId, slotIds }) => {
  if (!Array.isArray(slotIds) || slotIds.length === 0) {
    throw new Error("slotIds must be a non-empty array");
  }

  const ids = [...new Set(slotIds.map((x) => String(x).trim()).filter(Boolean))];

  if (ids.length === 0) {
    throw new Error("slotIds must be a non-empty array");
  }

  if (ids.length > MAX_SLOTS_PER_REQUEST) {
    throw new Error(
      `You can book at most ${MAX_SLOTS_PER_REQUEST} slots at once`,
    );
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const bookings = [];

    for (const slotId of ids) {
      const slotCheck = await client.query(
        `SELECT id FROM slots WHERE id = $1 FOR UPDATE`,
        [slotId],
      );

      if (!slotCheck.rows.length) {
        throw new Error("Slot not found");
      }

      const bookingCheck = await client.query(
        `SELECT id FROM bookings WHERE slot_id = $1 AND status = 'BOOKED'`,
        [slotId],
      );

      if (bookingCheck.rows.length) {
        throw new Error("Slot already booked");
      }

      const booking = await bookingRepo.createBooking(client, {
        userId,
        slotId,
      });
      bookings.push(booking);
    }

    await client.query("COMMIT");

    void sendBookingConfirmationSafe(userId, bookings);

    return bookings;
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
};

exports.cancelBooking = async ({ bookingId, userId, isOwner }) => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    let bookingCheck;
    if (isOwner) {
      bookingCheck = await client.query(
        `
        SELECT b.id, b.status
        FROM bookings b
        JOIN slots s ON b.slot_id = s.id
        JOIN grounds g ON s.ground_id = g.id
        WHERE b.id = $1 AND g.owner_id = $2
        FOR UPDATE OF b
        `,
        [bookingId, userId],
      );
    } else {
      bookingCheck = await client.query(
        `
        SELECT id, status
        FROM bookings
        WHERE id = $1 AND user_id = $2
        FOR UPDATE
        `,
        [bookingId, userId],
      );
    }

    if (!bookingCheck.rows.length) {
      throw new Error("Booking not found or unauthorized");
    }

    if (bookingCheck.rows[0].status === "CANCELLED") {
      throw new Error("Booking already cancelled");
    }

    const cancelled = await bookingRepo.cancelBooking(client, bookingId);

    await client.query("COMMIT");

    return cancelled;
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
};

exports.getOwnerBookings = async (ownerId, filters) => {
  return bookingRepo.getOwnerBookings(ownerId, filters);
};

exports.getOwnerDashboardStats = async (ownerId) => {
  return bookingRepo.getOwnerDashboardStats(ownerId);
};

exports.getMyBookings = async (userId) => {
  return bookingRepo.getBookingsForUser(userId);
};
