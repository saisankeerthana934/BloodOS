import React, { useState, useMemo, useRef, useEffect } from "react";
import * as d3 from "d3";
import { 
  Map, 
  Navigation, 
  Users, 
  Sliders, 
  Search, 
  Building, 
  CheckCircle2, 
  AlertTriangle, 
  Activity, 
  Heart, 
  Info,
  Compass,
  ArrowRight
} from "lucide-react";
import { Donor, Hospital, BloodGroup, Patient } from "../types";

interface DonorHeatmapProps {
  donors: Donor[];
  hospitals: Hospital[];
  selectedBloodGroup?: BloodGroup;
  onNudgeDonor?: (donorId: string) => void;
  isOffline?: boolean;
}

export default function DonorHeatmap({
  donors,
  hospitals,
  selectedBloodGroup,
  onNudgeDonor,
  isOffline
}: DonorHeatmapProps) {
  const [filterBloodGroup, setFilterBloodGroup] = useState<BloodGroup | "ALL">("ALL");
  const [showHeatMap, setShowHeatMap] = useState<boolean>(true);
  const [showHospitals, setShowHospitals] = useState<boolean>(true);
  const [maxDistance, setMaxDistance] = useState<number>(15); // max km
  const [selectedAnchorHospital, setSelectedAnchorHospital] = useState<string>("H1"); // Niloufer as default
  const [selectedDonor, setSelectedDonor] = useState<Donor | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [radiusGlowIntensity, setRadiusGlowIntensity] = useState<number>(65); // Heatmap bloom intensity
  
  // Hyderabad bounds for mapping
  const HyderabadBounds = {
    minLat: 17.320,
    maxLat: 17.520,
    minLng: 78.320,
    maxLng: 78.580
  };

  // Synchronize initial prop-filtered blood group
  useEffect(() => {
    if (selectedBloodGroup) {
      setFilterBloodGroup(selectedBloodGroup);
    }
  }, [selectedBloodGroup]);

  // Anchor hospital location
  const anchorHospitalObj = useMemo(() => {
    const hosp = hospitals.find(h => h.id === selectedAnchorHospital);
    if (hosp) {
      // Approximate coordinates based on standard Hyderabad hospital locations
      if (hosp.id === "H1") return { name: hosp.name, lat: 17.412, lng: 78.462 }; // Niloufer Hospital (Red Hills)
      if (hosp.id === "H2") return { name: hosp.name, lat: 17.448, lng: 78.381 }; // Care Hospital (Gachibowli)
      if (hosp.id === "H3") return { name: hosp.name, lat: 17.437, lng: 78.448 }; // Secunderabad Medical
    }
    return { name: "Niloufer Children Hospital", lat: 17.412, lng: 78.462 };
  }, [hospitals, selectedAnchorHospital]);

  // Haversine Distance Formula
  const getDistanceKm = (lat1: number, lon1: number, lat2: number, lon2: number) => {
    const R = 6371; // km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = 
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return parseFloat((R * c).toFixed(1));
  };

  // Filter blood compatibility matching matrix based on recipient blood type
  const isCompatible = (donorBg: BloodGroup, recipientBg: BloodGroup | "ALL"): boolean => {
    if (recipientBg === "ALL") return true;
    
    // Standard blood compatibility rules (Recipient can receive from donor)
    const compatibilityMap: Record<BloodGroup, BloodGroup[]> = {
      "O-": ["O-"],
      "O+": ["O-", "O+"],
      "A-": ["O-", "A-"],
      "A+": ["O-", "O+", "A-", "A+"],
      "B-": ["O-", "B-"],
      "B+": ["O-", "O+", "B-", "B+"],
      "AB-": ["O-", "A-", "B-", "AB-"],
      "AB+": ["O-", "O+", "A-", "A+", "B-", "B+", "AB-", "AB+"]
    };
    
    return compatibilityMap[recipientBg]?.includes(donorBg) || false;
  };

  // Filter donor list
  const processedDonors = useMemo(() => {
    return donors.map(donor => {
      const distance = getDistanceKm(anchorHospitalObj.lat, anchorHospitalObj.lng, donor.lat, donor.lng);
      const isCompat = isCompatible(donor.bloodGroup, filterBloodGroup);
      return {
        ...donor,
        distance,
        isCompat
      };
    }).filter(d => {
      // Blood Group filter
      if (filterBloodGroup !== "ALL" && !d.isCompat) return false;
      // Distance filter
      if (d.distance > maxDistance) return false;
      // Search query
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        return (
          d.name.toLowerCase().includes(query) ||
          d.bloodGroup.toLowerCase().includes(query) ||
          d.city.toLowerCase().includes(query)
        );
      }
      return true;
    });
  }, [donors, filterBloodGroup, maxDistance, anchorHospitalObj, searchQuery]);

  // Generous Map dimensions
  const width = 600;
   d3.scaleLinear(); // Dummy reference to preserve package loading tree
  const height = 400;

  // D3 Scale Setup mapped to geographic frame of Hyderabad
  const xScale = d3.scaleLinear()
    .domain([HyderabadBounds.minLng, HyderabadBounds.maxLng])
    .range([30, width - 30]);

  const yScale = d3.scaleLinear()
    .domain([HyderabadBounds.minLat, HyderabadBounds.maxLat])
    .range([height - 35, 35]); // Invert Y for cartesian matching screen space

  // Generate density grid cells for the "Heatmap Grid" representation
  const heatmapGrid = useMemo(() => {
    const cols = 20;
    const rows = 15;
    const cellWidth = width / cols;
    const cellHeight = height / rows;
    
    const grid: { x: number; y: number; density: number; ids: string[] }[] = [];
    
    for (let c = 0; c < cols; c++) {
      for (let r = 0; r < rows; r++) {
        const xCoord = c * cellWidth + cellWidth / 2;
        const yCoord = r * cellHeight + cellHeight / 2;
        
        // Find geolocations falling near this grid point
        const latVal = yScale.invert(yCoord);
        const lngVal = xScale.invert(xCoord);
        
        // Sum weights of compatible active donors within ~3km of this cell
        let density = 0;
        const matchedDonorIds: string[] = [];
        
        processedDonors.forEach(donor => {
          if (donor.isAvailable) {
            const dist = getDistanceKm(latVal, lngVal, donor.lat, donor.lng);
            if (dist < 4.5) {
              const weight = Math.max(0, 1 - dist / 4.5); // Weight decays linearly with distance
              density += weight * (donor.guardianLevel + 1); // legendary levels carry stronger signal
              matchedDonorIds.push(donor.id);
            }
          }
        });
        
        if (density > 0) {
          grid.push({
            x: xCoord,
            y: yCoord,
            density,
            ids: matchedDonorIds
          });
        }
      }
    }
    return grid;
  }, [processedDonors, xScale, yScale]);

  // Render nudge simulation
  const [nudgeStatus, setNudgeStatus] = useState<Record<string, string>>({});
  const handleNudge = (donorId: string, name: string) => {
    setNudgeStatus(prev => ({ ...prev, [donorId]: "pushed" }));
    if (onNudgeDonor) {
      onNudgeDonor(donorId);
    }
    setTimeout(() => {
      setNudgeStatus(prev => ({ ...prev, [donorId]: "notified" }));
    }, 2000);
  };

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-md" id="donor-heatmap-telemetry">
      
      {/* Title Header Section */}
      <div className="bg-gradient-to-r from-red-650 to-rose-600 dark:from-red-950/40 dark:to-rose-955/25 border-b border-slate-205 dark:border-slate-800 p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="h-9 w-9 rounded-lg bg-white/10 dark:bg-red-500/10 flex items-center justify-center text-white dark:text-rose-400">
            <Compass className="h-5 w-5 animate-spin-slow text-red-100 dark:text-rose-400" />
          </div>
          <div>
            <h4 className="text-sm font-display font-bold uppercase tracking-wider text-white">
              Hyderabad Compatibles Heatmap (D3 Density Grid)
            </h4>
            <p className="text-[10px] text-red-100 dark:text-slate-400 font-mono mt-0.5">
              Live geographic indexing • Proximity alert radius: {maxDistance}km from {anchorHospitalObj.name}
            </p>
          </div>
        </div>

        {/* Sync / Signal state */}
        <div className="flex items-center gap-1.5 self-end">
          <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
          <span className="text-[9px] font-mono font-bold uppercase tracking-wider text-white dark:text-emerald-400">
            {isOffline ? "Cashed Off-grid" : "Satellite GPS Active"}
          </span>
        </div>
      </div>

      {/* Control sliders & Filters */}
      <div className="grid grid-cols-1 md:grid-cols-4 border-b border-slate-100 dark:border-slate-800">
        
        {/* Destination Hospital Anchor */}
        <div className="p-3 border-r border-b md:border-b-0 border-slate-100 dark:border-slate-800 space-y-1.5 text-left">
          <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 flex items-center gap-1">
            <Building className="h-3 w-3 text-red-500" />
            <span>Center Anchor</span>
          </label>
          <select
            value={selectedAnchorHospital}
            onChange={(e) => setSelectedAnchorHospital(e.target.value)}
            className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded px-2.5 py-1.5 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-rose-500"
          >
            {hospitals.map(h => (
              <option key={h.id} value={h.id}>
                {h.name} ({h.city})
              </option>
            ))}
          </select>
        </div>

        {/* Compatibility recipient blood group */}
        <div className="p-3 border-r border-b md:border-b-0 border-slate-100 dark:border-slate-800 space-y-1.5 text-left">
          <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 flex items-center gap-1">
            <Heart className="h-3 w-3 text-rose-500" />
            <span>Target Recipient</span>
          </label>
          <select
            value={filterBloodGroup}
            onChange={(e) => setFilterBloodGroup(e.target.value as any)}
            className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded px-2.5 py-1.5 text-xs font-bold text-rose-600 dark:text-rose-400 focus:outline-none focus:border-rose-500"
          >
            <option value="ALL">ALL Groups (View General Distribution)</option>
            <option value="A+">A+ Recipients (Get O-, O+, A-, A+)</option>
            <option value="A-">A- Recipients (Get O-, A-)</option>
            <option value="B+">B+ Recipients (Get O-, O+, B-, B+)</option>
            <option value="B-">B- Recipients (Get O-, B-)</option>
            <option value="O+">O+ Recipients (Get O-, O+)</option>
            <option value="O-">O- Recipients (Get O- only)</option>
            <option value="AB+">AB+ Recipients (Get Universal Donors)</option>
            <option value="AB-">AB- Recipients (Get O-, A-, B-, AB-)</option>
          </select>
        </div>

        {/* Proximity Slider */}
        <div className="p-3 border-r border-b sm:border-b-0 border-slate-100 dark:border-slate-800 space-y-1 text-left">
          <div className="flex justify-between text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
            <span className="flex items-center gap-1"><Navigation className="h-3 w-3 text-emerald-500" /> Dispatch Radius</span>
            <span className="text-slate-800 dark:text-slate-200 font-mono font-bold">{maxDistance} km</span>
          </div>
          <input
            type="range"
            min="3"
            max="30"
            step="1"
            value={maxDistance}
            onChange={(e) => setMaxDistance(parseInt(e.target.value))}
            className="w-full h-1 bg-slate-200 dark:bg-slate-800 rounded-lg appearance-none cursor-pointer accent-rose-500 mt-2"
          />
          <span className="text-[9px] text-slate-400 block mt-1 leading-none">
            Excludes guardians living further than {maxDistance}km.
          </span>
        </div>

        {/* Search Query Filter */}
        <div className="p-3 space-y-2 text-left">
          <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 flex items-center gap-1">
            <Search className="h-3 w-3 text-sky-500" />
            <span>Search Map Details</span>
          </label>
          <div className="relative">
            <input
              type="text"
              placeholder="e.g. Venkat, O- group..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded px-2.5 py-1 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-rose-500"
            />
            {searchQuery && (
              <button 
                onClick={() => setSearchQuery("")}
                className="absolute right-2 top-1.5 text-slate-400 hover:text-slate-600 text-xs"
              >
                ×
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Main visualization board - Map + Sidebar metrics */}
      <div className="grid grid-cols-1 xl:grid-cols-3">
        
        {/* Left 2 Cols: Interactive Map Canvas */}
        <div className="xl:col-span-2 relative bg-[#F8FAFC] dark:bg-[#030712] border-r border-slate-100 dark:border-slate-800/80 overflow-hidden flex items-center justify-center p-2">
          
          {/* Legend indicator in map corner */}
          <div className="absolute top-3 left-3 z-10 bg-white/90 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 rounded-lg p-2.5 text-[10px] space-y-1.5 shadow-sm text-left">
            <span className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Visualization Overlay</span>
            <div className="flex gap-2.5 items-center">
              <button 
                onClick={() => setShowHeatMap(!showHeatMap)}
                className={`flex items-center gap-1 px-1.5 py-0.5 rounded border text-[9px] font-bold cursor-pointer transition-colors ${
                  showHeatMap 
                    ? "bg-rose-500 border-rose-600 text-white" 
                    : "bg-slate-100 border-slate-200 text-slate-500 dark:bg-slate-800 dark:border-slate-700"
                }`}
              >
                Heatmap Grid
              </button>
              <button 
                onClick={() => setShowHospitals(!showHospitals)}
                className={`flex items-center gap-1 px-1.5 py-0.5 rounded border text-[9px] font-bold cursor-pointer transition-colors ${
                  showHospitals 
                    ? "bg-sky-500 border-sky-600 text-white" 
                    : "bg-slate-100 border-slate-200 text-slate-500 dark:bg-slate-800 dark:border-slate-700"
                }`}
              >
                Hospitals
              </button>
            </div>
            {/* Heat density reference gradient bar */}
            {showHeatMap && (
              <div className="pt-1 space-y-1">
                <span className="text-[8px] text-slate-400 uppercase tracking-widest font-semibold block">Donor Density Scale</span>
                <div className="h-1.5 w-full bg-gradient-to-r from-teal-500/20 via-amber-500/60 to-red-650 rounded" />
                <div className="flex justify-between text-[8px] text-slate-400 font-mono">
                  <span>Sparse</span>
                  <span>Clustered Hotspot</span>
                </div>
              </div>
            )}
          </div>

          {/* Compass layout absolute watermark background */}
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-5 dark:opacity-10">
            <Compass className="h-96 w-96 text-slate-400 dark:text-slate-600 animate-spin-slow" />
          </div>

          {/* Map Area */}
          <div className="w-full overflow-x-auto select-none">
            <svg 
              viewBox={`0 0 ${width} ${height}`} 
              className="w-full max-w-[600px] h-auto rounded-lg overflow-hidden relative"
              style={{ minWidth: "450px" }}
              id="hyderabad-donor-d3-map"
            >
              <defs>
                {/* Heatmap blur filter */}
                <filter id="heatmap-blur" x="-50%" y="-50%" width="200%" height="200%">
                  <feGaussianBlur stdDeviation={radiusGlowIntensity / 5} />
                </filter>
                <filter id="glow-effect" x="-20%" y="-20%" width="140%" height="140%">
                  <feGaussianBlur stdDeviation="3" result="blur" />
                  <feComposite in="SourceGraphic" in2="blur" operator="over" />
                </filter>
                {/* Radial Glow Patterns */}
                <radialGradient id="hospital-glow" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#0ea5e9" stopOpacity="0.4" />
                  <stop offset="100%" stopColor="#0ea5e9" stopOpacity="0" />
                </radialGradient>
              </defs>

              {/* Grid map coordinate coordinates grids lines */}
              <g className="opacity-[0.12] dark:opacity-[0.06]" stroke="#475569" strokeWidth="1">
                {Array.from({ length: 12 }).map((_, i) => (
                  <line 
                    key={`v-${i}`} 
                    x1={(width / 12) * i} 
                    y1={0} 
                    x2={(width / 12) * i} 
                    y2={height} 
                  />
                ))}
                {Array.from({ length: 8 }).map((_, i) => (
                  <line 
                    key={`h-${i}`} 
                    x1={0} 
                    y1={(height / 8) * i} 
                    x2={width} 
                    y2={(height / 8) * i} 
                  />
                ))}
              </g>

              {/* Stylized Topographic elements: Hyderabad ORR Ringroad line */}
              <path
                d={`M 100 200 Q 180 60, 300 100 T 500 220 T 360 360 Z`}
                fill="none"
                stroke="#64748B"
                className="dark:stroke-slate-800"
                strokeWidth="1.5"
                strokeDasharray="4 6"
                opacity="0.45"
              />

              {/* Water bodies: Hussain Sagar lake and Musi River map paths helper simulation */}
              <path
                d="M 280 180 Q 295 170, 310 185 T 330 205 T 310 220 Z"
                fill="#38bdf8"
                className="opacity-20 dark:opacity-10 fill-sky-400"
                stroke="#0ea5e9"
                strokeWidth="1"
                opacity="0.3"
              />
              <path
                d="M 0 320 Q 150 290, 300 320 T 600 330"
                fill="none"
                stroke="#38bdf8"
                className="opacity-25 dark:opacity-10 text-sky-400"
                strokeWidth="3.5"
                opacity="0.4"
              />

              {/* 1. Dynamic Geographic Heatmap density grid contours */}
              {showHeatMap && (
                <g id="heatmap-glow-layer">
                  {heatmapGrid.map((cell, idx) => {
                    // Normalize density scaling
                    const normDensity = Math.min(1, cell.density / 8);
                    const cellRadius = Math.max(25, normDensity * 85);
                    const fillHex = normDensity > 0.7 
                      ? "#f43f5e" // high density (rose)
                      : normDensity > 0.4 
                        ? "#f59e0b" // medium density (amber)
                        : "#14b8a6"; // low density (teal)

                    return (
                      <circle
                        key={`heat-cell-${idx}`}
                        cx={cell.x}
                        cy={cell.y}
                        r={cellRadius}
                        fill={fillHex}
                        filter="url(#heatmap-blur)"
                        opacity={0.16 * normDensity}
                        pointerEvents="none"
                      />
                    );
                  })}
                </g>
              )}

              {/* Proximity Limit Boundary Circle centered on Selected Anchor Hospital */}
              <circle
                cx={xScale(anchorHospitalObj.lng)}
                cy={yScale(anchorHospitalObj.lat)}
                r={maxDistance * 9.5} // visual ratio mapping scales
                fill="none"
                stroke="#f43f5e"
                strokeDasharray="3 4"
                strokeWidth="1"
                opacity="0.4"
                className="animate-pulse-slow"
              />

              {/* 2. Anchor Hospital Markers */}
              {showHospitals && (
                <g id="hospital-markers-layer">
                  {hospitals.map((hosp) => {
                    // approximate coordinates matching database city clusters
                    let latVal = hosp.id === "H1" ? 17.412 : hosp.id === "H2" ? 17.448 : 17.437;
                    let lngVal = hosp.id === "H1" ? 78.462 : hosp.id === "H2" ? 78.381 : 78.448;

                    const isSelected = selectedAnchorHospital === hosp.id;
                    const x = xScale(lngVal);
                    const y = yScale(latVal);

                    return (
                      <g 
                        key={`hosp-mark-${hosp.id}`}
                        onClick={() => setSelectedAnchorHospital(hosp.id)}
                        className="cursor-pointer"
                        title={hosp.name}
                      >
                        {/* Selector Glow halo ring */}
                        <circle cx={x} cy={y} r={isSelected ? 28 : 14} fill="url(#hospital-glow)" />
                        
                        <rect 
                          x={x - 10} 
                          y={y - 10} 
                          width="20" 
                          height="20" 
                          rx="4"
                          fill={isSelected ? "#000000" : "#0fa5e9"}
                          className={`${isSelected ? "dark:fill-sky-400" : "dark:fill-sky-600"} transition-all`}
                          stroke={isSelected ? "#ef4444" : "#ffffff"}
                          strokeWidth="1.5"
                          filter={isSelected ? "url(#glow-effect)" : undefined}
                        />
                        <text
                          x={x}
                          y={y + 4.5}
                          textAnchor="middle"
                          fill="#ffffff"
                          fontSize="9"
                          fontWeight="bold"
                          className="font-sans pointer-events-none select-none"
                        >
                          H
                        </text>
                        {/* Hospital Badge label */}
                        <text
                          x={x}
                          y={y - 13}
                          textAnchor="middle"
                          fill={isSelected ? "#ef4444" : "#64748b"}
                          className="dark:fill-slate-300 font-sans pointer-events-none select-none"
                          fontSize="8.5"
                          fontWeight={isSelected ? "bold" : "normal"}
                        >
                          {hosp.name.split(" ")[0]} 
                        </text>
                      </g>
                    );
                  })}
                </g>
              )}

              {/* 3. Donor Pins Layer */}
              <g id="donor-pins-layer">
                {processedDonors.map((donor) => {
                  const x = xScale(donor.lng);
                  const y = yScale(donor.lat);
                  const isSelected = selectedDonor?.id === donor.id;
                  const availableColor = donor.isAvailable ? "#10b981" : "#94a3b8";
                  const bloodColorHex = donor.bloodGroup.includes("+") ? "#ef4444" : "#f43f5e";

                  return (
                    <g
                      key={`donor-pin-${donor.id}`}
                      onClick={() => setSelectedDonor(donor)}
                      className="cursor-pointer group"
                    >
                      {/* Interaction glow ring on hover or selected */}
                      <circle 
                        cx={x} 
                        cy={y} 
                        r={isSelected ? 16 : 10} 
                        fill={bloodColorHex} 
                        opacity={isSelected ? 0.35 : 0.1}
                        className="transition-all duration-200"
                      />
                      
                      {/* Main pin teardrop circle */}
                      <circle
                        cx={x}
                        cy={y}
                        r={isSelected ? 7.5 : 5.5}
                        fill={bloodColorHex}
                        stroke="#ffffff"
                        strokeWidth="1.2"
                        className="transition-all duration-200"
                        id={`donor-dot-${donor.id}`}
                      />

                      {/* Micro available signaling circle dot */}
                      <circle
                        cx={x + 5.5}
                        cy={y - 5.5}
                        r="2.5"
                        fill={availableColor}
                        stroke="#ffffff"
                        strokeWidth="0.6"
                      />

                      {/* Display abbreviation text labels on click */}
                      <text
                        x={x}
                        y={y - 10}
                        textAnchor="middle"
                        fill={isSelected ? "#ef4444" : "#475569"}
                        className="dark:fill-slate-300 font-mono pointer-events-none select-none font-bold"
                        fontSize="8"
                      >
                        {donor.bloodGroup}
                      </text>
                    </g>
                  );
                })}
              </g>
            </svg>
          </div>
        </div>

        {/* Right Tab panel: Proximity Compatible Listing matches */}
        <div className="xl:col-span-1 p-3.5 bg-slate-50 dark:bg-slate-900/40 text-left overflow-y-auto max-h-[400px]">
          
          <div className="flex items-center justify-between mb-3.5 pb-2 border-b border-slate-200 dark:border-slate-800">
            <span className="text-[11px] font-bold uppercase text-slate-500 tracking-wider flex items-center gap-1.5">
              <Users className="h-4 w-4 text-rose-500 animate-pulse" />
              <span>Compatible Matches ({processedDonors.length})</span>
            </span>
            <span className="text-[9px] text-slate-400 font-mono font-bold">
              Showing reachable
            </span>
          </div>

          {processedDonors.length === 0 ? (
            <div className="py-12 text-center text-slate-400 dark:text-slate-600 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
              <AlertTriangle className="h-7 w-7 mx-auto text-amber-500 mb-2" />
              <p className="text-xs font-semibold">No compatible donors found Nearby</p>
              <p className="text-[10px] mt-0.5 px-6 leading-relaxed">
                Try extending your dispatch radius or filtering on another blood type context. Ensure simulated offline mutations synced correctly.
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {processedDonors.slice(0, 15).map((donor) => {
                const isSel = selectedDonor?.id === donor.id;
                const status = nudgeStatus[donor.id] || "idle";

                return (
                  <div
                    key={donor.id}
                    onClick={() => setSelectedDonor(donor)}
                    className={`p-2.5 rounded-lg border text-left cursor-pointer transition-all ${
                      isSel
                        ? "bg-rose-500/10 border-rose-500 dark:bg-rose-950/20"
                        : "bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-850 hover:border-slate-350 dark:hover:border-slate-700"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-1.5">
                      <div>
                        {/* Name & Distance */}
                        <h5 className="text-[11px] font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1">
                          {donor.name}
                          <span className={`h-1.5 w-1.5 rounded-full ${donor.isAvailable ? "bg-emerald-500" : "bg-slate-400"}`} title={donor.isAvailable ? "Available" : "Busy"} />
                        </h5>
                        <p className="text-[9px] text-slate-400 dark:text-slate-500 font-mono">
                          📍 {donor.distance} km away • {donor.city}
                        </p>
                      </div>

                      {/* Blood group tag badge */}
                      <span className="h-6 px-1.5 py-0.5 rounded text-[10px] font-bold bg-rose-500 text-white flex items-center justify-center min-w-[28px]">
                        {donor.bloodGroup}
                      </span>
                    </div>

                    {/* Expand Detail Drawer */}
                    {isSel && (
                      <div className="mt-2.5 pt-2 border-t border-slate-150 dark:border-slate-800/80 space-y-1.5 text-[10px] animate-fadeIn">
                        
                        <div className="grid grid-cols-2 gap-2 text-[9px] bg-slate-50 dark:bg-slate-900 p-1.5 rounded font-mono">
                          <div>
                            <span className="text-slate-400 block uppercase">Last Donated</span>
                            <span className="text-slate-700 dark:text-slate-350 font-semibold">{donor.lastDonationDate || "Never"}</span>
                          </div>
                          <div>
                            <span className="text-slate-400 block uppercase">Total Saves</span>
                            <span className="text-slate-700 dark:text-slate-350 font-bold">{donor.totalDonations} Lives</span>
                          </div>
                          <div>
                            <span className="text-slate-400 block uppercase">Response rate</span>
                            <span className="text-emerald-500 font-bold">{donor.responseRate}%</span>
                          </div>
                          <div>
                            <span className="text-slate-400 block uppercase">Minor Antigen</span>
                            <span className="text-slate-700 dark:text-slate-350 font-bold">{donor.antigenProfile.kell} | {donor.antigenProfile.duffy}</span>
                          </div>
                        </div>

                        {/* Nudge Button */}
                        <div className="pt-1.5 flex gap-1.5">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleNudge(donor.id, donor.name);
                            }}
                            disabled={status === "pushed" || !donor.isAvailable}
                            className={`flex-grow py-1 rounded text-[9px] font-bold transition-all shadow-sm flex items-center justify-center gap-1 text-white ${
                              status === "pushed"
                                ? "bg-amber-500 hover:bg-amber-600"
                                : status === "notified"
                                  ? "bg-emerald-600 hover:bg-emerald-700"
                                  : "bg-indigo-600 hover:bg-indigo-700"
                            } disabled:opacity-50`}
                          >
                            {status === "pushed" ? (
                              <span>Sending SMS broadcast...</span>
                            ) : status === "notified" ? (
                              <>
                                <CheckCircle2 className="h-3 w-3" />
                                <span>WhatsApp Dispatch Sent!</span>
                              </>
                            ) : (
                              <>
                                <Activity className="h-3 w-3 animate-pulse" />
                                <span>Signal Priority Dispatch</span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Information strip banner */}
      <div className="bg-slate-50 dark:bg-slate-950 px-4 py-2 text-[10px] text-slate-500 dark:text-slate-400 border-t border-slate-100 dark:border-slate-800 flex gap-2 items-center">
        <Info className="h-3.5 w-3.5 text-rose-500 shrink-0" />
        <span>
          Density mapping overlay helps clinic personnel find donor clusters around active thalassemia wards to coordinate mobile Hemo-Hub pickups. Select different center anchors and radius boundaries to map regional availability.
        </span>
      </div>
    </div>
  );
}
