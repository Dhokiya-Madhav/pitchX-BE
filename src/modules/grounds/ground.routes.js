const express = require("express");
const router = express.Router();
const groundController = require("./ground.controller");
const auth = require("../../middlewares/auth.middleware");

router.get("/mine", auth(true), groundController.getMyGrounds);
router.get("/mine/:id", auth(true), groundController.getMyGroundById);
router.post("/", auth(true), groundController.createGround);
router.put("/:id", auth(true), groundController.updateGround);
router.delete("/:id", auth(true), groundController.deleteGround);
// Public listing + detail (no JWT — same pattern as GET /slots)
router.get("/", groundController.getGrounds);
router.get("/:id", groundController.getPublicGroundById);

module.exports = router;
