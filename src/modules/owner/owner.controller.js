const ownerService = require("./owner.service");

exports.createOwner = async (req, res) => {
  try {
    const owner = await ownerService.createOwner(req.body);
    res.status(201).json({
      success: true,
      data: owner,
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: err.message,
    });
  }
};

exports.loginOwner = async (req, res) => {
  try {
    const data = await ownerService.loginOwner(req.body);
    res.json({ success: true, data });
  } catch (err) {
    res.status(401).json({ success: false, message: err.message });
  }
};