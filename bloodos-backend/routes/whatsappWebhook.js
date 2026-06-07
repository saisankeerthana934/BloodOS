// // routes/whatsappWebhook.js

// const express = require("express");
// const router = express.Router();
// const { sendWhatsApp } = require("../services/whatsappService");

// router.post("/reply", async (req, res) => {
//   try {
//     console.log("========== WEBHOOK HIT ==========");
//     console.log(req.body);

//     const message = req.body.Body?.trim().toUpperCase();
//     const donorNumber = req.body.From.replace("whatsapp:", "");

//     console.log("Message:", message);
//     console.log("Donor:", donorNumber);

//     if (message === "YES") {
//       console.log("DONOR ACCEPTED");

//       try {
//         await sendWhatsApp(
//           donorNumber,
//           "✅ Thank you. Your donation request has been ACCEPTED."
//         );

//         console.log("ACCEPT MESSAGE SENT");
//       } catch (err) {
//         console.error("SEND ERROR:", err);
//       }

//     } else if (message === "NO") {
//       console.log("DONOR REJECTED");

//       try {
//         await sendWhatsApp(
//           donorNumber,
//           "❌ Request declined. We will contact another donor."
//         );

//         console.log("REJECT MESSAGE SENT");
//       } catch (err) {
//         console.error("SEND ERROR:", err);
//       }

//     } else {
//       try {
//         await sendWhatsApp(
//           donorNumber,
//           "Reply YES to accept or NO to reject."
//         );

//         console.log("HELP MESSAGE SENT");
//       } catch (err) {
//         console.error("SEND ERROR:", err);
//       }
//     }

//     res.status(200).send("OK");

//   } catch (err) {
//     console.error("WEBHOOK ERROR:", err);
//     res.status(500).send("ERROR");
//   }
// });

// module.exports = router;
const express = require("express");
const router = express.Router();

router.post("/reply", (req, res) => {

  console.log("========== WEBHOOK HIT ==========");

  console.log("BODY:", req.body);

  console.log("HEADERS:", req.headers);

  res.status(200).send("OK");

});

module.exports = router;