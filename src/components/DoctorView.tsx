import React, { useState } from "react";
import { Stethoscope, ShieldAlert, Sparkles, AlertCircle, FileSpreadsheet, Search, BrainCircuit, X } from "lucide-react";
import { Patient, BloodRequest } from "../types";

interface DoctorViewProps {
  patients: Patient[];
  requests: BloodRequest[];
  isOffline: boolean;
  onTriggerGeminiBrief: (patientId: string, instructions: string, requestId?: string) => Promise<string>;
}

export default function DoctorView({
  patients,
  requests,
  isOffline,
  onTriggerGeminiBrief,
}: DoctorViewProps) {
  const [searchTerm, setSearchTerm] = useState <string>("");
  const [selectedRequestForBrief, setSelectedRequestForBrief] = useState<BloodRequest | null>(null);
  const [geminiInstructions, setGeminiInstructions] = useState<string>("Analyze the patient's chelation progress and Hb trend to ensure the upcoming volume dosage matches their twin velocity.");
  const [loadingBrief, setLoadingBrief] = useState<boolean>(false);

  // Scheduled transfusions (requests status CONFIRMED or SLOT_BOOKED)
  const scheduledRequests = requests.filter(r => r.status === "CONFIRMED" || r.status === "SLOT_BOOKED");

  // Patients below warning thresholds
  const alertPatients = patients.filter(p => p.survivalScore < 60);

  // Filtered complete list of patients
  const filteredPatients = patients.filter(p => 
    p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.id.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleGenerateBrief = async (req: BloodRequest) => {
    setSelectedRequestForBrief(req);
  };

  const executeGenBrief = async () => {
    if (!selectedRequestForBrief) return;
    setLoadingBrief(true);
    try {
      const brief = await onTriggerGeminiBrief(
        selectedRequestForBrief.patientId,
        geminiInstructions,
        selectedRequestForBrief.id
      );
      setSelectedRequestForBrief({ ...selectedRequestForBrief, aiBrief: brief });
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingBrief(false);
    }
  };

  return (
    <div className="space-y-4" id="doctor-view-master">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Today's Transfusions Queue */}
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4 glass-card shadow-sm">
            <div className="flex items-center gap-2 mb-4">
              <Stethoscope className="h-4 w-4 text-rose-500 animate-pulse" />
              <h3 className="text-sm font-semibold font-display text-slate-800 dark:text-slate-200">
                Today's Scheduled Transfusions & Pre-Brief Launchpad
              </h3>
            </div>

            <div className="space-y-3">
              {scheduledRequests.map((req) => (
                <div
                  key={req.id}
                  className="p-3 border border-slate-200 dark:border-slate-800 rounded-lg bg-slate-50 dark:bg-slate-900/40 hover:border-rose-500 hover:shadow-md hover:shadow-rose-500/5 transition-all flex flex-col sm:flex-row items-center justify-between gap-3"
                >
                  <div className="space-y-1 text-center sm:text-left">
                    <div className="flex items-center gap-2 justify-center sm:justify-start">
                      <span className="bg-rose-100 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 font-mono font-bold px-1.5 py-0.5 rounded text-[10px]">
                        {req.bloodGroup}
                      </span>
                      <span className="text-xs font-bold text-slate-800 dark:text-slate-100">{req.patientName}</span>
                    </div>
                    <p className="text-[10px] text-slate-400">
                      Slot: <span className="font-semibold text-slate-600 dark:text-slate-300">{req.slotTime || "Pending"}</span> • {req.hospitalName || "Niloufer Hospital Daycare"}
                    </p>
                    <p className="text-[10px] text-slate-400">
                      Matched Donor: <span className="font-semibold text-rose-500">{req.donorName || "Simulating Match"}</span>
                    </p>
                  </div>

                  <div className="shrink-0 flex items-center gap-2">
                    {req.aiBrief ? (
                      <button
                        onClick={() => handleGenerateBrief(req)}
                        className="text-[10px] bg-rose-50 text-rose-600 dark:bg-rose-950/20 dark:text-rose-400 px-3 py-1.5 rounded-md font-bold flex items-center gap-1.5 border border-rose-100 dark:border-rose-950 hover:bg-rose-100 transition-all cursor-pointer"
                      >
                        <Sparkles className="h-3 w-3 fill-current" />
                        <span>AI Twin Brief Ready</span>
                      </button>
                    ) : (
                      <button
                        onClick={() => handleGenerateBrief(req)}
                        disabled={isOffline}
                        className="text-[10px] bg-rose-500 text-white hover:bg-rose-600 px-3 py-1.5 rounded-md font-semibold flex items-center gap-1.5 shadow-sm active:scale-95 transition-all cursor-pointer"
                      >
                        <BrainCircuit className="h-3 w-3 animate-spin duration-3000" />
                        <span>Build Gemini Brief</span>
                      </button>
                    )}
                  </div>
                </div>
              ))}

              {scheduledRequests.length === 0 && (
                <div className="text-center py-10 text-slate-400 text-xs border border-dashed border-slate-200 dark:border-slate-800 rounded-lg">
                  No scheduled slot actions pending today. Trigger a confirmation workflow.
                </div>
              )}
            </div>
          </div>

          {/* Complete supervision registry index */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4 glass-card shadow-sm">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-4">
              <div className="flex items-center gap-2">
                <FileSpreadsheet className="h-4 w-4 text-slate-400" />
                <h4 className="text-sm font-semibold font-display text-slate-800 dark:text-slate-200">
                  Continuous Care twin Registry
                </h4>
              </div>
              
              {/* Search box */}
              <div className="relative w-full sm:w-auto">
                <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Query patient..."
                  className="w-full sm:w-48 bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-700/80 rounded-md pl-9 pr-3 py-1.5 text-xs text-slate-700 dark:text-slate-200 focus:outline-none focus:border-rose-500"
                />
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-100 dark:border-slate-800/80 pb-2 text-slate-400 font-medium">
                    <th className="py-2">PATIENT</th>
                    <th>SCORE</th>
                    <th>LAST HB (G/DL)</th>
                    <th>FERRITIN LOAD</th>
                    <th className="text-right font-mono">CHELATION</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-850">
                  {filteredPatients.map((p) => (
                    <tr key={p.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/20">
                      <td className="py-3">
                        <div className="font-semibold text-slate-800 dark:text-slate-200">{p.name}</div>
                        <div className="text-[10px] text-slate-400">ID: {p.id} • {p.bloodGroup}</div>
                      </td>
                      <td>
                        <span className={`font-mono font-bold text-xs ${
                          p.survivalScore < 40 ? "text-red-500" : p.survivalScore < 60 ? "text-amber-500" : "text-emerald-500"
                        }`}>
                          {p.survivalScore}/100
                        </span>
                      </td>
                      <td>
                        <span className="font-semibold text-xs text-slate-700 dark:text-slate-300">
                          {p.hbReadings[p.hbReadings.length - 1]?.value} g/dL
                        </span>
                      </td>
                      <td>
                        <span className="font-semibold text-xs text-slate-700 dark:text-slate-300">
                          {p.ironLoadMg} mg
                        </span>
                      </td>
                      <td className="text-right font-mono text-slate-500">
                        {p.chelationAdherence}% compliant
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* VitalGuard health twin alerts bar */}
        <div className="lg:col-span-1 space-y-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4 glass-card shadow-sm">
            <div className="flex items-center gap-2 mb-3">
              <ShieldAlert className="h-4 w-4 text-red-500" />
              <h3 className="text-sm font-semibold font-display text-slate-800 dark:text-slate-200">
                VitalGuard Risk Signal Alerts
              </h3>
            </div>

            <div className="space-y-3">
              {alertPatients.map((p) => (
                <div
                  key={p.id}
                  className={`p-3 border rounded-lg relative overflow-hidden ${
                    p.survivalScore < 40 
                      ? "bg-red-50/50 border-red-100 dark:bg-red-950/10 dark:border-red-900/50 text-red-700 dark:text-red-300"
                      : "bg-amber-50/50 border-amber-100 dark:bg-amber-950/10 dark:border-amber-900/50 text-amber-700 dark:text-amber-300"
                  }`}
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <h4 className="text-xs font-bold font-display">{p.name}</h4>
                      <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                        Twin survival score dropped to <span className="font-bold">{p.survivalScore}</span>.
                      </p>
                    </div>
                    <AlertCircle className={`h-4 w-4 ${p.survivalScore < 40 ? "text-red-500" : "text-amber-500"}`} />
                  </div>

                  {/* Warning labels */}
                  <div className="mt-2.5 flex items-center justify-between text-[10px] font-mono">
                    <span className="bg-white/40 dark:bg-black/30 px-2 py-0.5 rounded">
                      Ferritin: {p.ironLoadMg}mg
                    </span>
                    <span className="bg-white/40 dark:bg-black/30 px-2 py-0.5 rounded">
                      Chelation Excr: {p.chelationAdherence}%
                    </span>
                  </div>
                </div>
              ))}

              {alertPatients.length === 0 && (
                <div className="text-center py-6 text-slate-400 text-xs italic">
                  All stable. No risk triggers active.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Trigger AI Briefing modal */}
      {selectedRequestForBrief && (
        <div className="fixed inset-0 bg-slate-900/60 dark:bg-slate-950/80 flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg max-w-lg w-full overflow-hidden shadow-2xl flex flex-col">
            <div className="flex items-center justify-between bg-slate-50 dark:bg-slate-850 p-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <BrainCircuit className="h-4 w-4 text-rose-500 animate-pulse" />
                <h4 className="text-xs font-bold font-display text-slate-800 dark:text-slate-100">
                   Claude/Gemini Digital Twin Pre-Briefing Compiler
                </h4>
              </div>
              <button
                onClick={() => setSelectedRequestForBrief(null)}
                className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-4 space-y-3">
              <div className="bg-rose-50/50 dark:bg-rose-950/20 border border-rose-100 dark:border-rose-900/50 rounded-lg p-3 text-xs font-mono text-slate-600 dark:text-slate-300 leading-relaxed">
                {selectedRequestForBrief.aiBrief ? (
                  <p>{selectedRequestForBrief.aiBrief}</p>
                ) : (
                  <div className="space-y-3.5">
                    <p className="italic text-slate-400">
                       Prompt prepared using patients active hematological line logs. Ensure parameters match expectations. No active summary yet.
                    </p>
                    {loadingBrief && (
                      <div className="flex items-center gap-2 text-rose-500 font-bold animate-pulse text-[11px]">
                        <BrainCircuit className="h-4 w-4 animate-spin text-rose-500" />
                        <span>Consulting Gemini Core hematologist guidelines...</span>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {!selectedRequestForBrief.aiBrief && !loadingBrief && (
                <div className="space-y-1.5">
                  <label className="text-[10px] font-semibold text-slate-600 dark:text-slate-400">
                    Fine-tune AI expert instructions (context filters):
                  </label>
                  <textarea
                    value={geminiInstructions}
                    onChange={(e) => setGeminiInstructions(e.target.value)}
                    rows={3}
                    className="w-full bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-700 rounded-lg p-2.5 text-xs text-slate-700 dark:text-slate-200 focus:outline-none focus:border-rose-500"
                    placeholder="Enter instructions..."
                  />
                </div>
              )}
            </div>

            <div className="p-3 bg-slate-50 dark:bg-slate-850 border-t border-slate-100 dark:border-slate-800 flex justify-end gap-2.5">
              <button
                onClick={() => setSelectedRequestForBrief(null)}
                className="px-3.5 py-1.5 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 rounded-md text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                Close View
              </button>
              
              {!selectedRequestForBrief.aiBrief && (
                <button
                  disabled={loadingBrief || isOffline}
                  onClick={executeGenBrief}
                  className="px-3.5 py-1.5 bg-rose-500 hover:bg-rose-600 text-white rounded-md text-xs font-semibold flex items-center gap-1.5 active:scale-95 transition-all cursor-pointer shadow-sm disabled:opacity-50"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>{loadingBrief ? "Writing summary..." : "Confirm & Write Summary"}</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
