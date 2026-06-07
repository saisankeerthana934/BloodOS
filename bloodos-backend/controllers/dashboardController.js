const Request =
require("../models/Request");

const getDashboard =
async(req,res)=>{

const pending =
await Request.countDocuments({
status:"PENDING"
});

const pairing =
await Request.countDocuments({
status:"PAIRING_CANDIDATE"
});

const booking =
await Request.countDocuments({
status:"BOOKING_LOCKED"
});

const completed =
await Request.countDocuments({
status:"COMPLETED"
});

res.json({

pending,
pairing,
booking,
completed

});

};

module.exports = {
  getDashboard
};