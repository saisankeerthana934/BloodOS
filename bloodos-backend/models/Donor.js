const mongoose = require("mongoose");

const donorSchema = new mongoose.Schema({
  user_id: String,
  blood_group: String,
  gender: String,

latitude: {
  type: Number,
  default: null,
},

longitude: {
  type: Number,
  default: null,
},

  donor_type: String,

  eligibility_status: String,

  total_calls: Number,

  calls_to_donations_ratio: Number,

  user_donation_active_status: String,

  next_eligible_date: String
});

module.exports = mongoose.model("Donor", donorSchema);