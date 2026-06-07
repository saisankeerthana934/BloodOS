const {
  findCompatibleDonors
} = require("../services/matchingService");

const runMatchingAgent = async (
  req,
  res
) => {
  try {
    const { bloodGroup } = req.body;

    const donors =
      await findCompatibleDonors(
        bloodGroup
      );

    res.json({
      success: true,
      totalMatches: donors.length,
      donors
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

module.exports = {
  runMatchingAgent
};