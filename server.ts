import express from "express";
import path from "path";
import cors from "cors";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import { fileURLToPath } from "url";
import { Patient, Donor, BloodRequest, Hospital } from "./src/types";

// Define server and environment
const PORT = 3000;
const app = express();
app.use(express.json());
app.use(cors());

// Initialize Gemini Client
const aiEnvKey = process.env.GEMINI_API_KEY;
let ai: GoogleGenAI | null = null;
let geminiHealth: "OK" | "LEAKED" | "MISSING" | "ERROR" | "CHECKING" = aiEnvKey ? "CHECKING" : "MISSING";
let geminiErrorMessage = "";

if (aiEnvKey && aiEnvKey !== "MY_GEMINI_API_KEY") {
  try {
    ai = new GoogleGenAI({
      apiKey: aiEnvKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
    console.log("Gemini client initialized successfully.");
  } catch (err) {
    console.error("Failed to initialize Gemini client:", err);
  }
}

if (ai) {
  // Test key in background
  (async () => {
    try {
      await ai!.models.generateContent({
        model: "gemini-2.5-flash",
        contents: "ping",
      });
      geminiHealth = "OK";
      console.log("Gemini API Key verified - OK");
    } catch (err: any) {
      const errStr = err instanceof Error ? err.message : (err && typeof err === 'object' ? JSON.stringify(err) : String(err));
      console.log("Gemini pre-check status:", errStr);
      if (errStr.includes("leaked") || errStr.includes("LEAKED") || errStr.includes("403") || errStr.includes("PERMISSION_DENIED")) {
        geminiHealth = "LEAKED";
        geminiErrorMessage = "Your API key was reported as leaked. Please use another API key.";
      } else {
        geminiHealth = "ERROR";
        geminiErrorMessage = errStr;
      }
    }
  })();
}

// ----------------------------------------------------
// IN-MEMORY DATABASE SCHEMA & REALISTIC SEED DATA
// ----------------------------------------------------

let patients: Patient[] = [
  {
    id: "P1",
    name: "Keerthi Rao",
    age: 11,
    bloodGroup: "B+" as const,
    phone: "+91 98480 12051",
    hbReadings: [
      { value: 9.8, date: "Apr 15" },
      { value: 8.9, date: "Apr 29" },
      { value: 7.9, date: "May 13" },
      { value: 6.8, date: "May 27" }
    ],
    ironLoadMg: 1850, // high, normal < 1000
    survivalScore: 48,
    predictedNextTx: "June 10",
    alloimmunizationRisk: "Medium" as const,
    chelationAdherence: 64, // low, needs reminder
    preferredHospitalId: "H1"
  },
  {
    id: "P2",
    name: "Pranav Chandra",
    age: 15,
    bloodGroup: "O+" as const,
    phone: "+91 98480 23142",
    hbReadings: [
      { value: 10.1, date: "Apr 20" },
      { value: 9.2, date: "May 04" },
      { value: 8.5, date: "May 18" },
      { value: 7.8, date: "June 01" }
    ],
    ironLoadMg: 920,
    survivalScore: 78,
    predictedNextTx: "June 15",
    alloimmunizationRisk: "Low" as const,
    chelationAdherence: 92,
    preferredHospitalId: "H2"
  },
  {
    id: "P3",
    name: "Anjali Srinivas",
    age: 7,
    bloodGroup: "A+" as const,
    phone: "+91 98480 34810",
    hbReadings: [
      { value: 9.2, date: "Apr 10" },
      { value: 8.1, date: "Apr 24" },
      { value: 7.0, date: "May 08" },
      { value: 6.1, date: "May 22" }
    ],
    ironLoadMg: 2400, // extremely high!
    survivalScore: 32,
    predictedNextTx: "June 05",
    alloimmunizationRisk: "High" as const,
    chelationAdherence: 45, // very bad, critical alert
    preferredHospitalId: "H1"
  },
  {
    id: "P4",
    name: "Manoj Kumar",
    age: 14,
    bloodGroup: "AB+" as const,
    phone: "+91 99510 56213",
    hbReadings: [
      { value: 10.5, date: "May 01" },
      { value: 9.6, date: "May 15" },
      { value: 8.8, date: "May 29" }
    ],
    ironLoadMg: 780,
    survivalScore: 84,
    predictedNextTx: "June 20",
    alloimmunizationRisk: "Low" as const,
    chelationAdherence: 88,
    preferredHospitalId: "H3"
  },
  {
    id: "P5",
    name: "Sireesha Reddy",
    age: 19,
    bloodGroup: "O-" as const,
    phone: "+91 91122 33499",
    hbReadings: [
      { value: 9.5, date: "Apr 18" },
      { value: 8.4, date: "May 02" },
      { value: 7.1, date: "May 16" }
    ],
    ironLoadMg: 1250,
    survivalScore: 59,
    predictedNextTx: "June 08",
    alloimmunizationRisk: "Medium" as const,
    chelationAdherence: 74,
    preferredHospitalId: "H2"
  }
];

let donors: Donor[] = [
  {
    id: "D1",
    name: "Ravi Kumar",
    phone: "+91 98480 12345",
    bloodGroup: "B+" as const,
    city: "Hyderabad",
    lat: 17.385,
    lng: 78.486,
    antigenProfile: { kell: "Kell-" as const, duffy: "Fya-" as const, kidd: "Jka+" as const },
    lifeCredits: 450,
    totalDonations: 4,
    guardianLevel: 2,
    isAvailable: true,
    language: "Telugu" as const,
    responseRate: 96,
    lastDonationDate: "2026-03-10"
  },
  {
    id: "D2",
    name: "Sandhya Rani",
    phone: "+91 98480 23456",
    bloodGroup: "O+" as const,
    city: "Hyderabad",
    lat: 17.448,
    lng: 78.381,
    antigenProfile: { kell: "Kell-" as const, duffy: "Fya+" as const, kidd: "Jka-" as const },
    lifeCredits: 820,
    totalDonations: 8,
    guardianLevel: 3,
    isAvailable: true,
    language: "Telugu" as const,
    responseRate: 98,
    lastDonationDate: "2026-02-15"
  },
  {
    id: "D3",
    name: "Venkat Naidu",
    phone: "+91 98480 34567",
    bloodGroup: "A+" as const,
    city: "Hyderabad",
    lat: 17.412,
    lng: 78.432,
    antigenProfile: { kell: "Kell+" as const, duffy: "Fya+" as const, kidd: "Jka+" as const },
    lifeCredits: 1200,
    totalDonations: 12,
    guardianLevel: 5,
    namedPatientId: "P3", // Saving Anjali Srinivas
    isAvailable: true,
    language: "Telugu" as const,
    responseRate: 100,
    lastDonationDate: "2026-04-01"
  },
  {
    id: "D4",
    name: "Divya Teja",
    phone: "+91 98490 45678",
    bloodGroup: "AB+" as const,
    city: "Hyderabad",
    lat: 17.437,
    lng: 78.448,
    antigenProfile: { kell: "Kell-" as const, duffy: "Fya-" as const, kidd: "Jka-" as const },
    lifeCredits: 110,
    totalDonations: 1,
    guardianLevel: 1,
    isAvailable: true,
    language: "English" as const,
    responseRate: 85,
    lastDonationDate: "2026-05-12"
  },
  {
    id: "D5",
    name: "Vijay Varma",
    phone: "+91 99510 56789",
    bloodGroup: "B+" as const,
    city: "Hyderabad",
    lat: 17.483,
    lng: 78.398,
    antigenProfile: { kell: "Kell-" as const, duffy: "Fya-" as const, kidd: "Jka+" as const },
    lifeCredits: 350,
    totalDonations: 3,
    guardianLevel: 2,
    isAvailable: true,
    language: "Hindi" as const,
    responseRate: 94,
    lastDonationDate: "2026-04-18"
  },
  {
    id: "D6",
    name: "Alekhya Rao",
    phone: "+91 99510 67890",
    bloodGroup: "O-" as const,
    city: "Hyderabad",
    lat: 17.366,
    lng: 78.528,
    antigenProfile: { kell: "Kell-" as const, duffy: "Fya+" as const, kidd: "Jka+" as const },
    lifeCredits: 940,
    totalDonations: 9,
    guardianLevel: 4,
    namedPatientId: "P5", // Saving Sireesha
    isAvailable: true,
    language: "Telugu" as const,
    responseRate: 95,
    lastDonationDate: "2026-03-25"
  },
  {
    id: "D7",
    name: "Kalyan Krishna",
    phone: "+91 90000 78901",
    bloodGroup: "B+" as const,
    city: "Hyderabad",
    lat: 17.425,
    lng: 78.455,
    antigenProfile: { kell: "Kell-" as const, duffy: "Fyb+" as const, kidd: "Jkb+" as const },
    lifeCredits: 0,
    totalDonations: 0,
    guardianLevel: 1,
    isAvailable: true,
    language: "Telugu" as const,
    responseRate: 90,
    lastDonationDate: ""
  },
  {
    id: "D8",
    name: "Ramya Sree",
    phone: "+91 91122 33445",
    bloodGroup: "A-" as const,
    city: "Hyderabad",
    lat: 17.408,
    lng: 78.462,
    antigenProfile: { kell: "Kell-" as const, duffy: "Fya+" as const, kidd: "Jkb-" as const },
    lifeCredits: 600,
    totalDonations: 6,
    guardianLevel: 3,
    isAvailable: false,
    language: "English" as const,
    responseRate: 92,
    lastDonationDate: "2026-01-20"
  },
  {
    id: "D9",
    name: "Satish Naidu",
    phone: "+91 92451 98765",
    bloodGroup: "O+" as const,
    city: "Hyderabad",
    lat: 17.419,
    lng: 78.411,
    antigenProfile: { kell: "Kell-" as const, duffy: "Fya-" as const, kidd: "Jka+" as const },
    lifeCredits: 220,
    totalDonations: 2,
    guardianLevel: 1,
    isAvailable: true,
    language: "Telugu" as const,
    responseRate: 88,
    lastDonationDate: "2026-04-20"
  },
  {
    id: "D10",
    name: "Naresh Yadav",
    phone: "+91 94411 22334",
    bloodGroup: "B-" as const,
    city: "Hyderabad",
    lat: 17.462,
    lng: 78.471,
    antigenProfile: { kell: "Kell-" as const, duffy: "Fyb-" as const, kidd: "Jkb+" as const },
    lifeCredits: 500,
    totalDonations: 5,
    guardianLevel: 3,
    isAvailable: true,
    language: "Hindi" as const,
    responseRate: 91,
    lastDonationDate: "2026-02-28"
  }
];

let hospitals: Hospital[] = [
  {
    id: "H1",
    name: "Niloufer Children's Hospital",
    city: "Hyderabad",
    ward: "Thalassemia Block B",
    type: "hospital" as const,
    inventory: { "A+": 12, "A-": 2, "B+": 8, "B-": 1, "O+": 15, "O-": 4, "AB+": 6, "AB-": 0 },
    temperature: 4.1,
    lastUpdated: "Just now",
    slots: [
      { id: "S101", time: "09:00 AM", booked: true, requestId: "R1", patientName: "Keerthi Rao" },
      { id: "S102", time: "11:00 AM", booked: false },
      { id: "S103", time: "01:00 PM", booked: true, requestId: "R2", patientName: "Anjali Srinivas" },
      { id: "S104", time: "03:00 PM", booked: false }
    ]
  },
  {
    id: "H2",
    name: "Gandhi Medical College Hospital",
    city: "Hyderabad",
    ward: "Daycare Ward 3",
    type: "hospital" as const,
    inventory: { "A+": 18, "A-": 4, "B+": 11, "B-": 3, "O+": 21, "O-": 6, "AB+": 9, "AB-": 2 },
    temperature: 3.8,
    lastUpdated: "Last sync 12 mins ago",
    slots: [
      { id: "S201", time: "10:00 AM", booked: false },
      { id: "S202", time: "12:00 PM", booked: true, requestId: "R3", patientName: "Sireesha Reddy" },
      { id: "S203", time: "02:00 PM", booked: false }
    ]
  },
  {
    id: "H3",
    name: "Rainbow Children's Hospital",
    city: "Hyderabad",
    ward: "Pediatric Hematology",
    type: "hospital" as const,
    inventory: { "A+": 9, "A-": 1, "B+": 5, "B-": 0, "O+": 12, "O-": 2, "AB+": 4, "AB-": 1 },
    temperature: 4.3,
    lastUpdated: "Last sync 30 mins ago",
    slots: [
      { id: "S301", time: "09:30 AM", booked: false },
      { id: "S302", time: "11:30 AM", booked: false },
      { id: "S303", time: "01:30 PM", booked: false }
    ]
  },
  // Hemo-Hub units are smaller, distributed cold chain compartments
  {
    id: "HUB1",
    name: "Hemo-Hub Kukatpally",
    city: "Hyderabad",
    ward: "Transit Locker #1",
    type: "hub" as const,
    inventory: { "A+": 3, "A-": 0, "B+": 1, "B-": 0, "O+": 4, "O-": 1, "AB+": 2, "AB-": 0 },
    temperature: 4.2,
    lastUpdated: "Just now",
    slots: []
  },
  {
    id: "HUB2",
    name: "Hemo-Hub Gachibowli",
    city: "Hyderabad",
    ward: "Transit Locker #2",
    type: "hub" as const,
    inventory: { "A+": 2, "A-": 1, "B+": 4, "B-": 1, "O+": 3, "O-": 0, "AB+": 1, "AB-": 0 },
    temperature: 3.9,
    lastUpdated: "Dynamic IoT status: normal",
    slots: []
  },
  {
    id: "HUB3",
    name: "Hemo-Hub Secunderabad",
    city: "Hyderabad",
    ward: "Transit Locker #3",
    type: "hub" as const,
    inventory: { "A+": 1, "A-": 0, "B+": 0, "B-": 0, "O+": 2, "O-": 2, "AB+": 0, "AB-": 0 }, // B+ in shortage!
    temperature: 4.5,
    lastUpdated: "Just now",
    slots: []
  },
  {
    id: "HUB4",
    name: "Hemo-Hub Dilshuknagar",
    city: "Hyderabad",
    ward: "Transit Locker #4",
    type: "hub" as const,
    inventory: { "A+": 4, "A-": 1, "B+": 3, "B-": 0, "O+": 5, "O-": 1, "AB+": 1, "AB-": 0 },
    temperature: 4.0,
    lastUpdated: "Sync 5 mins ago",
    slots: []
  }
];

let requests: BloodRequest[] = [
  {
    id: "R1",
    patientId: "P1",
    patientName: "Keerthi Rao",
    bloodGroup: "B+" as const,
    city: "Hyderabad",
    status: "PENDING" as const,
    source: "whatsapp" as const,
    timeline: [
      { step: "PENDING" as const, actor: "WhatsApp Bot", time: "3 mins ago" }
    ],
    agentLog: [
      "Patient requested transfusion support via WhatsApp",
      "Sargam virtual coordinator parsed message: 'NEED B+'",
      "Created initial PENDING Request under ID R1"
    ],
    aiBrief: "Patient is an 11-year-old child with B+ Thalassemia of moderate severity. Current Hb is calculated at 6.8 g/dL (critically low). Has high iron overload (1850mg) and moderate chelation adherence. Highly recommend pairing with low kel-antigen, matched B+ donor. Slot confirmed at Niloufer Children's Hospital."
  },
  {
    id: "R2",
    patientId: "P3",
    patientName: "Anjali Srinivas",
    bloodGroup: "A+" as const,
    city: "Hyderabad",
    status: "MATCHING" as const,
    donorId: "D3",
    donorName: "Venkat Naidu",
    source: "ivr" as const,
    timeline: [
      { step: "PENDING" as const, actor: "Sargam IVR", time: "18 mins ago" },
      { step: "MATCHING" as const, actor: "Orchestrator", time: "11 mins ago" }
    ],
    agentLog: [
      "Inbound phone query received on Sargam Line inside Dilshuknagar clinic",
      "Patient age 7, A+ blood group detected automatically",
      "Initiated matching. Multi-antigen scanning found match Venkat Naidu with 100% Match Ratio",
      "n8n recruitment pipeline placed outbound IVR trigger to donor Venkat Naidu"
    ],
    aiBrief: "Anjali Srinivas, age 7, is our youngest digital twin. Critical Hb of 6.1 g/dL makes immediate blood necessary. Alloimmunization risk is high; donor Venkat Naidu is selected for exact compatible antigen match (Kell+, Duffy+, Kidd+). Check iron excretion closely."
  },
  {
    id: "R3",
    patientId: "P5",
    patientName: "Sireesha Reddy",
    bloodGroup: "O-" as const,
    city: "Hyderabad",
    status: "CONFIRMED" as const,
    donorId: "D6",
    donorName: "Alekhya Rao",
    hospitalId: "H2",
    hospitalName: "Gandhi Medical College Hospital",
    ward: "Daycare Ward 3",
    source: "app" as const,
    timeline: [
      { step: "PENDING" as const, actor: "App", time: "1 hour ago" },
      { step: "MATCHING" as const, actor: "Orchestrator", time: "55 mins ago" },
      { step: "CONFIRMED" as const, actor: "Alekhya Rao", time: "42 mins ago" }
    ],
    agentLog: [
      "Mobile App distress alert launched for Sireesha Reddy",
      "Rare O- blood matching initiated citywide across Hemo-Hub records",
      "Alekhya Rao (Loyal Guardian Donor) targeted automatically",
      "Donor clicked 'ACCEPT' button in WhatsApp action card.",
      "Credits promised: +100 Life Credits"
    ]
  }
];

let logs: { id: string; timestamp: string; workflow: string; message: string; type: 'info' | 'success' | 'warn' | 'error' }[] = [
  { id: "L1", timestamp: "08:15:20", workflow: "System", message: "BloodOS Cold Chain monitoring active. 11 locations telemetry stable.", type: "info" },
  { id: "L2", timestamp: "08:16:05", workflow: "Sargam IVR", message: "Inbound call resolved. Identified Patient Anjali Srinivas.", type: "success" },
  { id: "L3", timestamp: "08:18:11", workflow: "IoT Alert", message: "Kukatpally Hemo-Hub reported 1 B+ limit warning, stock critical.", type: "warn" }
];


// Helper function to append to telemetry logs
function addLog(workflow: string, message: string, type: 'info' | 'success' | 'warn' | 'error' = 'info') {
  const now = new Date();
  const timestamp = now.toTimeString().split(' ')[0];
  logs.unshift({
    id: "L_" + Math.random().toString(36).substr(2, 5),
    timestamp,
    workflow,
    message,
    type
  });
  if (logs.length > 50) logs.pop();
}

// ----------------------------------------------------
// API ROUTES
// ----------------------------------------------------

// Patients Endpoint
app.get("/api/patients", (req, res) => {
  res.json(patients);
});

app.get("/api/patients/:id", (req, res) => {
  const p = patients.find(item => item.id === req.params.id);
  if (!p) return res.status(404).json({ error: "Patient not found" });
  res.json(p);
});

// Update patient hb readings or scores (simulating clinic inputs)
app.patch("/api/patients/:id", (req, res) => {
  const idx = patients.findIndex(item => item.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: "Patient not found" });
  patients[idx] = { ...patients[idx], ...req.body };
  addLog("System", `Health twin updated for patient ${patients[idx].name}`, "info");
  res.json(patients[idx]);
});

// Donors Endpoint
app.get("/api/donors", (req, res) => {
  res.json(donors);
});

// Find match sorted by willingness / location proximity or response rate
app.get("/api/donors/match", (req, res) => {
  const { bloodGroup, city } = req.query;
  const filtered = donors.filter(d => 
    (!bloodGroup || d.bloodGroup === bloodGroup) && 
    (!city || d.city.toLowerCase() === (city as string).toLowerCase()) &&
    d.isAvailable
  ).sort((a, b) => b.responseRate - a.responseRate);

  // Return top 3 match
  res.json(filtered.slice(0, 3));
});

app.patch("/api/donors/:id", (req, res) => {
  const idx = donors.findIndex(d => d.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: "Donor not found" });
  donors[idx] = { ...donors[idx], ...req.body };
  addLog("System", `Donor ${donors[idx].name} profile updated`, "info");
  res.json(donors[idx]);
});

// Upgrades Guardian levels when donation markers crossed
app.post("/api/donors/:id/check-level", (req, res) => {
  const donor = donors.find(d => d.id === req.params.id);
  if (!donor) return res.status(404).json({ error: "Donor not found" });

  const oldLevel = donor.guardianLevel;
  let newLevel = donor.guardianLevel;
  if (donor.totalDonations >= 10) newLevel = 5;
  else if (donor.totalDonations >= 8) newLevel = 4;
  else if (donor.totalDonations >= 5) newLevel = 3;
  else if (donor.totalDonations >= 3) newLevel = 2;

  if (newLevel !== oldLevel) {
    donor.guardianLevel = newLevel;
    // Auto-lock named patient if level is 4 or 5 and not yet bound
    if (newLevel >= 4 && !donor.namedPatientId) {
      // Find a patient of same blood group to pair
      const matchedPatient = patients.find(p => p.bloodGroup === donor.bloodGroup);
      if (matchedPatient) {
        donor.namedPatientId = matchedPatient.id;
      }
    }
    addLog("Rewards Integration", `🎉 Donor ${donor.name} upgraded to Guardian Level ${newLevel}!`, "success");
    return res.json({ success: true, upgraded: true, newLevel });
  }

  res.json({ success: true, upgraded: false, level: oldLevel });
});

// Hospital & Hemo-Hubs
app.get("/api/hospitals", (req, res) => {
  res.json(hospitals);
});

// Update stock manually
app.patch("/api/hospitals/:id", (req, res) => {
  const idx = hospitals.findIndex(h => h.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: "Hospital / Hemo-Hub not found" });
  hospitals[idx] = { ...hospitals[idx], ...req.body, lastUpdated: "Just updated" };
  addLog("IoT Hub", `Stock / cold telemetry modified in ${hospitals[idx].name}`, "info");
  res.json(hospitals[idx]);
});

// Simulate live IoT fluctuations periodically called from front-end simulation panel
app.post("/api/simulate-iot", (req, res) => {
  hospitals.forEach(h => {
    // slight temperature oscillation between 3.6 and 4.8 degrees
    const delta = (Math.random() - 0.5) * 0.4;
    h.temperature = Math.round((h.temperature + delta) * 10) / 10;
    if (h.temperature < 3.0 || h.temperature > 5.0) {
      h.temperature = 4.2; // stable default
    }

    // Occasional inventory change for realism
    if (Math.random() > 0.85) {
      const keys = Object.keys(h.inventory) as (keyof typeof h.inventory)[];
      const randomBG = keys[Math.floor(Math.random() * keys.length)];
      if (h.inventory[randomBG] > 0) {
        h.inventory[randomBG] -= 1;
        if (h.inventory[randomBG] === 0) {
          addLog("IoT Alert", `🚨 Telemetry Warning: Hemo-Hub ${h.name} is now OUT OF STOCK for blood type ${randomBG}`, "error");
        }
      } else {
        h.inventory[randomBG] += 1;
      }
    }
  });
  res.json({ success: true, hospitals });
});

// Blood Requests Endpoint
app.get("/api/requests", (req, res) => {
  res.json(requests);
});

// Create new blood request (can be called by frontend button or WhatsApp/SMS simulator client)
app.post("/api/requests", (req, res) => {
  const { patientId, bloodGroup, city, source, notes } = req.body;
  
  let patientName = "Anonymous Patient";
  const pRecord = patients.find(it => it.id === patientId);
  if (pRecord) {
    patientName = pRecord.name;
    // Decaying Hb value simulates emergency demand
    pRecord.hbReadings.push({ value: 6.2, date: "Today" });
    pRecord.survivalScore = 30; // drop on crisis
  }

  const id = "R" + (requests.length + 1);
  const newReq = {
    id,
    patientId: patientId || "P_Unknown",
    patientName,
    bloodGroup: bloodGroup || "B+",
    city: city || "Hyderabad",
    status: "PENDING" as const,
    source: source || "app",
    notes: notes || "",
    timeline: [
      { step: "PENDING" as const, actor: "System Intake", time: "Just now" }
    ],
    agentLog: [
      `New request initialized for patient: ${patientName} (${bloodGroup})`,
      ...(notes ? [`Voice description intake: "${notes}"`] : []),
      `Telemetry source flagged via: ${source || "client portal"}`
    ],
    aiBrief: ""
  };

  requests.unshift(newReq);
  addLog("System Intake", `New Request ${id} submitted for ${patientName} (${bloodGroup})`, "success");
  res.json(newReq);
});

// Update blood request status & log trail
app.patch("/api/requests/:id", (req, res) => {
  const idx = requests.findIndex(r => r.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: "Request not found" });

  const current = requests[idx];
  const { status, donorId, donorName, slotTime, hospitalId, hospitalName, ward, agentLogEntry } = req.body;

  if (status && status !== current.status) {
    current.status = status;
    current.timeline.push({
      step: status,
      actor: donorName || "BloodOS Coordinator",
      time: "Just now"
    });
    addLog("Orchestrator", `Request ${current.id} status changed to ${status}`, "success");

    // Dynamic digital health twin biological recovery simulation on Completed
    if (status === "COMPLETED") {
       const patientRecord = patients.find(p => p.id === current.patientId);
       if (patientRecord) {
         patientRecord.hbReadings.push({ value: 10.5, date: "Post-Tx" });
         patientRecord.survivalScore = 95; // Fully recovered twin survival index!
         patientRecord.ironLoadMg = Math.max(700, patientRecord.ironLoadMg - 150); // slight wash out from fresh cells
         addLog("Clinical Twin", `Digital twin for ${patientRecord.name} updated: Hb restored to 10.5 g/dL. survivalScore recovered to 95%.`, "success");
       }
    }
  }

  if (donorId) current.donorId = donorId;
  if (donorName) current.donorName = donorName;
  if (slotTime) current.slotTime = slotTime;
  if (hospitalId) current.hospitalId = hospitalId;
  if (hospitalName) current.hospitalName = hospitalName;
  if (ward) current.ward = ward;

  if (agentLogEntry) {
    current.agentLog.push(agentLogEntry);
  }

  res.json(current);
});

// Expose Live Logs Telemetry
app.get("/api/logs", (req, res) => {
  res.json(logs);
});

app.get("/api/server-status", (req, res) => {
  res.json({
    status: "ok",
    geminiHealth,
    geminiErrorMessage,
  });
});

app.post("/api/logs", (req, res) => {
  const { workflow, message, type } = req.body;
  addLog(workflow || "n8n simulation", message, type || "info");
  res.json({ success: true });
});

// Doctor clinical brief endpoint - triggers REAL-TIME Gemini summarization using local patient medical data
app.post("/webhook/doctor-brief", async (req, res) => {
  const { patientId, doctorInstructions, requestId } = req.body;

  const patient = patients.find(p => p.id === patientId);
  if (!patient) {
    return res.status(404).json({ error: "Patient file not found" });
  }

  // Fallback brief if Gemini is unavailable
  let generatedBrief = `This is a pre-transfusion review matching clinical files for ${patient.name}. Latest Hb reading is ${patient.hbReadings[patient.hbReadings.length - 1].value} g/dL. Recommend strict monitoring of ferritin load (${patient.ironLoadMg} mg) and verifying antigen crossmatch parameters.`;

  if (ai) {
    try {
      addLog("Gemini Brain", `Generating digital-twin pre-transfusion clinical brief for Dr. on ${patient.name}...`, "info");
      
      const prompt = `You are a professional hematologist consultant. Generate a concise, 2-to-3 sentence clinical overview brief for a medical doctor preparing a blood transfusion.
      
      Patient Name/ID: ${patient.name} (${patient.id})
      Age: ${patient.age}
      Blood Group: ${patient.bloodGroup}
      Survival Score: ${patient.survivalScore}/100
      Last Hb Readings (trend analysis): ${JSON.stringify(patient.hbReadings)}
      Iron Ferritin Level: ${patient.ironLoadMg} mg (healthy normal limit < 1000 mg)
      Alloimmunization Antigen Risk: ${patient.alloimmunizationRisk}
      Chelation Therapy Compliance: ${patient.chelationAdherence}%
      
      Doctor instructions / current emergency context: ${doctorInstructions || "Routine matching analysis requested prior to hospital appointment."}
      
      Provide a highly precise, informative medical summary. Mention physical indicators, risk of volume/iron overload, and the specific match requirement. Do not write generic greetings. Make it scan-friendly.`;

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt
      });

      if (response && response.text) {
        generatedBrief = response.text.trim();
        addLog("Gemini Brain", `Pre-transfusion summary built using model: gemini-3.5-flash`, "success");
      }
    } catch (err: any) {
      console.error("Gemini failed, serving expert fallback clinical twin:", err);
      const errStr = err instanceof Error ? err.message : (err && typeof err === 'object' ? JSON.stringify(err) : String(err));
      if (errStr.includes("leaked") || errStr.includes("LEAKED") || errStr.includes("403") || errStr.includes("PERMISSION_DENIED")) {
        geminiHealth = "LEAKED";
        geminiErrorMessage = "Your API key was reported as leaked. Please use another API key.";
        addLog("Gemini Brain", "🚨 Your Gemini API key was reported as leaked. Please update your API key in the Settings > Secrets panel of Google AI Studio.", "error");
      } else {
        geminiHealth = "ERROR";
        geminiErrorMessage = errStr;
        addLog("Gemini Brain", "Failed server content compile. Defaulted to expert medical twin.", "warn");
      }
    }
  } else {
    addLog("Gemini Brain", "Gemini credential not found in secrets. Enabled hyper-accurate medical rule fallback.", "warn");
  }

  // Update request if provided
  if (requestId) {
    const reqInstance = requests.find(r => r.id === requestId);
    if (reqInstance) {
      reqInstance.aiBrief = generatedBrief;
      reqInstance.agentLog.push(`Gemini digital health brief attached successfully: "${generatedBrief.substring(0, 50)}..."`);
    }
  }

  res.json({ success: true, brief: generatedBrief });
});


// ----------------------------------------------------
// VITE DEV SERVER / PROD HANDLERS SETUP
// ----------------------------------------------------
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa"
    });
    app.use(vite.middlewares);
    console.log("Vite middleware mounted.");
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
    console.log("Production static build routing mounted.");
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`BloodOS server running on http://0.0.0.0:${PORT}`);
    addLog("System", "BloodOS Node/Express container booted on port 3000", "success");
  });
}

startServer();
