// routes/acceptanceRoutes.js

const express = require("express");
const router = express.Router();

const Request = require("../models/Request");

router.post("/accept", async (req, res) => {

  const { requestId } = req.body;

  const request =
    await Request.findById(requestId);

  request.status =
    "PAIRING_CANDIDATE";

  await request.save();

  res.json({
    success: true,
    status: request.status
  });

});

router.post("/reject", async (req, res) => {

  const { requestId } = req.body;

  const request =
    await Request.findById(requestId);

  request.status =
    "PENDING";

  await request.save();

  res.json({
    success: true,
    status: request.status
  });

});

module.exports = router;