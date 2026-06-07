const Request =
require("../models/Request");

const acceptDonor =
async(req,res)=>{

try{

const {
requestId,
donorId
}=req.body;

const request =
await Request.findById(
requestId
);

if(!request){

return res.status(404)
.json({
success:false,
message:"Request not found"
});

}

request.status =
"PAIRING_CANDIDATE";

request.acceptedDonor =
donorId;

await request.save();

res.json({

success:true,

message:
"Donor accepted",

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
acceptDonor
};