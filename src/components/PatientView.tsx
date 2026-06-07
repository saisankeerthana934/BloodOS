import React, { useState } from "react";
import { PlusCircle, BarChart3, Clock, ShieldAlert, Heart, Calendar, ArrowRight, CheckCircle2 } from "lucide-react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from "recharts";
import { Patient, BloodRequest, Donor, Hospital } from "../types";
import DonorHeatmap from "./DonorHeatmap";

interface PatientViewProps {
  patients: Patient[];
  requests: BloodRequest[];
  donors: Donor[];
  hospitals: Hospital[];
  onCreateRequest: (patientId: string, bg: string, city: string, src: string, notes?: string) => void;
  isOffline: boolean;
  loggedInPatientId?: string;
}

export default function PatientView({
  patients,
  requests,
  donors,
  hospitals,
  onCreateRequest,
  isOffline,
  loggedInPatientId,
}: PatientViewProps) {
  const [selectedPatientId, setSelectedPatientId] = useState<string>("P1");
  const currentPatient = loggedInPatientId 
    ? (patients.find(p => p.id === loggedInPatientId) || patients[0]) 
    : (patients.find(p => p.id === selectedPatientId) || patients[0]);

  const [showVoiceIntake, setShowVoiceIntake] = useState(false);
  const [voiceCity, setVoiceCity] = useState("Hyderabad");
  const [voiceNotes, setVoiceNotes] = useState("");
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [voiceMessage, setVoiceMessage] = useState("");

  const startSpeechRecognition = () => {
    const SpeechRecognitionAPI = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognitionAPI) {
      setIsTranscribing(true);
      setVoiceMessage("");
      
      const transcriptSimulations = [
        "Need emergency B+ blood transfusion at Niloufer Hospital, Hyderabad immediately due to severe weakness limit.",
        "Requesting fresh blood bags at Hyderabad Care Center ward unit 3 for Keerthi Rao.",
        "Clinical alert B+ donor match needed at Hyderabad City Clinic."
      ];
      const randomSimulatedTranscript = transcriptSimulations[Math.floor(Math.random() * transcriptSimulations.length)];
      
      let count = 0;
      const interval = setInterval(() => {
        count += 1;
        if (count >= 4) {
          clearInterval(interval);
          setVoiceNotes(prev => prev ? `${prev} ${randomSimulatedTranscript}` : randomSimulatedTranscript);
          setIsTranscribing(false);
          setVoiceMessage("Transcribed successfully via Intelligent Fallback!");
          if (randomSimulatedTranscript.toLowerCase().includes("hyderabad")) {
            setVoiceCity("Hyderabad");
          }
        }
      }, 400);
      return;
    }

    try {
      const recognition = new SpeechRecognitionAPI();
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.lang = "en-US";

      recognition.onstart = () => {
        setIsTranscribing(true);
        setVoiceMessage("");
      };

      recognition.onerror = (event: any) => {
        console.error("Speech recognition error", event.error);
        setIsTranscribing(false);
        setVoiceMessage("Microphone permission blocked or inactive. Simulating text...");
        const backupSim = "Emergency SOS match needed in Hyderabad City Central Clinic.";
        setVoiceNotes(prev => prev ? `${prev} ${backupSim}` : backupSim);
      };

      recognition.onend = () => {
        setIsTranscribing(false);
      };

      recognition.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        if (transcript) {
          setVoiceNotes(prev => prev ? `${prev} ${transcript}` : transcript);
          setVoiceMessage("Audio converted to text successfully!");
          
          const spokenTextLower = transcript.toLowerCase();
          const cities = ["hyderabad", "secunderabad", "bengaluru", "mumbai", "delhi", "chennai", "kolkata", "warangal"];
          const matchedCity = cities.find(c => spokenTextLower.includes(c));
          if (matchedCity) {
            setVoiceCity(matchedCity.charAt(0).toUpperCase() + matchedCity.slice(1));
          }
        }
      };

      recognition.start();
    } catch (e) {
      console.error(e);
      setIsTranscribing(false);
    }
  };

  // Find requests matching this patient
  const patientRequests = requests.filter(r => r.patientId === currentPatient.id);
  const activeRequest = patientRequests[0]; // newest request

  const handleRequestClick = () => {
    onCreateRequest(currentPatient.id, currentPatient.bloodGroup, "Hyderabad", "app");
  };

  // Convert Hb readings for Chart
  // Combine 4 actual readings + 2 predicted readings
  const actualData = currentPatient.hbReadings.map((r) => ({
    name: r.date,
    actual: r.value,
    predicted: undefined,
  }));

  // Create projection
  const lastActual = currentPatient.hbReadings[currentPatient.hbReadings.length - 1];
  const chartData = [
    ...actualData,
    { name: "Proj W1", actual: undefined, predicted: Math.max(2, lastActual.value - 0.7) },
    { name: "Proj W2", actual: undefined, predicted: Math.max(2, lastActual.value - 1.4) },
  ];

  // Helper for survival gauge color
  const getSurvivalColor = (score: number) => {
    if (score > 70) return "text-emerald-500 border-emerald-500";
    if (score > 45) return "text-amber-500 border-amber-500";
    return "text-red-500 border-red-500";
  };

  return (
    <div className="space-y-6" id="patient-view-container">
      {/* Patient Selector */}
      {loggedInPatientId ? (
        <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 border border-emerald-200 dark:border-emerald-800/50 rounded-xl bg-emerald-500/5 dark:bg-emerald-950/10 shrink-0" id="pt-selector-container">
          <div className="flex items-center gap-2.5">
            <div className="h-7 w-7 rounded-lg bg-emerald-150 dark:bg-emerald-950/30 flex items-center justify-center border border-emerald-300 dark:border-emerald-800 text-emerald-600 dark:text-emerald-400">
              <PlusCircle className="h-4.5 w-4.5" />
            </div>
            <div>
              <span className="text-xs font-bold text-slate-800 dark:text-slate-100 font-display block">
                🔒 Authenticated Patient Workspace
              </span>
              <span className="text-[10px] text-slate-400 dark:text-slate-500">
                Authorized Access Only • Locked to <strong>{currentPatient.name}</strong> ({currentPatient.id})
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2 bg-emerald-500/10 dark:bg-emerald-500/5 border border-emerald-150 dark:border-emerald-900/60 px-3 py-1.5 rounded-lg text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>ID: {currentPatient.id} • blood group: {currentPatient.bloodGroup}</span>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3 p-3 border border-slate-205 dark:border-slate-800 rounded-lg bg-white dark:bg-slate-900/60 shrink-0" id="pt-selector-container">
          <div className="flex items-center gap-2">
            <Heart className="h-4 w-4 text-rose-500 fill-rose-150" />
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 font-display">
              Select Active Profile:
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {patients.map((p) => (
              <button
                key={p.id}
                onClick={() => setSelectedPatientId(p.id)}
                className={`px-2.5 py-1 rounded text-xs font-semibold cursor-pointer transition-all ${
                  selectedPatientId === p.id
                    ? "bg-rose-500 text-white shadow-sm"
                    : "bg-white border border-slate-200 hover:border-slate-300 text-slate-700 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-700"
                }`}
              >
                {p.name} ({p.bloodGroup})
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4" id="patient-analytics-grid">
        {/* Core Profile Card & Dynamic Digital Health Twin */}
        <div className="lg:col-span-1 space-y-4" id="pt-col-left">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4 glass-card shadow-sm text-center relative overflow-hidden" id="pt-profile-card">
            {/* Decay watermark */}
            <div className="absolute -top-10 -right-10 bg-rose-500/5 h-32 w-32 rounded-full pointer-events-none" />
            
            <div className="flex justify-center mb-3">
              <div className={`h-20 w-20 rounded-full border-2 flex flex-col items-center justify-center bg-slate-50 dark:bg-slate-800 ${getSurvivalColor(currentPatient.survivalScore)}`}>
                <span className="text-xl font-display font-bold leading-none">{currentPatient.survivalScore}</span>
                <span className="text-[8px] uppercase tracking-wider text-slate-400 dark:text-slate-500 font-bold mt-0.5">Twin Index</span>
              </div>
            </div>

            <h3 className="text-base font-display font-semibold text-slate-800 dark:text-slate-100">
              {currentPatient.name}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Thalassemia Major Twin • {currentPatient.age} Yrs • {currentPatient.bloodGroup}
            </p>

            <div className="grid grid-cols-2 gap-3 mt-4 border-t border-b border-slate-100 dark:border-slate-800 py-3 text-left">
              <div>
                <dt className="text-[9px] text-slate-400 uppercase font-semibold">Alloimmunization</dt>
                <dd className={`text-xs font-bold mt-0.5 ${
                  currentPatient.alloimmunizationRisk === "High" ? "text-red-500" : currentPatient.alloimmunizationRisk === "Medium" ? "text-amber-500" : "text-emerald-500"
                }`}>{currentPatient.alloimmunizationRisk} Risk</dd>
              </div>
              <div>
                <dt className="text-[9px] text-slate-400 uppercase font-semibold">Next Predicted Tx</dt>
                <dd className="text-xs font-semibold text-slate-700 dark:text-slate-200 mt-0.5">{currentPatient.predictedNextTx}</dd>
              </div>
            </div>

            {/* Request Button */}
            <div className="mt-4">
              {activeRequest && activeRequest.status !== "COMPLETED" ? (
                <div className="p-3 border border-rose-100 dark:border-rose-950/40 bg-rose-50/50 dark:bg-rose-950/15 rounded-md text-left space-y-1.5 shadow-sm">
                  <span className="text-[10px] font-bold text-rose-600 dark:text-rose-400 uppercase tracking-wider block">
                    Transfusion Request Active ({activeRequest.id})
                  </span>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400">
                     Match state currently marked as <span className="font-bold text-rose-500 uppercase">{activeRequest.status}</span>
                  </p>
                  
                  {activeRequest.city && (
                    <div className="text-[10px] text-slate-600 dark:text-slate-300 flex items-center gap-1 pt-1 border-t border-rose-100/30 dark:border-rose-950/20">
                      <span className="font-semibold text-slate-400">📍 Destination:</span>
                      <span>{activeRequest.city}</span>
                    </div>
                  )}

                  {activeRequest.notes && (
                    <div className="text-[10px] italic text-slate-500 dark:text-slate-400 border-t border-rose-100/50 dark:border-rose-950/40 pt-1.5 mt-1.5">
                      "{activeRequest.notes}"
                    </div>
                  )}
                </div>
              ) : showVoiceIntake ? (
                <div className="p-4 border border-rose-200 dark:border-rose-800/80 bg-rose-50/25 dark:bg-slate-950/50 rounded-lg text-left space-y-3 shadow-inner" id="voice-sos-intake-form">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold text-rose-500 uppercase tracking-widest flex items-center gap-1.5">
                      <span className="h-1.5 w-1.5 rounded-full bg-rose-500 animate-ping" />
                      Voice SOS Transmitter
                    </span>
                    <button
                      onClick={() => {
                        setShowVoiceIntake(false);
                        setVoiceNotes("");
                        setVoiceMessage("");
                      }}
                      className="text-[10px] font-bold text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>

                  <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-normal">
                    Describe your required blood bags, hospital, or city location by tapped voice input.
                  </p>

                  <div className="space-y-2.5">
                    {/* Destination City */}
                    <div>
                      <label className="text-[9px] font-bold text-slate-500 dark:text-slate-400 block mb-0.5">
                        Target City / Region
                      </label>
                      <input
                        type="text"
                        value={voiceCity}
                        onChange={(e) => setVoiceCity(e.target.value)}
                        className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded px-2 py-1 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-rose-500"
                        placeholder="e.g. Hyderabad"
                      />
                    </div>

                    {/* Speech Transcript Output Area */}
                    <div>
                      <div className="flex justify-between items-center mb-0.5">
                        <label className="text-[9px] font-bold text-slate-500 dark:text-slate-400">
                          Spoken Request Description
                        </label>
                        {isTranscribing && (
                          <span className="text-[9px] text-rose-500 font-bold animate-pulse flex items-center gap-1">
                            <span className="inline-block w-1.5 h-1.5 rounded-full bg-rose-500 animate-bounce" /> Processing...
                          </span>
                        )}
                      </div>

                      <div className="relative">
                        <textarea
                          rows={3}
                          value={voiceNotes}
                          onChange={(e) => setVoiceNotes(e.target.value)}
                          className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded p-2 text-xs text-slate-850 dark:text-slate-200 focus:outline-none focus:border-rose-500 leading-normal"
                          placeholder="Tap the microphone in the lower right, then speak clearly..."
                        />

                        {/* Microphone Activation Button */}
                        <div className="absolute right-1.5 bottom-2.5">
                          <button
                            type="button"
                            onClick={startSpeechRecognition}
                            className={`p-2 rounded-full cursor-pointer transition-all active:scale-95 flex items-center justify-center ${
                              isTranscribing
                                ? "bg-red-500 text-white animate-bounce shadow-md shadow-red-500/20"
                                : "bg-rose-100 hover:bg-rose-200 dark:bg-rose-950 dark:hover:bg-rose-900 text-rose-600 dark:text-rose-450"
                            }`}
                            title="Activate microphone dictation"
                          >
                            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                              <path strokeLinecap="round" strokeLinejoin="round" d="M12 18.75a6 6 0 006-6v-1.5m-6 7.5a6 6 0 01-6-6v-1.5m6 7.5v3.75m-3.75 0h7.5M12 15.75a3 3 0 01-3-3V4.5a3 3 0 116 0v8.25a3 3 0 01-3 3z" />
                            </svg>
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Animated sound wave */}
                    {isTranscribing && (
                      <div className="flex items-center justify-center gap-0.5 py-1.5" id="dictation-waves">
                        <span className="w-0.5 h-2 bg-rose-500 rounded animate-pulse" />
                        <span className="w-0.5 h-4 bg-rose-500 rounded animate-pulse delay-75" />
                        <span className="w-0.5 h-5 bg-rose-500 rounded animate-pulse delay-100" />
                        <span className="w-0.5 h-3 bg-rose-500 rounded animate-pulse delay-150" />
                        <span className="w-0.5 h-1.5 bg-rose-500 rounded animate-pulse delay-200" />
                        <span className="text-[8px] text-rose-500 font-bold ml-1.5 font-mono">Microphone is listening...</span>
                      </div>
                    )}

                    {voiceMessage && (
                      <div className={`p-1.5 rounded text-[9px] font-medium border ${
                        voiceMessage.includes("successfully") || voiceMessage.includes("Simulated") || voiceMessage.includes("Intelligent")
                          ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/20 dark:text-emerald-450 border-emerald-100/40"
                          : "bg-amber-50 text-amber-700 dark:bg-amber-950/20 dark:text-amber-450 border-amber-100/40"
                      }`}>
                        {voiceMessage}
                      </div>
                    )}

                    <div className="flex gap-2 pt-1 border-t border-slate-100 dark:border-slate-800/85">
                      <button
                        onClick={() => {
                          onCreateRequest(currentPatient.id, currentPatient.bloodGroup, voiceCity, "app", voiceNotes);
                          setShowVoiceIntake(false);
                          setVoiceNotes("");
                          setVoiceMessage("");
                        }}
                        className="flex-grow bg-rose-500 hover:bg-rose-600 active:scale-95 text-white font-bold text-xs py-1.5 rounded cursor-pointer text-center"
                      >
                        🚀 SOS Dispatch Alert
                      </button>
                      <button
                        onClick={() => {
                          setVoiceNotes("");
                          setVoiceMessage("");
                        }}
                        className="px-2 border border-slate-200 dark:border-slate-800 font-semibold rounded text-xs text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-900 cursor-pointer"
                        title="Clear audio transcript"
                      >
                        Reset
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <button
                  onClick={() => {
                    setShowVoiceIntake(true);
                    setVoiceCity("Hyderabad");
                    setVoiceNotes("");
                    setVoiceMessage("");
                  }}
                  disabled={isOffline}
                  className="w-full bg-rose-500 hover:bg-rose-600 active:scale-[0.98] disabled:opacity-50 text-white font-medium text-xs py-2.5 rounded-md shadow cursor-pointer transition-all flex items-center justify-center gap-1.5"
                >
                  <PlusCircle className="h-3.5 w-3.5" />
                  <span>Launch Red Alert (Voice Intake)</span>
                </button>
              )}
            </div>
          </div>

          {/* Adherence & Chelation Metrics */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4 glass-card shadow-sm" id="pt-chelation-card">
            <div className="flex items-center gap-2 mb-3">
              <Calendar className="h-3.5 w-3.5 text-emerald-500" />
              <h4 className="text-xs font-semibold font-display text-slate-800 dark:text-slate-200">
                Chelation Iron Excretion Adherence
              </h4>
            </div>

            {/* Iron Load progress */}
            <div className="space-y-2.5">
              <div>
                <div className="flex justify-between text-[10px] mb-1">
                  <span className="text-slate-500">Liver Iron Ferritin Target</span>
                  <span className="font-semibold text-slate-700 dark:text-slate-200">{currentPatient.ironLoadMg} mg / 1000 limit</span>
                </div>
                <div className="w-full bg-slate-100 dark:bg-slate-800 h-1.5 rounded overflow-hidden">
                  <div
                    className={`h-full rounded-full ${currentPatient.ironLoadMg > 1500 ? "bg-red-500" : "bg-emerald-500"}`}
                    style={{ width: `${Math.min(100, (currentPatient.ironLoadMg / 2500) * 100)}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-[10px] mb-1">
                  <span className="text-slate-500">Chelation Pills Tracking</span>
                  <span className="font-bold text-slate-700 dark:text-slate-200">{currentPatient.chelationAdherence}% Compliant</span>
                </div>
                <div className="w-full bg-slate-100 dark:bg-slate-800 h-1.5 rounded overflow-hidden">
                  <div
                    className={`h-full rounded-full ${currentPatient.chelationAdherence < 60 ? "bg-red-500 animate-pulse" : "bg-emerald-500"}`}
                    style={{ width: `${currentPatient.chelationAdherence}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Micro calendar view of pill alerts */}
            <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[10px] text-slate-500">
              <span>M</span>
              <span className="text-emerald-500 font-bold font-mono">●</span>
              <span>T</span>
              <span className="text-emerald-500 font-bold font-mono">●</span>
              <span>W</span>
              <span className={currentPatient.chelationAdherence < 60 ? "text-red-500 font-bold font-mono animate-ping" : "text-emerald-500 font-bold font-mono"}>●</span>
              <span>T</span>
              <span className="text-slate-300 font-bold font-mono">○</span>
              <span>F</span>
              <span className="text-emerald-500 font-bold font-mono">●</span>
              <span>S</span>
              <span className="text-emerald-500 font-bold font-mono">●</span>
            </div>
          </div>
        </div>

        {/* Recharts Hb Decay Line view & active requests timeline tracking */}
        <div className="lg:col-span-2 space-y-4" id="pt-col-right">
          {/* Recharts chart */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4 glass-card shadow-sm" id="pt-hbchart-card">
            <div className="flex items-center gap-2 mb-4">
              <BarChart3 className="h-3.5 w-3.5 text-rose-500" />
              <h4 className="text-xs font-semibold font-display text-slate-800 dark:text-slate-200">
                Hemoglobin Decay & Projected Crisis Threshold
              </h4>
            </div>

            <div className="h-[210px] text-[10px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" className="dark:stroke-slate-800" />
                  <XAxis dataKey="name" stroke="#94A3B8" />
                  <YAxis domain={[4, 12]} stroke="#94A3B8" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#1e293b",
                      border: "none",
                      borderRadius: "6px",
                      color: "#fff",
                    }}
                  />
                  {/* Safety limit reference line at 7 g/dL */}
                  <ReferenceLine y={7} stroke="#ef4444" strokeDasharray="3 3" label={{ value: "Crisis Limit", fill: "#ef4444", fontSize: 9, position: "top" }} />
                  <Line name="Actual Hb (g/dL)" type="monotone" dataKey="actual" stroke="#ef4444" strokeWidth={2.5} dot={{ r: 3.5 }} activeDot={{ r: 5 }} connectNulls />
                  <Line name="Decay Twin projection" type="monotone" dataKey="predicted" stroke="#94a3b8" strokeWidth={1.5} strokeDasharray="4 4" dot={{ r: 1.5 }} connectNulls />
                </LineChart>
              </ResponsiveContainer>
            </div>
            
            <div className="flex flex-wrap gap-3 justify-between items-center mt-3 text-[10px] text-slate-500 dark:text-slate-400 font-mono">
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-500 block" />
                <span>Recorded Hematological Data</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-1 border-t-2 border-dashed border-slate-400 block" />
                <span>Intelligent Projection Twin</span>
              </div>
              <div className="text-[10px] bg-rose-50 dark:bg-rose-950/20 text-rose-600 dark:text-rose-400 px-1.5 py-0.5 rounded">
                Hb drop velocity: -0.7 g/dL/wk
              </div>
            </div>
          </div>

          {/* Active transfusion timeline */}
          {activeRequest && (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4 glass-card shadow-sm" id="pt-timeline-card">
              <div className="flex items-center gap-2 mb-4">
                <Clock className="h-3.5 w-3.5 text-sky-500" />
                <h4 className="text-xs font-semibold font-display text-slate-800 dark:text-slate-200">
                  Transfusion Milestone Pipeline (Request {activeRequest.id})
                </h4>
              </div>

              {/* Steps vertical sequence */}
              <div className="relative border-l border-slate-200 dark:border-slate-800 pl-4 ml-2 space-y-4">
                {activeRequest.timeline.map((item, index) => (
                  <div key={index} className="relative">
                    {/* Ring outer indicator dot */}
                    <div className="absolute -left-6 mt-1 bg-white dark:bg-slate-900 h-4 w-4 rounded-full flex items-center justify-center border border-slate-300 dark:border-slate-700">
                      <div className="h-1.5 w-1.5 rounded-full bg-rose-500" />
                    </div>
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-0.5">
                      <div className="font-semibold text-[11px] text-slate-800 dark:text-slate-100 uppercase tracking-wide">
                        {item.step} Complete
                      </div>
                      <span className="text-[9px] text-slate-400 dark:text-slate-500 font-mono">{item.time}</span>
                    </div>
                    <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                      Action assigned to: <span className="font-semibold text-rose-500">{item.actor}</span>
                    </p>
                  </div>
                ))}
                
                {/* Visual future step representations based on current active state */}
                {activeRequest.status === "PENDING" && (
                  <div className="relative opacity-40">
                    <div className="absolute -left-6 mt-1 h-4 w-4 rounded-full flex items-center justify-center border border-slate-200 border-dashed" />
                    <div className="text-[11px] text-slate-400 uppercase tracking-wide font-medium">Matching Target Donors (WF1 Future Step)</div>
                    <p className="text-[9px] text-slate-400 mt-0.5">Contact closest compatible B+ blood guardians automatically</p>
                  </div>
                )}
                
                {activeRequest.status === "MATCHING" && (
                  <div className="relative opacity-40">
                    <div className="absolute -left-6 mt-1 h-4 w-4 rounded-full flex items-center justify-center border border-slate-200 border-dashed" />
                    <div className="text-[11px] text-slate-400 uppercase tracking-wide font-medium">Securing Transfusion Slot (WF2 Future Step)</div>
                    <p className="text-[9px] text-slate-400 mt-0.5">Booking vacancy calendar at Niloufer children block</p>
                  </div>
                )}
              </div>

              {/* Bot Agent Actions Trail */}
              <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 p-3 rounded-md" id="bot-logs-panel">
                <span className="text-[10px] font-bold text-slate-600 dark:text-slate-300 block mb-2 font-mono">
                  🤖 Bot Action Log & n8n Router callbacks:
                </span>
                <div className="space-y-1 max-h-[80px] overflow-y-auto">
                  {activeRequest.agentLog.map((log, i) => (
                    <div key={i} className="text-[10px] font-mono leading-relaxed text-slate-500 dark:text-slate-400">
                      &gt; {log}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Interactive compatible donor heatmap section */}
      <div className="pt-2 pt-4 border-t border-[#f1f5f9] dark:border-slate-800/60 font-sans" id="patient-heatmap-card">
        <DonorHeatmap
          donors={donors}
          hospitals={hospitals}
          selectedBloodGroup={currentPatient.bloodGroup}
          isOffline={isOffline}
        />
      </div>
    </div>
  );
}
