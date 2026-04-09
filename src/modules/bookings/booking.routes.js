const express = require("express");
const router = express.Router();
const bookingController = require("./booking.controller");
const auth = require("../../middlewares/auth.middleware");

router.get("/me", auth(), bookingController.getMyBookings);
router.post("/", auth(), bookingController.bookSlot);
router.patch("/:id/cancel", auth(), bookingController.cancelBooking);
router.get("/owner", auth(true), bookingController.getOwnerBookings);
router.get("/owner/dashboard", auth(true), bookingController.getOwnerDashboardStats);

module.exports = router;