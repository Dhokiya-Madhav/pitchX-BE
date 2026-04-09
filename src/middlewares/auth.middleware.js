const jwt = require("jsonwebtoken");

module.exports = (role = null) => {
  return (req, res, next) => {
    try {
      const token = req.headers.authorization?.split(" ")[1];

      if (!token) throw new Error("Token missing");

      const decoded = jwt.verify(token, process.env.JWT_SECRET);

      if (role !== null && decoded.is_owner !== role) {
        throw new Error("Unauthorized role access");
      }

      req.user = decoded;

      next();
    } catch (err) {
      res.status(401).json({
        success: false,
        message: err.message
      });
    }
  };
};