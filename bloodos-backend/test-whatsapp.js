const twilio = require("twilio");

const client = twilio(
  "AC1707c446dc01dafe0df297335b23da93",
  "5f17f0d5c7853890ce53b1e60e1ab71c"
);

client.messages
.create({
  from: "whatsapp:+14155238886",
  to: "whatsapp:+919515927343",
  body: "BloodOS WhatsApp Test"
})
.then(message => {
  console.log(message.sid);
  console.log(message.status);
})
.catch(console.error);