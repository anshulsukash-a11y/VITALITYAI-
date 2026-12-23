import React, { useState, useRef } from "react";
import { UserProfile, DailyLog, WalkEntry, WearableHealthPayload } from "../types";
import {
  MANUAL_HEALTH_SOURCES,
  buildManualHealthPayload,
  parseUploadedHealthFile,
  formatHealthMetricSummary,
} from "../lib/wearableService";
import {
  Activity,
  Droplet,
  Flame,
  Plus,
  TrendingUp,
  Award,
  Footprints,
  Navigation,
  Calendar,
  History,
  Clock,
  Heart,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Upload,
  FileText,
  X,
  ClipboardEdit,
} from "lucide-react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
} from "recharts";
import { motion } from "motion/react";
import { HealthInsightsPanel } from "./HealthInsightsPanel";

interface DashboardProps {
  userProfile: UserProfile;
  dailyLog: DailyLog;
  historyLogs: DailyLog[];
  walkEntries: WalkEntry[];
  connectedWearable?: WearableHealthPayload | null;
  onLogWater: (amount: number) => void;
  onLogWalk: (steps: number, durationMinutes: number, speedKmh: number) => void;
  onSyncWearableData?: (
    payload: WearableHealthPayload,
    gattLogs?: string[],
    options?: { skipHistoryRefresh?: boolean }
  ) => Promise<void>;
  onNavigateToBmi?: () => void;
  onOpenExportPdf?: () => void;
}

export default function Dashboard({
  userProfile,
  dailyLog,
  historyLogs,
  walkEntries,
  connectedWearable,
  onLogWater,
  onLogWalk,
  onSyncWearableData,
  onNavigateToBmi,
  onOpenExportPdf,
}: DashboardProps) {
  const [waterInput, setWaterInput] = useState(250);
  const [walkSteps, setWalkSteps] = useState(3000);
  const [walkDuration, setWalkDuration] = useState(20);
  const [walkSpeed, setWalkSpeed] = useState(5.0); // km/h

  const [showLogWalkModal, setShowLogWalkModal] = useState(false);
  const [showManualModal, setShowManualModal] = useState(false);
  const [isImportingFile, setIsImportingFile] = useState(false);
  const [syncBannerMsg, setSyncBannerMsg] = useState<string | null>(null);
  const [syncErrorMsg, setSyncErrorMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const insightsRef = useRef<HTMLDivElement>(null);

  // Manual Health Entry Form State
  const [manualSource, setManualSource] = useState(MANUAL_HEALTH_SOURCES[0]);
  const [manualWeight, setManualWeight] = useState("");
  const [manualSteps, setManualSteps] = useState("");
  const [manualCalories, setManualCalories] = useState("");
  const [manualWater, setManualWater] = useState("");
  const [manualHr, setManualHr] = useState("");
  const [manualSpo2, setManualSpo2] = useState("");
  const [manualTemp, setManualTemp] = useState("");
  const [manualSpeed, setManualSpeed] = useState("");

  // Formatted data for history charts
  const chartData = [...historyLogs]
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((log) => {
      const parts = log.date.split("-");
      const label = parts.length === 3 ? `${parts[1]}/${parts[2]}` : log.date;
      return {
        name: label,
        Steps: log.steps,
        Water: log.waterIntake,
        Speed: log.avgWalkingSpeed || 0,
        Calories: log.caloriesBurned,
      };
    });

  // Goal calculations
  const stepsPercent = Math.min((dailyLog.steps / userProfile.stepGoal) * 100, 100);
  const waterPercent = Math.min((dailyLog.waterIntake / userProfile.waterGoal) * 100, 100);
  const caloriesPercent = Math.min((dailyLog.caloriesBurned / 500) * 100, 100);

  const handleQuickLogWater = (amt: number) => {
    onLogWater(amt);
  };

  const handleLogWalkSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onLogWalk(walkSteps, walkDuration, walkSpeed);
    setShowLogWalkModal(false);
  };

  const handleDashboardFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !onSyncWearableData) return;
    setSyncErrorMsg(null);
    setSyncBannerMsg(null);
    setIsImportingFile(true);
    try {
      const parsed = await parseUploadedHealthFile(file, userProfile);
      const summary = formatHealthMetricSummary(parsed);
      const hasAnalyzableContent =
        summary.length > 0 ||
        Boolean(parsed.labMarkers && parsed.labMarkers.length > 0) ||
        Boolean(parsed.summaryNote);
      if (!hasAnalyzableContent) {
        setSyncErrorMsg(`Read "${file.name}", but no standard health metrics were found in it.`);
        return;
      }
      const logs = [
        `Analyzed health data from "${file.name}": ${
          summary.length > 0 ? summary.join(", ") : parsed.summaryNote
        }`,
      ];
      await onSyncWearableData(parsed, logs);
      setSyncBannerMsg(
        `Analyzed "${file.name}": ${
          summary.length > 0 ? summary.join(" • ") : parsed.summaryNote
        }.`
      );
      setTimeout(() => {
        insightsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 120);
    } catch (err: any) {
      setSyncErrorMsg(err?.message || `Could not read "${file.name}". Please upload a valid JSON, CSV, or PDF file.`);
    } finally {
      setIsImportingFile(false);
      e.target.value = "";
    }
  };

  const handleManualModalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onSyncWearableData) return;
    setSyncErrorMsg(null);
    const { payload, summaryParts } = buildManualHealthPayload(
      {
        sourceName: manualSource,
        weight: manualWeight ? Number(Number(manualWeight).toFixed(1)) : undefined,
        steps: manualSteps ? Math.round(Number(manualSteps)) : undefined,
        caloriesBurned: manualCalories ? Math.round(Number(manualCalories)) : undefined,
        waterIntake: manualWater ? Math.round(Number(manualWater)) : undefined,
        heartRate: manualHr ? Math.round(Number(manualHr)) : undefined,
        spo2: manualSpo2 ? Math.round(Number(manualSpo2)) : undefined,
        skinTempC: manualTemp ? Number(Number(manualTemp).toFixed(1)) : undefined,
        avgWalkingSpeed: manualSpeed ? Number(Number(manualSpeed).toFixed(1)) : undefined,
      },
      userProfile
    );
    if (summaryParts.length === 0) {
      setSyncErrorMsg("Enter at least one health reading before saving.");
      return;
    }
    const logs = [`Saved manual health entry (${payload.sourceName}): ${summaryParts.join(" • ")}`];
    await onSyncWearableData(payload, logs);
    setSyncBannerMsg(`Saved manual health data: ${summaryParts.join(" • ")}.`);
    setManualWeight("");
    setManualSteps("");
    setManualCalories("");
    setManualWater("");
    setManualHr("");
    setManualSpo2("");
    setManualTemp("");
    setManualSpeed("");
    setShowManualModal(false);
  };

  const activeDeviceName =
    connectedWearable?.sourceName || userProfile.connectedDeviceName || null;
  const currentHeartRate =
    dailyLog.heartRate ?? connectedWearable?.heartRate ?? userProfile.heartRate ?? null;
  const currentSpo2 =
    dailyLog.spo2 ?? connectedWearable?.spo2 ?? userProfile.spo2 ?? null;

  return (
    <div className="space-y-6">
      {/* Health Data Sync Bar on Dashboard */}
      <div className="bg-slate-900 text-white rounded-2xl p-4 sm:px-6 shadow-sm border border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-cyan-500/20 border border-cyan-400/30 flex items-center justify-center text-cyan-300 shrink-0">
            <Activity className="w-5 h-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[10px] font-black uppercase tracking-wider text-cyan-300">
                Health Data Sync
              </span>
              {activeDeviceName && (
                <span className="text-[10px] font-bold bg-slate-800 text-slate-300 px-2 py-0.5 rounded-full">
                  Last source: {activeDeviceName}
                </span>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-300 mt-1">
              <span className="inline-flex items-center gap-1 font-semibold text-rose-300">
                <Heart className="w-3.5 h-3.5 text-rose-400" />
                {currentHeartRate !== null ? `${currentHeartRate} BPM` : "HR —"}
              </span>
              <span>•</span>
              <span className="font-semibold text-emerald-300">
                SpO2: {currentSpo2 !== null ? `${currentSpo2}%` : "—"}
              </span>
              <span>•</span>
              <span className="font-semibold text-cyan-300">
                Pace: {(dailyLog.avgWalkingSpeed || 0).toFixed(1)} km/h
              </span>
              <span>•</span>
              <span className="font-semibold text-white">
                BMI: {userProfile.bmi} ({userProfile.weight} kg)
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              setSyncErrorMsg(null);
              setShowManualModal(true);
            }}
            className="px-4 py-2 bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold rounded-xl transition-all flex items-center gap-1.5 cursor-pointer shadow-xs"
          >
            <ClipboardEdit className="w-3.5 h-3.5" />
            <span>Manual Entry</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={isImportingFile}
            className="px-3.5 py-2 bg-white/10 hover:bg-white/15 disabled:opacity-60 text-slate-100 text-xs font-bold rounded-xl transition-all flex items-center gap-1.5 cursor-pointer"
          >
            {isImportingFile ? (
              <RefreshCw className="w-3.5 h-3.5 animate-spin text-emerald-400" />
            ) : (
              <Upload className="w-3.5 h-3.5 text-emerald-400" />
            )}
            <span>{isImportingFile ? "Importing..." : "Upload JSON / CSV / PDF"}</span>
          </button>

          {onOpenExportPdf && (
            <button
              type="button"
              onClick={onOpenExportPdf}
              className="px-3.5 py-2 bg-rose-500/90 hover:bg-rose-500 text-white text-xs font-bold rounded-xl transition-all flex items-center gap-1.5 cursor-pointer shadow-xs"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Export PDF</span>
            </button>
          )}
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,.csv,.pdf,application/json,text/csv,application/pdf"
            onChange={handleDashboardFileUpload}
            className="hidden"
          />

          {onNavigateToBmi && (
            <button
              type="button"
              onClick={onNavigateToBmi}
              className="px-3 py-2 bg-white/10 hover:bg-white/15 text-slate-200 text-xs font-bold rounded-xl transition-all cursor-pointer"
            >
              BMI &amp; Health Hub →
            </button>
          )}
        </div>
      </div>

      {syncErrorMsg && (
        <div className="bg-rose-50 border border-rose-200 rounded-2xl p-4 flex items-start justify-between gap-2 text-rose-900">
          <div className="flex items-start gap-2.5 text-xs">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <p className="font-semibold">{syncErrorMsg}</p>
          </div>
          <button
            type="button"
            onClick={() => setSyncErrorMsg(null)}
            className="p-1 text-rose-500 hover:text-rose-800 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {syncBannerMsg && (
        <motion.div
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-emerald-900 text-white rounded-2xl p-3.5 px-5 shadow-sm border border-emerald-500/40 flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2.5 text-xs font-bold">
            <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
            <span>{syncBannerMsg}</span>
          </div>
          <button
            type="button"
            onClick={() => setSyncBannerMsg(null)}
            className="text-xs text-emerald-200 hover:text-white px-2 cursor-pointer"
          >
            ✕
          </button>
        </motion.div>
      )}

      {/* Ultrahuman & Apple Health-style Analytics from Imported & Logged Data */}
      <div ref={insightsRef} className="scroll-mt-20">
        <HealthInsightsPanel
          userProfile={userProfile}
          dailyLog={dailyLog}
          historyLogs={historyLogs}
          connectedWearable={connectedWearable}
          isAnalyzing={isImportingFile}
        />
      </div>

      {/* Dynamic Health Rings & Active Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Step Ring Card */}
        <div className="bg-white border border-slate-200/60 rounded-2xl p-5 shadow-sm flex items-center justify-between">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="p-2 bg-cyan-50 text-cyan-600 rounded-xl">
                <Footprints className="w-5 h-5" />
              </span>
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                Steps Today
              </span>
            </div>
            <div>
              <span className="text-3xl font-black text-slate-900">
                {dailyLog.steps.toLocaleString()}
              </span>
              <span className="text-xs text-slate-400 font-bold ml-1">
                / {userProfile.stepGoal.toLocaleString()}
              </span>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-cyan-600 font-bold">
              <Award className="w-4 h-4" />
              <span>{stepsPercent.toFixed(0)}% Complete</span>
            </div>
          </div>
          {/* Progress Circle */}
          <div className="relative w-20 h-20">
            <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
              <circle
                className="text-slate-100"
                strokeWidth="3.5"
                stroke="currentColor"
                fill="none"
                d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
              />
              <circle
                className="text-cyan-500"
                strokeWidth="3.5"
                strokeDasharray={`${stepsPercent}, 100`}
                strokeLinecap="round"
                stroke="currentColor"
                fill="none"
                d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
              />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center text-xs font-black text-cyan-600">
              {stepsPercent.toFixed(0)}%
            </div>
          </div>
        </div>

        {/* Water Ring Card */}
        <div className="bg-white border border-slate-200/60 rounded-2xl p-5 shadow-sm flex items-center justify-between">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="p-2 bg-cyan-50 text-cyan-600 rounded-xl">
                <Droplet className="w-5 h-5" />
              </span>
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                Water Intake
              </span>
            </div>
            <div>
              <span className="text-3xl font-black text-slate-900">{dailyLog.waterIntake}</span>
              <span className="text-xs text-slate-400 font-bold ml-1">
                / {userProfile.waterGoal} ml
              </span>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-cyan-600 font-bold">
              <TrendingUp className="w-4 h-4" />
              <span>{waterPercent.toFixed(0)}% Complete</span>
            </div>
          </div>
          {/* Progress Circle */}
          <div className="relative w-20 h-20">
            <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
              <circle
                className="text-slate-100"
                strokeWidth="3.5"
                stroke="currentColor"
                fill="none"
                d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
              />
              <circle
                className="text-cyan-600"
                strokeWidth="3.5"
                strokeDasharray={`${waterPercent}, 100`}
                strokeLinecap="round"
                stroke="currentColor"
                fill="none"
                d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
              />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center text-xs font-black text-cyan-600">
              {waterPercent.toFixed(0)}%
            </div>
          </div>
        </div>

        {/* Calories Card */}
        <div className="bg-white border border-slate-200/60 rounded-2xl p-5 shadow-sm flex items-center justify-between">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="p-2 bg-slate-50 text-slate-600 rounded-xl">
                <Flame className="w-5 h-5" />
              </span>
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                Calories Burned
              </span>
            </div>
            <div>
              <span className="text-3xl font-black text-slate-900">
                {dailyLog.caloriesBurned}
              </span>
              <span className="text-xs text-slate-400 font-bold ml-1">kcal</span>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-slate-500 font-bold">
              <Activity className="w-4 h-4" />
              <span>{dailyLog.activeMinutes} mins active</span>
            </div>
          </div>
          {/* Progress Circle */}
          <div className="relative w-20 h-20">
            <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
              <circle
                className="text-slate-100"
                strokeWidth="3.5"
                stroke="currentColor"
                fill="none"
                d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
              />
              <circle
                className="text-slate-800"
                strokeWidth="3.5"
                strokeDasharray={`${caloriesPercent}, 100`}
                strokeLinecap="round"
                stroke="currentColor"
                fill="none"
                d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
              />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center text-xs font-black text-slate-800">
              {caloriesPercent.toFixed(0)}%
            </div>
          </div>
        </div>
      </div>

      {/* Quick Action Input Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Interactive Water Logger */}
        <div className="bg-white border border-slate-200/60 rounded-2xl p-6 shadow-sm">
          <h3 className="text-base font-bold text-slate-900 mb-1 flex items-center gap-2">
            <Droplet className="w-5 h-5 text-cyan-600" />
            Quick Hydration Log
          </h3>
          <p className="text-xs text-slate-400 mb-4">
            Easily add water intake to meet your Daily Target ({userProfile.waterGoal} ml)
          </p>

          <div className="flex flex-wrap gap-2 mb-4">
            <button
              onClick={() => handleQuickLogWater(250)}
              className="px-3.5 py-2 text-xs font-bold bg-cyan-50 hover:bg-cyan-100 text-cyan-700 rounded-xl transition-all cursor-pointer"
            >
              + 250 ml (Cup)
            </button>
            <button
              onClick={() => handleQuickLogWater(500)}
              className="px-3.5 py-2 text-xs font-bold bg-cyan-50 hover:bg-cyan-100 text-cyan-700 rounded-xl transition-all cursor-pointer"
            >
              + 500 ml (Bottle)
            </button>
            <button
              onClick={() => handleQuickLogWater(750)}
              className="px-3.5 py-2 text-xs font-bold bg-cyan-50 hover:bg-cyan-100 text-cyan-700 rounded-xl transition-all cursor-pointer"
            >
              + 750 ml (Flask)
            </button>
          </div>

          <div className="flex items-center gap-2">
            <input
              type="number"
              value={waterInput}
              onChange={(e) => setWaterInput(parseInt(e.target.value) || 0)}
              className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-sm w-32 focus:outline-none focus:ring-2 focus:ring-cyan-500"
              placeholder="Custom ml"
            />
            <button
              onClick={() => {
                onLogWater(waterInput);
                setWaterInput(250);
              }}
              className="px-4 py-2 text-xs font-bold bg-cyan-600 text-white rounded-xl hover:bg-cyan-700 transition-all flex items-center gap-1.5 cursor-pointer shadow-sm"
            >
              <Plus className="w-4 h-4" /> Log Water
            </button>
          </div>
        </div>

        {/* Interactive Walk & Steps Logger */}
        <div className="bg-white border border-slate-200/60 rounded-2xl p-6 shadow-sm flex flex-col justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900 mb-1 flex items-center gap-2">
              <Footprints className="w-5 h-5 text-cyan-600" />
              Log Walking Session
            </h3>
            <p className="text-xs text-slate-400 mb-4">
              Record your step count, duration, and average pace to calculate precision calories.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              onClick={() => setShowLogWalkModal(true)}
              className="py-2.5 bg-cyan-600 hover:bg-cyan-700 text-white font-bold text-xs rounded-xl transition-all shadow-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <Navigation className="w-4 h-4" /> Log Walk Manually
            </button>
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={isImportingFile}
              className="py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 font-bold text-xs rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <Upload className="w-4 h-4 text-cyan-600" /> Import JSON / CSV / PDF
            </button>
          </div>
        </div>
      </div>

      {/* Analytics Charts (Comparable to Fitbit / Apple Health) */}
      <div className="bg-white border border-slate-200/60 rounded-2xl p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 mb-6">
          <div>
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-cyan-600" />
              Health Trends & Data Insights
            </h3>
            <p className="text-xs text-slate-400">
              Continuous daily indicators matching clinical guidelines
            </p>
          </div>
          <div className="flex items-center gap-2 text-[10px] font-bold text-slate-400 bg-slate-50 rounded-xl p-1 self-start uppercase tracking-wider">
            <span className="px-3 py-1 bg-white text-slate-800 rounded-lg shadow-xs">
              Weekly Consistency
            </span>
          </div>
        </div>

        {chartData.length === 0 ? (
          <div className="h-64 flex flex-col items-center justify-center text-slate-400 border-2 border-dashed border-slate-200 rounded-xl">
            <Calendar className="w-10 h-10 mb-2 opacity-50" />
            <p className="text-sm">Log parameters or steps to generate clinical trends.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Steps History Chart */}
            <div className="space-y-2">
              <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                Steps Count History
              </h4>
              <div className="h-64 bg-slate-50/50 rounded-2xl p-4">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={chartData}
                    margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                  >
                    <defs>
                      <linearGradient id="colorSteps" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#0891b2" stopOpacity={0.25} />
                        <stop offset="95%" stopColor="#0891b2" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <XAxis dataKey="name" stroke="#64748b" fontSize={11} tickLine={false} />
                    <YAxis stroke="#64748b" fontSize={11} tickLine={false} />
                    <Tooltip
                      contentStyle={{ borderRadius: "1rem", border: "1px solid #e2e8f0" }}
                    />
                    <Area
                      type="monotone"
                      dataKey="Steps"
                      stroke="#0891b2"
                      strokeWidth={2.5}
                      fillOpacity={1}
                      fill="url(#colorSteps)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Hydration Analytics */}
            <div className="space-y-2">
              <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                Hydration History (ml)
              </h4>
              <div className="h-64 bg-slate-50/50 rounded-2xl p-4">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={chartData}
                    margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                  >
                    <XAxis dataKey="name" stroke="#64748b" fontSize={11} tickLine={false} />
                    <YAxis stroke="#64748b" fontSize={11} tickLine={false} />
                    <Tooltip
                      contentStyle={{ borderRadius: "1rem", border: "1px solid #e2e8f0" }}
                    />
                    <Bar dataKey="Water" fill="#06b6d4" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Walking Speed & Step Logs History Feed */}
      <div className="bg-white border border-slate-200/60 rounded-2xl p-6 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <History className="w-5 h-5 text-cyan-600" />
            Walk Logs & Activity Feed
          </h3>
          <span className="text-[10px] text-cyan-600 font-bold uppercase tracking-wider bg-cyan-50 px-2.5 py-1 rounded-full">
            {walkEntries.length} Sessions
          </span>
        </div>

        {walkEntries.length === 0 ? (
          <div className="py-8 text-center text-slate-400 text-sm">
            No walking activities logged yet. Record a walking session or upload a JSON, CSV, or PDF health file to view your speed benchmarks!
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {walkEntries.map((walk) => {
              const formattedDate = new Date(walk.timestamp).toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit",
              });
              const dateLabel = new Date(walk.timestamp).toLocaleDateString([], {
                month: "short",
                day: "numeric",
              });
              const isImported = walk.walkId.startsWith("wearable_");
              return (
                <div
                  key={walk.walkId}
                  className="border border-slate-100 hover:border-cyan-200 p-4 rounded-xl bg-slate-50/30 transition-all"
                >
                  <div className="flex justify-between items-start mb-2">
                    <span className="text-xs font-bold text-slate-400 flex items-center gap-1">
                      {isImported ? (
                        <FileText className="w-3.5 h-3.5 text-cyan-600" />
                      ) : (
                        <Clock className="w-3.5 h-3.5" />
                      )}
                      {dateLabel}, {formattedDate}
                    </span>
                    <span className="text-xs font-bold text-cyan-600 bg-cyan-50 px-2 py-0.5 rounded-md">
                      + {walk.calories} kcal
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 mt-3">
                    <div>
                      <span className="text-[9px] text-slate-400 uppercase tracking-wider block font-bold">
                        Duration
                      </span>
                      <span className="text-sm font-bold text-slate-800">
                        {Math.floor(walk.durationSeconds / 60)}m {walk.durationSeconds % 60}s
                      </span>
                    </div>
                    <div>
                      <span className="text-[9px] text-slate-400 uppercase tracking-wider block font-bold">
                        Distance
                      </span>
                      <span className="text-sm font-bold text-slate-800">
                        {walk.distanceKm.toFixed(2)} km
                      </span>
                    </div>
                    <div className="mt-1">
                      <span className="text-[9px] text-slate-400 uppercase tracking-wider block font-bold">
                        Steps
                      </span>
                      <span className="text-sm font-bold text-slate-800">
                        {walk.steps.toLocaleString()}
                      </span>
                    </div>
                    <div className="mt-1">
                      <span className="text-[9px] text-slate-400 uppercase tracking-wider block font-bold">
                        Avg Speed
                      </span>
                      <span className="text-sm font-bold text-cyan-600">
                        {walk.averageSpeed.toFixed(1)} km/h
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Manual Health Data Entry Modal */}
      {showManualModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-white rounded-2xl p-6 max-w-lg w-full shadow-xl border border-slate-200 space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="p-2.5 bg-cyan-600 text-white rounded-xl">
                  <ClipboardEdit className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Manual Health Data Entry
                  </h3>
                  <p className="text-xs text-slate-500">
                    Enter your latest readings to update Dashboard &amp; BMI immediately.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowManualModal(false)}
                className="text-slate-400 hover:text-slate-700 text-sm font-bold px-2 py-1 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleManualModalSubmit} className="space-y-3.5">
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                  Source
                </label>
                <select
                  value={manualSource}
                  onChange={(e) => setManualSource(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-cyan-500"
                >
                  {MANUAL_HEALTH_SOURCES.map((src) => (
                    <option key={src} value={src}>
                      {src}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                    Weight (kg)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    placeholder="e.g. 72.5"
                    value={manualWeight}
                    onChange={(e) => setManualWeight(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-cyan-500"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                    Steps Today
                  </label>
                  <input
                    type="number"
                    placeholder="e.g. 8500"
                    value={manualSteps}
                    onChange={(e) => setManualSteps(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-cyan-500"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                    Calories Burned (kcal)
                  </label>
                  <input
                    type="number"
                    placeholder="e.g. 420"
                    value={manualCalories}
                    onChange={(e) => setManualCalories(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-cyan-500"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                    Water Intake (ml)
                  </label>
                  <input
                    type="number"
                    placeholder="e.g. 2200"
                    value={manualWater}
                    onChange={(e) => setManualWater(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-cyan-500"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                    Heart Rate (BPM)
                  </label>
                  <input
                    type="number"
                    placeholder="e.g. 68"
                    value={manualHr}
                    onChange={(e) => setManualHr(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-cyan-500"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                    SpO2 (%)
                  </label>
                  <input
                    type="number"
                    placeholder="e.g. 98"
                    value={manualSpo2}
                    onChange={(e) => setManualSpo2(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-cyan-500"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                    Skin / Body Temp (°C)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    placeholder="e.g. 36.4"
                    value={manualTemp}
                    onChange={(e) => setManualTemp(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-cyan-500"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                    Walking Speed (km/h)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    placeholder="e.g. 5.2"
                    value={manualSpeed}
                    onChange={(e) => setManualSpeed(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-cyan-500"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowManualModal(false)}
                  className="px-4 py-2 text-xs font-bold rounded-xl bg-slate-100 text-slate-600 hover:bg-slate-200 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-bold rounded-xl bg-cyan-600 text-white hover:bg-cyan-700 cursor-pointer shadow-sm"
                >
                  Save Health Data
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}

      {/* Log Walk Modal */}
      {showLogWalkModal && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-white rounded-2xl p-6 max-w-md w-full shadow-xl border border-slate-200"
          >
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-base font-bold text-slate-900">Log Walking Workout</h3>
              <button
                onClick={() => setShowLogWalkModal(false)}
                className="text-slate-400 hover:text-slate-600 text-sm cursor-pointer"
              >
                ✕
              </button>
            </div>
            <form onSubmit={handleLogWalkSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                  Total Steps Taken
                </label>
                <input
                  type="number"
                  value={walkSteps}
                  onChange={(e) => setWalkSteps(parseInt(e.target.value) || 0)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                    Duration (Minutes)
                  </label>
                  <input
                    type="number"
                    value={walkDuration}
                    onChange={(e) => setWalkDuration(parseInt(e.target.value) || 0)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                    Speed (km/h)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    value={walkSpeed}
                    onChange={(e) => setWalkSpeed(parseFloat(e.target.value) || 0)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500"
                    required
                  />
                </div>
              </div>

              <div className="bg-cyan-50 border border-cyan-100 text-cyan-900 p-4 rounded-xl text-xs space-y-1">
                <span className="font-bold block uppercase tracking-wider text-[10px]">
                  Fitbit Metabolic Calibration:
                </span>
                <p>
                  Estimated distance:{" "}
                  <span className="font-bold">{((walkSteps * 0.75) / 1000).toFixed(2)} km</span>
                </p>
                <p>
                  Estimated calorie burn:{" "}
                  <span className="font-bold">{Math.round(walkDuration * 6.5)} kcal</span> (MET
                  benchmarks).
                </p>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowLogWalkModal(false)}
                  className="px-4 py-2 text-xs font-bold rounded-xl bg-slate-50 text-slate-500 hover:bg-slate-100 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-bold rounded-xl bg-cyan-600 text-white hover:bg-cyan-700 cursor-pointer shadow-sm"
                >
                  Save Active Session
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </div>
  );
}
