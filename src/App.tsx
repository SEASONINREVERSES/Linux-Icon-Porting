import React, { useState, useEffect, useMemo, useRef } from "react";
import { ClientIcon, Mapping, POPULAR_APPS, PopularApp } from "./types";
import PhoneSimulator from "./components/PhoneSimulator";
import { motion, AnimatePresence } from "motion/react";
import { 
  FolderDown, 
  Sparkles, 
  Download, 
  Compass, 
  Cpu, 
  HelpCircle, 
  Plus, 
  Check, 
  Settings, 
  Search, 
  FileArchive, 
  Info, 
  AlertCircle,
  Smartphone,
  ChevronDown,
  UploadCloud,
  Layers,
  MapPin,
  RefreshCw,
  Sliders,
  ChevronRight,
  BookOpen
} from "lucide-react";

export default function App() {
  // Session / State
  const [sessionId, setSessionId] = useState<string>("");
  const [isExtracting, setIsExtracting] = useState(false);
  const [extractionStatus, setExtractionStatus] = useState("");
  const [extractedIcons, setExtractedIcons] = useState<ClientIcon[]>([]);
  const [mappings, setMappings] = useState<Mapping[]>([]);
  const [isMappingAI, setIsMappingAI] = useState(false);

  // Form parameters
  const [targetUrl, setTargetUrl] = useState(
    "https://ocs-dl.fra1.cdn.digitaloceanspaces.com/data/files/1779302517/elysia-icons.tar.gz?response-content-disposition=attachment%3B%2520elysia-icons.tar.gz&X-Amz-Content-Sha256=UNSIGNED-PAYLOAD&X-Amz-Algorithm=AWS4-HMAC-SHA256&X-Amz-Credential=RWJAQUNCHT7V2NCLZ2AL%2F20260709%2Fus-east-1%2Fs3%2Faws4_request&X-Amz-Date=20260709T074216Z&X-Amz-SignedHeaders=host&X-Amz-Expires=3600&X-Amz-Signature=f8156915864d79d993db0815db9ebba0bd0eb76d724f861134134341ad8cf60b"
  );
  const [packName, setPackName] = useState("Elysia Ported Icons");
  const [packPackage, setPackPackage] = useState("com.kde.elysia.iconpack");
  const [authorName, setAuthorName] = useState("KDE Android Porter");
  const [versionString, setVersionString] = useState("1.0.0");

  // Selection / Filter states
  const [searchQuery, setSearchQuery] = useState("");
  const [filterType, setFilterType] = useState<"all" | "mapped" | "unmapped">("all");
  const [selectedIcon, setSelectedIcon] = useState<ClientIcon | null>(null);
  const [launcherPreview, setLauncherPreview] = useState<"nova" | "niagara">("nova");

  // Manual Mapping Inputs
  const [manualAppName, setManualAppName] = useState("");
  const [manualPackageName, setManualPackageName] = useState("");
  const [manualActivityName, setManualActivityName] = useState("");
  const [manualDrawableName, setManualDrawableName] = useState("");

  // UI accordion tabs
  const [activeTutorialTab, setActiveTutorialTab] = useState<string>("ips");

  // File drag & drop states
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Generate a random session ID on mount
  useEffect(() => {
    const randomId = "sess_" + Math.random().toString(36).substring(2, 11);
    setSessionId(randomId);
  }, []);

  // Quick Preset URLs
  const presets = [
    {
      name: "Elysia Icons (User Choice)",
      url: "https://ocs-dl.fra1.cdn.digitaloceanspaces.com/data/files/1779302517/elysia-icons.tar.gz?response-content-disposition=attachment%3B%2520elysia-icons.tar.gz&X-Amz-Content-Sha256=UNSIGNED-PAYLOAD&X-Amz-Algorithm=AWS4-HMAC-SHA256&X-Amz-Credential=RWJAQUNCHT7V2NCLZ2AL%2F20260709%2Fus-east-1%2Fs3%2Faws4_request&X-Amz-Date=20260709T074216Z&X-Amz-SignedHeaders=host&X-Amz-Expires=3600&X-Amz-Signature=f8156915864d79d993db0815db9ebba0bd0eb76d724f861134134341ad8cf60b",
      defaultPackName: "Elysia Ported Icons",
      defaultPackage: "com.kde.elysia.iconpack",
    },
    {
      name: "WhiteSur KDE Icons",
      url: "https://ocs-dl.fra1.cdn.digitaloceanspaces.com/data/files/1612456425/WhiteSur-kde.tar.gz",
      defaultPackName: "WhiteSur Ported Icons",
      defaultPackage: "com.kde.whitesur.iconpack",
    }
  ];

  const selectPreset = (preset: typeof presets[0]) => {
    setTargetUrl(preset.url);
    setPackName(preset.defaultPackName);
    setPackPackage(preset.defaultPackage);
  };

  // Extract Icons handler
  const handleExtract = async (urlToFetch?: string) => {
    const finalUrl = urlToFetch || targetUrl;
    if (!finalUrl && !urlToFetch) return;

    setIsExtracting(true);
    setExtractionStatus("Connecting to KDE Store CDN...");

    try {
      const response = await fetch("/api/extract", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-session-id": sessionId,
        },
        body: JSON.stringify({ url: finalUrl }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to extract icons");
      }

      const data = await response.json();
      if (data.success) {
        setExtractedIcons(data.icons);
        setExtractionStatus(`Success! Extracted ${data.iconCount} icons.`);
        // Select first icon as preview default
        if (data.icons.length > 0) {
          setSelectedIcon(data.icons[0]);
          prefillManualFields(data.icons[0]);
        }
        // Auto map a few default items initially to look beautiful
        doInitialLocalAutoMapping(data.icons);
      }
    } catch (err: any) {
      console.error(err);
      alert(`Error extracting: ${err.message}`);
    } finally {
      setIsExtracting(false);
    }
  };

  // Local static matcher for instant response on standard system icon names
  const doInitialLocalAutoMapping = (iconsList: ClientIcon[]) => {
    const initialMappings: Mapping[] = [];
    
    iconsList.forEach((icon) => {
      const cleanName = icon.name.toLowerCase().replace(/\.(svg|png)$/, "");
      
      // Match against popular app database
      const appMatch = POPULAR_APPS.find(
        (app) => 
          cleanName === app.iconName || 
          cleanName.includes(app.iconName) || 
          app.iconName.includes(cleanName)
      );

      if (appMatch) {
        initialMappings.push({
          iconId: icon.id,
          originalName: icon.name,
          drawableName: appMatch.iconName,
          packageName: appMatch.packageName,
          activity: appMatch.activity,
          appName: appMatch.name,
        });
      }
    });

    setMappings(initialMappings);
  };

  // File Upload Handling
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processLocalFile(file);
    }
  };

  const processLocalFile = (file: File) => {
    if (!file.name.endsWith(".tar.gz") && !file.name.endsWith(".tgz")) {
      alert("Please upload a .tar.gz archive containing KDE theme icons.");
      return;
    }

    setIsExtracting(true);
    setExtractionStatus("Reading local file archive...");

    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const result = event.target?.result as string;
        // Base64 representation of the file
        const base64Data = result.split(",")[1];

        setExtractionStatus("Sending file to server for extraction...");
        const response = await fetch("/api/extract", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-session-id": sessionId,
          },
          body: JSON.stringify({
            fileBase64: base64Data,
            fileName: file.name,
          }),
        });

        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.error || "Failed to process local archive");
        }

        const data = await response.json();
        if (data.success) {
          setExtractedIcons(data.icons);
          setExtractionStatus(`Extracted ${data.iconCount} icons successfully from local archive.`);
          if (data.icons.length > 0) {
            setSelectedIcon(data.icons[0]);
            prefillManualFields(data.icons[0]);
          }
          doInitialLocalAutoMapping(data.icons);
        }
      } catch (err: any) {
        console.error(err);
        alert(`Error reading archive: ${err.message}`);
      } finally {
        setIsExtracting(false);
      }
    };
    reader.readAsDataURL(file);
  };

  // Drag & Drop handlers
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingFile(true);
  };

  const handleDragLeave = () => {
    setIsDraggingFile(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingFile(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      processLocalFile(file);
    }
  };

  // Auto-fill fields when selecting an icon
  const prefillManualFields = (icon: ClientIcon) => {
    const cleanName = icon.name.toLowerCase().replace(/\.(svg|png)$/, "").replace(/[^a-z0-9_]/g, "_");
    setManualDrawableName(cleanName);
    
    // Check if mapping already exists
    const existing = mappings.find((m) => m.iconId === icon.id);
    if (existing) {
      setManualAppName(existing.appName);
      setManualPackageName(existing.packageName);
      setManualActivityName(existing.activity);
      setManualDrawableName(existing.drawableName);
    } else {
      // Find dynamic match in POPULAR_APPS list
      const cleanNameNoExt = icon.name.toLowerCase().replace(/\.(svg|png)$/, "");
      const appMatch = POPULAR_APPS.find((a) => cleanNameNoExt.includes(a.iconName) || a.iconName.includes(cleanNameNoExt));
      if (appMatch) {
        setManualAppName(appMatch.name);
        setManualPackageName(appMatch.packageName);
        setManualActivityName(appMatch.activity);
        setManualDrawableName(appMatch.iconName);
      } else {
        setManualAppName("");
        setManualPackageName("");
        setManualActivityName("");
      }
    }
  };

  const handleSelectIcon = (icon: ClientIcon) => {
    setSelectedIcon(icon);
    prefillManualFields(icon);
  };

  // Bulk Auto Mapping using server-side Gemini AI
  const handleBulkAutoMapWithGemini = async () => {
    if (extractedIcons.length === 0) return;
    setIsMappingAI(true);

    try {
      // Limit the map search list to a maximum of 60 icons to conserve token usage and maintain instant response
      const iconsToMap = extractedIcons.slice(0, 65).map((i) => i.name);

      const response = await fetch("/api/auto-map", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          sessionId,
          iconNames: iconsToMap,
        }),
      });

      if (!response.ok) {
        throw new Error("Gemini API server returned an error");
      }

      const data = await response.json();
      if (data.mappings) {
        const newMappings = [...mappings];
        
        data.mappings.forEach((mappedItem: any) => {
          // Find matching original icon in extracted list
          const matchedIcon = extractedIcons.find((i) => i.name === mappedItem.originalName);
          if (matchedIcon) {
            // Remove existing mapping for this icon if it exists
            const existingIdx = newMappings.findIndex((m) => m.iconId === matchedIcon.id);
            const cleanMapping: Mapping = {
              iconId: matchedIcon.id,
              originalName: matchedIcon.name,
              appName: mappedItem.appName,
              packageName: mappedItem.packageName,
              activity: mappedItem.activity,
              drawableName: mappedItem.drawableName.toLowerCase().replace(/[^a-z0-9_]/g, "_"),
            };

            if (existingIdx !== -1) {
              newMappings[existingIdx] = cleanMapping;
            } else {
              newMappings.push(cleanMapping);
            }
          }
        });

        setMappings(newMappings);
        alert(`Gemini AI successfully mapped ${data.mappings.length} icons to popular Android apps!`);
      }
    } catch (err: any) {
      console.error(err);
      alert(`AI mapping failed: ${err.message}`);
    } finally {
      setIsMappingAI(false);
    }
  };

  // Add / Save manual mapping
  const handleSaveMapping = () => {
    if (!selectedIcon || !manualAppName || !manualPackageName || !manualDrawableName) {
      alert("Please fill in all mapping fields before applying.");
      return;
    }

    const cleanDrawable = manualDrawableName.toLowerCase().replace(/[^a-z0-9_]/g, "_");

    const newMapping: Mapping = {
      iconId: selectedIcon.id,
      originalName: selectedIcon.name,
      appName: manualAppName,
      packageName: manualPackageName,
      activity: manualActivityName || `${manualPackageName}.MainActivity`,
      drawableName: cleanDrawable,
    };

    const newMappings = [...mappings];
    const existingIndex = newMappings.findIndex((m) => m.iconId === selectedIcon.id);
    
    if (existingIndex !== -1) {
      newMappings[existingIndex] = newMapping;
    } else {
      newMappings.push(newMapping);
    }

    setMappings(newMappings);
    
    // Select next unmapped icon if possible for slick fast manual workflow
    const currentIdx = extractedIcons.findIndex((i) => i.id === selectedIcon.id);
    if (currentIdx !== -1 && currentIdx < extractedIcons.length - 1) {
      const nextIcon = extractedIcons[currentIdx + 1];
      setSelectedIcon(nextIcon);
      prefillManualFields(nextIcon);
    }
  };

  // Delete specific mapping
  const handleDeleteMapping = (iconId: string) => {
    setMappings(mappings.filter((m) => m.iconId !== iconId));
  };

  // Direct map popular app helper presets
  const applyPopularAppPreset = (app: PopularApp) => {
    setManualAppName(app.name);
    setManualPackageName(app.packageName);
    setManualActivityName(app.activity);
    setManualDrawableName(app.iconName);
  };

  // Filtered icon list for the explorer panel
  const filteredIcons = useMemo(() => {
    return extractedIcons.filter((icon) => {
      const matchesSearch = icon.name.toLowerCase().includes(searchQuery.toLowerCase());
      const isMapped = mappings.some((m) => m.iconId === icon.id);
      
      if (filterType === "mapped") return matchesSearch && isMapped;
      if (filterType === "unmapped") return matchesSearch && !isMapped;
      return matchesSearch;
    });
  }, [extractedIcons, mappings, searchQuery, filterType]);

  // Download the compiled Android Icon Pack ZIP
  const handleCompileAndDownload = async () => {
    if (mappings.length === 0) {
      alert("Please map at least one icon before generating the Android Icon Pack.");
      return;
    }

    try {
      const response = await fetch("/api/generate-pack", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          sessionId,
          mappings,
          packName,
          packPackage,
          author: authorName,
          version: versionString,
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to generate and compile package files.");
      }

      // Convert response to blob and download
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${packPackage}-android-pack.zip`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
    } catch (err: any) {
      console.error(err);
      alert(`Export error: ${err.message}`);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans flex flex-col selection:bg-indigo-500/30 selection:text-indigo-200">
      
      {/* Dynamic Aesthetic Background Gradients */}
      <div className="absolute top-0 left-1/4 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl -z-10 pointer-events-none"></div>
      <div className="absolute top-1/3 right-1/4 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl -z-10 pointer-events-none"></div>

      {/* Modern High-Contrast Top Navigation Bar */}
      <header className="border-b border-slate-900 bg-slate-950/80 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-500 to-purple-600 flex items-center justify-center text-white shadow-lg ring-1 ring-white/10 shadow-indigo-500/10">
              <FolderDown size={20} className="animate-pulse" />
            </div>
            <div>
              <h1 className="text-sm font-bold tracking-tight text-white flex items-center gap-2">
                KDE Store to Android Icon Porter
                <span className="text-[10px] bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 px-2 py-0.5 rounded-full font-semibold">
                  AI-Powered
                </span>
              </h1>
              <p className="text-[10px] text-slate-400 font-medium">Automatic Linux Icon Transpiler</p>
            </div>
          </div>
          
          <div className="flex items-center gap-4 text-xs">
            <a 
              href="https://store.kde.org/browse?cat=132&ord=latest" 
              target="_blank" 
              rel="noreferrer"
              className="text-slate-400 hover:text-white flex items-center gap-1 bg-slate-900 px-3 py-1.5 rounded-lg border border-slate-800 transition"
            >
              <Compass size={13} />
              Browse KDE Store
            </a>
          </div>
        </div>
      </header>

      {/* Main Container Layout */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* ================= LEFT / CENTER: PORTER TOOL ENGINE (8 Columns) ================= */}
        <div className="lg:col-span-8 flex flex-col gap-6">

          {/* SECTION 1: SOURCE INGESTION PANEL */}
          <section className="bg-slate-900/40 border border-slate-900 rounded-2xl p-5 shadow-sm backdrop-blur-sm">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-indigo-400 flex items-center gap-2">
                <Layers size={14} />
                1. Specify KDE Icon Pack Source
              </h2>
              <span className="text-[10px] text-slate-400 font-medium">tar.gz format supported</span>
            </div>

            {/* Presets Selection */}
            <div className="mb-4">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wide block mb-2">
                Quick Presets / Showcases
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {presets.map((preset) => (
                  <button
                    key={preset.name}
                    type="button"
                    onClick={() => selectPreset(preset)}
                    className={`text-left p-2.5 rounded-xl border text-xs transition flex flex-col gap-0.5 ${
                      targetUrl === preset.url
                        ? "bg-indigo-500/10 border-indigo-500/30 text-indigo-300"
                        : "bg-slate-950/40 border-slate-900 text-slate-300 hover:bg-slate-900/80"
                    }`}
                  >
                    <span className="font-semibold text-slate-200">{preset.name}</span>
                    <span className="text-[9px] text-slate-500 truncate w-full">{preset.url}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* URL Input Form */}
            <div className="grid grid-cols-1 gap-3">
              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wide block mb-1.5">
                  KDE Store Download link
                </label>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <input
                      type="url"
                      placeholder="Paste .tar.gz download link here..."
                      value={targetUrl}
                      onChange={(e) => setTargetUrl(e.target.value)}
                      className="w-full bg-slate-950/80 border border-slate-900 rounded-xl px-3.5 py-2.5 text-xs text-slate-200 focus:outline-none focus:border-indigo-500/50 transition pr-8"
                    />
                    {targetUrl && (
                      <button 
                        onClick={() => setTargetUrl("")}
                        className="absolute right-2.5 top-2.5 text-slate-500 hover:text-slate-300 text-[10px]"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                  <button
                    onClick={() => handleExtract()}
                    disabled={isExtracting}
                    className="bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-800 text-white font-medium text-xs px-5 rounded-xl shadow-lg shadow-indigo-600/10 transition flex items-center gap-1.5 whitespace-nowrap"
                  >
                    {isExtracting ? (
                      <>
                        <RefreshCw size={13} className="animate-spin" />
                        Extracting...
                      </>
                    ) : (
                      <>
                        <Cpu size={13} />
                        Fetch & Unpack
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Drag & Drop File Zone */}
              <div
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`border border-dashed rounded-xl p-4 text-center cursor-pointer transition ${
                  isDraggingFile
                    ? "bg-indigo-500/10 border-indigo-400"
                    : "bg-slate-950/20 border-slate-900 hover:border-slate-800 hover:bg-slate-900/20"
                }`}
              >
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileChange}
                  accept=".tar.gz,.tgz"
                  className="hidden"
                />
                <UploadCloud size={24} className="mx-auto text-slate-500 mb-1.5" />
                <span className="text-[11px] text-slate-300 block font-medium">
                  Or drag & drop a local <code className="text-indigo-400">.tar.gz</code> theme archive here
                </span>
                <span className="text-[9px] text-slate-500 mt-0.5 block">
                  Click to browse from local computer files
                </span>
              </div>
            </div>

            {/* Progress Status Bar */}
            {isExtracting && (
              <div className="mt-4 p-3 rounded-xl bg-indigo-500/5 border border-indigo-500/10 flex items-center gap-3">
                <RefreshCw size={14} className="animate-spin text-indigo-400" />
                <div className="flex-1">
                  <span className="text-[11px] font-semibold text-slate-200 block">Processing Archive...</span>
                  <span className="text-[9px] text-indigo-300 font-medium">{extractionStatus}</span>
                </div>
              </div>
            )}
          </section>


          {/* SECTION 2: MAP EDITOR (Main Working Area) */}
          {extractedIcons.length > 0 && (
            <section className="bg-slate-900/40 border border-slate-900 rounded-2xl p-5 shadow-sm backdrop-blur-sm flex flex-col gap-4">
              
              {/* Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-900/60 pb-3">
                <div>
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-indigo-400 flex items-center gap-2">
                    <Sliders size={14} />
                    2. Map Extracted Icons to Android Packages
                  </h2>
                  <p className="text-[10px] text-slate-400 mt-0.5">
                    {extractedIcons.length} total icons unpacked. Let's map them to standard Android launcher components.
                  </p>
                </div>

                {/* Gemini Auto Mapping Trigger */}
                <button
                  type="button"
                  onClick={handleBulkAutoMapWithGemini}
                  disabled={isMappingAI || isExtracting}
                  className="bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 disabled:opacity-50 text-white text-xs font-semibold py-2 px-4 rounded-xl shadow-md transition flex items-center justify-center gap-1.5 self-start"
                >
                  {isMappingAI ? (
                    <>
                      <RefreshCw size={13} className="animate-spin" />
                      Gemini Auto-Mapping...
                    </>
                  ) : (
                    <>
                      <Sparkles size={13} className="text-amber-300 fill-amber-300" />
                      Auto-Map with Gemini AI
                    </>
                  )}
                </button>
              </div>

              {/* Workspace Layout Grid */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-5 min-h-[460px]">
                
                {/* 2A. LEFT: EXTRACTED ICONS GRID & SEARCH (5 Columns) */}
                <div className="md:col-span-5 border border-slate-900 bg-slate-950/60 rounded-xl p-3 flex flex-col h-[460px]">
                  
                  {/* Search Bar */}
                  <div className="relative mb-2">
                    <Search size={13} className="absolute left-3 top-2.5 text-slate-500" />
                    <input
                      type="text"
                      placeholder="Search unpacked icons..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-900 rounded-lg pl-8 pr-3 py-1.5 text-[11px] text-slate-200 focus:outline-none focus:border-indigo-500/40 transition"
                    />
                  </div>

                  {/* Filter Tabs */}
                  <div className="flex gap-1 mb-3 bg-slate-900/60 p-1 rounded-lg">
                    {(["all", "mapped", "unmapped"] as const).map((t) => (
                      <button
                        key={t}
                        onClick={() => setFilterType(t)}
                        className={`flex-1 text-[10px] py-1 font-semibold rounded-md capitalize transition ${
                          filterType === t
                            ? "bg-slate-950 text-indigo-400 shadow-sm"
                            : "text-slate-400 hover:text-slate-200"
                        }`}
                      >
                        {t}
                      </button>
                    ))}
                  </div>

                  {/* Scrollable Grid of Icons */}
                  <div className="flex-1 overflow-y-auto no-scrollbar grid grid-cols-4 gap-2 pr-1">
                    {filteredIcons.map((icon) => {
                      const isSelected = selectedIcon?.id === icon.id;
                      const isMapped = mappings.some((m) => m.iconId === icon.id);
                      return (
                        <button
                          key={icon.id}
                          onClick={() => handleSelectIcon(icon)}
                          className={`flex flex-col items-center justify-center p-2 rounded-xl border text-center transition gap-1.5 relative ${
                            isSelected
                              ? "bg-indigo-500/10 border-indigo-500/50 text-white"
                              : "bg-slate-950/20 border-slate-900 hover:border-slate-800 text-slate-400 hover:text-slate-200"
                          }`}
                        >
                          <img
                            src={`/api/icons/${sessionId}/${icon.id}`}
                            alt={icon.name}
                            className="w-8 h-8 object-contain filter drop-shadow-sm"
                            loading="lazy"
                          />
                          <span className="text-[8px] truncate w-full font-medium block">
                            {icon.name}
                          </span>
                          
                          {/* Indicator pill */}
                          {isMapped && (
                            <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-emerald-500"></span>
                          )}
                        </button>
                      );
                    })}

                    {filteredIcons.length === 0 && (
                      <div className="col-span-4 flex flex-col items-center justify-center h-full text-slate-500 py-12">
                        <AlertCircle size={18} className="mb-1" />
                        <span className="text-[10px]">No icons found</span>
                      </div>
                    )}
                  </div>

                  <div className="mt-2 text-right border-t border-slate-900/40 pt-1.5 text-[9px] text-slate-500 font-medium">
                    Showing {filteredIcons.length} of {extractedIcons.length}
                  </div>
                </div>

                {/* 2B. RIGHT: MAPPING CONFIGURATION EDITOR PANEL (7 Columns) */}
                <div className="md:col-span-7 flex flex-col justify-between border border-slate-900 bg-slate-950/20 rounded-xl p-4 h-[460px] overflow-y-auto no-scrollbar">
                  
                  {selectedIcon ? (
                    <div className="flex flex-col gap-4 flex-1">
                      
                      {/* Active Selection Details Header */}
                      <div className="flex items-center gap-3.5 bg-slate-950 p-3 rounded-xl border border-slate-900/60">
                        <img
                          src={`/api/icons/${sessionId}/${selectedIcon.id}`}
                          alt={selectedIcon.name}
                          className="w-12 h-12 object-contain bg-slate-900 p-1.5 rounded-lg border border-slate-800/40"
                        />
                        <div className="min-w-0">
                          <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Active Icon Selection</span>
                          <h4 className="text-xs font-semibold text-white truncate">{selectedIcon.name}</h4>
                          <span className="text-[9px] text-slate-500 font-medium block">
                            Path: {selectedIcon.relativePath} ({selectedIcon.ext.toUpperCase()}, {(selectedIcon.size / 1024).toFixed(1)} KB)
                          </span>
                        </div>
                      </div>

                      {/* Presets mapping shortcuts helper */}
                      <div>
                        <span className="text-[9px] uppercase font-bold tracking-wider text-slate-400 block mb-1.5">
                          Popular App Presets Quick Apply
                        </span>
                        <div className="flex flex-wrap gap-1.5 max-h-[85px] overflow-y-auto no-scrollbar">
                          {POPULAR_APPS.map((app) => {
                            const isCurrentMappedToThis = mappings.some((m) => m.iconId === selectedIcon.id && m.appName === app.name);
                            return (
                              <button
                                key={app.name}
                                type="button"
                                onClick={() => applyPopularAppPreset(app)}
                                className={`text-[9px] px-2.5 py-1 rounded-md border font-semibold transition ${
                                  isCurrentMappedToThis
                                    ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-400"
                                    : "bg-slate-950/40 border-slate-900/80 text-slate-300 hover:bg-slate-900"
                                }`}
                              >
                                {app.name}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Manual mapping inputs form */}
                      <div className="grid grid-cols-2 gap-3 bg-slate-950/40 p-3 rounded-xl border border-slate-900/30">
                        
                        <div>
                          <label className="text-[9px] uppercase font-bold text-slate-400 block mb-1">Android App Name</label>
                          <input
                            type="text"
                            placeholder="e.g. Google Chrome"
                            value={manualAppName}
                            onChange={(e) => setManualAppName(e.target.value)}
                            className="w-full bg-slate-950 border border-slate-900 rounded-lg px-2.5 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-indigo-500/40 transition"
                          />
                        </div>

                        <div>
                          <label className="text-[9px] uppercase font-bold text-slate-400 block mb-1">Android Package ID</label>
                          <input
                            type="text"
                            placeholder="e.g. com.android.chrome"
                            value={manualPackageName}
                            onChange={(e) => setManualPackageName(e.target.value)}
                            className="w-full bg-slate-950 border border-slate-900 rounded-lg px-2.5 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-indigo-500/40 transition"
                          />
                        </div>

                        <div className="col-span-2">
                          <label className="text-[9px] uppercase font-bold text-slate-400 block mb-1">Launcher Main Activity</label>
                          <input
                            type="text"
                            placeholder="e.g. com.google.android.apps.chrome.Main"
                            value={manualActivityName}
                            onChange={(e) => setManualActivityName(e.target.value)}
                            className="w-full bg-slate-950 border border-slate-900 rounded-lg px-2.5 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-indigo-500/40 transition"
                          />
                        </div>

                        <div>
                          <label className="text-[9px] uppercase font-bold text-slate-400 block mb-1">Drawable Resource Name</label>
                          <input
                            type="text"
                            placeholder="lowercase, alphanumeric"
                            value={manualDrawableName}
                            onChange={(e) => setManualDrawableName(e.target.value)}
                            className="w-full bg-slate-950 border border-slate-900 rounded-lg px-2.5 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-indigo-500/40 transition"
                          />
                        </div>

                        <div className="flex items-end justify-end">
                          <button
                            type="button"
                            onClick={handleSaveMapping}
                            className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs py-1.5 px-3 rounded-lg shadow-md transition flex items-center justify-center gap-1.5 h-[34px]"
                          >
                            <Check size={13} />
                            Save Mapping
                          </button>
                        </div>

                      </div>

                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center h-full text-slate-500">
                      <AlertCircle size={22} className="mb-1.5" />
                      <span className="text-xs font-semibold">Select an icon to configure mapping</span>
                    </div>
                  )}

                  {/* Active Mappings Details / Quick list in footer */}
                  {mappings.length > 0 && (
                    <div className="mt-3 border-t border-slate-900/40 pt-2.5">
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="text-[9px] uppercase font-bold text-indigo-400">
                          Active Mappings List ({mappings.length})
                        </span>
                        <button 
                          onClick={() => setMappings([])} 
                          className="text-[8px] text-red-400 hover:text-red-300 font-semibold"
                        >
                          Clear All Mappings
                        </button>
                      </div>
                      <div className="max-h-[90px] overflow-y-auto no-scrollbar flex flex-col gap-1 pr-1">
                        {mappings.map((map) => (
                          <div key={map.iconId} className="flex items-center justify-between bg-slate-950/40 border border-slate-900/40 rounded-lg p-1.5 text-[10px]">
                            <div className="flex items-center gap-2 min-w-0">
                              <img
                                src={`/api/icons/${sessionId}/${map.iconId}`}
                                alt={map.appName}
                                className="w-5 h-5 object-contain"
                              />
                              <span className="font-semibold text-slate-200 truncate">{map.appName}</span>
                              <span className="text-slate-500 text-[9px] truncate">({map.packageName})</span>
                            </div>
                            <button
                              onClick={() => handleDeleteMapping(map.iconId)}
                              className="text-[9px] text-slate-500 hover:text-slate-300 font-semibold px-2"
                            >
                              Remove
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                </div>
              </div>

            </section>
          )}

          {/* SECTION 3: TUTORIAL / GUIDELINES ACCORDION */}
          <section className="bg-slate-900/40 border border-slate-900 rounded-2xl p-5 shadow-sm backdrop-blur-sm">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-indigo-400 flex items-center gap-2 mb-4">
              <BookOpen size={14} />
              Android Sideloading & Customization Guide
            </h2>

            <div className="flex flex-col sm:flex-row gap-2 mb-4 bg-slate-950 p-1 rounded-xl border border-slate-900">
              <button
                type="button"
                onClick={() => setActiveTutorialTab("ips")}
                className={`flex-1 text-xs py-2 font-semibold rounded-lg transition ${
                  activeTutorialTab === "ips"
                    ? "bg-slate-900 text-indigo-400 border border-slate-800"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                Icon Pack Studio (Easiest)
              </button>
              <button
                type="button"
                onClick={() => setActiveTutorialTab("android-studio")}
                className={`flex-1 text-xs py-2 font-semibold rounded-lg transition ${
                  activeTutorialTab === "android-studio"
                    ? "bg-slate-900 text-indigo-400 border border-slate-800"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                Android Studio APK (Premium)
              </button>
              <button
                type="button"
                onClick={() => setActiveTutorialTab("launchers")}
                className={`flex-1 text-xs py-2 font-semibold rounded-lg transition ${
                  activeTutorialTab === "launchers"
                    ? "bg-slate-900 text-indigo-400 border border-slate-800"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                Manual Launcher Apply
              </button>
            </div>

            <div className="bg-slate-950/40 border border-slate-900/50 p-4 rounded-xl text-xs text-slate-300 leading-relaxed">
              <AnimatePresence mode="wait">
                {activeTutorialTab === "ips" && (
                  <motion.div
                    key="ips"
                    initial={{ opacity: 0, y: 3 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -3 }}
                    className="flex flex-col gap-2.5"
                  >
                    <h4 className="font-semibold text-white flex items-center gap-1.5 text-[13px]">
                      <span className="w-5 h-5 rounded-md bg-indigo-500/20 text-indigo-400 flex items-center justify-center font-bold text-[10px]">1</span>
                      Using Icon Pack Studio (Recommended)
                    </h4>
                    <p>
                      **Icon Pack Studio (IPS)** is an advanced Android app that lets you import raw image assets and pack them into a fully-compliant Android icon pack APK right on your device in 1-tap.
                    </p>
                    <ol className="list-decimal pl-5 flex flex-col gap-1 text-slate-400">
                      <li>Download and extract the exported <code className="text-indigo-300">Mapped-Icons</code> folder from the compiled ZIP onto your Android phone storage.</li>
                      <li>Install **Icon Pack Studio** from the Google Play Store.</li>
                      <li>In IPS, open the menu and choose **Create New Theme** &gt; **Advanced Editor**.</li>
                      <li>Go to the **Custom Icons** category and select **Add Custom Icons**. Bulk import files from your phone's extracted folder.</li>
                      <li>Tap **Publish / Export** in the top right. IPS compiles a real signed APK with all your ported KDE icons and installs it to your phone!</li>
                    </ol>
                  </motion.div>
                )}

                {activeTutorialTab === "android-studio" && (
                  <motion.div
                    key="studio"
                    initial={{ opacity: 0, y: 3 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -3 }}
                    className="flex flex-col gap-2.5"
                  >
                    <h4 className="font-semibold text-white flex items-center gap-1.5 text-[13px]">
                      <span className="w-5 h-5 rounded-md bg-indigo-500/20 text-indigo-400 flex items-center justify-center font-bold text-[10px]">2</span>
                      Compile Using Android Studio
                    </h4>
                    <p>
                      We generate a fully pre-structured standard Android Gradle project template inside the ZIP, populated with all XML maps (`appfilter.xml`, `drawable.xml`, `icon_pack.xml`) and mapped icons.
                    </p>
                    <ol className="list-decimal pl-5 flex flex-col gap-1 text-slate-400">
                      <li>Unzip the downloaded export on your computer.</li>
                      <li>Open the <code className="text-indigo-300">Android-Studio-Project</code> folder in **Android Studio**.</li>
                      <li>Wait for Gradle to configure. (The template uses standard lightweight dependencies for an asset-only launcher package).</li>
                      <li>In the top menu, click **Build &gt; Build Bundle(s) / APK(s) &gt; Build APK(s)**.</li>
                      <li>Copy the generated `.apk` file to your phone's memory, install it, and configure it directly in any supported launcher.</li>
                    </ol>
                  </motion.div>
                )}

                {activeTutorialTab === "launchers" && (
                  <motion.div
                    key="launchers"
                    initial={{ opacity: 0, y: 3 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -3 }}
                    className="flex flex-col gap-2.5"
                  >
                    <h4 className="font-semibold text-white flex items-center gap-1.5 text-[13px]">
                      <span className="w-5 h-5 rounded-md bg-indigo-500/20 text-indigo-400 flex items-center justify-center font-bold text-[10px]">3</span>
                      Direct Launcher Shortcut Mapping
                    </h4>
                    <p>
                      If you use Nova Launcher or Niagara Launcher, you can apply custom icons manually file-by-file without compiling anything:
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-2">
                      <div className="bg-slate-950 p-2.5 rounded-lg border border-slate-900/60">
                        <span className="text-[10px] font-bold text-indigo-400 block mb-1">Niagara Launcher</span>
                        <p className="text-[11px] text-slate-400">
                          Long press an app on the home screen &gt; Select **Edit** &gt; Tap the App Icon &gt; Choose **Custom** &gt; Tap **Select from file explorer** and pick the corresponding icon from your extracted folder.
                        </p>
                      </div>
                      <div className="bg-slate-950 p-2.5 rounded-lg border border-slate-900/60">
                        <span className="text-[10px] font-bold text-indigo-400 block mb-1">Nova Launcher</span>
                        <p className="text-[11px] text-slate-400">
                          Long press any app on your desktop &gt; Tap the **Pencil Edit Icon** &gt; Tap the App Icon &gt; Choose **Gallery apps / Files** &gt; Navigate to your extracted folder and apply.
                        </p>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </section>

        </div>


        {/* ================= RIGHT SIDEBAR: EXPORTER & SIMULATOR (4 Columns) ================= */}
        <div className="lg:col-span-4 flex flex-col gap-6">

          {/* PANEL 1: ICON PACK COMPILER & SPECIFICATION */}
          <section className="bg-slate-900/40 border border-slate-900 rounded-2xl p-5 shadow-sm backdrop-blur-sm flex flex-col gap-4">
            <div>
              <h2 className="text-xs font-semibold uppercase tracking-wider text-indigo-400 flex items-center gap-2">
                <Settings size={14} />
                3. Icon Pack Exporter Config
              </h2>
              <p className="text-[10px] text-slate-400 mt-0.5">Configure package properties and compile</p>
            </div>

            <div className="flex flex-col gap-3">
              <div>
                <label className="text-[9px] uppercase font-bold text-slate-400 block mb-1">Pack Display Name</label>
                <input
                  type="text"
                  value={packName}
                  onChange={(e) => setPackName(e.target.value)}
                  placeholder="e.g. Elysia Android Theme"
                  className="w-full bg-slate-950 border border-slate-900 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-500/50 transition"
                />
              </div>

              <div>
                <label className="text-[9px] uppercase font-bold text-slate-400 block mb-1">Android Package Name ID</label>
                <input
                  type="text"
                  value={packPackage}
                  onChange={(e) => setPackPackage(e.target.value)}
                  placeholder="e.g. com.kde.elysia.iconpack"
                  className="w-full bg-slate-950 border border-slate-900 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-500/50 transition"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[9px] uppercase font-bold text-slate-400 block mb-1">Author Name</label>
                  <input
                    type="text"
                    value={authorName}
                    onChange={(e) => setAuthorName(e.target.value)}
                    placeholder="e.g. Porter Dev"
                    className="w-full bg-slate-950 border border-slate-900 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-500/50 transition"
                  />
                </div>
                <div>
                  <label className="text-[9px] uppercase font-bold text-slate-400 block mb-1">Version</label>
                  <input
                    type="text"
                    value={versionString}
                    onChange={(e) => setVersionString(e.target.value)}
                    placeholder="e.g. 1.0.0"
                    className="w-full bg-slate-950 border border-slate-900 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-500/50 transition"
                  />
                </div>
              </div>

              <button
                onClick={handleCompileAndDownload}
                disabled={mappings.length === 0}
                className="w-full bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-semibold text-xs py-3 px-4 rounded-xl shadow-lg shadow-indigo-600/10 transition flex items-center justify-center gap-1.5 mt-2"
              >
                <Download size={15} />
                Compile & Download Icon Pack ZIP
              </button>

              <span className="text-[9px] text-slate-500 text-center font-medium mt-1">
                Compiles fully formatted XML lists, launcher structures, assets, and Android build scripts.
              </span>
            </div>
          </section>

          {/* PANEL 2: INTERACTIVE LIVE PHONE SIMULATOR */}
          <section className="bg-slate-900/40 border border-slate-900 rounded-2xl p-5 shadow-sm backdrop-blur-sm flex flex-col gap-4">
            
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xs font-semibold uppercase tracking-wider text-indigo-400 flex items-center gap-2">
                  <Smartphone size={14} />
                  Android Live Simulator
                </h2>
                <p className="text-[10px] text-slate-400 mt-0.5">Select a launcher to see your dynamic theme preview</p>
              </div>
            </div>

            {/* Launcher Selection Tabs */}
            <div className="flex gap-1 bg-slate-950 p-1 rounded-xl border border-slate-900">
              <button
                type="button"
                onClick={() => setLauncherPreview("nova")}
                className={`flex-1 text-[11px] py-1.5 font-semibold rounded-lg transition ${
                  launcherPreview === "nova"
                    ? "bg-slate-900 text-indigo-400 border border-slate-800"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                Nova Launcher Grid
              </button>
              <button
                type="button"
                onClick={() => setLauncherPreview("niagara")}
                className={`flex-1 text-[11px] py-1.5 font-semibold rounded-lg transition ${
                  launcherPreview === "niagara"
                    ? "bg-slate-900 text-indigo-400 border border-slate-800"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                Niagara Vertical List
              </button>
            </div>

            {/* Render the PhoneSimulator component */}
            <PhoneSimulator
              sessionId={sessionId}
              icons={extractedIcons}
              mappings={mappings}
              launcher={launcherPreview}
            />

          </section>

        </div>

      </main>

      {/* Elegant minimalist footer */}
      <footer className="border-t border-slate-900 bg-slate-950 mt-auto py-6 text-center text-[10px] text-slate-500">
        <div className="max-w-7xl mx-auto px-6">
          <p>© 2026 KDE to Android Icon Porter. Crafted with precision for Linux and Android enthusiasts.</p>
          <p className="mt-1">Powered by Google Gemini 3.5 Flash & Full-Stack Node Engine.</p>
        </div>
      </footer>

    </div>
  );
}
