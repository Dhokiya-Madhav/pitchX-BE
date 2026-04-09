const bookingService = require("./booking.service");

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function parseOwnerBookingQuery(query) {
  const groundRaw = query.groundId;
  const dateRaw = query.date;
  const groundId =
    typeof groundRaw === "string" && UUID_RE.test(groundRaw.trim())
      ? groundRaw.trim()
      : null;
  const date =
    typeof dateRaw === "string" && ISO_DATE_RE.test(dateRaw.trim())
      ? dateRaw.trim()
      : null;
  const filters = {};
  if (groundId) filters.groundId = groundId;
  if (date) filters.date = date;
  return filters;
}

exports.getMyBookings = async (req, res) => {
  try {
    if (req.user.is_owner) {
      return res.status(403).json({
        success: false,
        message: "Bookings history is only available for player accounts",
      });
    }
    const bookings = await bookingService.getMyBookings(req.user.id);
    res.json({ success: true, data: bookings });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.bookSlot = async (req, res) => {
  try {
    if (req.user.is_owner) {
      return res.status(403).json({
        success: false,
        message: "Use the owner dashboard to manage grounds",
      });
    }

    const raw = req.body.slotIds ?? (req.body.slotId ? [req.body.slotId] : []);

    const bookings = await bookingService.bookSlots({
      userId: req.user.id,
      slotIds: raw,
    });

    res.status(201).json({
      success: true,
      data: { bookings },
    });
  } catch (err) {
    res.status(400).json({
      success: false,
      message: err.message,
    });
  }
};

exports.cancelBooking = async (req, res) => {
  try {
    const booking = await bookingService.cancelBooking({
      bookingId: req.params.id,
      userId: req.user.id,
      isOwner: Boolean(req.user.is_owner),
    });

    res.json({
      success: true,
      message: "Booking cancelled",
      data: booking
    });
  } catch (err) {
    res.status(400).json({
      success: false,
      message: err.message
    });
  }
};

exports.getOwnerBookings = async (req, res) => {
  try {
    const filters = parseOwnerBookingQuery(req.query ?? {});
    const bookings = await bookingService.getOwnerBookings(
      req.user.id,
      filters,
    );

    res.json({
      success: true,
      data: bookings
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: err.message
    });
  }
};

exports.getOwnerDashboardStats = async (req, res) => {
  try {
    const stats = await bookingService.getOwnerDashboardStats(req.user.id);

    res.json({
      success: true,
      data: stats
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: err.message
    });
  }
};