const express = require("express");
const router = express.Router();
const { sendWhatsApp } = require("../services/whatsappService");

router.post("/reply", async (req, res) => {

  console.log("WEBHOOK HIT");
  console.log(req.body);

  const message = req.body.Body?.trim().toUpperCase();
  const donorNumber = req.body.From.replace("whatsapp:", "");

  try {

    if (message === "YES") {

      console.log("DONOR ACCEPTED");

      await sendWhatsApp(
        donorNumber,
        "✅ BloodOS: Thank you. Your donation request has been ACCEPTED."
      );

    } else if (message === "NO") {

      console.log("DONOR REJECTED");

      await sendWhatsApp(
        donorNumber,
        "❌ BloodOS: Request declined. We will contact another donor."
      );

    } else {

      await sendWhatsApp(
        donorNumber,
        "Reply YES to accept or NO to reject."
      );
    }

  } catch (err) {
    console.error("SEND ERROR:", err);
  }

  res.status(200).send("OK");
});

module.exports = router;