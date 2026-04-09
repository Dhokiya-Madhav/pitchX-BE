const groundService = require("./ground.service");

exports.createGround = async (req, res) => {
  try {
    const ground = await groundService.createGround({
      ...req.body,
      ownerId: req.user.id
    });

    res.status(201).json({
      success: true,
      data: ground,
    });
  } catch (err) {
    const isValidation =
      typeof err.message === "string" &&
      (err.message.includes("Exactly one ground image") ||
        err.message.includes("Invalid ground image"));
    res.status(isValidation ? 400 : 500).json({
      success: false,
      message: err.message,
    });
  }
};

exports.updateGround = async (req, res) => {
  try {
    const ground = await groundService.updateGround({
      ...req.body,
      id: req.params.id,
      ownerId: req.user.id
    });

    res.json({
      success: true,
      data: ground
    });
  } catch (err) {
    res.status(400).json({
      success: false,
      message: err.message
    });
  }
};

exports.deleteGround = async (req, res) => {
  try {
    const ground = await groundService.deleteGround({
      id: req.params.id,
      ownerId: req.user.id
    });

    res.json({
      success: true,
      message: "Ground deleted successfully",
      data: ground
    });
  } catch (err) {
    res.status(400).json({
      success: false,
      message: err.message
    });
  }
};

exports.getMyGrounds = async (req, res) => {
  try {
    const grounds = await groundService.getMyGrounds(req.user.id);
    res.json({
      success: true,
      data: grounds
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: err.message
    });
  }
};

exports.getMyGroundById = async (req, res) => {
  try {
    const ground = await groundService.getMyGroundById(req.params.id, req.user.id);
    if (!ground) {
      return res.status(404).json({
        success: false,
        message: "Ground not found",
      });
    }
    res.json({
      success: true,
      data: ground,
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: err.message,
    });
  }
};

exports.getGrounds = async (req, res) => {
  try {
    const grounds = await groundService.getGrounds({
      cityId: req.query.cityId,
      minPrice: req.query.minPrice,
      maxPrice: req.query.maxPrice,
      rating: req.query.rating,
      limit: req.query.limit,
    });

    res.json({
      success: true,
      data: grounds
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: err.message
    });
  }
};

exports.getPublicGroundById = async (req, res) => {
  try {
    const ground = await groundService.getPublicGroundById(req.params.id);
    if (!ground) {
      return res.status(404).json({
        success: false,
        message: "Ground not found",
      });
    }
    res.json({
      success: true,
      data: ground,
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: err.message,
    });
  }
};