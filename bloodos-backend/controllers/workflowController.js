const Request = require("../models/Request");
const {
  findCompatibleDonors
} = require("../services/matchingService");

const startWorkflow = async (
  req,
  res
) => {
  try {

    const request =
      await Request.create(req.body);

    const donors =
      await findCompatibleDonors(
        request.bloodGroup
      );

    request.matchedDonors =
      donors.map(
        donor => donor._id
      );

    await request.save();

    res.json({
      success: true,
      stage:
        "MATCHING_COMPLETED",
      request,
      donors
    });

  } catch (err) {

    res.status(500).json({
      success:false,
      message:err.message
    });

  }
};

module.exports = {
  startWorkflow
};