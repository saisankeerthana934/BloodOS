import React, { useEffect, useState } from "react";

import { 
  Heart, 
  ShieldCheck, 
  AlertCircle, 
  Wifi, 
  WifiOff, 
  Menu,
  Activity,
  Cpu,
  User,
  HeartHandshake,
  Clock,
  Building,
  Stethoscope,
  CloudUpload,
  Trash2,
  X,
  Database
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

import { Patient, Donor, BloodRequest, Hospital, AutomationLog } from "./types";
import ThemeToggle from "./components/ThemeToggle";
import PatientView from "./components/PatientView";
import DonorView from "./components/DonorView";
import DoctorView from "./components/DoctorView";
import AdminView from "./components/AdminView";
import HospitalView from "./components/HospitalView";
import WorkflowSimulator from "./components/WorkflowSimulator";
import Login from "./components/Login";
import DonorHeatmap from "./components/DonorHeatmap";
import NotificationHub from "./components/NotificationHub";

export default function App() {
  const [currentUser, setCurrentUser] = useState<{
    role: "patient" | "donor" | "doctor" | "admin" | "hospital";
    id: string;
    name: string;
    bloodGroup?: string;
  } | null>(() => {
    const saved = localStorage.getItem("bloodos_session");
    if (!saved) return null;
    const parsed = JSON.parse(saved);
    if (parsed.role === "medical") {
      parsed.role = "doctor"; // safe fallback
    }
    return parsed;
  });
  const [
dashboard,
setDashboard
] = useState<any>(
null
);
  const [activeRole, setActiveRole] = useState<"patient" | "donor" | "doctor" | "admin" | "hospital">(() => {
    const saved = localStorage.getItem("bloodos_session");
    if (saved) {
      const r = JSON.parse(saved).role;
      return r === "medical" ? "doctor" : r;
    }
    return "patient";
  });

  const [adminSubTab, setAdminSubTab] = useState<"kanban" | "automation">("kanban");

  useEffect(() => {
    if (currentUser) {
      setActiveRole(currentUser.role);
    }
  }, [currentUser]);

  const handleLogout = () => {
    setCurrentUser(null);
    localStorage.removeItem("bloodos_session");
  };

  const [walkthroughStep, setWalkthroughStep] = useState<number>(0);
  const [isWfProcessing, setIsWfProcessing] = useState<boolean>(false);
  const [activeRequestId, setActiveRequestId] = useState<string | null>(null);
  const [isOffline, setIsOffline] = useState<boolean>(false);
  const [offlineQueue, setOfflineQueue] = useState<{
    id: string;
    type: "CREATE_REQUEST" | "UPDATE_DONOR" | "UPDATE_REQUEST_STATUS" | "UPDATE_HOSPITAL";
    description: string;
    payload: any;
  }[]>(() => {
    const saved = localStorage.getItem("bloodos_offline_queue");
    return saved ? JSON.parse(saved) : [];
  });
  const [prevOffline, setPrevOffline] = useState<boolean>(false);
  const [showSyncToast, setShowSyncToast] = useState<boolean>(false);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [syncStatusMsg, setSyncStatusMsg] = useState<string | null>(null);

  const addToQueue = (change: {
    type: "CREATE_REQUEST" | "UPDATE_DONOR" | "UPDATE_REQUEST_STATUS" | "UPDATE_HOSPITAL";
    description: string;
    payload: any;
  }) => {
    const newChange = {
      ...change,
      id: Math.random().toString(36).substring(2, 9)
    };
    setOfflineQueue(prev => {
      const updated = [...prev, newChange];
      localStorage.setItem("bloodos_offline_queue", JSON.stringify(updated));
      return updated;
    });
  };

  const handleSyncOfflineQueue = async () => {
    if (offlineQueue.length === 0) return;
    setIsSyncing(true);
    setSyncStatusMsg("Uploading local cache...");
    try {
      for (const item of offlineQueue) {
        if (item.type === "CREATE_REQUEST") {
          const { patientId, bloodGroup, city, source, notes } = item.payload;
          await fetch("/api/requests", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ patientId, bloodGroup, city, source, notes })
          });
        } else if (item.type === "UPDATE_DONOR") {
          const { donorId, fields } = item.payload;
          await fetch(`/api/donors/${donorId}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(fields)
          });
        } else if (item.type === "UPDATE_REQUEST_STATUS") {
          const { requestId, status } = item.payload;
          await fetch(`/api/requests/${requestId}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ status })
          });
        } else if (item.type === "UPDATE_HOSPITAL") {
          const { hospitalId, fields } = item.payload;
          await fetch(`/api/hospitals/${hospitalId}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(fields)
          });
        }
      }
      setSyncStatusMsg("Sync complete!");
      setOfflineQueue([]);
      localStorage.removeItem("bloodos_offline_queue");
      await refreshAllState();
      setTimeout(() => {
        setShowSyncToast(false);
        setSyncStatusMsg(null);
      }, 2000);
    } catch (e) {
      console.error("Sync failed:", e);
      setSyncStatusMsg("Failed to sync some items. Keeping in queue.");
    } finally {
      setIsSyncing(false);
    }
  };

  const handleDiscardOfflineQueue = () => {
    setOfflineQueue([]);
    localStorage.removeItem("bloodos_offline_queue");
    setShowSyncToast(false);
    refreshAllState();
  };

  useEffect(() => {
    if (!isOffline && prevOffline) {
      if (offlineQueue.length > 0) {
        setShowSyncToast(true);
      }
    }
    setPrevOffline(isOffline);
  }, [isOffline, offlineQueue.length]);
  const [loading, setLoading] = useState<boolean>(true);
  const [errorStatus, setErrorStatus] = useState<string | null>(null);
  const [geminiStatus, setGeminiStatus] = useState<string>("CHECKING");

  // Core fullstack state
  const [patients, setPatients] = useState<Patient[]>([]);
  const [donors, setDonors] = useState<Donor[]>([]);
  const [requests, setRequests] = useState<BloodRequest[]>([]);
  const [hospitals, setHospitals] = useState<Hospital[]>([]);
  const [logs, setLogs] = useState<AutomationLog[]>([]);

  // Telemetry fetching
  const refreshAllState = async () => {
    if (isOffline) {
      // Load from localStorage cache
      const cachedPatients = localStorage.getItem("bloodos_cached_patients");
      const cachedDonors = localStorage.getItem("bloodos_cached_donors");
      const cachedRequests = localStorage.getItem("bloodos_cached_requests");
      const cachedHospitals = localStorage.getItem("bloodos_cached_hospitals");
      const cachedLogs = localStorage.getItem("bloodos_cached_logs");

      if (cachedPatients) setPatients(JSON.parse(cachedPatients));
      if (cachedDonors) setDonors(JSON.parse(cachedDonors));
      if (cachedRequests) setRequests(JSON.parse(cachedRequests));
      if (cachedHospitals) setHospitals(JSON.parse(cachedHospitals));
      if (cachedLogs) setLogs(JSON.parse(cachedLogs));
      setLoading(false);
      return;
    }

    try {
      setErrorStatus(null);
      
      // Fetch server status alongside other variables
      try {
        const statusRes = await fetch("/api/server-status");
        if (statusRes.ok) {
          const statusData = await statusRes.json();
          setGeminiStatus(statusData.geminiHealth);
        }
      } catch (errStatus) {
        // quiet fallback
      }

      const [ptRes, donorRes, reqRes, hospRes, logRes] = await Promise.all([
        fetch("/api/patients"),
        fetch("/api/donors"),
        fetch("/api/requests"),
        fetch("/api/hospitals"),
        fetch("/api/logs")
      ]);

      const [ptData, donorData, reqData, hospData, logData] = await Promise.all([
        ptRes.json(),
        donorRes.json(),
        reqRes.json(),
        hospRes.json(),
        logRes.json()
      ]);

      setPatients(ptData);
      setDonors(donorData);
      setRequests(reqData);
      setHospitals(hospData);
      setLogs(logData);

      // Save to cache
      localStorage.setItem("bloodos_cached_patients", JSON.stringify(ptData));
      localStorage.setItem("bloodos_cached_donors", JSON.stringify(donorData));
      localStorage.setItem("bloodos_cached_requests", JSON.stringify(reqData));
      localStorage.setItem("bloodos_cached_hospitals", JSON.stringify(hospData));
      localStorage.setItem("bloodos_cached_logs", JSON.stringify(logData));
      
    } catch (err) {
      // API endpoints initializing or offline. Quietly fallback to localized structures dynamically.
      setErrorStatus("API connection offline; local sandbox active.");
      
      const cachedPatients = localStorage.getItem("bloodos_cached_patients");
      if (cachedPatients) {
        try {
          setPatients(JSON.parse(cachedPatients));
          setDonors(JSON.parse(localStorage.getItem("bloodos_cached_donors") || "[]"));
          setRequests(JSON.parse(localStorage.getItem("bloodos_cached_requests") || "[]"));
          setHospitals(JSON.parse(localStorage.getItem("bloodos_cached_hospitals") || "[]"));
          setLogs(JSON.parse(localStorage.getItem("bloodos_cached_logs") || "[]"));
        } catch (parseErr) {
          // Soft error handling
        }
      } else {
        // Feed graceful, life-saving mock records instantly so layout is fully visual
        const fallbackPatients: Patient[] = [
          {
            id: "P1",
            name: "Keerthi Rao",
            age: 11,
            bloodGroup: "B+",
            phone: "+91 98480 12051",
            hbReadings: [
              { value: 9.8, date: "Apr 15" },
              { value: 8.9, date: "Apr 29" },
              { value: 7.9, date: "May 13" },
              { value: 6.8, date: "May 27" }
            ],
            ironLoadMg: 1850,
            survivalScore: 48,
            predictedNextTx: "June 10",
            alloimmunizationRisk: "Medium",
            chelationAdherence: 64,
            preferredHospitalId: "H1"
          },
          {
            id: "P2",
            name: "Pranav Chandra",
            age: 15,
            bloodGroup: "O+",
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
            alloimmunizationRisk: "Low",
            chelationAdherence: 92,
            preferredHospitalId: "H2"
          },
          {
            id: "P3",
            name: "Anjali Srinivas",
            age: 7,
            bloodGroup: "A+",
            phone: "+91 98480 34810",
            hbReadings: [
              { value: 9.2, date: "Apr 10" },
              { value: 8.1, date: "Apr 24" },
              { value: 7.0, date: "May 08" },
              { value: 6.1, date: "May 22" }
            ],
            ironLoadMg: 2400,
            survivalScore: 32,
            predictedNextTx: "June 05",
            alloimmunizationRisk: "High",
            chelationAdherence: 45,
            preferredHospitalId: "H1"
          }
        ];

        const fallbackDonors: Donor[] = [
          {
            id: "D1",
            name: "Ravi Kumar",
            phone: "+91 98480 12345",
            bloodGroup: "B+",
            city: "Hyderabad",
            lat: 17.385,
            lng: 78.486,
            antigenProfile: { kell: "Kell-", duffy: "Fya-", kidd: "Jka+" },
            lifeCredits: 450,
            totalDonations: 4,
            guardianLevel: 2,
            isAvailable: true,
            language: "Telugu",
            responseRate: 96,
            lastDonationDate: "2026-03-10"
          },
          {
            id: "D2",
            name: "Sandhya Rani",
            phone: "+91 98480 23456",
            bloodGroup: "O+",
            city: "Hyderabad",
            lat: 17.448,
            lng: 78.381,
            antigenProfile: { kell: "Kell-", duffy: "Fya+", kidd: "Jka-" },
            lifeCredits: 820,
            totalDonations: 8,
            guardianLevel: 3,
            isAvailable: true,
            language: "Telugu",
            responseRate: 98,
            lastDonationDate: "2026-02-15"
          }
        ];

        const fallbackHospitals: Hospital[] = [
          {
            id: "H1",
            name: "Niloufer Children's Hospital",
            city: "Hyderabad",
            ward: "Thalassemia Block B",
            type: "hospital",
            inventory: { "A+": 12, "A-": 2, "B+": 8, "B-": 1, "O+": 15, "O-": 4, "AB+": 6, "AB-": 0 },
            temperature: 4.1,
            lastUpdated: "Just now",
            slots: [
              { id: "S101", time: "09:00 AM", booked: true, requestId: "R1", patientName: "Keerthi Rao" },
              { id: "S102", time: "11:00 AM", booked: false }
            ]
          }
        ];

        const fallbackRequests: BloodRequest[] = [
          {
            id: "R1",
            patientId: "P1",
            patientName: "Keerthi Rao",
            bloodGroup: "B+",
            city: "Hyderabad",
            status: "PENDING",
            source: "whatsapp",
            timeline: [{ step: "PENDING", actor: "WhatsApp Bot", time: "3 mins ago" }],
            agentLog: ["Patient requested transfusion support via WhatsApp"]
          }
        ];

        setPatients(fallbackPatients);
        setDonors(fallbackDonors);
        setRequests(fallbackRequests);
        setHospitals(fallbackHospitals);
        setLogs([]);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshAllState();
    // Simulate minor background telemetry updates every 15 seconds to look dynamic
    const timer = setInterval(() => {
      if (!isOffline) {
        fetch("/api/simulate-iot", { method: "POST" })
          .then(() => refreshAllState())
          .catch(() => {});
      }
    }, 15000);
    return () => clearInterval(timer);
  }, [isOffline]);

  // Actions
  const handleCreateRequest = async (patientId: string, bg: string, city: string, source: string, notes?: string) => {
    if (isOffline) {
      // Simulate offline addition
      const tempId = "R_MOCK_" + Math.random().toString(36).substr(2, 5);
      const newMockRequest: BloodRequest = {
        id: tempId,
        patientId,
        patientName: patients.find(p => p.id === patientId)?.name || "Patient",
        bloodGroup: bg as any,
        city,
        status: "PENDING",
        source: source as any,
        notes: notes || "",
        timeline: [{ step: "PENDING", actor: "Offline queue manager", time: "Just now (Cashed)" }],
        agentLog: [
          "Alert created offline. Sync pending.",
          ...(notes ? [`Voice description intake: "${notes}"`] : [])
        ]
      };
      
      const nextRequests = [newMockRequest, ...requests];
      setRequests(nextRequests);
      localStorage.setItem("bloodos_cached_requests", JSON.stringify(nextRequests));

      const pName = patients.find(p => p.id === patientId)?.name || "Patient";
      addToQueue({
        type: "CREATE_REQUEST",
        description: `Create distress ${bg} alert for ${pName}`,
        payload: { patientId, bloodGroup: bg, city, source, notes }
      });
      return;
    }

    try {
      await fetch("/api/requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ patientId, bloodGroup: bg, city, source, notes })
      });
      refreshAllState();
    } catch (e) {
      console.error(e);
    }
  };

  const handleUpdateDonor = async (donorId: string, fields: Partial<Donor>) => {
    if (isOffline) {
      const nextDonors = donors.map(d => d.id === donorId ? { ...d, ...fields } : d);
      setDonors(nextDonors);
      localStorage.setItem("bloodos_cached_donors", JSON.stringify(nextDonors));

      const dName = donors.find(d => d.id === donorId)?.name || "Donor";
      const affectedKeys = Object.keys(fields).join(", ");
      addToQueue({
        type: "UPDATE_DONOR",
        description: `Update profile (${affectedKeys}) for guardian ${dName}`,
        payload: { donorId, fields }
      });
      return;
    }

    try {
      await fetch(`/api/donors/${donorId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(fields)
      });
      refreshAllState();
    } catch (e) {
      console.error(e);
    }
  };

  const handleUpdateRequestStatus = async (requestId: string, status: BloodRequest['status']) => {
    if (isOffline) {
      const nextRequests = requests.map(r => r.id === requestId ? { ...r, status } : r);
      setRequests(nextRequests as any);
      localStorage.setItem("bloodos_cached_requests", JSON.stringify(nextRequests));

      const req = requests.find(r => r.id === requestId);
      const pName = req ? req.patientName : "Patient";
      addToQueue({
        type: "UPDATE_REQUEST_STATUS",
        description: `Set status to ${status} for ${pName}`,
        payload: { requestId, status }
      });
      return;
    }

    try {
      await fetch(`/api/requests/${requestId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status })
      });
      refreshAllState();
    } catch (e) {
      console.error(e);
    }
  };

  const handleUpdateHospital = async (hospitalId: string, fields: Partial<Hospital>) => {
    if (isOffline) {
      const nextHospitals = hospitals.map(h => h.id === hospitalId ? { ...h, ...fields } : h);
      setHospitals(nextHospitals);
      localStorage.setItem("bloodos_cached_hospitals", JSON.stringify(nextHospitals));

      const hName = hospitals.find(h => h.id === hospitalId)?.name || "Hospital";
      addToQueue({
        type: "UPDATE_HOSPITAL",
        description: `Update daycare slot allocations for ${hName}`,
        payload: { hospitalId, fields }
      });
      return;
    }

    try {
      await fetch(`/api/hospitals/${hospitalId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(fields)
      });
      refreshAllState();
    } catch (e) {
      console.error(e);
    }
  };

  const handleFulfillTransfusion = async (reqId: string) => {
    try {
      // Call standard reward triggers via endpoint
      await fetch(`/api/requests/${reqId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: "COMPLETED",
          agentLogEntry: "Hospital marked transfusion completed. Life credits and awards calculated."
        })
      });
      refreshAllState();
    } catch (e) {
      console.error(e);
    }
  };

  const handleTriggerGeminiBrief = async (patientId: string, instructions: string, requestId?: string): Promise<string> => {
    try {
      const res = await fetch("/webhook/doctor-brief", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ patientId, doctorInstructions: instructions, requestId })
      });
      const data = await res.json();
      refreshAllState();
      return data.brief;
    } catch (err) {
      return "Unable to consult Gemini. Please check connection filters.";
    }
  };

  const startWalkthrough = () => {
    setWalkthroughStep(1);
    setActiveRole("patient");
  };

  const executeWalkthroughStep = async () => {
    if (isOffline) {
      alert("Please toggle simulated Online mode in the header to run live automation webhooks!");
      return;
    }

    setIsWfProcessing(true);
    try {
      if (walkthroughStep === 1) {
        // Step 1: Distress Blood Alert Intake for Keerthi Rao (B+)
        await fetch("/api/requests", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ patientId: "P1", bloodGroup: "B+", city: "Hyderabad", source: "app" })
        });
        await fetch("/api/logs", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            workflow: "n8n Intake",
            message: "Guided walkthrough step: launched B+ distress alert for Keerthi Rao.",
            type: "info"
          })
        });
        await refreshAllState();
        setActiveRole("patient");
        setWalkthroughStep(2);
      } 
      else if (walkthroughStep === 2) {
        // Step 2: Trigger Matchmaking (WF1)
        const targetReq = requests.find(r => r.patientId === "P1" && r.status === "PENDING") || requests[0];
        if (targetReq) {
          const dRes = await fetch("/api/donors/match?bloodGroup=B+&city=Hyderabad");
          const matches = await dRes.json();
          const bestDonor = matches[0] || donors[0];

          await fetch(`/api/requests/${targetReq.id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              status: "MATCHING",
              donorId: bestDonor.id,
              donorName: bestDonor.name,
              agentLogEntry: `n8n WF1 matched donor Kalyan Krishna (B+) successfully. Dispatching WhatsApp prompt.`
            })
          });

          await fetch("/api/logs", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              workflow: "n8n WF1",
              message: `Recruiting compatible guardian Ravi Kumar: Outreach signal sent.`,
              type: "success"
            })
          });
        }
        await refreshAllState();
        setActiveRole("admin"); // view intake match kanban logs instantly
        setWalkthroughStep(3);
      } 
      else if (walkthroughStep === 3) {
        // Step 3: Secure Daycare Clinic Appointment Slot (WF2)
        const targetReq = requests.find(r => r.patientId === "P1" && r.status === "MATCHING") || requests[0];
        if (targetReq) {
          const hospital = hospitals[0]; // Niloufer Children's Hospital
          const freeSlot = hospital.slots.find(s => !s.booked) || { id: "S102", time: "11:00 AM" };

          const updatedSlots = hospital.slots.map(s => 
            s.id === freeSlot.id ? { ...s, booked: true, requestId: targetReq.id, patientName: targetReq.patientName } : s
          );

          await fetch(`/api/hospitals/${hospital.id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ slots: updatedSlots })
          });

          await fetch(`/api/requests/${targetReq.id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              status: "CONFIRMED",
              slotTime: freeSlot.time,
              hospitalId: hospital.id,
              hospitalName: hospital.name,
              ward: hospital.ward,
              agentLogEntry: `n8n WF2 successfully booked slot ${freeSlot.time} at ${hospital.name}.`
            })
          });

          await fetch("/api/logs", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              workflow: "n8n WF2",
              message: `Locked slot ${freeSlot.time} for patient Keerthi Rao. WhatsApp dispatch queued.`,
              type: "success"
            })
          });
        }
        await refreshAllState();
        setWalkthroughStep(4);
      } 
      else if (walkthroughStep === 4) {
        // Step 4: Generate doctor's Gemini Pre-briefing outline (WF3)
        const targetReq = requests.find(r => r.patientId === "P1" && r.status === "CONFIRMED") || requests[0];
        if (targetReq) {
          await fetch("/webhook/doctor-brief", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              patientId: "P1",
              doctorInstructions: "Guided walkthrough mode review: analyze ferritin load trend relative to upcoming dose size.",
              requestId: targetReq.id
            })
          });

          await fetch("/api/logs", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              workflow: "n8n WF3",
              message: `Gemini 3.5 generated customized digital twin clinical pre-briefing outline.`,
              type: "success"
            })
          });
        }
        await refreshAllState();
        setWalkthroughStep(5);
      } 
      else if (walkthroughStep === 5) {
        // Step 5: Mark care cycle COMPLETE & payout credits / levels (WF4)
        const targetReq = requests.find(r => r.patientId === "P1" && r.status === "CONFIRMED") || requests[0];
        if (targetReq) {
          await fetch(`/api/requests/${targetReq.id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              status: "COMPLETED",
              donorName: targetReq.donorName || "Ravi Kumar",
              agentLogEntry: "Walkthrough marked complete. Awarded 100 Life Credits and updated digital health twin index."
            })
          });

          const raviId = "D1";
          const ravi = donors.find(d => d.id === raviId);
          await fetch(`/api/donors/${raviId}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              lifeCredits: (ravi?.lifeCredits || 450) + 100,
              totalDonations: (ravi?.totalDonations || 4) + 1
            })
          });

          await fetch(`/api/donors/${raviId}/check-level`, { method: "POST" });
        }
        await refreshAllState();
        setWalkthroughStep(6);
      } 
      else {
        // Reset walkthrough
        setWalkthroughStep(1);
        setActiveRole("patient");
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsWfProcessing(false);
    }
  };

  return (
    <div className="min-h-screen high-density-bg text-slate-800 dark:text-slate-100 flex flex-col transition-colors duration-300">
      
      {/* Platform Navigation Header */}
      <header className="border-b border-slate-200 dark:border-slate-800/80 bg-white/90 dark:bg-slate-900/95 sticky top-0 z-40 px-4 py-2.5 shrink-0 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="h-8 w-8 bg-rose-500 rounded-lg flex items-center justify-center shadow-md shadow-rose-500/20 pulsate">
            <Heart className="h-4.5 w-4.5 text-white fill-white" />
          </div>
          <div>
            <h1 className="text-sm font-display font-bold uppercase tracking-wider text-slate-800 dark:text-slate-100 flex items-center gap-1.5 leading-none">
              BloodOS <span className="text-[9px] bg-rose-500 text-white font-semibold font-sans px-1.5 py-0.5 rounded uppercase tracking-normal leading-relaxed">Continuous Care</span>
            </h1>
            <p className="text-[9px] text-slate-400 dark:text-slate-500 font-mono mt-0.5">
              Thalassemia digital twins & automated micro-recruitments
            </p>
          </div>
        </div>

        {/* Global theme and simulated offline switch */}
        <div className="flex items-center gap-2">
          
          {offlineQueue.length > 0 && (
            <button
              onClick={() => setShowSyncToast(prev => !prev)}
              className="flex items-center gap-1 px-2.5 py-1 rounded-md border border-purple-500/30 text-purple-600 dark:text-purple-400 bg-purple-500/10 text-[10px] font-semibold hover:bg-purple-500/20 cursor-pointer transition-all animate-pulse"
              title="View pending unsynced offline changes"
              id="unsynced-queue-indicator"
            >
              <Database className="h-3.5 w-3.5 animate-bounce" />
              <span>{offlineQueue.length} Pending</span>
            </button>
          )}

          {/* Simulated Network status switcher */}
          <button
            onClick={() => setIsOffline(!isOffline)}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[10px] font-semibold cursor-pointer transition-all ${
              isOffline
                ? "bg-amber-500/10 border-amber-500/30 text-amber-500 hover:bg-amber-500/20"
                : "bg-slate-50 border-slate-200 dark:bg-slate-800 dark:border-slate-750 text-slate-600 dark:text-slate-300 hover:bg-slate-100"
            }`}
            title="Simulate network status (Online/Offline cache caching)"
            id="network-simulation-toggle"
          >
            {isOffline ? (
              <>
                <WifiOff className="h-3.5 w-3.5 text-amber-500" />
                <span>Simulated Offline</span>
              </>
            ) : (
              <>
                <Wifi className="h-3.5 w-3.5 text-emerald-500" />
                <span>Simulated Online</span>
              </>
            )}
          </button>

          {currentUser && (
            <div className="flex items-center gap-2 border-r border-slate-200 dark:border-slate-800 pr-3 mr-1" id="authenticated-user-badge">
              <div className="h-6 w-6 rounded-full bg-rose-100 dark:bg-rose-955/40 text-rose-600 dark:text-rose-400 flex items-center justify-center font-bold text-[10px] uppercase border border-rose-200 dark:border-rose-900/50">
                {currentUser.name.charAt(0)}
              </div>
              <div className="text-left hidden md:block">
                <span className="text-[10px] font-bold text-slate-800 dark:text-slate-250 leading-none block">
                  {currentUser.name}
                </span>
                <span className="text-[8px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest font-mono mt-0.5 block">
                  {currentUser.role === "patient" ? "Patient" : currentUser.role === "donor" ? "Guardian" : currentUser.role === "doctor" ? "Clinical Doctor" : currentUser.role === "admin" ? "Systems Admin" : "Hospital Desk"} ({currentUser.id})
                </span>
              </div>
              <button
                onClick={handleLogout}
                className="ml-2 px-2 py-1 rounded bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/20 dark:hover:bg-rose-950/50 border border-rose-200 dark:border-rose-905/40 text-[9px] font-bold text-rose-600 dark:text-rose-450 cursor-pointer transition-all active:scale-95"
                title="Exit Gatekeeper"
              >
                Sign Out
              </button>
            </div>
          )}

          <ThemeToggle />
        </div>
      </header>

      {/* Offline indicators */}
      {isOffline && (
        <div className="bg-amber-500 text-white text-[10px] py-1 px-4 font-mono font-bold text-center">
          ⚠️ OFFLINE MODE ACTIVE • TELEMETRY QUERIES AND REPLICATED n8n MUTATIONS COMMITTED TO DISK STORAGE
        </div>
      )}

      {geminiStatus === "LEAKED" && (
        <div className="bg-red-500 text-white text-[10px] py-1.5 px-4 font-mono font-bold text-center flex items-center justify-center gap-2">
          <span>⚠️ GEMINI API KEY SECURITY FLAG: YOUR KEY IS REPORTED AS LEAKED. PRE-TRANSFUSION CLINICAL OUTLINES STILL RUN VIA AUTONOMOUS FALLBACK CLINICAL TWIN. PLEASE UPDATE YOUR API KEY IN THE GOOGLE AI STUDIO SETTINGS &gt; SECRETS DIALOG.</span>
        </div>
      )}

      {/* Primary Role Switcher rail panel (Simulation Inspect Mode for everybody) */}
      {currentUser && (
        <nav className="bg-slate-50 dark:bg-slate-955 border-b border-slate-200/60 dark:border-slate-800/80 shrink-0 px-4 py-1.5 flex flex-col md:flex-row items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest font-mono">
            <Cpu className="h-3.5 w-3.5 text-rose-500" />
            <span>Sandbox Viewer Perspective:</span>
          </div>
          <div className="flex p-0.5 bg-slate-100 dark:bg-slate-900/60 rounded-lg gap-0.5 overflow-x-auto max-w-full" id="roles-nav-group">
            <button
              onClick={() => setActiveRole("patient")}
              className={`px-4 py-1 flex items-center gap-1.5 text-xs font-semibold rounded-md cursor-pointer transition-all ${
                activeRole === "patient"
                  ? "bg-rose-500 text-white shadow-sm font-bold"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-white/60 dark:hover:bg-slate-800"
              }`}
            >
              <User className="h-3.5 w-3.5" />
              <span>Patient View</span>
            </button>

            <button
              onClick={() => setActiveRole("donor")}
              className={`px-4 py-1 flex items-center gap-1.5 text-xs font-semibold rounded-md cursor-pointer transition-all ${
                activeRole === "donor"
                  ? "bg-amber-500 text-white shadow-sm font-bold"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-white/60 dark:hover:bg-slate-800"
              }`}
            >
              <HeartHandshake className="h-3.5 w-3.5" />
              <span>Donor View</span>
            </button>

            <button
              onClick={() => setActiveRole("doctor")}
              className={`px-4 py-1 flex items-center gap-1.5 text-xs font-semibold rounded-md cursor-pointer transition-all ${
                activeRole === "doctor"
                  ? "bg-indigo-500 text-white shadow-sm font-bold"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-white/60 dark:hover:bg-slate-800"
              }`}
            >
              <Stethoscope className="h-3.5 w-3.5" />
              <span>Doctor View</span>
            </button>

            <button
              onClick={() => setActiveRole("admin")}
              className={`px-4 py-1 flex items-center gap-1.5 text-xs font-semibold rounded-md cursor-pointer transition-all ${
                activeRole === "admin"
                  ? "bg-emerald-500 text-white shadow-sm font-bold"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-white/60 dark:hover:bg-slate-800"
              }`}
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>Admin Console</span>
            </button>

            <button
              onClick={() => setActiveRole("hospital")}
              className={`px-4 py-1 flex items-center gap-1.5 text-xs font-semibold rounded-md cursor-pointer transition-all ${
                activeRole === "hospital"
                  ? "bg-blue-500 text-white shadow-sm font-bold"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-white/60 dark:hover:bg-slate-800"
              }`}
            >
              <Building className="h-3.5 w-3.5" />
              <span>Hospital Storage</span>
            </button>
          </div>
        </nav>
      )}

      {/* Main layout container viewport */}
      <main className="flex-grow p-4 md:p-5 max-w-7xl w-full mx-auto" id="bloodos-main-applet-panel">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-24 text-slate-400 font-mono text-xs gap-3" id="loader-panel">
            <Heart className="h-8 w-8 text-rose-500 animate-spin" />
            <span>Syncing telemetry databases from Express server...</span>
          </div>
        ) : !currentUser ? (
          <Login
            patients={patients}
            donors={donors}
            onLoginSuccess={(session) => {
              setCurrentUser(session);
              localStorage.setItem("bloodos_session", JSON.stringify(session));
            }}
          />
        ) : (
          <div id="active-viewport" className="space-y-4">
            {/* Interactive Guided Automation Walkthrough Assistant (Simulated Mode active for all roles) */}
            {currentUser && (
              <>
                {walkthroughStep === 0 ? (
                  <div className="bg-gradient-to-r from-red-550/10 to-purple-550/10 dark:from-red-950/10 dark:to-purple-950/10 border border-slate-200 dark:border-slate-800 border-dashed p-4 rounded-xl flex flex-col md:flex-row items-center justify-between gap-4 shadow-sm mb-4" id="simulation-welcome-bar">
                    <div className="space-y-1 text-center md:text-left">
                      <div className="flex items-center gap-2 justify-center md:justify-start">
                        <span className="h-2 w-2 rounded-full bg-rose-500 animate-ping" />
                        <h3 className="text-xs font-bold font-display uppercase tracking-wider text-rose-500 flex items-center gap-1">
                          Interactive Automation Guide
                        </h3>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 max-w-2xl leading-relaxed">
                        New to BloodOS? Initiate a structured 5-step test cycle to see how n8n and Gemini cooperate to alert donors, allocate cold stock, compile briefings, and reward blood guardians.
                      </p>
                    </div>
                    <button
                      onClick={startWalkthrough}
                      className="bg-rose-500 hover:bg-rose-600 font-bold text-white text-xs px-4 py-2 rounded-lg cursor-pointer transition-all active:scale-95 shadow-sm shadow-rose-500/10 text-center shrink-0"
                    >
                      Start Walkthrough Simulation
                    </button>
                  </div>
                ) : (
                  <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 rounded-xl shadow-sm mb-4 space-y-4" id="simulation-stepper-panel">
                    <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2.5">
                      <div className="flex items-center gap-2">
                        <span className="bg-rose-100 dark:bg-rose-955 text-rose-600 dark:text-rose-450 text-[10px] uppercase font-bold px-2 py-0.5 rounded">
                          Demo Guide
                        </span>
                        <span className="text-xs font-bold text-slate-800 dark:text-slate-100">
                          Step {walkthroughStep > 5 ? 5 : walkthroughStep} of 5: {
                            walkthroughStep === 1 ? "Emergency Intake Alert" :
                            walkthroughStep === 2 ? "Antigen Match-making (WF1)" :
                            walkthroughStep === 3 ? "Secure Daycare Spot (WF2)" :
                            walkthroughStep === 4 ? "Gemini Clinical Briefing (WF3)" :
                            walkthroughStep === 5 ? "Fulfill & Issue Rewards (WF4)" : "Cycle Completed Successfully!"
                          }
                        </span>
                      </div>
                      <button
                        onClick={() => setWalkthroughStep(0)}
                        className="text-[10px] font-semibold text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                      >
                        Exit Guide
                      </button>
                    </div>

                    {/* Stepper bubbles visual progress */}
                    <div className="grid grid-cols-5 gap-2 max-w-xl mx-auto" id="walkthrough-bullets">
                      {[1, 2, 3, 4, 5].map((sNum) => {
                        const isActive = walkthroughStep === sNum;
                        const isCompleted = walkthroughStep > sNum;
                        return (
                          <div key={sNum} className="flex flex-col items-center space-y-1.5">
                            <div
                              className={`h-6 w-6 rounded-full flex items-center justify-center font-mono text-xs font-bold transition-all ${
                                isActive
                                  ? "bg-rose-500 text-white ring-4 ring-rose-500/10 pulsate"
                                  : isCompleted
                                  ? "bg-emerald-500 text-white"
                                  : "bg-slate-100 dark:bg-slate-850 text-slate-400 dark:text-slate-650"
                              }`}
                            >
                              {isCompleted ? "✓" : sNum}
                            </div>
                            <span className="hidden sm:inline text-[9px] font-medium text-slate-400 font-sans text-center truncate w-full">
                              {sNum === 1 ? "Distress" : sNum === 2 ? "Match" : sNum === 3 ? "Book Slot" : sNum === 4 ? "AI Brief" : "Reward"}
                            </span>
                          </div>
                        );
                      })}
                    </div>

                    {/* Step Content & CTA button */}
                    <div className="bg-slate-50 dark:bg-slate-950 p-3.5 rounded-lg flex flex-col md:flex-row items-center justify-between gap-3 border border-slate-100 dark:border-slate-850">
                      <div className="space-y-1 text-center md:text-left">
                        <p className="text-xs font-medium text-slate-700 dark:text-slate-300">
                          {walkthroughStep === 1 && "Thalassemia patient Keerthi Rao is experiencing hemoglobin vital decay (6.8 g/dL). Initiate Step 1 to trigger local blood distress telemetry."}
                          {walkthroughStep === 2 && "Crisis recorded! Next, we need compatible B+ blood. Launch the n8n recruitment match-making call to discover antigen-matching donors."}
                          {walkthroughStep === 3 && "Willing matching guardian Ravi Kumar accepted the WhatsApp intake! Run Step 3 to book daycare slot 11:00 AM at Niloufer Hospital."}
                          {walkthroughStep === 4 && "Slot locked! Before the transfusion, trigger Gemini 3.5 to compile a clinical pre-briefing outline using her hematology trend logs."}
                          {walkthroughStep === 5 && "Dossier review completed. Run Step 5 to complete the transfusion: we restore Keerthi's hemoglobin line and grant Ravi 100 Life Credit points."}
                          {walkthroughStep === 6 && "Walkthrough completed successfully! You can witness Keerthi's hemoglobin chart recover to 10.5 g/dL on the Patient tab. Ravi was also leveled up!"}
                        </p>
                        {walkthroughStep < 6 && (
                          <p className="text-[10px] text-slate-400 font-mono">
                            Triggered Actions: {
                              walkthroughStep === 1 ? "POST /api/requests" :
                              walkthroughStep === 2 ? "n8n Outbound Antigen match" :
                              walkthroughStep === 3 ? "Hospital Slot Booking" :
                              walkthroughStep === 4 ? "Gemini clinician brief compilation" :
                              "Credit rewards allocation"
                            }
                          </p>
                        )}
                      </div>

                      <div className="shrink-0 flex gap-2">
                        <button
                          disabled={isWfProcessing}
                          onClick={executeWalkthroughStep}
                          className="bg-slate-900 dark:bg-slate-100 dark:text-slate-900 hover:bg-slate-850 dark:hover:bg-white text-white font-bold text-xs px-4 py-2 rounded-lg cursor-pointer transition-all flex items-center gap-1.5 shadow active:scale-95 disabled:opacity-60"
                        >
                          {isWfProcessing ? (
                            <>
                              <span className="h-3 w-3 border-2 border-slate-400 border-t-white dark:border-t-slate-900 rounded-full animate-spin" />
                              <span>Simulating...</span>
                            </>
                          ) : (
                            <>
                              <span>{
                                walkthroughStep === 1 ? "🚨 Launch Red Alert" :
                                walkthroughStep === 2 ? "🔍 Search Matching Donors" :
                                walkthroughStep === 3 ? "⚡ Allocate Clinic Slot" :
                                walkthroughStep === 4 ? "🤖 Compile Gemini Dossier" :
                                walkthroughStep === 5 ? "🎉 Complete Transfusion" : "🔄 Restart Walkthrough"
                              }</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}

            {activeRole === "patient" && (
              <PatientView
                patients={patients}
                requests={requests}
                donors={donors}
                hospitals={hospitals}
                onCreateRequest={handleCreateRequest}
                isOffline={isOffline}
                loggedInPatientId={currentUser.role === "patient" ? currentUser.id : undefined}
              />
            )}

            {activeRole === "donor" && (
              <DonorView
                donors={donors}
                patients={patients}
                hospitals={hospitals}
                onUpdateDonor={handleUpdateDonor}
                isOffline={isOffline}
                loggedInDonorId={currentUser.role === "donor" ? currentUser.id : undefined}
              />
            )}

            {activeRole === "doctor" && (
              <DoctorView
                patients={patients}
                requests={requests}
                isOffline={isOffline}
                onTriggerGeminiBrief={handleTriggerGeminiBrief}
              />
            )}

            {activeRole === "hospital" && (
              <HospitalView
                hospitals={hospitals}
                onUpdateHospital={handleUpdateHospital}
                isOffline={isOffline}
                onFulfillTransfusion={handleFulfillTransfusion}
              />
            )}

            {activeRole === "admin" && (
              <div className="space-y-4" id="admin-workspace-tabs">
                {/* Admin Subtabs Bar */}
                <div className="flex border-b border-slate-205 dark:border-slate-800 overflow-x-auto gap-1 py-1" id="admin-subtabs">
                  <button
                    onClick={() => setAdminSubTab("kanban")}
                    className={`flex items-center gap-2 px-4 py-2 text-xs font-semibold border-b-2 cursor-pointer transition-all ${
                      adminSubTab === "kanban"
                        ? "border-emerald-500 text-emerald-500 font-bold"
                        : "border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
                    }`}
                  >
                    <ShieldCheck className="h-4 w-4" />
                    <span>Intake & Matchmaking Kanban</span>
                  </button>

                  <button
                    onClick={() => setAdminSubTab("automation")}
                    className={`flex items-center gap-2 px-4 py-2 text-xs font-semibold border-b-2 cursor-pointer transition-all ${
                      adminSubTab === "automation"
                        ? "border-purple-650 text-purple-600 font-bold"
                        : "border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
                    }`}
                  >
                    <Cpu className="h-4 w-4" />
                    <span>n8n Flows & Webhooks</span>
                  </button>
                </div>

                <div className="pt-2">
                  {adminSubTab === "kanban" ? (
                    <AdminView
                      requests={requests}
                      donors={donors}
                      hospitals={hospitals}
                      onUpdateRequestStatus={handleUpdateRequestStatus}
                      isOffline={isOffline}
                    />
                  ) : (
                    <WorkflowSimulator
                      requests={requests}
                      donors={donors}
                      hospitals={hospitals}
                      logs={logs}
                      onRefreshData={refreshAllState}
                      activeRequestId={activeRequestId}
                      setActiveRequestId={setActiveRequestId}
                    />
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </main>

      {/* Humblest footer */}
      <footer className="py-4 border-t border-slate-200 dark:border-slate-800 text-center text-[10px] text-slate-400 dark:text-slate-500 shrink-0 font-mono">
         BloodOS Core • Integrated n8n Automation Engine Pro
      </footer>

      {/* Auto-Sync Notification Toast */}
      <AnimatePresence>
        {showSyncToast && offlineQueue.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 50, scale: 0.95 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
            className="fixed bottom-5 right-5 z-50 max-w-sm w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xl shadow-slate-200/50 dark:shadow-slate-950/50 overflow-hidden flex flex-col"
            id="autosync-toast"
          >
            {/* Header */}
            <div className="bg-gradient-to-r from-purple-600 to-indigo-600 text-white px-4 py-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CloudUpload className="h-4 w-4 animate-pulse" />
                <span className="text-xs font-bold font-display uppercase tracking-wider">
                  Auto-Sync Offline Changes
                </span>
              </div>
              <button
                onClick={() => setShowSyncToast(false)}
                className="text-white/80 hover:text-white transition-colors cursor-pointer"
                title="Dismiss Toast"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Body */}
            <div className="p-4 space-y-3 max-h-[300px] overflow-y-auto">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                You have <strong className="text-slate-800 dark:text-slate-200 font-bold">{offlineQueue.length} queued local changes</strong> recorded while Simulated Offline. Ensure your connection is ready to broadcast updates to the server.
              </p>

              {/* Items List */}
              <div className="space-y-1.5 border border-slate-100 dark:border-slate-800 rounded-lg p-2 bg-slate-50/50 dark:bg-slate-950/40">
                {offlineQueue.map((item) => (
                  <div key={item.id} className="flex gap-2 items-start text-[11px] leading-relaxed py-1 border-b border-slate-100/60 dark:border-slate-800/65 last:border-0" id={`queue-item-${item.id}`}>
                    <span className="h-2 w-2 rounded-full bg-purple-500 shrink-0 mt-1" />
                    <span className="text-slate-600 dark:text-slate-300 font-sans">
                      {item.description}
                    </span>
                  </div>
                ))}
              </div>

              {syncStatusMsg && (
                <div className="text-[10px] text-center font-mono py-1 rounded bg-slate-105 dark:bg-slate-950 text-slate-500 dark:text-slate-400">
                  ⚡ {syncStatusMsg}
                </div>
              )}
            </div>

            {/* Actions Footer */}
            <div className="bg-slate-50 dark:bg-slate-950 border-t border-slate-100 dark:border-slate-800 p-3 flex gap-2 justify-end">
              <button
                onClick={handleDiscardOfflineQueue}
                disabled={isSyncing}
                className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 hover:bg-rose-50 hover:text-rose-600 hover:border-rose-200 dark:hover:bg-rose-950/20 dark:hover:text-rose-450 dark:hover:border-rose-900/40 text-[10px] font-bold transition-all flex items-center gap-1 cursor-pointer disabled:opacity-50"
                id="discard-queue-button"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Discard Queue</span>
              </button>

              <button
                onClick={handleSyncOfflineQueue}
                disabled={isSyncing}
                className="px-4.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[10px] font-bold transition-all flex items-center gap-1.5 shadow shadow-indigo-600/10 cursor-pointer disabled:opacity-50 min-w-[110px] justify-center"
                id="push-queue-button"
              >
                {isSyncing ? (
                  <>
                    <span className="h-3 w-3 border-2 border-slate-400 border-t-white rounded-full animate-spin shrink-0" />
                    <span>Pushing...</span>
                  </>
                ) : (
                  <>
                    <CloudUpload className="h-3.5 w-3.5" />
                    <span>Push Changes</span>
                  </>
                )}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Global Real-time Broadcast Notifications Coordinator */}
      <NotificationHub
        requests={requests}
        logs={logs}
        isOffline={isOffline}
        currentUser={currentUser}
      />
    </div>
  );
}
