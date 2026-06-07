import React, { useState } from "react";
import { Table, CalendarRange, Clock, Plus, Minus, Check, CheckCircle2, ChevronRight, Layers3 } from "lucide-react";
import { Hospital, BloodGroup } from "../types";

interface HospitalViewProps {
  hospitals: Hospital[];
  onUpdateHospital: (hospitalId: string, fields: Partial<Hospital>) => void;
  isOffline: boolean;
  onFulfillTransfusion: (reqId: string) => void;
}

export default function HospitalView({
  hospitals,
  onUpdateHospital,
  isOffline,
  onFulfillTransfusion,
}: HospitalViewProps) {
  const [selectedHospitalId, setSelectedHospitalId] = useState<string>("H1"); // Niloufer Children Hospital
  const currentHospital = hospitals.find(h => h.id === selectedHospitalId) || hospitals[0];

  const handleAdjustInventory = (bloodGroup: BloodGroup, delta: number) => {
    const updatedInventory = { ...currentHospital.inventory };
    const currentUnits = updatedInventory[bloodGroup] || 0;
    updatedInventory[bloodGroup] = Math.max(0, currentUnits + delta);

    onUpdateHospital(currentHospital.id, { inventory: updatedInventory });
  };

  const handleToggleSlot = (slotId: string) => {
    // Check if slot has a request attached to satisfy fulfillment
    const slot = currentHospital.slots.find(s => s.id === slotId);
    if (slot && slot.booked && slot.requestId) {
      onFulfillTransfusion(slot.requestId);
    } else if (slot) {
      // Toggle booking locally
      const updatedSlots = currentHospital.slots.map(s => 
        s.id === slotId ? { ...s, booked: !s.booked } : s
      );
      onUpdateHospital(currentHospital.id, { slots: updatedSlots });
    }
  };

  return (
    <div className="space-y-4" id="hosp-dashboard-view">
      {/* Selector banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-3 border border-slate-200 dark:border-slate-800 rounded-lg bg-slate-50 dark:bg-slate-900/60 shrink-0" id="hospital-selector">
        <div className="flex items-center gap-2">
          <Layers3 className="h-4 w-4 text-indigo-500 fill-indigo-100 dark:fill-indigo-950/20" />
          <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 font-display">
            Select Clinic / Medical Center:
          </span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {hospitals.filter(h => h.type === "hospital").map((h) => (
            <button
              key={h.id}
              onClick={() => setSelectedHospitalId(h.id)}
              className={`px-2.5 py-1.5 rounded-md text-xs font-semibold cursor-pointer transition-all ${
                selectedHospitalId === h.id
                  ? "bg-indigo-600 text-white shadow-md shadow-indigo-600/15"
                  : "bg-white border border-slate-200 hover:border-slate-300 text-slate-700 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-700"
              }`}
            >
              {h.name}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4" id="hospital-core-layout">
        {/* Left: Inventory adjust values */}
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4 glass-card shadow-sm" id="hosp-inventory-panel">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold font-display text-slate-800 dark:text-slate-200">
              Center Blood Stock bank Freezer
            </h3>
            <span className="text-[10px] text-slate-400 font-mono italic">
               Sensor state: {currentHospital.temperature}°C Stable
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
             Adjust inventory levels directly. Expiratory parameters trigger warnings automatically based on storage guidelines.
          </p>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5" id="hosp-inventory-cards">
            {(Object.keys(currentHospital.inventory) as BloodGroup[]).map((bg) => {
              const units = currentHospital.inventory[bg];
              return (
                <div
                  key={bg}
                  className="bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800 p-3 rounded-lg flex flex-col justify-between"
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 font-mono font-bold px-1.5 py-0.5 rounded text-[10px] border border-rose-100 dark:border-rose-900/50">
                      {bg}
                    </span>
                    <span className="text-[9px] text-slate-400 text-right">35d limit</span>
                  </div>

                  <div className="text-xl font-bold text-slate-800 dark:text-slate-100 font-display mt-0.5">
                    {units} <span className="text-xs font-normal text-slate-400">units</span>
                  </div>

                  <div className="flex gap-1.5 mt-3">
                    <button
                      onClick={() => handleAdjustInventory(bg, -1)}
                      disabled={isOffline || units === 0}
                      className="p-1 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-slate-400 text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 flex-1 hover:bg-slate-50 flex items-center justify-center cursor-pointer active:scale-95 transition-all text-xs"
                    >
                      <Minus className="h-3 w-3" />
                    </button>
                    <button
                      onClick={() => handleAdjustInventory(bg, 1)}
                      disabled={isOffline}
                      className="p-1 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-slate-400 text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 flex-1 hover:bg-slate-50 flex items-center justify-center cursor-pointer active:scale-95 transition-all text-xs"
                    >
                      <Plus className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Slots Booking bed view */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4 glass-card shadow-sm" id="hosp-slots-panel">
          <div className="flex items-center gap-1.5 mb-3">
            <CalendarRange className="h-4 w-4 text-indigo-500" />
            <h3 className="text-sm font-semibold font-display text-slate-800 dark:text-slate-200">
               Clinic Vacancy Slot Calendar
            </h3>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
             Green entries denote open clinic availability. Red highlights are confirmed bookings. Click Red to fast-track matching fulfillments.
          </p>

          <div className="grid grid-cols-1 gap-2.5" id="hosp-slots-grid">
            {currentHospital.slots.map((s) => (
              <div
                key={s.id}
                onClick={() => handleToggleSlot(s.id)}
                className={`p-3 rounded-lg border text-left cursor-pointer transition-all flex items-center justify-between gap-3 ${
                  s.booked
                    ? "bg-red-50/40 border-red-100 hover:bg-red-50 text-red-800 dark:bg-red-950/10 dark:border-red-900/50 dark:text-red-300"
                    : "bg-emerald-50/40 border-emerald-100 hover:bg-emerald-50 text-emerald-800 dark:bg-emerald-950/10 dark:border-emerald-900/50 dark:text-emerald-300"
                }`}
              >
                <div className="flex items-center gap-2">
                  <div className={`p-1.5 rounded-full ${
                    s.booked ? "bg-red-100/50 dark:bg-red-950/40" : "bg-emerald-100/50 dark:bg-emerald-950/40"
                  }`}>
                    <Clock className="h-3.5 w-3.5" />
                  </div>
                  <div>
                    <span className="text-xs font-bold font-display">{s.time}</span>
                    <span className="text-[10px] text-slate-400 block">
                      {s.booked ? `Assigned to: ${s.patientName || "Restricted"}` : "Unoccupied"}
                    </span>
                  </div>
                </div>

                <div className="shrink-0 flex items-center justify-center">
                  {s.booked ? (
                    <div className="bg-red-100 text-red-600 dark:bg-red-900 dark:text-red-200 p-0.5 rounded text-[9px] font-bold uppercase px-1.5 flex items-center gap-0.5">
                      <span>Booked</span>
                      <ChevronRight className="h-2.5 w-2.5 text-red-500" />
                    </div>
                  ) : (
                    <div className="bg-emerald-100 text-emerald-600 dark:bg-emerald-900 dark:text-emerald-250 p-0.5 rounded text-[9px] font-bold uppercase px-1.5">
                       Vacant
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
