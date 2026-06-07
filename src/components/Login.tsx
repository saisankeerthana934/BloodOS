import React, { useState } from "react";
import { 
  Lock, 
  User, 
  HeartHandshake, 
  Stethoscope, 
  LogIn, 
  AlertCircle, 
  ShieldCheck, 
  Heart,
  Building,
  Activity
} from "lucide-react";
import { Patient, Donor } from "../types";

interface LoginProps {
  patients: Patient[];
  donors: Donor[];
  onLoginSuccess: (session: {
    role: "patient" | "donor" | "doctor" | "admin" | "hospital";
    id: string;
    name: string;
    bloodGroup?: string;
  }) => void;
}

export default function Login({ patients, donors, onLoginSuccess }: LoginProps) {
  const [activeTab, setActiveTab] = useState<"patient" | "donor" | "doctor" | "admin" | "hospital">("patient");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const handleManualLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");

    const trimmedUser = username.trim().toLowerCase();
    const trimmedPass = password.trim();

    if (!trimmedUser || !trimmedPass) {
      setErrorMsg("Please enter both username and password.");
      return;
    }

    if (trimmedPass !== "password") {
      setErrorMsg("Invalid password. (Hint: use 'password' for all accounts).");
      return;
    }

    if (activeTab === "patient") {
      const patient = patients.find(
        (p) => 
          p.id.toLowerCase() === trimmedUser || 
          p.name.toLowerCase().includes(trimmedUser)
      );
      if (patient) {
        onLoginSuccess({
          role: "patient",
          id: patient.id,
          name: patient.name,
          bloodGroup: patient.bloodGroup
        });
      } else {
        setErrorMsg("Patient login credential not found inside active database records.");
      }
    } else if (activeTab === "donor") {
      const donor = donors.find(
        (d) => 
          d.id.toLowerCase() === trimmedUser || 
          d.name.toLowerCase().includes(trimmedUser)
      );
      if (donor) {
        onLoginSuccess({
          role: "donor",
          id: donor.id,
          name: donor.name,
          bloodGroup: donor.bloodGroup
        });
      } else {
        setErrorMsg("Donor login credential not found inside active database records.");
      }
    } else if (activeTab === "doctor") {
      if (trimmedUser === "doctor" || trimmedUser === "doc" || trimmedUser === "rao") {
        onLoginSuccess({
          role: "doctor",
          id: "DOC_100",
          name: "Dr. Srinivas Rao (Senior Hematologist)"
        });
      } else {
        setErrorMsg("Doctor credential not found. Try 'doctor'.");
      }
    } else if (activeTab === "admin") {
      if (trimmedUser === "admin" || trimmedUser === "coordinator" || trimmedUser === "co") {
        onLoginSuccess({
          role: "admin",
          id: "ADM_001",
          name: "BloodOS Lead Care Coordinator"
        });
      } else {
        setErrorMsg("Admin credential not found. Try 'admin'.");
      }
    } else if (activeTab === "hospital") {
      if (trimmedUser === "hospital" || trimmedUser === "h1" || trimmedUser === "desk") {
        onLoginSuccess({
          role: "hospital",
          id: "H1",
          name: "Niloufer Children Hospital (Cold Chain Desk)"
        });
      } else {
        setErrorMsg("Hospital Desk credential not found. Try 'hospital' or 'h1'.");
      }
    }
  };

  const handleQuickLogin = (role: "patient" | "donor" | "doctor" | "admin" | "hospital", id: string) => {
    setErrorMsg("");
    if (role === "patient") {
      const patient = patients.find((p) => p.id === id);
      if (patient) {
        onLoginSuccess({
          role: "patient",
          id: patient.id,
          name: patient.name,
          bloodGroup: patient.bloodGroup
        });
      }
    } else if (role === "donor") {
      const donor = donors.find((d) => d.id === id);
      if (donor) {
        onLoginSuccess({
          role: "donor",
          id: donor.id,
          name: donor.name,
          bloodGroup: donor.bloodGroup
        });
      }
    } else if (role === "doctor") {
      onLoginSuccess({
        role: "doctor",
        id: "DOC_100",
        name: "Dr. Srinivas Rao (Senior Hematologist)"
      });
    } else if (role === "admin") {
      onLoginSuccess({
        role: "admin",
        id: "ADM_001",
        name: "BloodOS Lead Care Coordinator"
      });
    } else if (role === "hospital") {
      onLoginSuccess({
        role: "hospital",
        id: "H1",
        name: "Niloufer Children Hospital (Cold Chain Desk)"
      });
    }
  };

  return (
    <div className="max-w-4xl w-full mx-auto my-6" id="blood-os-auth-card">
      <div className="bg-white dark:bg-slate-900 border border-slate-205 dark:border-slate-800 rounded-2xl shadow-xl overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        
        {/* Left Pane: Interactive Platform Overview & Onboarding Tour Map */}
        <div className="lg:col-span-5 bg-gradient-to-b from-slate-50 to-slate-100 dark:from-slate-950/40 dark:to-slate-900 border-r border-slate-200 dark:border-slate-800 p-6 flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <span className="text-[9px] bg-rose-100 dark:bg-rose-955 text-rose-600 dark:text-rose-450 font-bold px-2 py-0.5 rounded tracking-wide uppercase">
                System Overview
              </span>
              <span className="text-[10px] text-slate-400 dark:text-slate-500 font-mono">
                v2.1 Stable
              </span>
            </div>

            <div>
              <h2 className="text-base font-bold font-display text-slate-800 dark:text-slate-100 tracking-tight leading-none uppercase">
                Welcome to BloodOS
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 leading-relaxed">
                An automated micro-recruitment and digital twin manager for chronic pediatric blood transfusions. Emulate matching flows, telemedicine sync, and daycare clinic allocations.
              </p>
            </div>

            <div className="space-y-3.5 pt-2">
              <h3 className="text-[10px] font-bold text-slate-700 dark:text-slate-350 uppercase tracking-widest font-mono">
                🚀 Guided testing steps:
              </h3>

              <div className="space-y-3">
                <div className="flex gap-2.5">
                  <span className="flex items-center justify-center font-bold text-[9px] h-4.5 w-4.5 rounded-full bg-emerald-500 text-white shrink-0 mt-0.5 shadow-sm font-mono">
                    1
                  </span>
                  <div>
                    <h4 className="text-[11px] font-bold text-slate-700 dark:text-slate-200">
                      Login as Admin (Recommended)
                    </h4>
                    <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-relaxed">
                      Select the <strong className="text-emerald-500 font-semibold">Admin</strong> tab on the right and click <strong className="text-slate-800 dark:text-slate-250 font-semibold">National Admin Desk</strong> to enter. This reveals role-swapping so you can test all views!
                    </p>
                  </div>
                </div>

                <div className="flex gap-2.5">
                  <span className="flex items-center justify-center font-bold text-[9px] h-4.5 w-4.5 rounded-full bg-rose-500 text-white shrink-0 mt-0.5 shadow-sm font-mono">
                    2
                  </span>
                  <div>
                    <h4 className="text-[11px] font-bold text-slate-700 dark:text-slate-200">
                      Use the Onboarding Stepper
                    </h4>
                    <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-relaxed">
                      Follow the <strong className="text-rose-500 font-semibold">Interactive Guide</strong> bar that slides in once you log in. It guides you step-by-step through a full emergency request.
                    </p>
                  </div>
                </div>

                <div className="flex gap-2.5">
                  <span className="flex items-center justify-center font-bold text-[9px] h-4.5 w-4.5 rounded-full bg-indigo-500 text-white shrink-0 mt-0.5 shadow-sm font-mono">
                    3
                  </span>
                  <div>
                    <h4 className="text-[11px] font-bold text-slate-700 dark:text-slate-200">
                      Observe Real-Time Updates
                    </h4>
                    <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-relaxed">
                      Switch viewpoints (Patient, Donor, Doctor) using the navigation bar to see charts recover, credits deposit, and summaries compile!
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white/60 dark:bg-slate-950/40 p-3 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1.5">
            <h4 className="text-[10px] font-bold text-slate-700 dark:text-slate-350 uppercase tracking-widest font-mono flex items-center gap-1.5">
              <Activity className="h-3.5 w-3.5 text-rose-500 animate-pulse" />
              Automated Workflows:
            </h4>
            <div className="grid grid-cols-2 gap-x-2 gap-y-1 text-[9.5px] text-slate-500 dark:text-slate-400 font-mono">
              <div className="flex items-center gap-1">
                <span className="h-1 w-1 rounded-full bg-emerald-500" />
                <span>n8n Matchmaker</span>
              </div>
              <div className="flex items-center gap-1">
                <span className="h-1 w-1 rounded-full bg-emerald-500" />
                <span>Gemini Doctor Briefs</span>
              </div>
              <div className="flex items-center gap-1">
                <span className="h-1 w-1 rounded-full bg-emerald-500" />
                <span>IVR Outdials</span>
              </div>
              <div className="flex items-center gap-1">
                <span className="h-1 w-1 rounded-full bg-emerald-500" />
                <span>Offline-first Queue</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Pane: Login Form & Roles Selection */}
        <div className="lg:col-span-7 flex flex-col justify-between border-t lg:border-t-0 border-slate-200 dark:border-slate-800">
          
          {/* Header Banner */}
          <div className="bg-rose-500 dark:bg-rose-950/40 p-5 text-center relative overflow-hidden">
            <div className="absolute -top-10 -left-10 bg-white/5 dark:bg-rose-500/10 h-32 w-32 rounded-full pointer-events-none" />
            <div className="absolute -bottom-10 -right-10 bg-white/5 dark:bg-rose-500/10 h-32 w-32 rounded-full pointer-events-none" />
            
            <div className="inline-flex h-11 w-11 bg-white/95 dark:bg-slate-900/90 rounded-full items-center justify-center shadow-md mb-2.5 text-rose-500">
              <Heart className="h-5 w-5 text-rose-500 fill-rose-500 animate-pulse" />
            </div>
            <h2 className="text-sm font-bold font-display text-white tracking-tight uppercase">
              BloodOS Workspace Gatekeeper
            </h2>
            <p className="text-[11px] text-rose-100 dark:text-slate-300 font-sans mt-0.5 max-w-sm mx-auto">
              Choose your dedicated clinical or care role to login. Each workspace provides tailored security limits and modules.
            </p>
          </div>

          {/* Tab Selection */}
          <div className="grid grid-cols-5 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/20 p-1 gap-1">
            <button
              type="button"
              onClick={() => {
                setActiveTab("patient");
                setUsername("");
                setPassword("");
                setErrorMsg("");
              }}
              className={`py-1.5 rounded-lg cursor-pointer transition-all flex flex-col md:flex-row items-center justify-center gap-1 text-[10px] md:text-xs font-bold leading-none ${
                activeTab === "patient"
                  ? "bg-white dark:bg-slate-800 text-rose-600 dark:text-rose-450 shadow-sm"
                  : "text-slate-550 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
              }`}
            >
              <User className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Patient</span>
            </button>
            
            <button
              type="button"
              onClick={() => {
                setActiveTab("donor");
                setUsername("");
                setPassword("");
                setErrorMsg("");
              }}
              className={`py-1.5 rounded-lg cursor-pointer transition-all flex flex-col md:flex-row items-center justify-center gap-1 text-[10px] md:text-xs font-bold leading-none ${
                activeTab === "donor"
                  ? "bg-white dark:bg-slate-800 text-amber-600 dark:text-amber-450 shadow-sm"
                  : "text-slate-550 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-205"
              }`}
            >
              <HeartHandshake className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Donor</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveTab("doctor");
                setUsername("");
                setPassword("");
                setErrorMsg("");
              }}
              className={`py-1.5 rounded-lg cursor-pointer transition-all flex flex-col md:flex-row items-center justify-center gap-1 text-[10px] md:text-xs font-bold leading-none ${
                activeTab === "doctor"
                  ? "bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 shadow-sm"
                  : "text-slate-550 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
              }`}
            >
              <Stethoscope className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Doctor</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveTab("admin");
                setUsername("");
                setPassword("");
                setErrorMsg("");
              }}
              className={`py-1.5 rounded-lg cursor-pointer transition-all flex flex-col md:flex-row items-center justify-center gap-1 text-[10px] md:text-xs font-bold leading-none ${
                activeTab === "admin"
                  ? "bg-white dark:bg-slate-800 text-emerald-600 dark:text-emerald-400 shadow-sm"
                  : "text-slate-550 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-205"
              }`}
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Admin</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveTab("hospital");
                setUsername("");
                setPassword("");
                setErrorMsg("");
              }}
              className={`py-1.5 rounded-lg cursor-pointer transition-all flex flex-col md:flex-row items-center justify-center gap-1 text-[10px] md:text-xs font-bold leading-none ${
                activeTab === "hospital"
                  ? "bg-white dark:bg-slate-800 text-blue-600 dark:text-blue-400 shadow-sm"
                  : "text-slate-550 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
              }`}
            >
              <Building className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Hospital</span>
            </button>
          </div>

          {/* Credentials Form */}
          <div className="p-6 flex-grow flex flex-col justify-between">
            <form onSubmit={handleManualLogin} className="space-y-4">
              
              {/* Input fields */}
              <div>
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                  {activeTab === "patient" && "Patient ID or Name"}
                  {activeTab === "donor" && "Donor ID or Name"}
                  {activeTab === "doctor" && "Doctor Username ('doctor')"}
                  {activeTab === "admin" && "Coordinator Username ('admin')"}
                  {activeTab === "hospital" && "Hospital Center Tag ('hospital' / 'h1')"}
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-2.5 text-slate-400">
                    <User className="h-4 w-4" />
                  </span>
                  <input
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder={
                      activeTab === "patient" ? "e.g. Keerthi or P1" :
                      activeTab === "donor" ? "e.g. Ravi or D1" :
                      activeTab === "doctor" ? "Type 'doctor'" :
                      activeTab === "admin" ? "Type 'admin'" : "Type 'hospital'"
                    }
                    className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-805 dark:text-slate-100 focus:outline-none focus:border-rose-500 transition-all font-medium"
                  />
                </div>
              </div>

              <div>
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                  Password
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-2.5 text-slate-400">
                    <Lock className="h-4 w-4" />
                  </span>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Type 'password'"
                    className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-805 dark:text-slate-100 focus:outline-none focus:border-rose-500 transition-all font-mono"
                  />
                </div>
              </div>

              {errorMsg && (
                <div className="bg-rose-50 dark:bg-rose-955/20 border border-rose-100 dark:border-rose-900/50 p-2.5 rounded-lg flex items-start gap-2 text-[10px] text-rose-600 dark:text-rose-455 leading-relaxed font-sans font-medium">
                  <AlertCircle className="h-4 w-4 shrink-0 text-rose-500" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <button
                type="submit"
                className="w-full bg-slate-900 hover:bg-slate-800 dark:bg-rose-500 dark:hover:bg-rose-600 text-white py-2.5 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 active:scale-[0.98] cursor-pointer shadow mt-4"
              >
                <LogIn className="h-3.5 w-3.5" />
                <span>Enter Secure Workspace</span>
              </button>
            </form>

            {/* Quick Simulation Selectors */}
            <div className="mt-6 pt-5 border-t border-slate-100 dark:border-slate-800">
              <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400 block mb-3 text-center font-mono">
                ⚡ Recommended: Instant Demo Login
              </span>
              
              {activeTab === "patient" && (
                <div className="grid grid-cols-2 gap-2">
                  {patients.slice(0, 4).map((p) => (
                    <button
                      key={p.id}
                      onClick={() => handleQuickLogin("patient", p.id)}
                      className="p-2 border border-slate-200 dark:border-slate-800 rounded-lg hover:border-rose-500 text-left bg-slate-100/30 dark:bg-slate-950/30 hover:bg-rose-500/5 transition-all cursor-pointer group"
                    >
                      <div className="text-[10.5px] font-bold text-slate-850 dark:text-slate-200 truncate group-hover:text-rose-600">
                        {p.name}
                      </div>
                      <div className="text-[9px] text-slate-400 font-mono mt-0.5">
                        Blood: <span className="text-rose-500 font-bold">{p.bloodGroup}</span> • ID: {p.id}
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {activeTab === "donor" && (
                <div className="grid grid-cols-2 gap-2">
                  {donors.slice(0, 4).map((d) => (
                    <button
                      key={d.id}
                      onClick={() => handleQuickLogin("donor", d.id)}
                      className="p-2 border border-slate-200 dark:border-slate-800 rounded-lg hover:border-amber-500 text-left bg-slate-100/30 dark:bg-slate-950/30 hover:bg-amber-555/5 transition-all cursor-pointer group"
                    >
                      <div className="text-[10.5px] font-bold text-slate-855 dark:text-slate-200 truncate group-hover:text-amber-500">
                        {d.name}
                      </div>
                      <div className="text-[9px] text-slate-400 font-mono mt-0.5">
                        Blood: <span className="text-amber-500 font-bold">{d.bloodGroup}</span> • Level {d.guardianLevel}
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {activeTab === "doctor" && (
                <div className="space-y-1.5">
                  <button
                    type="button"
                    onClick={() => handleQuickLogin("doctor", "DOC_100")}
                    className="w-full p-2.5 border border-indigo-200 dark:border-indigo-950 rounded-lg hover:border-indigo-500 text-left bg-indigo-50/10 dark:bg-indigo-950/20 hover:bg-indigo-100/30 dark:hover:bg-indigo-900/30 transition-all cursor-pointer flex items-center justify-between"
                  >
                    <div>
                      <div className="text-[11px] font-bold text-slate-855 dark:text-indigo-200 font-display">
                        Dr. Srinivas Rao
                      </div>
                      <div className="text-[9px] text-slate-400 font-sans mt-0.5 animate-pulse">
                        Clinical Hematology • Pre-Briefs & Digital Twin Registry
                      </div>
                    </div>
                    <Stethoscope className="h-5 w-5 text-indigo-500" />
                  </button>
                </div>
              )}

              {activeTab === "admin" && (
                <div className="space-y-1.5">
                  <button
                    type="button"
                    onClick={() => handleQuickLogin("admin", "ADM_001")}
                    className="w-full p-2.5 border border-emerald-250 dark:border-emerald-950 rounded-lg hover:border-emerald-500 text-left bg-emerald-50/15 dark:bg-emerald-950/20 hover:bg-emerald-100/30 dark:hover:bg-emerald-900/30 transition-all cursor-pointer flex items-center justify-between group"
                  >
                    <div>
                      <div className="text-[11.5px] font-bold text-slate-855 dark:text-emerald-200 group-hover:text-emerald-500 transition-colors font-display">
                        National Thalassemia Admin Desk (Recommended)
                      </div>
                      <div className="text-[9px] text-slate-400 font-sans mt-0.5 font-display">
                        Access dispatch kanban, automatic matching, and the interactive simulator
                      </div>
                    </div>
                    <ShieldCheck className="h-5 w-5 text-emerald-500 animate-pulse" />
                  </button>
                </div>
              )}

              {activeTab === "hospital" && (
                <div className="space-y-1.5">
                  <button
                    type="button"
                    onClick={() => handleQuickLogin("hospital", "H1")}
                    className="w-full p-2.5 border border-blue-200 dark:border-blue-950 rounded-lg hover:border-blue-500 text-left bg-blue-50/10 dark:bg-blue-950/20 hover:bg-blue-100/30 dark:hover:bg-blue-900/30 transition-all cursor-pointer flex items-center justify-between"
                  >
                    <div>
                      <div className="text-[11px] font-bold text-slate-855 dark:text-blue-200 font-display">
                        Niloufer Children Hospital Daycare
                      </div>
                      <div className="text-[9px] text-slate-400 font-sans mt-0.5">
                        Cold Chain Freezer Stocks, Temperatures & Daycare Slots
                      </div>
                    </div>
                    <Building className="h-5 w-5 text-blue-500" />
                  </button>
                </div>
              )}

              <div className="text-center text-[9px] text-slate-400 mt-4 leading-normal font-mono">
                🔑 Password is always <span className="font-mono text-slate-550 dark:text-slate-350 font-bold">'password'</span>. All active profiles synced in.
              </div>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
