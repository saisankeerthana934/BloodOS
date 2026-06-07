const Request =
require("../models/Request");

const lockBooking =
async(req,res)=>{

try{

const {
requestId
}=req.body;

const request =
await Request.findById(
requestId
);

request.status =
"BOOKING_LOCKED";

await request.save();

res.json({

success:true,

request

});

}catch(err){

res.status(500).json({

success:false,
message:err.message

});

}

};

module.exports={
lockBooking
};