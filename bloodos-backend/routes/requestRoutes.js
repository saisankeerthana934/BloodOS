const express =
  require("express");

const router =
  express.Router();


const {
createRequest,
getRequests
}
=
require(
"../controllers/requestController"
);
router.get(
"/",
getRequests
);
router.post(
  "/create",
  createRequest
);

module.exports = router;