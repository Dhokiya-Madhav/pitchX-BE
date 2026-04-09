require("./config/env");

const path = require("path");
const express = require("express");
const cors = require("cors");
const pool = require("./config/db");
const logger = require("./middlewares/logger.middleware");

const uploadsRoot = path.join(__dirname, "..", "uploads");

const ownerRoutes = require("./modules/owner/owner.routes");
const groundRoutes = require("./modules/grounds/ground.routes");
const slotRoutes = require("./modules/slots/slot.routes");
const bookingRoutes = require("./modules/bookings/booking.routes");
const userRoutes = require("./modules/user/user.routes");

const app = express();

app.use(cors());
app.use(express.json({ limit: "12mb" }));
app.use(logger);
app.use("/uploads", express.static(uploadsRoot));

app.use("/owners", ownerRoutes);
app.use("/ground",groundRoutes);
app.use("/slots", slotRoutes);
app.use("/bookings", bookingRoutes);
app.use("/users", userRoutes);

app.get("/", (req, res) => {
  res.send("API Running");
});

app.get("/test-db", async (req, res) => {
  try {
    const result = await pool.query("SELECT NOW()");
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});


const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});