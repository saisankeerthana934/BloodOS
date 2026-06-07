require("dotenv").config({ path: ".env" });
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const app = express();
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
const dns = require("dns");

const agentRoutes =
require("./routes/agentRoutes");
const requestRoutes =
require("./routes/requestRoutes");
const workflowRoutes =
require(
"./routes/workflowRoutes"
);
const dashboardRoutes =
require("./routes/dashboardRoutes");
const donorRoutes =
require("./routes/donorRoutes");
const acceptanceRoutes =
require("./routes/acceptanceRoutes");
const whatsappRoutes = require("./routes/whatsappRoutes");
dns.setDefaultResultOrder("ipv4first");
const whatsappWebhookRoutes =
require("./routes/whatsappWebhookRoutes");
console.log("WEBHOOK ROUTES IMPORTED");
console.log("URI:", process.env.MONGO_URI);
mongoose
  .connect(process.env.MONGO_URI)
  .then(() => console.log("MongoDB Connected"))
  .catch((err) => console.log(err));
app.get("/", (req, res) => {
  res.send("BloodOS Backend Running");
});
app.use(
  "/api/agents",
  agentRoutes
);
app.use(
 "/api/requests",
 requestRoutes
);
app.use(
"/api/workflow",
workflowRoutes
);
app.use(
  "/api/dashboard",
  dashboardRoutes
);
app.use(
"/api/donors",
donorRoutes
);
 app.use("/api/whatsapp", whatsappRoutes);
app.use(
"/api/acceptance",
acceptanceRoutes
);
app.use("/api/webhook/whatsapp", whatsappWebhookRoutes);
app.listen(5000, () => {
  console.log("Server running on port 5000");
});