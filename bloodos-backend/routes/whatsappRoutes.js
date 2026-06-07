const express = require("express");
const router = express.Router();
const { sendWhatsApp } = require("../services/whatsappService");

router.get("/test", async (req, res) => {
  try {
    await sendWhatsApp(
      "+919515927343",
      "🩸 BloodOS Alert: Emergency B+ donor required near Niloufer Hospital."
    );

    res.json({ success: true });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;