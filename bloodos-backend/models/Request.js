const mongoose = require("mongoose");

const RequestSchema = new mongoose.Schema({
  patientId: String,
  bloodGroup: String,
  location: String,
  status: {
    type: String,
    default: "PENDING"
  },
  matchedDonors: [],
  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports =
  mongoose.model(
    "Request",
    RequestSchema
  );