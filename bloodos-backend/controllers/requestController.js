const Request = require("../models/Request");
const {
  findCompatibleDonors
} = require("../services/matchingService");

const createRequest = async (req, res) => {
  try {
    const request = await Request.create(req.body);

    const donors = await findCompatibleDonors(request.bloodGroup);

    request.matchedDonors = donors.map(d => d._id);

    await request.save();

    res.json({
      success: true,
      request,
      donors
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: err.message
    });
  }
};

const getRequests = async (req, res) => {
  try {
    const requests = await Request.find();
    res.json({
      success: true,
      requests
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: err.message
    });
  }
};

module.exports = {
  createRequest,
  getRequests
};