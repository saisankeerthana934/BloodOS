const express = require("express");

const {
  runMatchingAgent
} = require("../controllers/agentController");

const router = express.Router();
const {
runOutreachAgent
}
=
require(
"../controllers/outreachController"
);
const {
sendWhatsAppAgent
}
=
require(
"../controllers/whatsappController"
);
const {
acceptDonor
}
=
require(
"../controllers/acceptanceController"
);
const {
  lockBooking
} = require(
  "../controllers/bookingController"
);
const {
  completeJourney
} = require(
  "../controllers/completionController"
);
router.post(
  "/match",
  runMatchingAgent
);
router.post(
"/outreach",
runOutreachAgent
);
router.post(
"/whatsapp",
sendWhatsAppAgent
);
router.post(
"/accept",
acceptDonor
);
router.post(
"/lock-booking",
lockBooking
);
router.post(
"/complete",
completeJourney
);
module.exports = router;