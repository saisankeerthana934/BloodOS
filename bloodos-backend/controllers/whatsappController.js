const Notification =
require("../models/Notification");

const sendWhatsAppAgent =
async(req,res)=>{

try{

const {
requestId,
donorId
}=req.body;

const notification =
await Notification.create({

requestId,

donorId,

channel:"WHATSAPP",

message:
"Urgent blood request. Please respond YES if available."

});

res.json({

success:true,

notification

});

}catch(err){

res.status(500).json({

success:false,

message:err.message

});

}

};

module.exports={
sendWhatsAppAgent
};