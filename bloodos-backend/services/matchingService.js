const Donor = require("../models/Donor");

const bloodMap = {
  "A+": "A Positive",
  "A-": "A Negative",
  "B+": "B Positive",
  "B-": "B Negative",
  "O+": "O Positive",
  "O-": "O Negative",
  "AB+": "AB Positive",
  "AB-": "AB Negative"
};

const findCompatibleDonors = async (bloodGroup) => {

  const dbBloodGroup =
    bloodMap[bloodGroup] || bloodGroup;

  const donors = await Donor.find({
    blood_group: dbBloodGroup
  });

  const ranked = donors.map((donor) => {

    let score = 0;

    // Blood match
    score += 100;

    // Eligibility
    if (
      donor.eligibility_status
        ?.toLowerCase()
        .includes("eligible")
    ) {
      score += 50;
    }

    // Active donor
    if (
      donor.user_donation_active_status ===
      "Active"
    ) {
      score += 30;
    }

    // Call efficiency
    score += Math.max(
      0,
      20 -
      (donor.calls_to_donations_ratio || 0)
    );

    return {
      ...donor.toObject(),
      score
    };
  });

  ranked.sort(
    (a, b) => b.score - a.score
  );

  return ranked.slice(0, 10);
};

module.exports = {
  findCompatibleDonors
};