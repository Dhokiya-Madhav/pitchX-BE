const express = require("express");
const router = express.Router();
const slotController = require("./slot.controller");
const auth = require("../../middlewares/auth.middleware");

// Public: list slots for a ground (optional ?date=YYYY-MM-DD). Register before /:id.
router.get("/", slotController.listSlots);
router.post("/", auth(true), slotController.createSlot);
router.put("/:id", auth(true), slotController.updateSlot);
router.delete("/:id", auth(true), slotController.deleteSlot);

module.exports = router;
