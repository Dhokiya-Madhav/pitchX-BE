const express = require("express");
const router = express.Router();
const ownerController = require("./owner.controller");

router.post("/", ownerController.createOwner);
router.post("/login", ownerController.loginOwner);

module.exports = router;