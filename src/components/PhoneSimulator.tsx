import React, { useState } from "react";
import { ClientIcon, Mapping, POPULAR_APPS } from "../types";
import { motion, AnimatePresence } from "motion/react";
import { Smartphone, RotateCw, CheckCircle2, ChevronRight, Search, AppWindow } from "lucide-react";

interface PhoneSimulatorProps {
  sessionId: string;
  icons: ClientIcon[];
  mappings: Mapping[];
  launcher: "nova" | "niagara";
}

export default function PhoneSimulator({ sessionId, icons, mappings, launcher }: PhoneSimulatorProps) {
  const [niagaraSearch, setNiagaraSearch] = useState("");

  // Map each popular app to its custom icon if mapped, otherwise use a placeholder or fallback
  const getIconSrc = (appName: string, defaultLetter: string) => {
    const mapping = mappings.find((m) => m.appName.toLowerCase() === appName.toLowerCase());
    if (mapping) {
      return `/api/icons/${sessionId}/${mapping.iconId}`;
    }
    return `https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=80&h=80&fit=crop&auto=format&q=60`; // Nice generic geometric gradient
  };

  const getMappedCount = () => {
    return mappings.length;
  };

  const simulatedApps = [
    { name: "Phone", fallback: "P", desc: "Calls & Contacts" },
    { name: "Messages", fallback: "M", desc: "SMS & Chats" },
    { name: "Chrome", fallback: "C", desc: "Web Browser" },
    { name: "YouTube", fallback: "Y", desc: "Video Sharing" },
    { name: "Gmail", fallback: "G", desc: "Email Client" },
    { name: "Spotify", fallback: "S", desc: "Music Stream" },
    { name: "Instagram", fallback: "I", desc: "Social Media" },
    { name: "Settings", fallback: "S", desc: "System Preferences" },
    { name: "Camera", fallback: "C", desc: "Capture Photos" },
    { name: "Firefox", fallback: "F", desc: "Private Browser" },
  ];

  return (
    <div className="w-full flex flex-col items-center justify-center p-4">
      {/* Dynamic Status / Header */}
      <div className="mb-4 text-center">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
          <CheckCircle2 size={12} />
          {getMappedCount()} of {simulatedApps.length} Key Apps Mapped
        </span>
        <p className="text-xs text-gray-400 mt-1.5">
          See your newly mapped KDE icons live on this interactive Android device preview
        </p>
      </div>

      {/* Realistic Device Wrapper */}
      <div className="relative w-[310px] h-[610px] rounded-[48px] border-8 border-slate-800 bg-slate-950 shadow-2xl overflow-hidden flex flex-col select-none ring-4 ring-slate-800/50">
        
        {/* Device Notch/Speaker */}
        <div className="absolute top-0 left-1/2 transform -translate-x-1/2 w-32 h-6 bg-slate-800 rounded-b-2xl z-50 flex items-center justify-center">
          <div className="w-12 h-1 bg-slate-900 rounded-full mb-1"></div>
        </div>

        {/* Status Bar */}
        <div className="pt-7 px-6 pb-2 w-full flex justify-between items-center text-[10px] font-semibold text-slate-300 z-40 bg-slate-950/20 backdrop-blur-sm">
          <span>9:41 AM</span>
          <div className="flex items-center gap-1.5">
            <span>5G</span>
            <div className="w-5 h-2.5 border border-slate-400 rounded-sm p-0.5 flex items-center">
              <div className="w-full h-full bg-slate-300 rounded-2xs"></div>
            </div>
          </div>
        </div>

        {/* Main Screen Content */}
        <div className="flex-1 w-full relative overflow-hidden flex flex-col bg-gradient-to-b from-slate-900 via-indigo-950/20 to-slate-950 px-4 py-3">
          
          <AnimatePresence mode="wait">
            {launcher === "nova" ? (
              /* ================= NOVA LAUNCHER GRID PREVIEW ================= */
              <motion.div
                key="nova"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.2 }}
                className="flex-1 flex flex-col justify-between"
              >
                {/* Search & Header Section */}
                <div className="w-full mt-2">
                  {/* Google Search Widget bar */}
                  <div className="w-full py-2 px-3.5 bg-slate-900/60 border border-slate-800/40 rounded-2xl flex items-center gap-2.5 shadow-md">
                    <div className="w-3.5 h-3.5 rounded-full bg-red-400/80"></div>
                    <div className="w-3.5 h-3.5 rounded-full bg-yellow-400/80"></div>
                    <div className="w-3.5 h-3.5 rounded-full bg-blue-400/80"></div>
                    <span className="text-[10px] text-slate-400 font-medium ml-1">Search apps...</span>
                  </div>

                  {/* Widget Panel */}
                  <div className="mt-4 p-3 bg-slate-900/40 border border-slate-800/20 rounded-2xl">
                    <span className="text-[9px] uppercase tracking-wider text-indigo-400 font-bold block mb-0.5">Thursday, July 9</span>
                    <span className="text-xl font-light tracking-tight text-white block">Aesthetic Desktop</span>
                  </div>
                </div>

                {/* Desktop 4x4 Grid */}
                <div className="grid grid-cols-4 gap-x-2 gap-y-4 my-auto px-1">
                  {simulatedApps.slice(0, 8).map((app) => {
                    const isMapped = mappings.some((m) => m.appName.toLowerCase() === app.name.toLowerCase());
                    return (
                      <motion.div
                        key={app.name}
                        whileTap={{ scale: 0.9 }}
                        className="flex flex-col items-center gap-1 group relative cursor-pointer"
                      >
                        <div className="relative">
                          <img
                            src={getIconSrc(app.name, app.fallback)}
                            alt={app.name}
                            className={`w-11 h-11 rounded-xl object-contain transition-all duration-300 ${
                              isMapped 
                                ? "ring-2 ring-emerald-400/40 scale-105 filter drop-shadow-md" 
                                : "filter saturate-50 brightness-75 hover:saturate-100"
                            }`}
                          />
                          {isMapped && (
                            <span className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-emerald-500 rounded-full border-2 border-slate-950 flex items-center justify-center">
                              <span className="block w-1 h-1 bg-white rounded-full"></span>
                            </span>
                          )}
                        </div>
                        <span className="text-[9px] font-medium text-slate-200 truncate w-full text-center">
                          {app.name}
                        </span>
                      </motion.div>
                    );
                  })}
                </div>

                {/* Dock Separator and Dock */}
                <div className="w-full pb-4 pt-2 border-t border-slate-800/40 mt-auto">
                  <div className="grid grid-cols-4 gap-2">
                    {simulatedApps.slice(0, 4).map((app) => {
                      const isMapped = mappings.some((m) => m.appName.toLowerCase() === app.name.toLowerCase());
                      return (
                        <div key={`dock-${app.name}`} className="flex flex-col items-center gap-1">
                          <img
                            src={getIconSrc(app.name, app.fallback)}
                            alt={app.name}
                            className={`w-11 h-11 rounded-xl object-contain transition-all duration-300 ${
                              isMapped ? "ring-2 ring-emerald-400/30 scale-105" : "filter saturate-50"
                            }`}
                          />
                          <span className="text-[8px] text-slate-400 font-semibold truncate w-full text-center">
                            {app.name}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </motion.div>
            ) : (
              /* ================= NIAGARA LAUNCHER LIST PREVIEW ================= */
              <motion.div
                key="niagara"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.2 }}
                className="flex-1 flex flex-col"
              >
                {/* Clock & Date Widget */}
                <div className="py-4 mt-2">
                  <span className="text-3xl font-extralight tracking-tight text-white block">09:41</span>
                  <span className="text-[10px] font-semibold text-slate-400 block mt-0.5">Thursday, July 9 | 72°F</span>
                </div>

                {/* App Scroll Area */}
                <div className="flex-1 flex gap-2 overflow-hidden mt-2 relative">
                  
                  {/* Left Apps List */}
                  <div className="flex-1 flex flex-col gap-3.5 pr-6 overflow-y-auto no-scrollbar py-2">
                    {simulatedApps.map((app) => {
                      const isMapped = mappings.some((m) => m.appName.toLowerCase() === app.name.toLowerCase());
                      return (
                        <motion.div
                          key={`list-${app.name}`}
                          whileHover={{ x: 3 }}
                          className="flex items-center gap-3.5 cursor-pointer relative group"
                        >
                          <div className="relative">
                            <img
                              src={getIconSrc(app.name, app.fallback)}
                              alt={app.name}
                              className={`w-9 h-9 rounded-xl object-contain transition-all duration-300 ${
                                isMapped 
                                  ? "ring-2 ring-emerald-400/40 scale-105" 
                                  : "filter saturate-50"
                              }`}
                            />
                            {isMapped && (
                              <span className="absolute -top-1 -right-1 w-3 h-3 bg-emerald-500 rounded-full border-2 border-slate-950"></span>
                            )}
                          </div>
                          <div className="flex flex-col min-w-0">
                            <span className="text-[11px] font-semibold text-slate-100 truncate">
                              {app.name}
                            </span>
                            <span className="text-[8px] text-slate-400 truncate">
                              {app.desc}
                            </span>
                          </div>
                        </motion.div>
                      );
                    })}
                  </div>

                  {/* Niagara Quick Alphabet Rail (Right Side) */}
                  <div className="absolute right-0 top-0 bottom-0 w-4 flex flex-col items-center justify-between py-2 text-[7px] font-bold text-indigo-400/60 select-none bg-slate-900/10 rounded-full">
                    <span>A</span>
                    <span>•</span>
                    <span>E</span>
                    <span>•</span>
                    <span>I</span>
                    <span>•</span>
                    <span>M</span>
                    <span>•</span>
                    <span>Q</span>
                    <span>•</span>
                    <span>U</span>
                    <span>•</span>
                    <span>Y</span>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Navigation Bar / Bottom Gesture Line */}
          <div className="w-full flex justify-center pt-2 pb-1 z-40">
            <div className="w-24 h-1 bg-slate-700/80 rounded-full"></div>
          </div>
        </div>
      </div>
    </div>
  );
}
