import React, { useState } from "react";
import { KanbanSquare, BarChart, Layers, HelpCircle, ArrowRight, AlertTriangle, BadgeAlert, Plus, MoveRight, CheckCircle, Smartphone } from "lucide-react";
import { BloodRequest, Donor, Hospital } from "../types";

interface AdminViewProps {
  requests: BloodRequest[];
  donors: Donor[];
  hospitals: Hospital[];
  onUpdateRequestStatus: (requestId: string, status: BloodRequest['status']) => void;
  isOffline: boolean;
}

export default function AdminView({
  requests,
  donors,
  hospitals,
  onUpdateRequestStatus,
  isOffline,
}: AdminViewProps) {
  const [activeTab, setActiveTab] = useState<"kanban" | "hubs" | "map">("kanban");

  // Filter requests by column status
  const pendingRequests = requests.filter(r => r.status === "PENDING");
  const matchingRequests = requests.filter(r => r.status === "MATCHING");
  const confirmedRequests = requests.filter(r => r.status === "CONFIRMED" || r.status === "SLOT_BOOKED");
  const doneRequests = requests.filter(r => r.status === "COMPLETED");

  // Sum up city-wide stock totals from hospitals and hubs
  const totalStock = { "A+": 0, "A-": 0, "B+": 0, "B-": 0, "O+": 0, "O-": 0, "AB+": 0, "AB-": 0 };
  hospitals.forEach(h => {
    Object.keys(h.inventory).forEach((bg) => {
      totalStock[bg as keyof typeof totalStock] += h.inventory[bg as keyof typeof totalStock] || 0;
    });
  });

  // Calculate fulfillment stats
  const activeRequestsCount = requests.filter(r => r.status !== "COMPLETED").length;
  const completedTodayCount = requests.filter(r => r.status === "COMPLETED").length;
  const overallFulfillmentRate = requests.length > 0
    ? Math.round((requests.filter(r => r.status === "COMPLETED").length / requests.length) * 100)
    : 100;

  return (
    <div className="space-y-4" id="admin-analytics-master">
      {/* Top dashboard KPI metrics banner */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5" id="admin-stats-grid">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-3.5 rounded-lg shadow-sm text-left">
          <span className="text-[9px] uppercase font-bold text-slate-400">Distress Alerts Active</span>
          <div className="text-xl font-semibold font-display text-rose-500 mt-1 flex items-center gap-1 leading-none">
            {activeRequestsCount}
            <span className="h-1.5 w-1.5 rounded-full bg-rose-500 animate-ping" />
          </div>
          <p className="text-[9px] text-slate-400 mt-0.5">Requiring donor match searches</p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-3.5 rounded-lg shadow-sm text-left">
          <span className="text-[9px] uppercase font-bold text-slate-400">Transfusions Completed</span>
          <div className="text-xl font-semibold font-display text-emerald-500 mt-1 leading-none">
            {completedTodayCount}
          </div>
          <p className="text-[9px] text-slate-400 mt-0.5">Through automated n8n pipeline</p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-3.5 rounded-lg shadow-sm text-left">
          <span className="text-[9px] uppercase font-bold text-slate-400">Fulfillment Ratio</span>
          <div className="text-xl font-semibold font-display text-sky-500 mt-1 leading-none">
            {overallFulfillmentRate}%
          </div>
          <p className="text-[9px] text-slate-400 mt-0.5">Platform performance metric</p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-3.5 rounded-lg shadow-sm text-left">
          <span className="text-[9px] uppercase font-bold text-slate-400">n8n Coordinator Latency</span>
          <div className="text-xl font-semibold font-display text-indigo-500 mt-1 leading-none">
            ~12 sec
          </div>
          <p className="text-[9px] text-slate-400 mt-0.5">Average workflow execution speed</p>
        </div>
      </div>

      {/* Switch selectors */}
      <div className="flex bg-slate-100 dark:bg-slate-850 p-1 rounded-lg w-fit gap-0.5">
        <button
          onClick={() => setActiveTab("kanban")}
          className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer transition-all ${
            activeTab === "kanban"
              ? "bg-white dark:bg-slate-700 text-rose-500 shadow-sm"
              : "text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
          }`}
        >
          <KanbanSquare className="h-3.5 w-3.5" />
          <span>Active Request Kanban</span>
        </button>

        <button
          onClick={() => setActiveTab("hubs")}
          className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer transition-all ${
            activeTab === "hubs"
              ? "bg-white dark:bg-slate-700 text-rose-500 shadow-sm"
              : "text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
          }`}
        >
          <Layers className="h-3.5 w-3.5" />
          <span>Hemo-Hub Cold Storages</span>
        </button>
      </div>

      {/* Tab 1: Kanban Board */}
      {activeTab === "kanban" && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 items-start" id="kanban-grid-cols">
          {/* Column PENDING */}
          <div className="bg-slate-50 dark:bg-slate-900/40 p-3 border border-slate-200 dark:border-slate-800 rounded-lg space-y-3">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-2.5 font-semibold text-slate-800 dark:text-slate-200 text-xs">
              <span className="uppercase tracking-wider">01 • Pending Distress</span>
              <span className="bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400 px-2 py-0.5 rounded text-[10px] font-bold">
                {pendingRequests.length}
              </span>
            </div>
            
            <div className="space-y-2.5">
              {pendingRequests.map((r) => (
                <div key={r.id} className="bg-white dark:bg-slate-950 p-3 rounded-lg border border-slate-200/85 dark:border-slate-850 space-y-2.5 shadow-sm hover:border-rose-500 transition-all">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono text-slate-400 font-bold">{r.id}</span>
                    <span className="bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 font-mono font-bold px-1.5 py-0.5 rounded text-[10px] border border-rose-100 dark:border-rose-900/50">
                      {r.bloodGroup}
                    </span>
                  </div>
                  <h4 className="text-xs font-bold text-slate-800 dark:text-slate-100">{r.patientName}</h4>
                  
                  <div className="flex items-center justify-between pt-0.5 text-[10px] text-slate-400 uppercase font-mono">
                    <span className="flex items-center gap-1">
                      <Smartphone className="h-3 w-3 text-emerald-500" />
                      {r.source}
                    </span>
                    <span>Hyderabad</span>
                  </div>

                  <button
                    onClick={() => onUpdateRequestStatus(r.id, "MATCHING")}
                    className="w-full mt-2 bg-slate-100 font-semibold dark:bg-slate-800 hover:bg-rose-500 hover:text-white dark:hover:bg-rose-600 text-slate-700 dark:text-slate-200 text-xs py-1.5 rounded-md transition-all flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <span>Match Donor</span>
                    <MoveRight className="h-3 w-3" />
                  </button>
                </div>
              ))}

              {pendingRequests.length === 0 && (
                <div className="text-center py-6 text-xs text-slate-400 italic">No pending alerts</div>
              )}
            </div>
          </div>

          {/* Column MATCHING */}
          <div className="bg-slate-50 dark:bg-slate-900/40 p-3 border border-slate-200 dark:border-slate-800 rounded-lg space-y-3">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-2.5 font-semibold text-slate-800 dark:text-slate-200 text-xs">
              <span className="uppercase tracking-wider">02 • Pairing Candidate</span>
              <span className="bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400 px-2 py-0.5 rounded text-[10px] font-bold">
                {matchingRequests.length}
              </span>
            </div>

            <div className="space-y-2.5">
              {matchingRequests.map((r) => (
                <div key={r.id} className="bg-white dark:bg-slate-950 p-3 rounded-lg border border-slate-200/85 dark:border-slate-850 space-y-2.5 shadow-sm hover:border-rose-500 transition-all">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono text-slate-400 font-bold">{r.id}</span>
                    <span className="bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 font-mono font-bold px-1.5 py-0.5 rounded text-[10px] border border-rose-100 dark:border-rose-900/50">
                      {r.bloodGroup}
                    </span>
                  </div>
                  <h4 className="text-xs font-bold text-slate-800 dark:text-slate-100">{r.patientName}</h4>
                  
                  <div className="bg-rose-50/50 dark:bg-rose-950/20 p-2 rounded border border-rose-100/50 dark:border-rose-900 text-[10px] text-slate-500 dark:text-slate-400">
                    <span className="font-bold">Contacting match:</span> {r.donorName || "Searching indices"}
                  </div>

                  <button
                    onClick={() => onUpdateRequestStatus(r.id, "CONFIRMED")}
                    className="w-full mt-2 bg-slate-100 font-semibold dark:bg-slate-800 hover:bg-rose-500 hover:text-white dark:hover:bg-rose-600 text-slate-700 dark:text-slate-200 text-xs py-1.5 rounded-md transition-all flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <span>Simulate Accept</span>
                    <MoveRight className="h-3 w-3" />
                  </button>
                </div>
              ))}

              {matchingRequests.length === 0 && (
                <div className="text-center py-6 text-xs text-slate-400 italic">No matching pipelines</div>
              )}
            </div>
          </div>

          {/* Column CONFIRMED / SLOTTED */}
          <div className="bg-slate-50 dark:bg-slate-900/40 p-3 border border-slate-200 dark:border-slate-800 rounded-lg space-y-3">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-2.5 font-semibold text-slate-800 dark:text-slate-200 text-xs">
              <span className="uppercase tracking-wider">03 • Booking Locked</span>
              <span className="bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400 px-2 py-0.5 rounded text-[10px] font-bold">
                {confirmedRequests.length}
              </span>
            </div>

            <div className="space-y-2.5">
              {confirmedRequests.map((r) => (
                <div key={r.id} className="bg-white dark:bg-slate-950 p-3 rounded-lg border border-slate-200/85 dark:border-slate-850 space-y-2.5 shadow-sm hover:border-slate-400 transition-all">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono text-slate-400 font-bold">{r.id}</span>
                    <span className="bg-purple-100 text-purple-600 dark:bg-purple-950/40 dark:text-purple-400 font-mono font-bold px-1.5 py-0.5 rounded text-[10px] border border-purple-200/50 dark:border-purple-900/50">
                      {r.bloodGroup}
                    </span>
                  </div>
                  <h4 className="text-xs font-bold text-slate-800 dark:text-slate-100">{r.patientName}</h4>
                  
                  <div className="bg-slate-50 dark:bg-slate-900/60 p-2 rounded text-[10px] text-slate-500 dark:text-slate-400 border border-slate-100 dark:border-slate-800 space-y-0.5">
                    <div><span className="font-bold">Clinic Slot:</span> {r.slotTime || "Pending allocation"}</div>
                    <div><span className="font-bold">Center:</span> {r.hospitalName || "Rainbow Hosp"}</div>
                  </div>

                  <button
                    onClick={() => onUpdateRequestStatus(r.id, "COMPLETED")}
                    className="w-full mt-2 bg-rose-500 hover:bg-rose-600 text-white font-medium text-xs py-1.5 rounded-md transition-all flex items-center justify-center gap-1 cursor-pointer shadow-sm shadow-rose-500/15"
                  >
                    <span>Fulfill Transfusion</span>
                    <CheckCircle className="h-3 w-3" />
                  </button>
                </div>
              ))}

              {confirmedRequests.length === 0 && (
                <div className="text-center py-6 text-xs text-slate-400 italic">No slotted actions</div>
              )}
            </div>
          </div>

          {/* Column COMPLETED */}
          <div className="bg-slate-50 dark:bg-slate-900/40 p-3 border border-slate-200 dark:border-slate-800 rounded-lg space-y-3">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-2.5 font-semibold text-slate-800 dark:text-slate-200 text-xs">
              <span className="uppercase tracking-wider">04 • Completed Journey</span>
              <span className="bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400 px-2 py-0.5 rounded text-[10px] font-bold">
                {doneRequests.length}
              </span>
            </div>

            <div className="space-y-2.5 max-h-[400px] overflow-y-auto">
              {doneRequests.map((r) => (
                <div key={r.id} className="bg-white/80 dark:bg-slate-950 p-3 rounded-lg border border-emerald-100 dark:border-emerald-950/60 space-y-2.5 opacity-90 shadow-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono text-slate-400">{r.id}</span>
                    <span className="bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 font-mono font-bold px-1.5 py-0.5 rounded text-[10px]">
                      {r.bloodGroup}
                    </span>
                  </div>
                  <h4 className="text-xs font-bold text-slate-700 dark:text-slate-200 line-through">{r.patientName}</h4>
                  
                  <div className="text-[9px] text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/20 px-1.5 py-0.5 rounded inline-block font-mono">
                    ✓ Transfusion successfully booked and secured
                  </div>
                </div>
              ))}

              {doneRequests.length === 0 && (
                <div className="text-center py-8 text-xs text-slate-400 italic">No fulfillments logged today</div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Hemo-Hubs Lists */}
      {activeTab === "hubs" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4" id="hubs-grid-board">
          {/* Left Column: Hemo-Hub Inventory and telemetry */}
          <div className="lg:col-span-2 space-y-4">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4 glass-card shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <BarChart className="h-4 w-4 text-rose-500" />
                  <h3 className="text-xs font-semibold font-display text-slate-800 dark:text-slate-200">
                     Smart Hemo-Hub Distributed Telemetry Logs
                  </h3>
                </div>
                <span className="text-[9px] bg-sky-50 text-sky-600 dark:bg-sky-950/20 dark:text-sky-400 px-1.5 py-0.5 rounded font-bold font-mono border border-sky-200/50 dark:border-sky-900/50">
                  Total networks: {hospitals.filter(h => h.type === "hub").length} lockers
                </span>
              </div>

              <div className="space-y-3">
                {hospitals.filter(h => h.type === "hub").map((hub) => (
                  <div
                    key={hub.id}
                    className="p-3 border border-slate-200 dark:border-slate-800 rounded-lg bg-slate-50/50 dark:bg-slate-900/40 relative overflow-hidden"
                  >
                    {/* Temperature state alert badge color logic */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <h4 className="text-xs font-bold text-slate-800 dark:text-slate-100 font-display">
                          {hub.name}
                        </h4>
                        <p className="text-[10px] text-slate-400 mt-0.5">
                          {hub.ward} -- {hub.city} • <span className="italic">{hub.lastUpdated}</span>
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <div className="text-right">
                          <span className="text-[8px] text-slate-400 uppercase tracking-wide block">IoT Temp</span>
                          <span className={`text-[11px] font-bold font-mono ${
                            hub.temperature > 4.4 ? "text-amber-500" : "text-emerald-500"
                          }`}>{hub.temperature}°C</span>
                        </div>
                        {/* Temperature bar */}
                        <div className="h-7 w-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden relative">
                          <div
                            className={`w-full absolute bottom-0 rounded-full ${
                              hub.temperature > 4.4 ? "bg-amber-500" : "bg-emerald-500"
                            }`}
                            style={{ height: `${(hub.temperature / 8) * 100}%` }}
                          />
                        </div>
                      </div>
                    </div>

                    {/* Stock level micro meters */}
                    <div className="grid grid-cols-4 sm:grid-cols-8 gap-1.5 mt-3 pt-3 border-t border-slate-200/40 dark:border-slate-800/40 text-center font-mono text-[9px]">
                      {Object.keys(hub.inventory).map((bg) => {
                        const units = hub.inventory[bg as keyof typeof hub.inventory];
                        return (
                          <div key={bg} className="p-1 rounded bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800/80">
                            <span className="text-[8px] text-slate-400 block">{bg}</span>
                            <span className={`font-bold mt-0.5 block ${units === 0 ? "text-red-500 font-extrabold animate-pulse" : "text-slate-700 dark:text-slate-300"}`}>
                              {units}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right Column: Rebalancing queue & Expiry triggers */}
          <div className="lg:col-span-1 space-y-4" id="hubs-col-right">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4 glass-card shadow-sm">
              <div className="flex items-center gap-1.5 mb-3">
                <AlertTriangle className="text-amber-500 h-3.5 w-3.5" />
                <h3 className="text-xs font-semibold font-display text-slate-800 dark:text-slate-200">
                  Hub rebalancing Alerts
                </h3>
              </div>
              
              <div className="space-y-3">
                <div className="p-3 border border-rose-100 dark:border-rose-950/20 bg-rose-50/50 dark:bg-rose-950/10 rounded-lg shrink-0">
                  <span className="text-[9px] uppercase font-bold text-rose-500">Stock Crisis</span>
                  <p className="text-xs font-semibold text-slate-800 dark:text-slate-100 mt-0.5">HUB Secunderabad: B+ EMPTY</p>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                     Kukatpally surplus transit request triggered automatically.
                  </p>
                  <div className="mt-2.5 flex items-center justify-between">
                    <span className="bg-rose-500 text-white font-semibold text-[9px] px-1.5 py-0.5 rounded uppercase">Status: transit</span>
                    <span className="text-[9px] text-slate-400 font-mono">Fee: ₹80</span>
                  </div>
                </div>

                <div className="p-3 border border-amber-100 dark:border-amber-950/20 bg-amber-50/50 dark:bg-amber-950/10 rounded-lg shrink-0">
                  <span className="text-[9px] uppercase font-bold text-amber-500">Antigen Aging Audit</span>
                  <p className="text-xs font-semibold text-slate-800 dark:text-slate-100 mt-0.5">HUB Gachibowli: Stock 22 days</p>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                     1 unit of O- has been in transit locker. Advise swap.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
