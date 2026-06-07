import React, { useState } from "react";
import { 
  KanbanSquare, 
  Stethoscope, 
  Cpu, 
  Layers, 
  ShieldCheck, 
  ChevronRight 
} from "lucide-react";
import { Patient, Donor, BloodRequest, Hospital, AutomationLog } from "../types";
import AdminView from "./AdminView";
import DoctorView from "./DoctorView";
import HospitalView from "./HospitalView";
import WorkflowSimulator from "./WorkflowSimulator";

interface ClinicalCenterViewProps {
  patients: Patient[];
  donors: Donor[];
  requests: BloodRequest[];
  hospitals: Hospital[];
  logs: AutomationLog[];
  isOffline: boolean;
  onUpdateRequestStatus: (requestId: string, status: BloodRequest["status"]) => void;
  onUpdateHospital: (hospitalId: string, fields: Partial<Hospital>) => void;
  onFulfillTransfusion: (requestId: string) => void;
  onTriggerGeminiBrief: (patientId: string, instructions: string, requestId?: string) => Promise<string>;
  onRefreshData: () => void;
}

export default function ClinicalCenterView({
  patients,
  donors,
  requests,
  hospitals,
  logs,
  isOffline,
  onUpdateRequestStatus,
  onUpdateHospital,
  onFulfillTransfusion,
  onTriggerGeminiBrief,
  onRefreshData,
}: ClinicalCenterViewProps) {
  // Sub-tabs: "requests" | "doctors" | "hospitals" | "automation"
  const [subTab, setSubTab] = useState<"requests" | "doctors" | "hospitals" | "automation">("requests");

  const pendingCount = requests.filter(r => r.status === "PENDING").length;
  const readyBriefs = requests.filter(r => r.status === "CONFIRMED" || r.status === "SLOT_BOOKED").length;

  return (
    <div className="space-y-4" id="clinical-center-container">
      {/* Brief descriptive banner of what clinical command center manages */}
      <div className="bg-slate-50 dark:bg-slate-900/40 border border-slate-205 dark:border-slate-800 p-4 rounded-xl flex flex-col md:flex-row justify-between items-start md:items-center gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-rose-500 animate-pulse" />
            <h2 className="text-sm font-semibold text-slate-800 dark:text-slate-100 font-display">
              Continuous Care & Clinical Command Center
            </h2>
          </div>
          <p className="text-xs text-slate-400">
            Securely coordinates cold-chain inventory dispatch, patient-donor antigen matches, and Gemini digital twins.
          </p>
        </div>

        {/* Mini stats badges */}
        <div className="flex gap-2 text-[10px] font-semibold font-mono">
          <span className="bg-rose-50 dark:bg-rose-950/20 text-rose-600 dark:text-rose-400 px-2 py-1 rounded border border-rose-100/50 dark:border-rose-900/55">
            {pendingCount} Pending Alerts
          </span>
          <span className="bg-purple-50 dark:bg-purple-950/20 text-purple-600 dark:text-purple-450 px-2 py-1 rounded border border-purple-100/50 dark:border-purple-900/55">
            {readyBriefs} Appointments Slotted
          </span>
        </div>
      </div>

      {/* Sub tabs selectors */}
      <div className="flex border-b border-slate-200 dark:border-slate-800 overflow-x-auto gap-1 py-1" id="clinical-subtabs">
        <button
          onClick={() => setSubTab("requests")}
          className={`flex items-center gap-2 px-3 py-2 text-xs font-semibold border-b-2 cursor-pointer transition-all ${
            subTab === "requests"
              ? "border-rose-500 text-rose-500 font-bold"
              : "border-transparent text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
          }`}
        >
          <KanbanSquare className="h-3.5 w-3.5" />
          <span>Intake & Matchmaking Kanban</span>
        </button>

        <button
          onClick={() => setSubTab("doctors")}
          className={`flex items-center gap-2 px-3 py-2 text-xs font-semibold border-b-2 cursor-pointer transition-all ${
            subTab === "doctors"
              ? "border-rose-500 text-rose-500 font-bold"
              : "border-transparent text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
          }`}
        >
          <Stethoscope className="h-3.5 w-3.5" />
          <span>Gemini Twin Reviews</span>
        </button>

        <button
          onClick={() => setSubTab("hospitals")}
          className={`flex items-center gap-2 px-3 py-2 text-xs font-semibold border-b-2 cursor-pointer transition-all ${
            subTab === "hospitals"
              ? "border-rose-500 text-rose-500 font-bold"
              : "border-transparent text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
          }`}
        >
          <Layers className="h-3.5 w-3.5" />
          <span>Hospital Capacity & Freezers</span>
        </button>

        <button
          onClick={() => setSubTab("automation")}
          className={`flex items-center gap-2 px-3 py-2 text-xs font-semibold border-b-2 cursor-pointer transition-all ${
            subTab === "automation"
              ? "border-purple-600 text-purple-600 font-bold"
              : "border-transparent text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
          }`}
        >
          <Cpu className="h-3.5 w-3.5" />
          <span>n8n Flows & Webhooks</span>
        </button>
      </div>

      {/* Embedded Views */}
      <div className="pt-2" id="clinical-sub-viewport">
        {subTab === "requests" && (
          <AdminView
            requests={requests}
            donors={donors}
            hospitals={hospitals}
            onUpdateRequestStatus={onUpdateRequestStatus}
            isOffline={isOffline}
          />
        )}

        {subTab === "doctors" && (
          <DoctorView
            patients={patients}
            requests={requests}
            isOffline={isOffline}
            onTriggerGeminiBrief={onTriggerGeminiBrief}
          />
        )}

        {subTab === "hospitals" && (
          <HospitalView
            hospitals={hospitals}
            onUpdateHospital={onUpdateHospital}
            isOffline={isOffline}
            onFulfillTransfusion={onFulfillTransfusion}
          />
        )}

        {subTab === "automation" && (
          <WorkflowSimulator
            requests={requests}
            donors={donors}
            hospitals={hospitals}
            logs={logs}
            onRefreshData={onRefreshData}
            activeRequestId={null}
            setActiveRequestId={() => {}}
          />
        )}
      </div>
    </div>
  );
}
