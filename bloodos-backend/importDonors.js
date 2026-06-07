require("dotenv").config();

const mongoose = require("mongoose");
const csv = require("csv-parser");
const fs = require("fs");

const Donor = require("./models/Donor");

mongoose
  .connect(process.env.MONGO_URI)
  .then(async () => {
    console.log("MongoDB Connected");

    const results = [];

    fs.createReadStream("Dataset.csv")
      .pipe(csv())
      .on("data", (data) => {
        results.push({
          user_id: data.user_id,
          blood_group: data.blood_group,
          gender: data.gender,

          latitude: isNaN(parseFloat(data.latitude))
  ? null
  : parseFloat(data.latitude),
          longitude: isNaN(parseFloat(data.longitude))
  ? null
  : parseFloat(data.longitude),

          donor_type: data.donor_type,

          eligibility_status: data.eligibility_status,

          total_calls: Number(data.total_calls),

          calls_to_donations_ratio:
            Number(data.calls_to_donations_ratio),

          user_donation_active_status:
            data.user_donation_active_status,

          next_eligible_date:
            data.next_eligible_date,
        });
      })
      .on("end", async () => {
        try {
          await Donor.deleteMany({});
          await Donor.insertMany(results);

          console.log(
            `${results.length} donors imported successfully`
          );

          process.exit();
        } catch (err) {
          console.log(err);
        }
      });
  })
  .catch(console.log);