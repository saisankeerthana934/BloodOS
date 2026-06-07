const mongoose = require("mongoose");

const NotificationSchema =
new mongoose.Schema({

requestId:String,

donorId:String,

channel:String,

message:String,

status:{
type:String,
default:"PENDING"
},

createdAt:{
type:Date,
default:Date.now
}

});

module.exports=
mongoose.model(
"Notification",
NotificationSchema
);