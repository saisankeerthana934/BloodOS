import React, { useState } from "react";
import { Shield, Coins, History, ToggleLeft, ToggleRight, Gift, Trophy, Heart, HelpCircle } from "lucide-react";
import { Donor, Patient, Hospital } from "../types";
import DonorHeatmap from "./DonorHeatmap";

interface DonorViewProps {
  donors: Donor[];
  patients: Patient[];
  hospitals: Hospital[];
  onUpdateDonor: (donorId: string, fields: Partial<Donor>) => void;
  isOffline: boolean;
  loggedInDonorId?: string;
}

export default function DonorView({
  donors,
  patients,
  hospitals,
  onUpdateDonor,
  isOffline,
  loggedInDonorId,
}: DonorViewProps) {
  console.log("DONORS RECEIVED", donors);
  const [selectedDonorId, setSelectedDonorId] = useState<string>("D3"); // Venkat Naidu is level 5
  const currentDonor = loggedInDonorId
    ? (donors.find(d => d.id === loggedInDonorId) || donors[0])
    : (donors.find(d => d.id === selectedDonorId) || donors[0]);

  const toggleAvailability = () => {
    onUpdateDonor(currentDonor.id, { isAvailable: !currentDonor.isAvailable });
  };

  const getGuardianLevelName = (level: number) => {
    switch (level) {
      case 5: return "Legendary Life Guardian";
      case 4: return "Veteran Blood Guardian";
      case 3: return "Elite Blood Guardian";
      case 2: return "Active Blood Guardian";
      default: return "Novice Blood Guardian";
    }
  };
console.log("CURRENT DONOR", currentDonor);
console.log("DONORS", donors);
  // Find paired named patient if unlocked (milestone level 4 or 5)
 const matchedPatient =
currentDonor?.namedPatientId
  ? patients.find(
      p => p.id === currentDonor.namedPatientId
    )
  : null;

  return (
    <div className="space-y-4" id="donor-dashboard-master">
      {/* Donor Profile switcher selection */}
      {loggedInDonorId ? (
        <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 border border-amber-200 dark:border-amber-800/50 rounded-xl bg-amber-500/5 dark:bg-amber-950/10 shrink-0" id="donor-switcher">
          <div className="flex items-center gap-2.5">
            <div className="h-7 w-7 rounded-lg bg-amber-100 dark:bg-amber-950/30 flex items-center justify-center border border-amber-300 dark:border-amber-800 text-amber-600 dark:text-amber-450">
              <Trophy className="h-4.5 w-4.5" />
            </div>
            <div>
              <span className="text-xs font-bold text-slate-800 dark:text-slate-100 font-display block">
                🔒 Secure Guardian Donor Workspace
              </span>
              <span className="text-[10px] text-slate-400 dark:text-slate-500">
                Authorized Access Only • Locked to <strong>{currentDonor.name}</strong> ({currentDonor.id})
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2 bg-amber-500/10 dark:bg-amber-500/5 border border-amber-150 dark:border-amber-905/60 px-3 py-1.5 rounded-lg text-[11px] font-semibold text-amber-700 dark:text-amber-400">
            <span className="h-2 w-2 rounded-full bg-amber-500 animate-pulse" />
            <span>ID: {currentDonor.id} • blood group: {currentDonor.bloodGroup}</span>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3 p-3 border border-slate-200 dark:border-slate-800 rounded-lg bg-slate-50 dark:bg-slate-900/60 shrink-0" id="donor-switcher">
          <div className="flex items-center gap-2">
            <Trophy className="h-4 w-4 text-amber-500 fill-amber-100 dark:fill-amber-950/20" />
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 font-display">
              Select Active Donor Profile:
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {donors.map((d) => (
              <button
                key={d.id}
                onClick={() => setSelectedDonorId(d.id)}
                className={`px-2.5 py-1.5 rounded-md text-xs font-semibold cursor-pointer transition-all ${
                  selectedDonorId === d.id
                    ? "bg-amber-500 text-white shadow-md shadow-amber-500/20"
                    : "bg-white border border-slate-200 hover:border-slate-300 text-slate-700 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-700"
                }`}
              >
                {d.name} (T{d.guardianLevel})
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Left Column: Guardian Tiers & Milestones */}
        <div className="lg:col-span-1 space-y-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4 glass-card shadow-sm text-center relative overflow-hidden">
            <div className="absolute top-3 right-3 flex items-center gap-1.5">
              <span className="text-[10px] font-mono text-slate-400">Available</span>
              <button onClick={toggleAvailability} disabled={isOffline} className="focus:outline-none cursor-pointer">
                {currentDonor.isAvailable ? (
                  <ToggleRight className="h-5 w-5 text-emerald-500" />
                ) : (
                  <ToggleLeft className="h-5 w-5 text-slate-400" />
                )}
              </button>
            </div>

            <div className="flex justify-center mb-3 mt-1">
              <div className="h-16 w-16 rounded-md bg-amber-50 dark:bg-amber-950/30 flex items-center justify-center border-2 border-amber-500">
                <Shield className="h-8 w-8 text-amber-500 fill-amber-300 dark:fill-amber-900/40" />
              </div>
            </div>

            <h3 className="text-sm font-semibold font-display text-slate-800 dark:text-slate-200">
              {currentDonor.name}
            </h3>
            <p className="text-xs text-rose-500 font-bold mb-1.5 uppercase tracking-wide">
              {getGuardianLevelName(currentDonor.guardianLevel)}
            </p>
            <p className="text-[11px] text-slate-400">
              Response Score: <span className="text-slate-700 dark:text-slate-300 font-bold font-mono">{currentDonor.responseRate}% Rate</span>
            </p>

            {/* Donation count progress stats */}
            <div className="mt-4 space-y-1.5 text-left">
              <div className="flex justify-between text-xs text-slate-500">
                <span>Milestone Journey</span>
                <span className="font-semibold text-slate-800 dark:text-slate-200">{currentDonor.totalDonations} / 15 Donations</span>
              </div>
              <div className="w-full bg-slate-100 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden">
                <div
                  className="bg-amber-500 h-full rounded-full transition-all duration-300"
                  style={{ width: `${Math.min(100, (currentDonor.totalDonations / 15) * 100)}%` }}
                />
              </div>
              <p className="text-[9px] text-slate-400 italic text-center pt-0.5">
                Unlocked Named Thalassemia Patient pairings at level 4.
              </p>
            </div>
          </div>

          {/* Antigen card */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4 glass-card shadow-sm">
            <h4 className="text-[10px] font-bold uppercase text-slate-400 tracking-wider mb-3 font-display">
              Patient Cross-Match Antigen Identity
            </h4>

            <div className="grid grid-cols-3 gap-1.5">
              <div className="bg-slate-50 dark:bg-slate-800/60 p-2.5 rounded-lg text-center border border-slate-100 dark:border-slate-800/80">
                <div className="text-[9px] text-slate-400 uppercase font-semibold">Kell Protein</div>
                <div className="text-xs font-bold text-slate-800 dark:text-slate-200 mt-0.5">{currentDonor.antigenProfile.kell}</div>
              </div>
              <div className="bg-slate-50 dark:bg-slate-800/60 p-2.5 rounded-lg text-center border border-slate-100 dark:border-slate-800/80">
                <div className="text-[9px] text-slate-400 uppercase font-semibold">Duffy Map</div>
                <div className="text-xs font-bold text-slate-800 dark:text-slate-200 mt-0.5">{currentDonor.antigenProfile.duffy}</div>
              </div>
              <div className="bg-slate-50 dark:bg-slate-800/60 p-2.5 rounded-lg text-center border border-slate-100 dark:border-slate-800/80">
                <div className="text-[9px] text-slate-400 uppercase font-semibold">Kidd Profiling</div>
                <div className="text-xs font-bold text-slate-800 dark:text-slate-200 mt-0.5">{currentDonor.antigenProfile.kidd}</div>
              </div>
            </div>

            <div className="flex gap-1.5 items-start mt-3 bg-slate-50 dark:bg-slate-800/40 p-2.5 rounded-lg text-[10px] text-slate-500 leading-relaxed">
              <HelpCircle className="h-3.5 w-3.5 text-slate-400 shrink-0 mt-0.5" />
              <span>Matching these minor antigens prevents critical alloimmunization risk and transfusion reactions in children.</span>
            </div>
          </div>
        </div>

        {/* Dynamic Matched named Patient and Loyalty Reward store */}
        <div className="lg:col-span-2 space-y-4">
          {/* Matched Named Patient Card */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4 glass-card shadow-sm">
            <div className="flex items-center gap-2 mb-3">
              <Heart className="h-4 w-4 text-rose-500 animate-pulse" />
              <h4 className="text-sm font-semibold font-display text-slate-800 dark:text-slate-200">
                Your Linked Thalassemia Companion Twin
              </h4>
            </div>

            {matchedPatient ? (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-center">
                <div className="sm:col-span-2 space-y-2">
                  <div className="text-[10px] font-bold text-emerald-600 bg-emerald-50 dark:bg-emerald-950/20 px-2 py-0.5 rounded inline-block border border-emerald-100 dark:border-emerald-900/50">
                    Live Guardian Partner Met ✓
                  </div>
                  <h5 className="text-sm font-semibold font-display text-slate-800 dark:text-slate-100">
                    {matchedPatient.name} ({matchedPatient.bloodGroup})
                  </h5>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    By making dedicated donations, you participate in the Guardian Cycle continuous health pilot. Your blood directly saves {matchedPatient.name}, maintaining their digital twin above crisis thresholds.
                  </p>
                  <p className="text-[11px] text-slate-400">
                    Total lives supported: <span className="font-bold text-slate-700 dark:text-slate-300">Hyderabad (Kukatpally, Niloufer)</span>
                  </p>
                </div>
                
                {/* Photo mockup */}
                <div className="sm:col-span-1 bg-slate-100 dark:bg-slate-800/60 rounded-lg h-[100px] flex flex-col items-center justify-center p-3 border border-dashed border-slate-200 dark:border-slate-700 text-center">
                  <span className="text-xl font-bold text-rose-500 font-display">{matchedPatient.hbReadings[matchedPatient.hbReadings.length - 1].value}</span>
                  <span className="text-[10px] text-slate-400 mt-0.5 uppercase">Twin Hb Level</span>
                </div>
              </div>
            ) : (
              <div className="p-6 border border-dashed border-slate-200 dark:border-slate-800 rounded-lg text-center text-slate-500">
                <Shield className="h-7 w-7 text-slate-300 dark:text-slate-700 mx-auto mb-1.5" />
                <p className="text-xs font-semibold">Named Partner Locked</p>
                <p className="text-[10px] mt-0.5 text-slate-400">
                  Partner matching unlocks when you cross 8 donations (Tier 4 Veteran Guardian). Your ongoing donations continue supporting children anonymously.
                </p>
              </div>
            )}
          </div>

          {/* Life credits claim store */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4 glass-card shadow-sm">
            <div className="flex items-center justify-between gap-3 mb-4">
              <div className="flex items-center gap-2">
                <Coins className="h-4 w-4 text-emerald-500" />
                <h4 className="text-sm font-semibold font-display text-slate-800 dark:text-slate-200">
                  Life Credits Redemption Ledger
                </h4>
              </div>
              <div className="bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 px-2.5 py-1 rounded flex items-center gap-1 font-mono text-xs font-bold border border-emerald-100 dark:border-emerald-900/50">
                 Wallet: {currentDonor.lifeCredits} Credits
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="p-3 border border-slate-200 dark:border-slate-800 rounded-lg hover:border-emerald-500 transition-all flex flex-col justify-between">
                <div>
                  <h5 className="text-xs font-bold text-slate-800 dark:text-slate-200 font-display">Free Master Health Checkup</h5>
                  <p className="text-[10px] text-slate-400 mt-0.5">Complete diagnostic review at Vijaya Diagnostics partner lab.</p>
                </div>
                <div className="flex items-center justify-between mt-3">
                  <span className="text-[10px] font-bold text-emerald-500">500 Credits</span>
                  <button className="text-[10px] bg-slate-100 font-semibold dark:bg-slate-800 hover:bg-emerald-500 hover:text-white px-2 py-0.5 rounded cursor-pointer transition-colors">
                    Redeem Voucher
                  </button>
                </div>
              </div>

              <div className="p-3 border border-slate-200 dark:border-slate-800 rounded-lg hover:border-emerald-500 transition-all flex flex-col justify-between">
                <div>
                  <h5 className="text-xs font-bold text-slate-800 dark:text-slate-200 font-display">Medication Discount Vouchers</h5>
                  <p className="text-[10px] text-slate-400 mt-0.5">₹500 worth discount voucher redeemable at Apollo pharmacies.</p>
                </div>
                <div className="flex items-center justify-between mt-3">
                  <span className="text-[10px] font-bold text-emerald-500">200 Credits</span>
                  <button className="text-[10px] bg-slate-100 font-semibold dark:bg-slate-800 hover:bg-emerald-500 hover:text-white px-2 py-0.5 rounded cursor-pointer transition-colors">
                    Redeem Voucher
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Geolocation visual support compatible donor heatmap */}
      <div className="pt-4 border-t border-slate-100 dark:border-slate-800/80" id="donor-profile-heatmap">
        <DonorHeatmap
          donors={donors}
          hospitals={hospitals}
          selectedBloodGroup={currentDonor.bloodGroup}
          isOffline={isOffline}
        />
      </div>
    </div>
  );
}
