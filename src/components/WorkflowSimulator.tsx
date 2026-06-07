import React, { useState } from "react";
import { 
  Play, 
  Sparkles, 
  Send, 
  Gift, 
  Activity, 
  Terminal, 
  ExternalLink, 
  Cpu,
  Smartphone,
  RefreshCw,
  Layers,
  Radio,
  Phone,
  CalendarRange,
  UserCheck,
  ShieldPlus,
  ChevronRight,
  ClipboardCheck,
  CheckCircle2,
  AlertCircle
} from "lucide-react";
import { BloodRequest, Donor, Hospital, AutomationLog } from "../types";

interface WorkflowSimulatorProps {
  requests: BloodRequest[];
  donors: Donor[];
  hospitals: Hospital[];
  logs: AutomationLog[];
  onRefreshData: () => void;
  activeRequestId: string | null;
  setActiveRequestId: (id: string | null) => void;
}

export default function WorkflowSimulator({
  requests,
  donors,
  hospitals,
  logs,
  onRefreshData,
  activeRequestId,
  setActiveRequestId,
}: WorkflowSimulatorProps) {
  const [activeWF, setActiveWF] = useState<string>("WF1");
  const [simulating, setSimulating] = useState<string | null>(null);
  const [debugPayload, setDebugPayload] = useState<string>("Click a trigger below to simulate");

  // Multi-step End-to-End Offline Sync Merge & n8n AI Agent flow states
  const [mergeStep, setMergeStep] = useState<number>(0);
  const [isMergingFlowRunning, setIsMergingFlowRunning] = useState<boolean>(false);

  const [wfInstructions, setWfInstructions] = useState({
    doctorNote: "Patient has high iron overload. Please check chelation levels before booking."
  });

  const getWorkflowData = (wf: string) => {
    switch (wf) {
      case "WF1":
        return {
          title: "Workflow 1: Smart Match & Outbound Recruit",
          desc: "Initiated on new request intake. Automatically crawls local donor willingness indices and fires matching SMS/IVR queries.",
          endpoint: "POST /api/requests & GET /api/donors/match",
          nodes: [
            { name: "Webhook Intake", status: "input" },
            { name: "Query Available Donors", status: "process" },
            { name: "Sargam Outdial Engine", status: "active" },
            { name: "Update Status Match", status: "update" },
          ]
        };
      case "WF2":
        return {
          title: "Workflow 2: Auto Slot Booking & Scheduling",
          desc: "Triggered on donor confirmation. Resolves clinic slots automatically, secures booking, and pushes SMS dispatch status.",
          endpoint: "PATCH /api/requests/:id & PATCH /api/hospitals/:id/slots/:slotId",
          nodes: [
            { name: "Donor Confirms", status: "input" },
            { name: "Check Hospital Slots", status: "process" },
            { name: "Secure Booking", status: "active" },
            { name: "WhatsApp Dispatch", status: "update" },
          ]
        };
      case "WF3":
        return {
          title: "Workflow 3: Digital Twin & AI Brief Compiler",
          desc: "Triggers on slot finalized. Uses Gemini 3.5 Flash to crawl multi-week clinical Hb trend lines and generate a 30-second action brief.",
          endpoint: "POST /webhook/doctor-brief",
          nodes: [
            { name: "Booking Settled", status: "input" },
            { name: "Fetch Hematology Data", status: "process" },
            { name: "Gemini 3.5 Model Prompt", status: "active" },
            { name: "Doctor WhatsApp Delivery", status: "update" },
          ]
        };
      case "WF4":
        return {
          title: "Workflow 4: Transfusion Done reward trigger",
          desc: "Coordinator flags completion. n8n awards Life Credits, upgrades Guardian tiers, and delivers personalized patient appreciation letters.",
          endpoint: "PATCH /api/donors/:id & POST /api/donors/:id/check-level",
          nodes: [
            { name: "Coordinator Mark Complete", status: "input" },
            { name: "Increment Life Credits", status: "process" },
            { name: "Guardian Tier Audit", status: "active" },
            { name: "Appreciation Broadcast", status: "update" },
          ]
        };
      default:
        return null;
    }
  };

  const currentWFData = getWorkflowData(activeWF);

  // Trigger WF1: Create request or proceed matching for pending
  const triggerWF1 = async (reqId?: string) => {
    setSimulating("WF1");
    // Pick first pending request or create a new emergency mock request
    const target = reqId 
      ? requests.find(r => r.id === reqId) 
      : requests.find(r => r.status === "PENDING") || requests[0];

    const payload = {
      workflow: "WF1 - Match & Recruit",
      trigger: "Intake Matcher",
      request: target ? { id: target.id, patientName: target.patientName, bloodGroup: target.bloodGroup } : "No active requests"
    };
    setDebugPayload(JSON.stringify(payload, null, 2));

    try {
      // 1. Post log
      await fetch("/api/logs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          workflow: "n8n WF1",
          message: `Webhook intake triggered matching algorithm for request ${target?.id || "Demo"}.`,
          type: "info"
        })
      });

      if (target) {
        // Query matching donors
        const dRes = await fetch(`/api/donors/match?bloodGroup=${target.bloodGroup}&city=Hyderabad`);
        const matchingDonors = await dRes.json();
        const bestDonor = matchingDonors[0] || donors[0];

        // 2. Update request to matching state, binding candidate donor
        await fetch(`/api/requests/${target.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            status: "MATCHING",
            donorId: bestDonor.id,
            donorName: bestDonor.name,
            agentLogEntry: `n8n WF1 matched closest donor: ${bestDonor.name} (Response Rate: ${bestDonor.responseRate}%). Dispatched outbound Sargam call.`
          })
        });

        await fetch("/api/logs", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            workflow: "n8n WF1",
            message: `Outbound recruiter matching Ravi Kumar: ${bestDonor.name} has been contacted. status set to MATCHING.`,
            type: "success"
          })
        });
      }

      onRefreshData();
    } catch (err) {
      console.error(err);
    } finally {
      setTimeout(() => setSimulating(null), 1000);
    }
  };

  // Trigger WF2: Confirms donor & Books slot
  const triggerWF2 = async (reqId?: string) => {
    setSimulating("WF2");
    const target = reqId 
      ? requests.find(r => r.id === reqId) 
      : requests.find(r => r.status === "MATCHING") || requests[0];

    const payload = {
      workflow: "WF2 - Slot Securement",
      requestId: target?.id,
      donor: target?.donorName,
      status: "CONFIRMED"
    };
    setDebugPayload(JSON.stringify(payload, null, 2));

    try {
      await fetch("/api/logs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          workflow: "n8n WF2",
          message: `Donor ${target?.donorName || "Ravi Kumar"} confirmed B+ donation via WhatsApp button!`,
          type: "success"
        })
      });

      if (target) {
        // Pick first free slot from hospital Niloufer
        const hospital = hospitals[0]; // Niloufer
        const freeSlot = hospital.slots.find(s => !s.booked) || { id: "S102", time: "11:00 AM" };

        // Book slot on hospital
        const updatedSlots = hospital.slots.map(s => 
          s.id === freeSlot.id ? { ...s, booked: true, requestId: target.id, patientName: target.patientName } : s
        );

        await fetch(`/api/hospitals/${hospital.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ slots: updatedSlots })
        });

        // Update request to slotted
        await fetch(`/api/requests/${target.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            status: "CONFIRMED",
            slotTime: freeSlot.time,
            hospitalId: hospital.id,
            hospitalName: hospital.name,
            ward: hospital.ward,
            agentLogEntry: `n8n WF2 successfully booked slot ${freeSlot.time} at ${hospital.name} in ${hospital.ward}.`
          })
        });

        await fetch("/api/logs", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            workflow: "n8n WF2",
            message: `Locked slot ${freeSlot.time} for patient ${target.patientName}. WhatsApp notification delivered.`,
            type: "success"
          })
        });
      }

      onRefreshData();
    } catch (err) {
      console.error(err);
    } finally {
      setTimeout(() => setSimulating(null), 1000);
    }
  };

  // Trigger WF3: Generate Claude/Gemini Clinical Summary
  const triggerWF3 = async (reqId?: string) => {
    setSimulating("WF3");
    const target = reqId 
      ? requests.find(r => r.id === reqId) 
      : requests.find(r => r.status === "CONFIRMED") || requests[0];

    const payload = {
      workflow: "WF3 - AI Briefing Twins",
      patientId: target?.patientId,
      instructions: wfInstructions.doctorNote,
      requestId: target?.id
    };
    setDebugPayload(JSON.stringify(payload, null, 2));

    try {
      await fetch("/api/logs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          workflow: "n8n WF3",
          message: `Coded node feeding patient medical files into Gemini 3.5 intelligence engine.`,
          type: "info"
        })
      });

      if (target) {
        const res = await fetch("/webhook/doctor-brief", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            patientId: target.patientId,
            doctorInstructions: wfInstructions.doctorNote,
            requestId: target.id
          })
        });
        const details = await res.json();
        
        await fetch("/api/logs", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            workflow: "n8n WF3",
            message: `Gemini digital health twin successfully generated pre-transfusion outline: "${details.brief?.substring(0, 40)}..."`,
            type: "success"
          })
        });
      } else {
        await fetch("/webhook/doctor-brief", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            patientId: "P1",
            doctorInstructions: wfInstructions.doctorNote
          })
        });
      }

      onRefreshData();
    } catch (err) {
      console.error(err);
    } finally {
      setTimeout(() => setSimulating(null), 1000);
    }
  };

  // Trigger WF4: Award Loyalty credits and check levels
  const triggerWF4 = async (reqId?: string) => {
    setSimulating("WF4");
    const target = reqId 
      ? requests.find(r => r.id === reqId) 
      : requests.find(r => r.status === "CONFIRMED") || requests[0];

    const payload = {
      workflow: "WF4 - Rewards & Loyalty Guardian Program",
      donorId: target?.donorId,
      creditsAwarded: 100,
      impactWhatsAppPrompt: "Thank donor with a beautiful personalized emotional gratitude note"
    };
    setDebugPayload(JSON.stringify(payload, null, 2));

    try {
      if (target && target.donorId) {
        const donorItem = donors.find(d => d.id === target.donorId);
        
        await fetch("/api/logs", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            workflow: "n8n WF4",
            message: `Transfusion for request ${target.id} flagged COMPLETED. Triggering gift and credits payout.`,
            type: "info"
          })
        });

        // 1. Update request status to COMPLETED
        await fetch(`/api/requests/${target.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            status: "COMPLETED",
            donorName: target.donorName,
            agentLogEntry: `n8n WF4 marked transfusion completed. Awarded 100 Life Credits and dispatched congratulations broadcast.`
          })
        });

        // 2. Increment donor credentials
        const currentCredits = (donorItem?.lifeCredits || 0) + 100;
        const currentDonations = (donorItem?.totalDonations || 0) + 1;
        await fetch(`/api/donors/${target.donorId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            lifeCredits: currentCredits,
            totalDonations: currentDonations
          })
        });

        // 3. Post audit tier check
        const auditRes = await fetch(`/api/donors/${target.donorId}/check-level`, {
          method: "POST"
        });
        const auditStatus = await auditRes.json();

        // 4. Update logs
        await fetch("/api/logs", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            workflow: "n8n WF4",
            message: `Donor ${target.donorName} awarded 100 Credits (Wallet: ${currentCredits} PTs). Guardian Level verified: Tier ${auditStatus.newLevel || donorItem?.guardianLevel}`,
            type: "success"
          })
        });
      } else {
        await fetch("/api/logs", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            workflow: "n8n WF4",
            message: `Simulation complete. Ensure a request has a donor bound before completing transaction.`,
            type: "warn"
          })
        });
      }

      onRefreshData();
    } catch (err) {
      console.error(err);
    } finally {
      setTimeout(() => setSimulating(null), 1000);
    }
  };

  const simulatePeriodicIoT = async () => {
    try {
      await fetch("/api/simulate-iot", { method: "POST" });
      onRefreshData();
      await fetch("/api/logs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          workflow: "IoT Sensors",
          message: `IoT Cold-chain ping: temperatures and blood level logs synced across Kukatpally and Secunderabad.`,
          type: "info"
        })
      });
      onRefreshData();
    } catch (e) {
      console.error(e);
    }
  };

  const runOfflineStep = async (step: number) => {
    setMergeStep(step);
    let msg = "";
    let workflow = "Offline Merge Gateway";
    let type: "info" | "success" | "warn" | "error" = "info";
    let debugData = {};

    switch (step) {
      case 1:
        msg = "🔄 [WhatsApp Bot] Patient 'Arshad Khan' (B+) submitted an SOS request while offline. Stored locally in LocalStorage Cache Queue.";
        type = "warn";
        debugData = {
          triggeredBy: "WhatsApp Chat Bot Sim",
          status: "SIMULATED_OFFLINE",
          connection: "OFF_GRID",
          localQueueItem: {
            id: "local_983",
            patientName: "Arshad Khan",
            bloodGroup: "B+",
            city: "Hyderabad",
            notes: "Critical Thalassemia blood request - Kukatpally Ward"
          }
        };
        break;
      case 2:
        msg = "⚡ [n8n Reconnect Synced] Live network stream restored! Broadcasting 1 local queue records to Cloud server (/api/requests).";
        type = "info";
        debugData = {
          connectionState: "ONLINE",
          syncProtocol: "REST Webhook Broadcast",
          payload: {
            patientId: "P2",
            patientName: "Arshad Khan",
            bloodGroup: "B+",
            city: "Hyderabad",
            source: "WhatsApp Bot"
          }
        };
        // Trigger actual request creation so it populates our app state
        try {
          await fetch("/api/requests", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              patientId: "P2",
              bloodGroup: "B+",
              city: "Hyderabad",
              source: "WhatsApp Bot",
              notes: "Arshad Khan (B+) synced from WhatsApp Bot"
            })
          });
        } catch (e) {}
        break;
      case 3:
        msg = "🤖 [n8n AI Agent] Match webhook activated. Validating geographical parameters and recipient antigen profile.";
        type = "info";
        debugData = {
          aiModel: "Gemini 3.5 Flash JSON Parse Mode",
          extraction: {
            resolvedLat: 17.484,
            resolvedLng: 78.388,
            location: "Kukatpally, Hyderabad",
            antigenRestrictions: { kell: "Negative", duffy: "Negative" }
          }
        };
        break;
      case 4:
        msg = "🔍 [AI Agent Ranker] Searching nearby matching donors on map. Ranked Ravi Kumar (B+) as #1 optimal match (3.2km, 98% score).";
        type = "success";
        debugData = {
          algorithm: "Haversine Proximity Ranking & Response Probability Score",
          rankedCandidates: [
            { id: "D1", name: "Ravi Kumar", bloodGroup: "B+", proximityKm: 3.2, score: 0.98 },
            { id: "D2", name: "Ananya Rao", bloodGroup: "B+", proximityKm: 7.5, score: 0.81 }
          ]
        };
        break;
      case 5:
        msg = "📞 [Sargam Outdial Engine] Outbound automated warning SMS and voice IVRHook placed: 'Press 1 to confirm donation slot.'";
        type = "info";
        debugData = {
          callCenterId: "Sargam-IVR-Node",
          deliveryMethod: "Dual-Channel WhatsApp & Outbound Voice",
          phoneNumber: "+91 98485 XXXXX",
          status: "INVITING"
        };
        break;
      case 6:
        msg = "✓ [WhatsApp Confirmed] Ravi Kumar pressed 1 on voice query. Booking slot 11:30 AM at Niloufer Hospital Clinic.";
        type = "success";
        debugData = {
          donorResponse: "ACCEPTED",
          clinicReserved: "Niloufer Children Hospital",
          bookingId: "SLOT-NIL-103",
          allocatedTime: "11:30 AM"
        };
        // Update request status in our real server to showcase that the dashboard reflects everything live
        try {
          // Find the newly created Arshad Khan request
          const pendingReq = requests.find(r => r.bloodGroup === "B+" && r.status === "PENDING") || requests[0];
          if (pendingReq) {
            await fetch(`/api/requests/${pendingReq.id}`, {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                status: "CONFIRMED",
                donorId: "D1",
                donorName: "Ravi Kumar",
                slotTime: "11:30 AM",
                hospitalName: "Niloufer Children Hospital",
                agentLogEntry: "Merged offline request confirmed! Ravi Kumar paired. Bed 3 booked."
              })
            });
          }
        } catch (e) {}
        break;
      case 7:
        msg = "🩺 [Gemini Assistant] Generated clinical briefing: Patient Arshad Khan has high Fe overload. Delivered brief to Clinic Doctor on WhatsApp.";
        type = "info";
        debugData = {
          geminiService: "Google GenAI SDK Studio",
          clinicalBrief: "ALERT: Blood iron levels of recipient is 320 mcg/dL. Suggest chelation administration post-transfusion. Assigned to Dr. Keerthana.",
          channel: "WhatsApp Doctor Notification Gateway"
        };
        break;
      case 8:
        msg = "💖 [Loyalty Rewards Manager] Transfusion complete! 100 Life Points credited to Ravi Kumar. Profile upgraded to 'Thrice Protector' level.";
        type = "success";
        debugData = {
          rewardSystem: "Guardian Gamification n8n Trigger",
          pointsAdded: 100,
          currentWallet: 450,
          tierAcquired: "Thrice Protector Level 3",
          gratitudeSMS: "Thank you Ravi Kumar! Your donation saved Arshad Khan's life. We credited 100 Points to your digital twin."
        };
        // Upgrade Ravi's credits in our server!
        try {
          await fetch(`/api/donors/D1`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              lifeCredits: 450,
              totalDonations: 4
            })
          });
        } catch(e) {}
        break;
      default:
        break;
    }

    setDebugPayload(JSON.stringify(debugData, null, 2));

    try {
      await fetch("/api/logs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ workflow, message: msg, type })
      });
    } catch (e) {}

    onRefreshData();
  };

  const runFullOfflineMergeSimulation = async () => {
    if (isMergingFlowRunning) return;
    setIsMergingFlowRunning(true);
    setMergeStep(1);
    
    // Play through steps with sequential timers
    for (let i = 1; i <= 8; i++) {
      await runOfflineStep(i);
      // Wait some time for the next step so the user can easily observe the animations
      await new Promise(resolve => setTimeout(resolve, 2500));
    }
    
    setIsMergingFlowRunning(false);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4" id="simulator-grid-container">
      {/* Workflow Architecture Map */}
      <div className="lg:col-span-2 space-y-4" id="simulator-col-map">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4 glass-card shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <div>
              <div className="flex items-center gap-1.5">
                <Cpu className="h-4 w-4 text-rose-500 animate-pulse" />
                <h2 className="text-sm font-display font-semibold text-slate-800 dark:text-slate-100">
                  n8n & Sargam Integrated Automation Webhooks
                </h2>
              </div>
              <p className="text-[10px] text-slate-400 mt-0.5">
                Your backend is fully exposed for n8n to call. Choose a workflow channel and test state integration.
              </p>
            </div>
            {/* Quick switcher tabs */}
            <div className="flex bg-slate-100 dark:bg-slate-800 p-1 rounded-md gap-1 flex-wrap">
              {["WF1", "WF2", "WF3", "WF4", "OFFLINE_MERGE"].map((wf) => (
                <button
                  key={wf}
                  onClick={() => {
                    setActiveWF(wf);
                    if (wf === "OFFLINE_MERGE") {
                      setMergeStep(0);
                      setDebugPayload("Click 'Trigger Automated Merging Run' to view step-by-step payloads.");
                    } else {
                      setDebugPayload("Click a trigger below to simulate");
                    }
                  }}
                  className={`px-2 py-1 text-[10px] font-bold rounded cursor-pointer uppercase transition-all ${
                    activeWF === wf
                      ? "bg-rose-500 text-white shadow-sm"
                      : "text-slate-500 hover:text-slate-700 dark:text-slate-450 dark:hover:text-white"
                  }`}
                >
                  {wf === "OFFLINE_MERGE" ? "⚡ WhatsApp & n8n Offline Merge" : wf}
                </button>
              ))}
            </div>
          </div>

          {activeWF === "OFFLINE_MERGE" && (
            <div className="space-y-4" id="offline-merge-detailed-view">
              <div className="bg-sky-50/50 dark:bg-sky-950/20 border border-sky-100 dark:border-sky-900/50 rounded-lg p-3">
                <h3 className="text-xs font-semibold text-sky-700 dark:text-sky-400 font-display flex items-center gap-1.5">
                  <RefreshCw className="h-4 w-4 animate-spin text-sky-500" />
                  Offline-First WhatsApp & n8n AI Agent Synchronizer
                </h3>
                <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                  Demonstrates the full lifecycle when a patient requests blood offline via a Simulated WhatsApp Bot. Upon connection recovery, n8n merges database state, activates AI proximity ranking, auto-dials matching donors via Interactive IVR, confirms hospital clinic slot bookings, transmits real-time doctor briefs via Gemini, and awards loyalty points automatically.
                </p>
                <div className="flex items-center gap-2 mt-3">
                  <button
                    onClick={runFullOfflineMergeSimulation}
                    disabled={isMergingFlowRunning}
                    className="flex items-center gap-1.5 bg-sky-500 hover:bg-sky-600 active:scale-95 disabled:opacity-50 text-white font-bold text-[11px] px-3.5 py-2 rounded-md cursor-pointer transition-all shadow-md shadow-sky-500/20"
                  >
                    <Play className="h-3 w-3 fill-current" />
                    <span>{isMergingFlowRunning ? `Running Step ${mergeStep}/8...` : "Trigger Automated Merging Run"}</span>
                  </button>
                  <button
                    onClick={() => { setMergeStep(0); setDebugPayload("Select 'Trigger Automated Merging Run' or any step below to explore payload."); }}
                    className="text-[10px] text-slate-500 hover:text-slate-700 dark:text-slate-400 px-2.5 py-1.5 rounded bg-slate-100 dark:bg-slate-800"
                  >
                    Reset Flow
                  </button>
                </div>
              </div>

              {/* Dynamic steps timeline map */}
              <div className="space-y-3">
                <h4 className="text-[10px] font-bold text-slate-700 dark:text-slate-300 font-display uppercase tracking-wider">
                  Timeline of Automated State Merging ({mergeStep}/8 Steps)
                </h4>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {[
                    {
                      step: 1,
                      title: "1. WhatsApp SOS (Offline Mode)",
                      icon: <Smartphone className="h-4 w-4" />,
                      desc: "Patient Arshad Khan requests B+ blood. Cached into local offlineQueue.",
                      badge: "LocalStorage"
                    },
                    {
                      step: 2,
                      title: "2. Reconnection Handshake",
                      icon: <RefreshCw className="h-4 w-4" />,
                      desc: "Connection detected. Broadcasts queue data automatically to cloud Express server.",
                      badge: "n8n Webhook"
                    },
                    {
                      step: 3,
                      title: "3. AI Webhook Parameter Extraction",
                      icon: <Layers className="h-4 w-4" />,
                      desc: "Extracts geographic tags (Kukatpally, Hyderabad) and Kell/Duffy antigens.",
                      badge: "Gemini Node"
                    },
                    {
                      step: 4,
                      title: "4. AI Proximity Ranking Search",
                      icon: <Radio className="h-4 w-4" />,
                      desc: "Computes donor match scores. Ranks candidate 'Ravi Kumar' at top rank (3.2km).",
                      badge: "Match Engine"
                    },
                    {
                      step: 5,
                      title: "5. Sargam Call & Bot Request Dispatch",
                      icon: <Phone className="h-4 w-4" />,
                      desc: "Automated phone dialer/WhatsApp button invitations sent to top-ranked donor.",
                      badge: "IVR Outdial"
                    },
                    {
                      step: 6,
                      title: "6. Hospital Slot Securement",
                      icon: <CalendarRange className="h-4 w-4" />,
                      desc: "Donor Ravi Kumar clicks 'Accept'. Automatically locks clinic booking at Niloufer Hospital.",
                      badge: "Bed Reserved"
                    },
                    {
                      step: 7,
                      title: "7. Dr. Alert & Gemini Clinical Brief",
                      icon: <UserCheck className="h-4 w-4" />,
                      desc: "Coded node translates blood lab trends. Dispatches action briefer to ward physician.",
                      badge: "Gemini Prompt"
                    },
                    {
                      step: 8,
                      title: "8. Immediate Reward Allocators",
                      icon: <ShieldPlus className="h-4 w-4" />,
                      desc: "Crowning donor Ravi with 100 Live points & upgrade to Sovereign Guardian tier.",
                      badge: "Credits Dispatch"
                    }
                  ].map((item) => {
                    const isActive = mergeStep === item.step;
                    const isCompleted = mergeStep > item.step;
                    return (
                      <button
                        key={item.step}
                        onClick={() => runOfflineStep(item.step)}
                        className={`p-3 rounded-lg border text-left transition-all ${
                          isActive 
                            ? "bg-rose-50/50 dark:bg-rose-950/20 border-rose-500 shadow-md ring-2 ring-rose-500/20 scale-[1.01]" 
                            : isCompleted 
                            ? "bg-emerald-50/10 dark:bg-emerald-950/5 border-emerald-500/30 text-slate-800 dark:text-slate-100" 
                            : "bg-slate-50 dark:bg-slate-800/10 border-slate-200 dark:border-slate-800 text-slate-500"
                        }`}
                        title="Click to trigger this step individually"
                      >
                        <div className="flex justify-between items-center mb-1">
                          <div className="flex items-center gap-1.5 font-bold font-display text-[11px] text-slate-800 dark:text-slate-100">
                            <span className={isActive ? "text-rose-500" : isCompleted ? "text-emerald-500" : "text-slate-400"}>
                              {item.icon}
                            </span>
                            <span>{item.title}</span>
                          </div>
                          <span className={`text-[8px] font-bold uppercase font-mono px-1.5 py-0.5 rounded ${
                            isActive 
                              ? "bg-rose-500 text-white animate-pulse" 
                              : isCompleted 
                              ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400" 
                              : "bg-slate-200 dark:bg-slate-800 text-slate-400"
                          }`}>
                            {item.badge}
                          </span>
                        </div>
                        <p className="text-[10px] text-slate-500 dark:text-slate-450 leading-relaxed mb-2">
                          {item.desc}
                        </p>
                        <div className="flex justify-between items-center border-t border-slate-200/40 dark:border-slate-800/40 pt-1.5 text-[8.5px]">
                          <span className="font-mono text-slate-400">Trigger status:</span>
                          <span className={`${
                            isActive 
                              ? "text-rose-600 font-bold uppercase animate-pulse" 
                              : isCompleted 
                              ? "text-emerald-600 font-bold uppercase" 
                              : "text-slate-400 uppercase font-medium"
                          }`}>
                            {isActive ? "● Active Execution" : isCompleted ? "Completed ✓" : "Idle Pending"}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {currentWFData && (
            <div className="space-y-4" id="wf-detailed-view">
              <div className="bg-rose-50/50 dark:bg-rose-950/20 border border-rose-100 dark:border-rose-900/50 rounded-lg p-3">
                <h3 className="text-xs font-semibold text-rose-700 dark:text-rose-400 font-display">
                  {currentWFData.title}
                </h3>
                <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                  {currentWFData.desc}
                </p>
                <div className="flex items-center gap-1.5 mt-2 font-mono text-[9px] text-slate-500 dark:text-slate-400">
                  <span className="bg-slate-200 dark:bg-slate-800 px-1.5 py-0.5 rounded text-rose-600 dark:text-rose-400 font-semibold">
                    API ENDPOINT:
                  </span>
                  <span>{currentWFData.endpoint}</span>
                </div>
              </div>

              {/* Visual Node Chain */}
              <div>
                <h4 className="text-[10px] font-semibold text-slate-700 dark:text-slate-300 font-display uppercase tracking-wider mb-2.5">
                  Visual Connection Nodes
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {currentWFData.nodes.map((node, i) => (
                    <div
                      key={i}
                      className="border border-slate-200 dark:border-slate-800 rounded-lg p-2.5 bg-slate-50 dark:bg-slate-800/40 text-center relative"
                    >
                      <div className="text-[9px] font-bold text-slate-400 dark:text-slate-500 absolute top-1.5 left-2">
                        0{i + 1}
                      </div>
                      <div className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse absolute top-1.5 right-2" />
                      <div className="font-medium text-slate-800 dark:text-slate-200 text-xs mt-2 h-7 flex items-center justify-center leading-snug">
                        {node.name}
                      </div>
                      <div className="text-[9px] text-slate-400 uppercase mt-0.5">
                        {node.status}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Trigger Options */}
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap gap-2">
                {activeWF === "WF1" && (
                  <button
                    onClick={() => triggerWF1()}
                    disabled={!!simulating}
                    className="flex items-center gap-1.5 bg-rose-500 hover:bg-rose-600 active:scale-95 disabled:opacity-50 text-white font-medium text-[11px] px-3 py-1.5 rounded-md cursor-pointer transition-all shadow-sm"
                  >
                    <Play className="h-3 w-3 fill-current" />
                    <span>{simulating === "WF1" ? "Running Matcher..." : "Execute Recruitment Match (WF1)"}</span>
                  </button>
                )}

                {activeWF === "WF2" && (
                  <button
                    onClick={() => triggerWF2()}
                    disabled={!!simulating}
                    className="flex items-center gap-1.5 bg-rose-500 hover:bg-rose-600 active:scale-95 disabled:opacity-50 text-white font-medium text-[11px] px-3 py-1.5 rounded-md cursor-pointer transition-all shadow-sm"
                  >
                    <Send className="h-3 w-3" />
                    <span>{simulating === "WF2" ? "Securing Slots..." : "Execute Slot Register (WF2)"}</span>
                  </button>
                )}

                {activeWF === "WF3" && (
                  <div className="w-full space-y-2.5">
                    <div className="flex flex-col gap-1">
                      <label className="text-[10px] font-semibold text-slate-600 dark:text-slate-300">
                        Doctor instructions (passes to Gemini prompt contextualizer):
                      </label>
                      <input
                        type="text"
                        value={wfInstructions.doctorNote}
                        onChange={(e) => setWfInstructions({ doctorNote: e.target.value })}
                        className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md px-2.5 py-1.5 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-rose-500"
                        placeholder="E.g., Chelation values are extremely high..."
                      />
                    </div>
                    <button
                      onClick={() => triggerWF3()}
                      disabled={!!simulating}
                      className="flex items-center gap-1.5 bg-purple-600 hover:bg-purple-700 active:scale-95 disabled:opacity-50 text-white font-medium text-[11px] px-3 py-1.5 rounded-md cursor-pointer transition-all shadow-sm"
                    >
                      <Sparkles className="h-3 w-3 fill-purple-100" />
                      <span>{simulating === "WF3" ? "Synthesizing Brief..." : "Synthesize Gemini Clinical Twin (WF3)"}</span>
                    </button>
                  </div>
                )}

                {activeWF === "WF4" && (
                  <button
                    onClick={() => triggerWF4()}
                    disabled={!!simulating}
                    className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 active:scale-95 disabled:opacity-50 text-white font-medium text-[11px] px-3 py-1.5 rounded-md cursor-pointer transition-all shadow-sm"
                  >
                    <Gift className="h-3 w-3" />
                    <span>{simulating === "WF4" ? "Issuing Life Credits..." : "Grant Life Credits & Appreciation (WF4)"}</span>
                  </button>
                )}

                <button
                  onClick={simulatePeriodicIoT}
                  className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 active:scale-95 text-slate-700 dark:text-slate-200 font-medium text-[11px] px-3 py-1.5 rounded-md cursor-pointer transition-all"
                >
                  <Activity className="h-3 w-3" />
                  <span>Dribble IoT Temperatures & Levels</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Selected Request fast automation triggers mapping */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4 glass-card shadow-sm" id="simulator-request-fast-flows">
          <h3 className="text-xs font-semibold font-display text-slate-800 dark:text-slate-200 mb-3">
            Interactive Test Registry (Click any active patient request to fast-track automation steps)
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-600 dark:text-slate-400">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-800 pb-2 text-slate-400 font-medium">
                  <th className="py-2">PATIENT</th>
                  <th>BLOOD</th>
                  <th>CURRENT STATUS</th>
                  <th className="text-right">QUICK ACTION WEBHOOKS</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/50">
                {requests.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/20">
                    <td className="py-2 font-semibold text-slate-800 dark:text-slate-200">{r.patientName}</td>
                    <td>
                      <span className="bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 font-mono font-bold px-1 py-0.5 rounded text-[10px] border border-rose-100 dark:border-rose-900/50">
                        {r.bloodGroup}
                      </span>
                    </td>
                    <td>
                      <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider ${
                        r.status === "PENDING"
                          ? "bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 border border-amber-100 dark:border-amber-900/50"
                          : r.status === "MATCHING"
                          ? "bg-sky-50 dark:bg-sky-950/40 text-sky-600 dark:text-sky-400 border border-sky-100 dark:border-sky-900/50"
                          : r.status === "CONFIRMED"
                          ? "bg-purple-50 dark:bg-purple-950/40 text-purple-600 dark:text-purple-400 border border-purple-100 dark:border-purple-900/50"
                          : "bg-emerald-50 dark:bg-emerald-950/45 text-emerald-600 dark:text-emerald-400 border border-emerald-100 dark:border-emerald-900/50"
                      }`}>
                        <span className={`h-1 w-1 rounded-full ${
                          r.status === "PENDING" ? "bg-amber-500" : r.status === "MATCHING" ? "bg-sky-500" : r.status === "CONFIRMED" ? "bg-purple-500" : "bg-emerald-500"
                        }`} />
                        {r.status}
                      </span>
                    </td>
                    <td className="text-right py-1.5 space-x-1.5">
                        {r.status === "PENDING" && (
                          <button
                            onClick={() => triggerWF1(r.id)}
                            className="text-[9px] bg-sky-500 hover:bg-sky-600 text-white font-medium px-2 py-0.5 rounded cursor-pointer"
                          >
                            Trigger Match (WF1)
                          </button>
                        )}
                        {r.status === "MATCHING" && (
                          <button
                            onClick={() => triggerWF2(r.id)}
                            className="text-[9px] bg-purple-500 hover:bg-purple-600 text-white font-medium px-2 py-0.5 rounded cursor-pointer"
                          >
                            Book Slot (WF2)
                          </button>
                        )}
                        {r.status === "CONFIRMED" && (
                          <>
                            <button
                              onClick={() => triggerWF3(r.id)}
                              className="text-[9px] bg-purple-600 hover:bg-purple-700 text-white font-medium px-2 py-0.5 rounded cursor-pointer mr-1"
                            >
                              Gemini Twin (WF3)
                            </button>
                            <button
                              onClick={() => triggerWF4(r.id)}
                              className="text-[9px] bg-emerald-600 hover:bg-emerald-700 text-white font-medium px-2 py-0.5 rounded cursor-pointer"
                            >
                              Complete Transfusion (WF4)
                            </button>
                          </>
                        )}
                        {r.status === "COMPLETED" && (
                          <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold italic">
                            All Workflows Completed ✓
                          </span>
                        )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Terminal Telemetry / Payloads */}
      <div className="space-y-4" id="simulator-terminal-col">
        {/* Terminal logs */}
        <div className="bg-[#0b0f19] text-[#71bbff] font-mono rounded-lg p-3.5 border border-slate-800 shadow-xl overflow-hidden flex flex-col h-[350px]">
          <div className="flex items-center justify-between border-b border-slate-850 pb-2.5 mb-2.5 shrink-0">
            <div className="flex items-center gap-1.5">
              <Terminal className="h-3.5 w-3.5 text-rose-500" />
              <span className="text-[10px] uppercase tracking-wider text-slate-300 font-semibold font-display">
                Live Automation Logs
              </span>
            </div>
            <div className="flex gap-1">
              <span className="h-1.5 w-1.5 rounded-full bg-rose-500" />
              <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            </div>
          </div>
          <div className="font-mono text-[10px] overflow-y-auto space-y-1.5 flex-grow pr-1">
            {logs.map((log) => (
              <div key={log.id} className="leading-relaxed border-l-2 pl-1.5 border-slate-800">
                <span className="text-slate-500 select-none">[{log.timestamp}]</span>{" "}
                <span className="text-rose-400 font-semibold">[{log.workflow}]</span>{" "}
                <span className={`
                  ${log.type === "success" ? "text-emerald-400" : ""}
                  ${log.type === "warn" ? "text-amber-400" : ""}
                  ${log.type === "error" ? "text-red-400" : ""}
                  ${log.type === "info" ? "text-slate-300" : ""}
                `}>
                  {log.message}
                </span>
              </div>
            ))}
            {logs.length === 0 && (
              <div className="text-slate-500 text-center py-10 italic">
                Logs empty. Run telemetry update above.
              </div>
            )}
          </div>
        </div>

        {/* JSON Outgoing Inspector */}
        <div className="bg-[#0c0d12] text-slate-300 p-3.5 rounded-lg border border-slate-800 h-[280px] overflow-hidden flex flex-col">
          <div className="flex items-center justify-between border-b border-slate-805 pb-2.5 mb-2.5 shrink-0">
            <div className="flex items-center gap-1.5">
              <ExternalLink className="h-3.5 w-3.5 text-sky-500" />
              <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-300 font-display">
                Webhook Inspector JSON Payload
              </span>
            </div>
          </div>
          <pre className="text-[10px] font-mono text-emerald-400 flex-grow overflow-auto bg-black/40 p-2.5 rounded-md">
            {debugPayload}
          </pre>
        </div>
      </div>
    </div>
  );
}
