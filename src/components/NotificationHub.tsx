import React, { useState, useEffect, useRef } from "react";
import { 
  Bell, 
  BellOff, 
  X, 
  Volume2, 
  VolumeX, 
  MessageSquareCode, 
  Sparkles, 
  CheckCircle2, 
  Clock, 
  Activity, 
  CloudLightning,
  Smartphone,
  PhoneCall,
  UserCheck
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { BloodRequest, AutomationLog } from "../types";

interface NotificationHubProps {
  requests: BloodRequest[];
  logs: AutomationLog[];
  isOffline: boolean;
  currentUser: {
    role: string;
    id: string;
    name: string;
  } | null;
}

export interface LiveNotification {
  id: string;
  timestamp: string;
  title: string;
  message: string;
  type: "success" | "info" | "warning" | "alert";
  channel: "WhatsApp" | "IVR Voice" | "SMS Alert" | "Core Push";
  iconType: "matching" | "confirmed" | "slot" | "completed" | "sync" | "general";
}

export default function NotificationHub({
  requests,
  logs,
  isOffline,
  currentUser
}: NotificationHubProps) {
  const [notifications, setNotifications] = useState<LiveNotification[]>([]);
  const [activeToast, setActiveToast] = useState<LiveNotification | null>(null);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const [unreadCount, setUnreadCount] = useState<number>(0);

  // Keep track of previously parsed state keys to detect transitions
  const prevRequestsRef = useRef<string>("");
  const prevLogsLengthRef = useRef<number>(0);
  const isFirstRender = useRef<boolean>(true);

  // Play refined web synthesizer alert chime (C5 -> E5 -> G5 chord style)
  const playAlertChime = () => {
    if (!soundEnabled) return;
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      
      const playTone = (freq: number, start: number, duration: number, vol: number) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, ctx.currentTime + start);
        gain.gain.setValueAtTime(vol, ctx.currentTime + start);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + start + duration);
        osc.start(ctx.currentTime + start);
        osc.stop(ctx.currentTime + start + duration);
      };

      playTone(523.25, 0, 0.25, 0.05); // C5
      playTone(659.25, 0.08, 0.25, 0.05); // E5
      playTone(783.99, 0.16, 0.35, 0.06); // G5
    } catch (e) {
      console.warn("Web Audio synthesizer contextual block:", e);
    }
  };

  const addNotification = (item: Omit<LiveNotification, "id" | "timestamp">) => {
    const notifyItem: LiveNotification = {
      ...item,
      id: Math.random().toString(36).substring(2, 9),
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
    };
    
    setNotifications(prev => [notifyItem, ...prev].slice(0, 50)); // limit history count safely
    setUnreadCount(prev => prev + 1);
    setActiveToast(notifyItem);
    
    // Play sound chime
    playAlertChime();
  };

  // Monitor requests and logs for workflow transitions
  useEffect(() => {
    // Generate an inventory serialization representing states
    const serializedRequests = JSON.stringify(
      requests.map(r => ({ id: r.id, status: r.status, notes: r.notes }))
    );

    // Skip first load to avoid spamming historical alerts
    if (isFirstRender.current) {
      prevRequestsRef.current = serializedRequests;
      prevLogsLengthRef.current = logs.length;
      isFirstRender.current = false;
      return;
    }

    // A. Detect status changes in blood requests
    if (prevRequestsRef.current && prevRequestsRef.current !== serializedRequests) {
      try {
        const prevList = JSON.parse(prevRequestsRef.current) as { id: string; status: string; notes: string }[];
        
        requests.forEach(req => {
          const prevItem = prevList.find(p => p.id === req.id);
          
          // Case 1: Status transition detected
          if (prevItem && prevItem.status !== req.status) {
            let message = "";
            let title = "";
            let type: "success" | "info" | "warning" = "info";
            let channel: "WhatsApp" | "IVR Voice" | "SMS Alert" | "Core Push" = "Core Push";
            let iconType: "matching" | "confirmed" | "slot" | "completed" | "sync" | "general" = "general";

            if (req.status === "MATCHING") {
              title = "🔍 System Matching Active";
              message = `Smart Matching engines initiated for ${req.patientName}'s ${req.bloodGroup} distress alert.`;
              channel = "SMS Alert";
              iconType = "matching";
            } else if (req.status === "CONFIRMED") {
              title = "✓ Transfusion Confirmed";
              message = `Bags Secured! ${req.donorName || "Ravi Kumar"} has been paired for ${req.patientName}. Slot locked.`;
              channel = "WhatsApp";
              type = "success";
              iconType = "confirmed";
            } else if (req.status === "SLOT_BOOKED") {
              title = "📅 Hemo-Hub Slot Reserved";
              message = `Daycare slot ${req.slotTime || "11:00 AM"} booked at ${req.hospitalName || "Hospital"} clinic. Bed is prepared.`;
              channel = "IVR Voice";
              iconType = "slot";
            } else if (req.status === "COMPLETED") {
              title = "💖 Care Cycle Complete";
              message = `Transfusion successful for ${req.patientName}. Digital Twin updated, 100 loyalty credits dispatched.`;
              type = "success";
              channel = "Core Push";
              iconType = "completed";
            }

            if (title) {
              addNotification({
                title,
                message,
                type,
                channel,
                iconType
              });
            }
          }

          // Case 2: New request created
          if (!prevItem) {
            addNotification({
              title: "🚨 New SOS Crisis Broadcast",
              message: `High priority ${req.bloodGroup} alert dispatched for patient ${req.patientName} at ${req.city}.`,
              type: "warning",
              channel: "Core Push",
              iconType: "general"
            });
          }
        });
      } catch (err) {
        console.error("Failed parsing previous requests reference:", err);
      }
    }
    prevRequestsRef.current = serializedRequests;

    // B. Detect new automation logs (n8n hooks, IVR inputs, etc)
    if (logs.length > prevLogsLengthRef.current) {
      const addedCount = logs.length - prevLogsLengthRef.current;
      const latestLogs = logs.slice(-addedCount);
      
      latestLogs.forEach(log => {
        let channel: "WhatsApp" | "IVR Voice" | "SMS Alert" | "Core Push" = "Core Push";
        if (log.message.toLowerCase().includes("whatsapp")) channel = "WhatsApp";
        else if (log.message.toLowerCase().includes("ivr") || log.message.toLowerCase().includes("voice")) channel = "IVR Voice";
        else if (log.message.toLowerCase().includes("sms") || log.message.toLowerCase().includes("invitation")) channel = "SMS Alert";

        // Avoid duplicating simple status checks
        const isDupp = notifications.some(n => n.message.includes(log.message));
        if (!isDupp) {
          addNotification({
            title: `🤖 ${log.workflow || "n8n Automation Engine"}`,
            message: log.message,
            type: log.type === "success" ? "success" : log.type === "warn" ? "warning" : "info",
            channel,
            iconType: "general"
          });
        }
      });
    }
    prevLogsLengthRef.current = logs.length;

  }, [requests, logs]);

  // Monitor offline switch to notify user
  useEffect(() => {
    if (isOffline) {
      addNotification({
        title: "⚠️ Committing to Offline Cache",
        message: "Network state disconnected. All medical records saved to LocalStorage cache.",
        type: "warning",
        channel: "Core Push",
        iconType: "sync"
      });
    } else {
      addNotification({
        title: "⚡ Online Channel Connected",
        message: "Satellite connection established. Live telemetry streams synchronized with n8n servers.",
        type: "success",
        channel: "Core Push",
        iconType: "sync"
      });
    }
  }, [isOffline]);

  // Auto-dismiss active toasts
  useEffect(() => {
    if (activeToast) {
      const timer = setTimeout(() => {
        setActiveToast(null);
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [activeToast]);

  const handleOpenBroadcastCenter = () => {
    setIsOpen(!isOpen);
    setUnreadCount(0);
  };

  const getIcon = (iconType: string) => {
    switch (iconType) {
      case "matching": return <Activity className="h-4 w-4 text-amber-500" />;
      case "confirmed": return <UserCheck className="h-4 w-4 text-emerald-500" />;
      case "slot": return <Clock className="h-4 w-4 text-sky-500" />;
      case "completed": return <Sparkles className="h-4 w-4 text-purple-500" />;
      case "sync": return <CloudLightning className="h-4 w-4 text-rose-500" />;
      default: return <Smartphone className="h-4 w-4 text-slate-500" />;
    }
  };

  const getChannelBadge = (channel: string) => {
    switch (channel) {
      case "WhatsApp":
        return <span className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 px-1 py-0.5 rounded text-[8px] font-bold">WhatsApp Msg</span>;
      case "IVR Voice":
        return <span className="bg-sky-500/10 text-sky-600 dark:text-sky-400 border border-sky-500/20 px-1 py-0.5 rounded text-[8px] font-bold">IVR Call Call</span>;
      case "SMS Alert":
        return <span className="bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 px-1 py-0.5 rounded text-[8px] font-bold">SMS Invitation</span>;
      default:
        return <span className="bg-slate-500/10 text-slate-600 dark:text-slate-400 border border-slate-500/20 px-1 py-0.5 rounded text-[8px] font-bold">System Push</span>;
    }
  };

  const getBorderColor = (type: string) => {
    if (type === "success") return "border-emerald-500/40";
    if (type === "warning") return "border-amber-500/40";
    if (type === "alert") return "border-rose-500/40";
    return "border-slate-200 dark:border-slate-800";
  };

  return (
    <>
      {/* Absolute floating notifications broadcast bubble */}
      <div className="fixed bottom-24 right-5 z-45 flex flex-col items-end gap-2.5">
        
        {/* Real-time Toast alert popover */}
        <AnimatePresence>
          {activeToast && (
            <motion.div
              initial={{ opacity: 0, x: 60, scale: 0.9 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: 60, scale: 0.9 }}
              className={`max-w-xs w-72 bg-white dark:bg-slate-950 border ${getBorderColor(activeToast.type)} rounded-lg shadow-xl p-3 flex flex-col gap-2.5 outline-none pointer-events-auto backdrop-blur-md`}
              id="live-broadcaster-toast"
            >
              <div className="flex justify-between items-start">
                <div className="flex items-center gap-1.5 text-left">
                  {getIcon(activeToast.iconType)}
                  <span className="text-[11px] font-bold text-slate-800 dark:text-slate-100 font-display">
                    {activeToast.title}
                  </span>
                </div>
                <button
                  onClick={() => setActiveToast(null)}
                  className="text-slate-400 hover:text-slate-600"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
              
              <p className="text-[10px] text-slate-600 dark:text-slate-450 text-left leading-normal">
                {activeToast.message}
              </p>

              <div className="flex justify-between items-center pt-1 border-t border-slate-100 dark:border-slate-900">
                {getChannelBadge(activeToast.channel)}
                <span className="text-[8px] text-slate-400 font-mono font-bold">
                  ⚡ {activeToast.timestamp}
                </span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Global Notifications bell launcher trigger */}
        <div className="flex items-center gap-2">
          
          {/* Mute toggle button */}
          <button
            onClick={() => {
              setSoundEnabled(!soundEnabled);
              playAlertChime();
            }}
            className="h-8 w-8 rounded-full border border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 text-slate-500 hover:text-slate-800 flex items-center justify-center cursor-pointer transition-all active:scale-90 shadow-sm"
            title={soundEnabled ? "Mute alert sounds" : "Enable alert sounds"}
            id="notifications-mute-toggle"
          >
            {soundEnabled ? (
              <Volume2 className="h-3.5 w-3.5" />
            ) : (
              <VolumeX className="h-3.5 w-3.5 text-slate-400" />
            )}
          </button>

          {/* Main button indicator */}
          <button
            onClick={handleOpenBroadcastCenter}
            className="h-10 w-10 rounded-full bg-rose-500 hover:bg-rose-600 text-white flex items-center justify-center cursor-pointer transition-all active:scale-90 shadow-md shadow-rose-500/20 relative"
            id="notifications-broadcast-trigger"
            title="Open Live Broadcast notifications"
          >
            <Bell className={`h-5 w-5 ${unreadCount > 0 ? "animate-swing" : ""}`} />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 bg-amber-500 text-white font-bold font-sans rounded-full h-4.5 min-w-4.5 px-1 border border-white text-[9px] flex items-center justify-center animate-bounce">
                {unreadCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Broadcast Center Historical Drawer Side Tray */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/40 z-50 flex justify-end"
            onClick={() => setIsOpen(false)}
          >
            {/* Sliding Panel */}
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 200 }}
              className="max-w-md w-full h-full bg-white dark:bg-slate-900 p-5 flex flex-col text-left shadow-2xl overflow-hidden relative"
              id="live-alerts-drawer-panel"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header */}
              <div className="flex justify-between items-center pb-3 border-b border-slate-200 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <Bell className="h-4.5 w-4.5 text-rose-550 fill-rose-500/10" />
                  <h3 className="text-sm font-display font-bold uppercase tracking-wider text-slate-800 dark:text-slate-100">
                    Live Broadcast Timeline Transmissions
                  </h3>
                </div>
                <button
                  onClick={() => setIsOpen(false)}
                  className="p-1 rounded bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-500 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Informative helper box */}
              <div className="my-3 p-3 bg-indigo-500/5 dark:bg-indigo-500/10 border border-indigo-500/20 rounded-lg text-[10px] text-slate-500 leading-normal">
                🤖 This channel lists automatic Webhook responses, Whatsapp SMS recruitment dispatches, IVR patient confirmations, and live status shifts calculated by our n8n simulators.
              </div>

              {/* Historical notifications list */}
              <div className="flex-grow overflow-y-auto space-y-2.5 pr-1">
                {notifications.length === 0 ? (
                  <div className="py-24 text-center text-slate-400 dark:text-slate-600">
                    <MessageSquareCode className="h-10 w-10 mx-auto text-slate-300 dark:text-slate-700 mb-2.5" />
                    <p className="text-xs font-semibold">No notifications received yet</p>
                    <p className="text-[10px] mt-0.5 px-10">
                      Launch crisis blood alerts or change roles to simulate background n8n webhook notifications.
                    </p>
                  </div>
                ) : (
                  notifications.map((notify) => (
                    <div
                      key={notify.id}
                      className={`p-3 rounded-lg border bg-white dark:bg-slate-950 text-left space-y-2 relative transition-all ${getBorderColor(notify.type)}`}
                    >
                      <div className="flex items-start justify-between gap-1.5">
                        <div className="flex gap-1.5 items-center">
                          {getIcon(notify.iconType)}
                          <span className="text-[11px] font-bold text-slate-705 dark:text-slate-150">
                            {notify.title}
                          </span>
                        </div>
                        <span className="text-[9px] text-slate-400 font-mono font-semibold">
                          {notify.timestamp}
                        </span>
                      </div>

                      <p className="text-[10px] text-slate-605 dark:text-slate-400 leading-normal">
                        {notify.message}
                      </p>

                      <div className="flex justify-between items-center pt-2 border-t border-slate-100 dark:border-slate-900">
                        {getChannelBadge(notify.channel)}
                        <span className="text-[9px] bg-slate-100 dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/80 rounded px-1.5 text-slate-400 font-semibold uppercase tracking-wider font-sans">
                          Delivered ✓
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Footer Panel toolbar controls */}
              <div className="pt-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 -mx-5 -mb-5 px-5 py-4 flex justify-between items-center">
                <button
                  onClick={() => setNotifications([])}
                  className="text-[10px] font-bold text-rose-600 hover:text-rose-700 bg-rose-500/10 px-2.5 py-1.5 rounded cursor-pointer transition-colors"
                >
                  Clear History Log
                </button>
                <span className="text-[9px] text-slate-400 font-mono font-bold">
                  Total items recorded: {notifications.length}
                </span>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
