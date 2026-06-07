const express = require("express");
const router = express.Router();

const {
  getTopDonors,
  getAllDonors
} = require("../controllers/donorController");

router.get("/", getAllDonors);

router.get("/top", getTopDonors);

module.exports = router;