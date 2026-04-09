const slotService = require("./slot.service");

exports.listSlots = async (req, res) => {
  try {
    const { groundId, date } = req.query;
    const slots = await slotService.listSlotsForGround({
      groundId: groundId != null ? String(groundId) : "",
      date: date != null ? String(date) : "",
    });
    res.json({
      success: true,
      data: slots,
    });
  } catch (err) {
    const notFound =
      typeof err.message === "string" &&
      (err.message.includes("Ground not found") ||
        err.message.includes("groundId is required"));
    res.status(notFound ? 404 : 400).json({
      success: false,
      message: err.message,
    });
  }
};

exports.createSlot = async (req, res) => {
  try {
    const slot = await slotService.createSlot(
      req.body,
      req.user.id
    );

    res.status(201).json({
      success: true,
      data: slot
    });
  } catch (err) {
    res.status(400).json({
      success: false,
      message: err.message
    });
  }
};

exports.updateSlot = async (req, res) => {
  try {
    const slot = await slotService.updateSlot(
      {
        ...req.body,
        id: req.params.id
      },
      req.user.id
    );

    res.json({
      success: true,
      data: slot
    });
  } catch (err) {
    res.status(400).json({
      success: false,
      message: err.message
    });
  }
};

exports.deleteSlot = async (req, res) => {
  try {
    const deleted = await slotService.deleteSlot(
      req.params.id,
      req.user.id
    );

    res.json({
      success: true,
      message: "Slot deleted successfully",
      data: deleted
    });
  } catch (err) {
    res.status(400).json({
      success: false,
      message: err.message
    });
  }
};