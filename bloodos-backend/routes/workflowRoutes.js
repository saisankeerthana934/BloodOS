const express =
require("express");

const router =
express.Router();

const {
startWorkflow
}
=
require(
"../controllers/workflowController"
);

router.post(
"/start",
startWorkflow
);

module.exports =
router;