const Request =
require("../models/Request");

const Donor =
require("../models/Donor");

const runOutreachAgent =
async (req,res)=>{

try{

const {requestId} =
req.body;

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

const donors =
await Donor.find({
_id:{
$in:
request.matchedDonors
}
}).limit(5);

const outreachList =
donors.map(d=>({

donorId:d._id,

name:d.user_id,

bloodGroup:
d.blood_group,

status:"PENDING"

}));

res.json({

success:true,

requestId,

totalDonors:
outreachList.length,

outreachList

});

}catch(err){

res.status(500).json({
success:false,
message:err.message
});

}

};

module.exports={
runOutreachAgent
};