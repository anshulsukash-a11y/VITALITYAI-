import React, { useState, useEffect, useRef } from "react";
import { UserProfile, DailyLog, WearableHealthPayload } from "../types";
import { User } from "firebase/auth";
import {
  MANUAL_HEALTH_SOURCES,
  buildManualHealthPayload,
  calculateClinicalBodyFat,
  formatHealthMetricSummary,
  syncGoogleFitOrCloudHealth,
  parseUploadedHealthFile,
  downloadHealthDataReport,
} from "../lib/wearableService";
import { googleAccessToken } from "../lib/firebase";
import { PWAInstallButton } from "./PWAInstallButton";
import { HealthInsightsPanel } from "./HealthInsightsPanel";
import {
  Cloud,
  Upload,
  Download,
  CheckCircle2,
  RefreshCw,
  ShieldCheck,
  FileSpreadsheet,
  FileText,
  FileJson,
  Calculator,
  Footprints,
  Droplet,
  Flame,
  ArrowRight,
  AlertCircle,
  ClipboardEdit,
  X,
  Thermometer,
  Heart,
} from "lucide-react";
import { motion } from "motion/react";

interface BMIWidgetProps {
  userProfile: UserProfile;
  dailyLog?: DailyLog | null;
  historyLogs?: DailyLog[];
  firebaseUser?: User | null;
  isLocalMode?: boolean;
  isSigningIn?: boolean;
  authError?: { code: string; message: string; actionHint?: string } | null;
  onClearAuthError?: () => void;
  connectedWearable?: WearableHealthPayload | null;
  healthSyncLogs?: string[];
  onUpdateProfile: (updated: Partial<UserProfile>) => void;
  onSyncWearableData?: (
    payload: WearableHealthPayload,
    syncLogs?: string[],
    options?: { skipHistoryRefresh?: boolean }
  ) => Promise<void>;
  onDisconnectWearable?: () => void;
  onGoogleSignIn?: (withFitnessScopes?: boolean) => Promise<void>;
  onNavigateToDashboard?: () => void;
  onOpenExportPdf?: () => void;
}

export default function BMIWidget({
  userProfile,
  dailyLog,
  historyLogs = [],
  firebaseUser,
  isSigningIn = false,
  authError = null,
  onClearAuthError,
  connectedWearable,
  healthSyncLogs = [],
  onUpdateProfile,
  onSyncWearableData,
  onDisconnectWearable,
  onGoogleSignIn,
  onNavigateToDashboard,
  onOpenExportPdf,
}: BMIWidgetProps) {
  // Unit system for BMI Calculator: Metric (kg/cm) vs Imperial (lbs/ft-in)
  const [unitSystem, setUnitSystem] = useState<"metric" | "imperial">("metric");

  // Calculator state
  const [weightKg, setWeightKg] = useState<number>(userProfile.weight || 74);
  const [heightCm, setHeightCm] = useState<number>(userProfile.height || 178);
  const [targetWeightKg, setTargetWeightKg] = useState<number>(userProfile.targetWeight || 70);
  const [age, setAge] = useState<number>(userProfile.age || 26);
  const [gender, setGender] = useState<string>(userProfile.gender || "male");
  const [activity, setActivity] = useState<UserProfile["activityLevel"]>(
    userProfile.activityLevel || "moderate"
  );
  const [saveSuccessMsg, setSaveSuccessMsg] = useState<string | null>(null);

  // Manual Health Data Entry State
  const [manualSource, setManualSource] = useState(MANUAL_HEALTH_SOURCES[0]);
  const [manualWeight, setManualWeight] = useState("");
  const [manualHeight, setManualHeight] = useState("");
  const [manualAge, setManualAge] = useState("");
  const [manualGender, setManualGender] = useState("");
  const [manualBodyFat, setManualBodyFat] = useState("");
  const [manualSteps, setManualSteps] = useState("");
  const [manualCalories, setManualCalories] = useState("");
  const [manualWater, setManualWater] = useState("");
  const [manualActiveMins, setManualActiveMins] = useState("");
  const [manualSpeed, setManualSpeed] = useState("");
  const [manualHr, setManualHr] = useState("");
  const [manualSpo2, setManualSpo2] = useState("");
  const [manualTemp, setManualTemp] = useState("");
  const [manualError, setManualError] = useState<string | null>(null);

  // Google Cloud & Health File Upload (JSON, CSV, PDF) State
  const [isSyncingGoogle, setIsSyncingGoogle] = useState(false);
  const [isUploadingFile, setIsUploadingFile] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [syncLogs, setSyncLogs] = useState<string[]>(healthSyncLogs);
  const [lastPayload, setLastPayload] = useState<WearableHealthPayload | null>(
    connectedWearable || null
  );
  const [syncStatusBanner, setSyncStatusBanner] = useState<string | null>(null);

  const manualSectionRef = useRef<HTMLDivElement>(null);
  const fileUploadInputRef = useRef<HTMLInputElement>(null);

  const activePayload = connectedWearable !== undefined ? connectedWearable : lastPayload;
  const activeLogs = healthSyncLogs.length > 0 ? healthSyncLogs : syncLogs;

  useEffect(() => {
    setLastPayload(connectedWearable || null);
  }, [connectedWearable]);

  useEffect(() => {
    if (healthSyncLogs && healthSyncLogs.length > 0) {
      setSyncLogs(healthSyncLogs);
    }
  }, [healthSyncLogs]);

  // Keep calculator synced when userProfile updates externally
  useEffect(() => {
    setWeightKg(userProfile.weight);
    setHeightCm(userProfile.height);
    setTargetWeightKg(userProfile.targetWeight);
    setAge(userProfile.age);
    setGender(userProfile.gender);
    setActivity(userProfile.activityLevel);
  }, [
    userProfile.weight,
    userProfile.height,
    userProfile.targetWeight,
    userProfile.age,
    userProfile.gender,
    userProfile.activityLevel,
  ]);

  // Imperial conversions
  const weightLbs = Math.round(weightKg * 2.20462);
  const targetWeightLbs = Math.round(targetWeightKg * 2.20462);
  const totalInches = Math.round(heightCm / 2.54);
  const heightFeet = Math.floor(totalInches / 12);
  const heightInches = totalInches % 12;

  const handleImperialWeightChange = (lbs: number) => {
    setWeightKg(Number((lbs / 2.20462).toFixed(1)));
  };

  const handleImperialHeightChange = (ft: number, inch: number) => {
    const totalIn = ft * 12 + inch;
    setHeightCm(Math.round(totalIn * 2.54));
  };

  // Clinical Calculations
  const calcBMI = (w: number, h: number) => {
    if (!w || !h) return 0;
    const hMeters = h / 100;
    return Number((w / (hMeters * hMeters)).toFixed(1));
  };

  const liveBmi = calcBMI(weightKg, heightCm);
  const liveBodyFat = calculateClinicalBodyFat(liveBmi, age, gender);
  const leanMassKg = Number((weightKg * (1 - liveBodyFat / 100)).toFixed(1));

  // Ideal weight range (BMI 18.5 to 24.9)
  const minIdealKg = Number((18.5 * Math.pow(heightCm / 100, 2)).toFixed(1));
  const maxIdealKg = Number((24.9 * Math.pow(heightCm / 100, 2)).toFixed(1));

  // BMR (Mifflin-St Jeor) & TDEE
  const bmr = Math.round(
    gender === "male"
      ? 10 * weightKg + 6.25 * heightCm - 5 * age + 5
      : 10 * weightKg + 6.25 * heightCm - 5 * age - 161
  );

  const activityMultiplier =
    activity === "sedentary"
      ? 1.2
      : activity === "light"
      ? 1.375
      : activity === "moderate"
      ? 1.55
      : activity === "active"
      ? 1.725
      : 1.9;

  const tdee = Math.round(bmr * activityMultiplier);
  const recommendedCalories =
    targetWeightKg < weightKg
      ? Math.max(1200, tdee - 350)
      : targetWeightKg > weightKg
      ? tdee + 250
      : tdee;
  const recommendedWater = Math.round(weightKg * 35);
  const recommendedSteps =
    activity === "sedentary"
      ? 6000
      : activity === "light"
      ? 8500
      : activity === "moderate"
      ? 10000
      : 12500;

  const getBMICategory = (bmiVal: number) => {
    if (bmiVal < 18.5)
      return {
        label: "Underweight",
        asianLabel: "Underweight (<18.5)",
        color: "text-amber-600",
        bg: "bg-amber-50",
        border: "border-amber-200",
        hex: "#F59E0B",
      };
    if (bmiVal < 23)
      return {
        label: "Optimal Healthy Weight",
        asianLabel: "ICMR Optimal (18.5–22.9)",
        color: "text-emerald-600",
        bg: "bg-emerald-50",
        border: "border-emerald-200",
        hex: "#10B981",
      };
    if (bmiVal < 25)
      return {
        label: "Healthy Weight (WHO)",
        asianLabel: "ICMR Action Zone (23.0–24.9)",
        color: "text-cyan-600",
        bg: "bg-cyan-50",
        border: "border-cyan-200",
        hex: "#0891B2",
      };
    if (bmiVal < 30)
      return {
        label: "Overweight",
        asianLabel: "Elevated BMI (25.0–29.9)",
        color: "text-orange-600",
        bg: "bg-orange-50",
        border: "border-orange-200",
        hex: "#F97316",
      };
    return {
      label: "Obese Class",
      asianLabel: "High Clinical Risk (≥30.0)",
      color: "text-rose-600",
      bg: "bg-rose-50",
      border: "border-rose-200",
      hex: "#EF4444",
    };
  };

  const category = getBMICategory(liveBmi);
  const bmiMarkerPercent = Math.min(100, Math.max(2, ((liveBmi - 14) / (36 - 14)) * 100));

  const applyPayloadToCalculator = (payload: WearableHealthPayload) => {
    if (payload.weight) setWeightKg(payload.weight);
    if (payload.height) setHeightCm(payload.height);
    if (payload.age) setAge(payload.age);
    if (payload.gender) setGender(payload.gender);
  };

  const handleSaveCalculatorToProfile = () => {
    onUpdateProfile({
      weight: weightKg,
      height: heightCm,
      targetWeight: targetWeightKg,
      age,
      gender,
      activityLevel: activity,
      bmi: liveBmi,
      bodyFatPct: liveBodyFat,
      calorieGoal: recommendedCalories,
      stepGoal: recommendedSteps,
      waterGoal: recommendedWater,
      lastHealthSync: new Date().toISOString(),
    });
    setSaveSuccessMsg(
      `BMI (${liveBmi}) & metabolic targets (${recommendedCalories} kcal, ${recommendedSteps.toLocaleString()} steps) saved!`
    );
    setTimeout(() => setSaveSuccessMsg(null), 4500);
  };

  // ==================== MANUAL HEALTH INPUT HANDLER ====================
  const handleSubmitManualHealth = async (e: React.FormEvent) => {
    e.preventDefault();
    setManualError(null);
    setSyncStatusBanner(null);

    const { payload, summaryParts } = buildManualHealthPayload(
      {
        sourceName: manualSource,
        weight: manualWeight ? Number(Number(manualWeight).toFixed(1)) : undefined,
        height: manualHeight ? Math.round(Number(manualHeight)) : undefined,
        age: manualAge ? Math.round(Number(manualAge)) : undefined,
        gender: manualGender || undefined,
        bodyFatPct: manualBodyFat ? Number(Number(manualBodyFat).toFixed(1)) : undefined,
        steps: manualSteps ? Math.round(Number(manualSteps)) : undefined,
        caloriesBurned: manualCalories ? Math.round(Number(manualCalories)) : undefined,
        waterIntake: manualWater ? Math.round(Number(manualWater)) : undefined,
        activeMinutes: manualActiveMins ? Math.round(Number(manualActiveMins)) : undefined,
        avgWalkingSpeed: manualSpeed ? Number(Number(manualSpeed).toFixed(1)) : undefined,
        heartRate: manualHr ? Math.round(Number(manualHr)) : undefined,
        spo2: manualSpo2 ? Math.round(Number(manualSpo2)) : undefined,
        skinTempC: manualTemp ? Number(Number(manualTemp).toFixed(1)) : undefined,
      },
      userProfile
    );

    if (summaryParts.length === 0) {
      setManualError("Please enter at least one health metric before saving.");
      return;
    }

    const logs = [
      `Saved manual entry from ${payload.sourceName}: ${summaryParts.join(" • ")}`,
      firebaseUser
        ? `Synced to Firebase Firestore (${firebaseUser.email})`
        : "Saved locally on this browser",
    ];
    setLastPayload(payload);
    setSyncLogs(logs);
    applyPayloadToCalculator(payload);
    if (onSyncWearableData) {
      await onSyncWearableData(payload, logs);
    }
    setSyncStatusBanner(`Saved manual health data: ${summaryParts.join(" • ")}.`);

    setManualWeight("");
    setManualHeight("");
    setManualAge("");
    setManualGender("");
    setManualBodyFat("");
    setManualSteps("");
    setManualCalories("");
    setManualWater("");
    setManualActiveMins("");
    setManualSpeed("");
    setManualHr("");
    setManualSpo2("");
    setManualTemp("");
  };

  // ==================== JSON / CSV / PDF FILE IMPORT HANDLER ====================
  const processHealthFile = async (file: File) => {
    setUploadError(null);
    setSyncStatusBanner(null);
    setIsUploadingFile(true);
    try {
      const parsed = await parseUploadedHealthFile(file, userProfile);
      const summary = formatHealthMetricSummary(parsed);
      const hasAnalyzableContent =
        summary.length > 0 ||
        Boolean(parsed.labMarkers && parsed.labMarkers.length > 0) ||
        Boolean(parsed.summaryNote);
      if (!hasAnalyzableContent) {
        setUploadError(
          `Read "${file.name}", but no recognizable health metrics were found. Try uploading a JSON, CSV, or PDF containing values like weight, steps, heart rate, SpO2, sleep, HRV, or lab results.`
        );
        return;
      }

      const logs = [
        `Imported ${parsed.fileType?.toUpperCase() || "health"} file: ${file.name}`,
        `Extracted: ${summary.length > 0 ? summary.join(", ") : parsed.summaryNote}`,
        ...(parsed.summaryNote && summary.length > 0 ? [parsed.summaryNote] : []),
        firebaseUser
          ? `Backed up to Firebase Firestore (${firebaseUser.email})`
          : "Saved locally on this browser",
      ];

      setLastPayload(parsed);
      setSyncLogs(logs);
      applyPayloadToCalculator(parsed);
      if (onSyncWearableData) {
        await onSyncWearableData(parsed, logs);
      }
      setSyncStatusBanner(
        `Analyzed "${file.name}" (${
          summary.length > 0 ? summary.join(" • ") : parsed.summaryNote
        }) and updated your analytics below.`
      );
    } catch (err: any) {
      setUploadError(
        err?.message ||
          `Failed to read "${file.name}". Please ensure it is a valid .JSON, .CSV, or .PDF file.`
      );
    } finally {
      setIsUploadingFile(false);
    }
  };

  const handleHealthFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await processHealthFile(file);
    e.target.value = "";
  };

  const handleFileDrop = async (e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    setIsDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (!file) return;
    await processHealthFile(file);
  };

  // ==================== GOOGLE ACCOUNT CLOUD SYNC ====================
  const handleGoogleHealthCloudSync = async () => {
    setIsSyncingGoogle(true);
    try {
      if (!firebaseUser && onGoogleSignIn) {
        await onGoogleSignIn(false);
        return;
      }
      const res = await syncGoogleFitOrCloudHealth(
        googleAccessToken,
        userProfile,
        firebaseUser?.email || firebaseUser?.displayName || "Google Health User"
      );
      setSyncLogs(res.syncLog);
      setLastPayload(res.payload);
      applyPayloadToCalculator(res.payload);
      if (onSyncWearableData) {
        await onSyncWearableData(res.payload, res.syncLog);
      }
      const syncedMetrics = formatHealthMetricSummary(res.payload);
      setSyncStatusBanner(
        syncedMetrics.length > 0
          ? `Google Health sync complete: ${syncedMetrics.join(", ")}.`
          : "Google account connected & Firestore cloud backup verified."
      );
    } catch (err: any) {
      console.warn("Google Health Sync notification:", err);
    } finally {
      setIsSyncingGoogle(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Quick-Action Health Data Bar */}
      <div className="bg-slate-900 text-white rounded-2xl p-4 sm:px-6 shadow-md border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-cyan-500/20 border border-cyan-400/30 flex items-center justify-center text-cyan-300 shrink-0">
            <ClipboardEdit className="w-5 h-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[10px] font-black uppercase tracking-wider text-cyan-300">
                Health Data Input &amp; File Upload
              </span>
              <span className="inline-flex items-center gap-1 text-[10px] font-bold bg-slate-800 text-slate-300 px-2 py-0.5 rounded-full">
                Manual • JSON • CSV • PDF
              </span>
            </div>
            <p className="text-xs text-slate-300 mt-0.5">
              Enter readings manually or upload health reports from Ultrahuman, Apple Health, watches, scales, or lab PDFs.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <PWAInstallButton variant="banner" />
          <button
            type="button"
            onClick={() => manualSectionRef.current?.scrollIntoView({ behavior: "smooth" })}
            className="px-4 py-2.5 bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold rounded-xl transition-all flex items-center gap-2 cursor-pointer shadow-sm"
          >
            <ClipboardEdit className="w-4 h-4" />
            <span>Enter Manually</span>
          </button>

          <button
            type="button"
            onClick={() => fileUploadInputRef.current?.click()}
            disabled={isUploadingFile}
            className="px-4 py-2.5 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-slate-950 text-xs font-black rounded-xl transition-all flex items-center gap-1.5 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>{isUploadingFile ? "Parsing File..." : "Upload JSON / CSV / PDF"}</span>
          </button>

          {onOpenExportPdf && (
            <button
              type="button"
              onClick={onOpenExportPdf}
              className="px-4 py-2.5 bg-rose-500/90 hover:bg-rose-500 text-white text-xs font-bold rounded-xl transition-all flex items-center gap-1.5 cursor-pointer shadow-xs"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Export PDF</span>
            </button>
          )}
        </div>
      </div>

      {/* Status Banner when Health Data Saves/Imports */}
      {syncStatusBanner && (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-emerald-900 text-white rounded-2xl p-4 shadow-md border border-emerald-500/40 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
        >
          <div className="flex items-center gap-3">
            <div className="p-2 bg-emerald-500/20 rounded-xl text-emerald-300 shrink-0">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] font-black uppercase tracking-wider text-emerald-300 block">
                Health Data Synchronized
              </span>
              <p className="text-xs sm:text-sm font-bold">{syncStatusBanner}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {onNavigateToDashboard && (
              <button
                type="button"
                onClick={onNavigateToDashboard}
                className="px-3 py-1.5 bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-xs font-black rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                <span>View on Dashboard</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
            {onOpenExportPdf && (
              <button
                type="button"
                onClick={onOpenExportPdf}
                className="px-3 py-1.5 bg-rose-500 hover:bg-rose-400 text-white text-xs font-bold rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Export PDF</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => downloadHealthDataReport(userProfile, dailyLog || null, "csv")}
              className="px-3 py-1.5 bg-white/10 hover:bg-white/20 text-white text-xs font-bold rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>
            <button
              type="button"
              onClick={() => setSyncStatusBanner(null)}
              className="text-xs text-emerald-200 hover:text-white px-2 py-1 cursor-pointer"
            >
              ✕
            </button>
          </div>
        </motion.div>
      )}

      {/* ==================== SECTION 1: MANUAL INPUT & FILE UPLOAD HUB ==================== */}
      <div ref={manualSectionRef} className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* METHOD 1: MANUAL HEALTH DATA INPUT */}
        <div className="lg:col-span-6 bg-white border border-slate-200/60 rounded-2xl p-6 shadow-sm flex flex-col justify-between space-y-5">
          <form onSubmit={handleSubmitManualHealth} className="space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="p-3 bg-cyan-50 text-cyan-600 rounded-xl">
                  <ClipboardEdit className="w-6 h-6" />
                </div>
                <div>
                  <span className="text-[10px] font-black uppercase tracking-wider text-cyan-600 block">
                    Method 1 • Direct Input
                  </span>
                  <h3 className="text-base font-bold text-slate-900">
                    Manual Health Data Entry
                  </h3>
                </div>
              </div>
              <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-cyan-50 text-cyan-700 border border-cyan-200">
                All Devices
              </span>
            </div>

            <p className="text-xs text-slate-500 leading-relaxed">
              Enter any readings from your wearable app, smart scale, or medical checkup. Leave any field blank to keep its current value.
            </p>

            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                Data Source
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

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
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
                  Height (cm)
                </label>
                <input
                  type="number"
                  placeholder="e.g. 176"
                  value={manualHeight}
                  onChange={(e) => setManualHeight(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-cyan-500"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                  Body Fat (%)
                </label>
                <input
                  type="number"
                  step="0.1"
                  placeholder="e.g. 18.5"
                  value={manualBodyFat}
                  onChange={(e) => setManualBodyFat(e.target.value)}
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
                  Temp (°C)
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
                  Active kcal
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
                  Water (ml)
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
                  Active Min
                </label>
                <input
                  type="number"
                  placeholder="e.g. 45"
                  value={manualActiveMins}
                  onChange={(e) => setManualActiveMins(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-cyan-500"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                  Speed (km/h)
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
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                  Age (yrs)
                </label>
                <input
                  type="number"
                  placeholder="e.g. 28"
                  value={manualAge}
                  onChange={(e) => setManualAge(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-cyan-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                Biological Sex (Optional)
              </label>
              <select
                value={manualGender}
                onChange={(e) => setManualGender(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-cyan-500"
              >
                <option value="">Keep current ({userProfile.gender})</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </select>
            </div>

            {manualError && (
              <div className="bg-rose-50 border border-rose-200 rounded-xl p-3 flex items-center justify-between gap-2 text-xs text-rose-800">
                <span className="flex items-center gap-2 font-semibold">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                  {manualError}
                </span>
                <button
                  type="button"
                  onClick={() => setManualError(null)}
                  className="text-rose-500 hover:text-rose-800 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            <button
              type="submit"
              className="w-full py-3 px-4 bg-cyan-600 hover:bg-cyan-700 text-white font-bold text-xs rounded-xl shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Save Health Data to Profile &amp; Dashboard</span>
            </button>
          </form>
        </div>

        {/* METHOD 2: UPLOAD HEALTH FILE (JSON, CSV, PDF) & GOOGLE SIGN-IN */}
        <div className="lg:col-span-6 bg-white border border-slate-200/60 rounded-2xl p-6 shadow-sm flex flex-col justify-between space-y-5">
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="p-3 bg-sky-50 text-sky-600 rounded-xl">
                  <Upload className="w-6 h-6" />
                </div>
                <div>
                  <span className="text-[10px] font-black uppercase tracking-wider text-sky-600 block">
                    Method 2 • File Import &amp; Cloud
                  </span>
                  <h3 className="text-base font-bold text-slate-900">
                    Upload Health File (JSON, CSV, PDF)
                  </h3>
                </div>
              </div>
              <span
                className={`text-[10px] font-bold px-2.5 py-1 rounded-full ${
                  firebaseUser
                    ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                    : "bg-slate-100 text-slate-600 border border-slate-200"
                }`}
              >
                {firebaseUser ? "Cloud Synced" : "Local Mode"}
              </span>
            </div>

            <p className="text-xs text-slate-500 leading-relaxed">
              Upload your exported wearable data or health reports in{" "}
              <span className="font-semibold text-slate-700">JSON</span>,{" "}
              <span className="font-semibold text-slate-700">CSV</span>, or{" "}
              <span className="font-semibold text-slate-700">PDF</span> format. PDF lab reports and summaries are parsed automatically to extract your health metrics.
            </p>

            {/* Supported Format Badges */}
            <div className="grid grid-cols-3 gap-2">
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-2.5 flex items-center gap-2">
                <FileJson className="w-4 h-4 text-indigo-600 shrink-0" />
                <div className="min-w-0">
                  <span className="text-[11px] font-bold text-slate-800 block">.JSON</span>
                  <span className="text-[9px] text-slate-400 block truncate">Exports &amp; APIs</span>
                </div>
              </div>
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-2.5 flex items-center gap-2">
                <FileSpreadsheet className="w-4 h-4 text-emerald-600 shrink-0" />
                <div className="min-w-0">
                  <span className="text-[11px] font-bold text-slate-800 block">.CSV</span>
                  <span className="text-[9px] text-slate-400 block truncate">Spreadsheets</span>
                </div>
              </div>
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-2.5 flex items-center gap-2">
                <FileText className="w-4 h-4 text-rose-600 shrink-0" />
                <div className="min-w-0">
                  <span className="text-[11px] font-bold text-slate-800 block">.PDF</span>
                  <span className="text-[9px] text-slate-400 block truncate">Lab &amp; Reports</span>
                </div>
              </div>
            </div>

            {/* Universal File Upload Dropzone */}
            <label
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragOver(true);
              }}
              onDragLeave={() => setIsDragOver(false)}
              onDrop={handleFileDrop}
              className={`border-2 border-dashed rounded-2xl p-6 text-center block cursor-pointer transition-all ${
                isDragOver
                  ? "border-cyan-500 bg-cyan-50/70"
                  : "border-slate-200 hover:border-cyan-400 bg-slate-50/50"
              }`}
            >
              <div className="w-12 h-12 rounded-2xl bg-sky-50 text-sky-600 flex items-center justify-center mx-auto mb-3">
                {isUploadingFile ? (
                  <RefreshCw className="w-6 h-6 animate-spin" />
                ) : (
                  <Upload className="w-6 h-6" />
                )}
              </div>
              <span className="text-xs font-bold text-slate-800 block">
                {isUploadingFile
                  ? "Reading & extracting health metrics..."
                  : "Click to choose or drag & drop your .JSON, .CSV, or .PDF file"}
              </span>
              <span className="text-[11px] text-slate-400 mt-1 block">
                Works with Ultrahuman, Apple Health, Fitbit, Garmin, Samsung Health, smart scales &amp; clinical PDF reports
              </span>
              <input
                ref={fileUploadInputRef}
                type="file"
                accept=".json,.csv,.pdf,application/json,text/csv,application/pdf"
                onChange={handleHealthFileUpload}
                className="hidden"
              />
            </label>

            {uploadError && (
              <div className="bg-rose-50 border border-rose-200 rounded-xl p-3 flex items-start justify-between gap-2 text-xs text-rose-900">
                <span className="flex items-start gap-2 font-semibold">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <span>{uploadError}</span>
                </span>
                <button
                  type="button"
                  onClick={() => setUploadError(null)}
                  className="text-rose-500 hover:text-rose-800 cursor-pointer shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* Latest Synced / Uploaded Preview */}
            {activePayload && (
              <div className="bg-sky-50/60 border border-sky-200/80 rounded-xl p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-black uppercase tracking-wider text-sky-800 truncate">
                    {activePayload.sourceName}
                  </span>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-md">
                      Synced
                    </span>
                    {onDisconnectWearable && (
                      <button
                        type="button"
                        onClick={() => {
                          setLastPayload(null);
                          setSyncLogs([]);
                          onDisconnectWearable();
                        }}
                        className="text-[10px] font-bold text-slate-500 hover:text-rose-600 cursor-pointer"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                </div>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 text-center">
                  <div className="bg-white p-2 rounded-lg border border-sky-100">
                    <span className="text-[9px] text-slate-400 uppercase font-bold block">Steps</span>
                    <span className="text-xs font-black text-slate-800">
                      {activePayload.steps !== undefined
                        ? activePayload.steps.toLocaleString()
                        : "—"}
                    </span>
                  </div>
                  <div className="bg-white p-2 rounded-lg border border-sky-100">
                    <span className="text-[9px] text-slate-400 uppercase font-bold block">Weight</span>
                    <span className="text-xs font-black text-slate-800">
                      {activePayload.weight !== undefined ? `${activePayload.weight} kg` : "—"}
                    </span>
                  </div>
                  <div className="bg-white p-2 rounded-lg border border-sky-100">
                    <span className="text-[9px] text-slate-400 uppercase font-bold block">BMI</span>
                    <span className="text-xs font-black text-cyan-700">
                      {activePayload.bmi ?? "—"}
                    </span>
                  </div>
                  <div className="bg-white p-2 rounded-lg border border-sky-100">
                    <span className="text-[9px] text-slate-400 uppercase font-bold flex items-center justify-center gap-0.5">
                      <Heart className="w-2.5 h-2.5 text-rose-500" /> HR
                    </span>
                    <span className="text-xs font-black text-rose-600">
                      {activePayload.heartRate !== undefined ? `${activePayload.heartRate}` : "—"}
                    </span>
                  </div>
                  <div className="bg-white p-2 rounded-lg border border-sky-100">
                    <span className="text-[9px] text-slate-400 uppercase font-bold block">SpO2</span>
                    <span className="text-xs font-black text-emerald-600">
                      {activePayload.spo2 !== undefined ? `${activePayload.spo2}%` : "—"}
                    </span>
                  </div>
                  <div className="bg-white p-2 rounded-lg border border-sky-100">
                    <span className="text-[9px] text-slate-400 uppercase font-bold flex items-center justify-center gap-0.5">
                      <Thermometer className="w-2.5 h-2.5 text-amber-500" /> Temp
                    </span>
                    <span className="text-xs font-black text-amber-600">
                      {activePayload.skinTempC !== undefined ? `${activePayload.skinTempC}°` : "—"}
                    </span>
                  </div>
                </div>
                {activeLogs.length > 0 && (
                  <div className="text-[10px] text-slate-600 space-y-0.5 pt-1">
                    {activeLogs.slice(-4).map((l, i) => (
                      <div key={i}>• {l}</div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Google Account Connection Card */}
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-3">
              {firebaseUser ? (
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    {firebaseUser.photoURL ? (
                      <img
                        src={firebaseUser.photoURL}
                        alt={firebaseUser.displayName || "User"}
                        referrerPolicy="no-referrer"
                        className="w-10 h-10 rounded-full border-2 border-emerald-500 object-cover shrink-0"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-full bg-cyan-600 text-white font-bold flex items-center justify-center shrink-0">
                        {firebaseUser.displayName?.charAt(0) || "G"}
                      </div>
                    )}
                    <div className="min-w-0">
                      <span className="text-xs font-bold text-slate-900 block truncate">
                        {firebaseUser.displayName || "Authenticated Athlete"}
                      </span>
                      <span className="text-[11px] text-slate-500 block truncate">
                        {firebaseUser.email} • Cloud Backup Active
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleGoogleHealthCloudSync}
                    disabled={isSyncingGoogle}
                    className="px-3.5 py-2 bg-cyan-600 hover:bg-cyan-700 text-white text-xs font-bold rounded-xl shadow-2xs transition-all flex items-center gap-1.5 shrink-0 cursor-pointer"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isSyncingGoogle ? "animate-spin" : ""}`} />
                    <span>{isSyncingGoogle ? "Syncing..." : "Sync Cloud"}</span>
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <Cloud className="w-5 h-5 text-sky-600 shrink-0" />
                      <div>
                        <span className="text-xs font-bold text-slate-800 block">
                          Google Account Cloud Backup
                        </span>
                        <span className="text-[11px] text-slate-500 block">
                          Sync your BMI, manual entries, and uploaded files across devices
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onGoogleSignIn && onGoogleSignIn(false)}
                      disabled={isSigningIn}
                      className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-slate-900 hover:bg-slate-800 disabled:opacity-70 text-white text-xs font-bold rounded-xl shadow-xs transition-all cursor-pointer shrink-0"
                    >
                      {isSigningIn ? (
                        <RefreshCw className="w-4 h-4 animate-spin" />
                      ) : (
                        <svg className="w-4 h-4 bg-white rounded-full p-0.5" viewBox="0 0 24 24">
                          <path
                            fill="#4285F4"
                            d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                          />
                          <path
                            fill="#34A853"
                            d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                          />
                          <path
                            fill="#FBBC05"
                            d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                          />
                          <path
                            fill="#EA4335"
                            d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                          />
                        </svg>
                      )}
                      <span>{isSigningIn ? "Opening Google..." : "Sign in with Google"}</span>
                    </button>
                  </div>

                  {authError && (
                    <div className="bg-rose-50 border border-rose-200 rounded-xl p-3 flex items-start justify-between gap-2 text-rose-900 text-[11px]">
                      <div className="space-y-0.5">
                        <p className="font-bold">
                          {authError.message}
                          {authError.code && (
                            <span className="ml-1.5 font-mono text-[10px] font-semibold text-rose-700 bg-rose-100 px-1.5 py-0.5 rounded">
                              {authError.code}
                            </span>
                          )}
                        </p>
                        {authError.actionHint && (
                          <p className="text-rose-700 leading-relaxed">{authError.actionHint}</p>
                        )}
                      </div>
                      {onClearAuthError && (
                        <button
                          type="button"
                          onClick={onClearAuthError}
                          className="text-rose-500 hover:text-rose-800 p-0.5 cursor-pointer shrink-0"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100">
            <span className="text-[11px] text-slate-400 font-medium">
              Need a template file to test upload?
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => downloadHealthDataReport(userProfile, dailyLog || null, "csv")}
                className="px-3 py-1.5 text-[11px] font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg transition-colors flex items-center gap-1 cursor-pointer"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                <span>Download Sample .CSV</span>
              </button>
              <button
                type="button"
                onClick={() => downloadHealthDataReport(userProfile, dailyLog || null, "json")}
                className="px-3 py-1.5 text-[11px] font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg transition-colors flex items-center gap-1 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download .JSON</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Live Ultrahuman & Apple Health-Style Analysis after Import / Manual Entry */}
      {(activePayload || isUploadingFile) && (
        <HealthInsightsPanel
          userProfile={userProfile}
          dailyLog={dailyLog || null}
          historyLogs={historyLogs}
          connectedWearable={activePayload}
          isAnalyzing={isUploadingFile}
        />
      )}

      {/* ==================== SECTION 2: INTERACTIVE BMI & METABOLIC CALCULATOR ==================== */}
      <div className="bg-white border border-slate-200/60 rounded-2xl p-6 shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-5">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-cyan-50 text-cyan-600 rounded-xl">
              <Calculator className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-slate-900 tracking-tight">
                  Interactive BMI &amp; Clinical Body Diagnostics Calculator
                </h2>
                <span className="text-[10px] font-bold bg-cyan-50 text-cyan-700 px-2.5 py-0.5 rounded-full uppercase tracking-wider hidden sm:inline-block">
                  WHO + ICMR Standards
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Real-time BMI, Body Fat %, BMR, TDEE, and ideal weight calculator synced with your health data
              </p>
            </div>
          </div>

          {/* Metric / Imperial Unit Toggle */}
          <div className="flex items-center gap-2 self-start sm:self-auto">
            <div className="bg-slate-100 p-1 rounded-xl flex items-center text-xs font-bold">
              <button
                type="button"
                onClick={() => setUnitSystem("metric")}
                className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                  unitSystem === "metric"
                    ? "bg-white text-slate-900 shadow-2xs"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                Metric (kg / cm)
              </button>
              <button
                type="button"
                onClick={() => setUnitSystem("imperial")}
                className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                  unitSystem === "imperial"
                    ? "bg-white text-slate-900 shadow-2xs"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                Imperial (lbs / ft)
              </button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left 5 Cols: Visual BMI Gauge, Spectrum Bar & Body Composition Readouts */}
          <div className="lg:col-span-5 bg-slate-50/70 border border-slate-200/60 rounded-2xl p-6 flex flex-col items-center space-y-5">
            <div className="relative w-44 h-44 flex items-center justify-center">
              <svg className="absolute w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                <circle
                  cx="50"
                  cy="50"
                  r="42"
                  stroke="#E2E8F0"
                  strokeWidth="8"
                  fill="transparent"
                />
                <circle
                  cx="50"
                  cy="50"
                  r="42"
                  stroke={category.hex}
                  strokeWidth="8"
                  fill="transparent"
                  strokeDasharray={`${2 * Math.PI * 42}`}
                  strokeDashoffset={`${
                    2 * Math.PI * 42 * (1 - Math.min(Math.max(liveBmi, 10) / 40, 1))
                  }`}
                  strokeLinecap="round"
                  className="transition-all duration-300"
                />
              </svg>
              <div className="text-center z-10">
                <span className="text-4xl font-black tracking-tight text-slate-900 block">
                  {liveBmi ? liveBmi.toFixed(1) : "--"}
                </span>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mt-0.5">
                  kg/m² BMI
                </span>
                <span className="text-[11px] font-bold text-cyan-700 block mt-1">
                  ~{liveBodyFat}% Body Fat
                </span>
              </div>
            </div>

            <div className="text-center space-y-1">
              <div
                className={`inline-block px-4 py-1.5 rounded-full text-xs font-black uppercase tracking-wider ${category.bg} ${category.color} ${category.border} border`}
              >
                {category.label}
              </div>
              <p className="text-[11px] font-semibold text-slate-500 block">
                {category.asianLabel}
              </p>
            </div>

            {/* Linear BMI Spectrum Scale */}
            <div className="w-full space-y-1.5 pt-2">
              <div className="flex justify-between text-[10px] font-bold text-slate-400 uppercase">
                <span>15</span>
                <span>18.5</span>
                <span>23</span>
                <span>25</span>
                <span>30</span>
                <span>35+</span>
              </div>
              <div className="relative h-3 w-full rounded-full overflow-hidden flex">
                <div className="w-[18%] bg-amber-400 h-full" title="Underweight (<18.5)" />
                <div className="w-[22%] bg-emerald-500 h-full" title="ICMR Optimal (18.5-22.9)" />
                <div className="w-[12%] bg-cyan-500 h-full" title="WHO Normal (23-24.9)" />
                <div className="w-[24%] bg-orange-400 h-full" title="Overweight (25-29.9)" />
                <div className="w-[24%] bg-rose-500 h-full" title="Obese (30+)" />
                <div
                  className="absolute top-0 bottom-0 w-1.5 bg-slate-950 border border-white rounded-full shadow-md transition-all duration-300"
                  style={{ left: `calc(${bmiMarkerPercent}% - 3px)` }}
                />
              </div>
              <div className="flex justify-between text-[9px] font-semibold text-slate-400">
                <span>Underweight</span>
                <span className="text-emerald-600 font-bold">Healthy</span>
                <span>Overweight</span>
                <span>Obese</span>
              </div>
            </div>

            {/* Clinical Metabolic Readout Grid */}
            <div className="w-full grid grid-cols-2 gap-2.5 pt-2">
              <div className="bg-white p-3 rounded-xl border border-slate-200/70">
                <span className="text-[9px] font-bold text-slate-400 uppercase block">
                  Healthy Weight Range
                </span>
                <span className="text-xs font-black text-slate-800 mt-0.5 block">
                  {unitSystem === "metric"
                    ? `${minIdealKg} – ${maxIdealKg} kg`
                    : `${Math.round(minIdealKg * 2.20462)} – ${Math.round(maxIdealKg * 2.20462)} lbs`}
                </span>
              </div>
              <div className="bg-white p-3 rounded-xl border border-slate-200/70">
                <span className="text-[9px] font-bold text-slate-400 uppercase block">
                  Lean Body Mass
                </span>
                <span className="text-xs font-black text-slate-800 mt-0.5 block">
                  {unitSystem === "metric"
                    ? `${leanMassKg} kg (${(100 - liveBodyFat).toFixed(0)}%)`
                    : `${Math.round(leanMassKg * 2.20462)} lbs`}
                </span>
              </div>
              <div className="bg-white p-3 rounded-xl border border-slate-200/70">
                <span className="text-[9px] font-bold text-slate-400 uppercase block">
                  Resting BMR
                </span>
                <span className="text-xs font-black text-cyan-700 mt-0.5 block">
                  {bmr.toLocaleString()} kcal/day
                </span>
              </div>
              <div className="bg-white p-3 rounded-xl border border-slate-200/70">
                <span className="text-[9px] font-bold text-slate-400 uppercase block">
                  Active TDEE Burn
                </span>
                <span className="text-xs font-black text-emerald-700 mt-0.5 block">
                  {tdee.toLocaleString()} kcal/day
                </span>
              </div>
            </div>
          </div>

          {/* Right 7 Cols: Interactive Sliders & Inputs */}
          <div className="lg:col-span-7 space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              {/* Weight Input & Slider */}
              <div className="bg-slate-50/70 p-4 rounded-xl border border-slate-200/70 space-y-2">
                <div className="flex justify-between items-center">
                  <label className="text-xs font-bold text-slate-600 uppercase tracking-wider">
                    Current Weight ({unitSystem === "metric" ? "kg" : "lbs"})
                  </label>
                  {unitSystem === "metric" ? (
                    <input
                      type="number"
                      step="0.5"
                      value={weightKg}
                      onChange={(e) => setWeightKg(Math.max(25, parseFloat(e.target.value) || 0))}
                      className="w-24 text-right font-black text-sm bg-white border border-slate-200 rounded-lg px-2.5 py-1 text-slate-900 focus:outline-none focus:ring-2 focus:ring-cyan-500"
                    />
                  ) : (
                    <input
                      type="number"
                      value={weightLbs}
                      onChange={(e) =>
                        handleImperialWeightChange(Math.max(55, parseInt(e.target.value) || 0))
                      }
                      className="w-24 text-right font-black text-sm bg-white border border-slate-200 rounded-lg px-2.5 py-1 text-slate-900 focus:outline-none focus:ring-2 focus:ring-cyan-500"
                    />
                  )}
                </div>
                <input
                  type="range"
                  min={35}
                  max={180}
                  step={0.5}
                  value={weightKg}
                  onChange={(e) => setWeightKg(parseFloat(e.target.value))}
                  className="w-full accent-cyan-600 cursor-pointer"
                />
                <div className="flex justify-between text-[10px] text-slate-400 font-semibold">
                  <span>35 kg (77 lbs)</span>
                  <span>180 kg (396 lbs)</span>
                </div>
              </div>

              {/* Height Input & Slider */}
              <div className="bg-slate-50/70 p-4 rounded-xl border border-slate-200/70 space-y-2">
                <div className="flex justify-between items-center">
                  <label className="text-xs font-bold text-slate-600 uppercase tracking-wider">
                    Height ({unitSystem === "metric" ? "cm" : "ft / in"})
                  </label>
                  {unitSystem === "metric" ? (
                    <input
                      type="number"
                      value={heightCm}
                      onChange={(e) => setHeightCm(Math.max(100, parseInt(e.target.value) || 0))}
                      className="w-24 text-right font-black text-sm bg-white border border-slate-200 rounded-lg px-2.5 py-1 text-slate-900 focus:outline-none focus:ring-2 focus:ring-cyan-500"
                    />
                  ) : (
                    <div className="flex items-center gap-1">
                      <input
                        type="number"
                        value={heightFeet}
                        min={3}
                        max={7}
                        onChange={(e) =>
                          handleImperialHeightChange(parseInt(e.target.value) || 5, heightInches)
                        }
                        className="w-12 text-center font-black text-xs bg-white border border-slate-200 rounded-lg py-1"
                      />
                      <span className="text-xs font-bold text-slate-500">ft</span>
                      <input
                        type="number"
                        value={heightInches}
                        min={0}
                        max={11}
                        onChange={(e) =>
                          handleImperialHeightChange(heightFeet, parseInt(e.target.value) || 0)
                        }
                        className="w-12 text-center font-black text-xs bg-white border border-slate-200 rounded-lg py-1"
                      />
                      <span className="text-xs font-bold text-slate-500">in</span>
                    </div>
                  )}
                </div>
                <input
                  type="range"
                  min={120}
                  max={220}
                  step={1}
                  value={heightCm}
                  onChange={(e) => setHeightCm(parseInt(e.target.value))}
                  className="w-full accent-cyan-600 cursor-pointer"
                />
                <div className="flex justify-between text-[10px] text-slate-400 font-semibold">
                  <span>120 cm (3&apos;11&quot;)</span>
                  <span>220 cm (7&apos;2&quot;)</span>
                </div>
              </div>

              {/* Target Weight Input & Slider */}
              <div className="bg-slate-50/70 p-4 rounded-xl border border-slate-200/70 space-y-2">
                <div className="flex justify-between items-center">
                  <label className="text-xs font-bold text-slate-600 uppercase tracking-wider">
                    Target Goal Weight ({unitSystem === "metric" ? "kg" : "lbs"})
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    value={unitSystem === "metric" ? targetWeightKg : targetWeightLbs}
                    onChange={(e) => {
                      const val = parseFloat(e.target.value) || 65;
                      setTargetWeightKg(
                        unitSystem === "metric" ? val : Number((val / 2.20462).toFixed(1))
                      );
                    }}
                    className="w-24 text-right font-black text-sm bg-white border border-slate-200 rounded-lg px-2.5 py-1 text-cyan-700 focus:outline-none focus:ring-2 focus:ring-cyan-500"
                  />
                </div>
                <input
                  type="range"
                  min={35}
                  max={160}
                  step={0.5}
                  value={targetWeightKg}
                  onChange={(e) => setTargetWeightKg(parseFloat(e.target.value))}
                  className="w-full accent-cyan-600 cursor-pointer"
                />
                <div className="flex justify-between text-[10px] text-slate-400 font-semibold">
                  <span>
                    Goal Difference:{" "}
                    {weightKg === targetWeightKg
                      ? "Maintenance"
                      : `${
                          (targetWeightKg - weightKg > 0 ? "+" : "") +
                          (targetWeightKg - weightKg).toFixed(1)
                        } kg`}
                  </span>
                  <span>Target BMI: {calcBMI(targetWeightKg, heightCm)}</span>
                </div>
              </div>

              {/* Age Input & Slider */}
              <div className="bg-slate-50/70 p-4 rounded-xl border border-slate-200/70 space-y-2">
                <div className="flex justify-between items-center">
                  <label className="text-xs font-bold text-slate-600 uppercase tracking-wider">
                    Age (Years)
                  </label>
                  <input
                    type="number"
                    min={10}
                    max={100}
                    value={age}
                    onChange={(e) => setAge(Math.max(10, parseInt(e.target.value) || 25))}
                    className="w-20 text-right font-black text-sm bg-white border border-slate-200 rounded-lg px-2.5 py-1 text-slate-900 focus:outline-none focus:ring-2 focus:ring-cyan-500"
                  />
                </div>
                <input
                  type="range"
                  min={14}
                  max={90}
                  value={age}
                  onChange={(e) => setAge(parseInt(e.target.value))}
                  className="w-full accent-cyan-600 cursor-pointer"
                />
                <div className="flex justify-between text-[10px] text-slate-400 font-semibold">
                  <span>14 yrs</span>
                  <span>Max HR: {220 - age} BPM</span>
                  <span>90 yrs</span>
                </div>
              </div>
            </div>

            {/* Gender & Activity Level Row */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                  Biological Sex (for BMR &amp; Body Fat %)
                </label>
                <div className="flex gap-2">
                  {["male", "female", "other"].map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => setGender(g)}
                      className={`flex-1 py-2.5 text-xs font-bold rounded-xl border capitalize transition-all cursor-pointer ${
                        gender === g
                          ? "bg-cyan-600 border-cyan-600 text-white shadow-2xs"
                          : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100"
                      }`}
                    >
                      {g}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                  Daily Activity Multiplier
                </label>
                <select
                  value={activity}
                  onChange={(e) => setActivity(e.target.value as UserProfile["activityLevel"])}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-cyan-500"
                >
                  <option value="sedentary">Sedentary (Desk job / Little exercise • 1.2x)</option>
                  <option value="light">Lightly Active (1–3 workouts/week • 1.375x)</option>
                  <option value="moderate">Moderately Active (3–5 workouts/week • 1.55x)</option>
                  <option value="active">Active Athlete (6–7 workouts/week • 1.725x)</option>
                  <option value="very_active">Very Active (Intense daily training • 1.9x)</option>
                </select>
              </div>
            </div>

            {/* Calibrated Daily Prescriptions Summary */}
            <div className="grid grid-cols-3 gap-3 bg-cyan-50/60 border border-cyan-100 rounded-2xl p-4">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-cyan-600 text-white rounded-xl shrink-0">
                  <Flame className="w-4 h-4" />
                </div>
                <div>
                  <span className="text-[10px] font-bold text-cyan-900 uppercase block">
                    Calorie Goal
                  </span>
                  <span className="text-sm font-black text-slate-900">
                    {recommendedCalories} kcal
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-cyan-600 text-white rounded-xl shrink-0">
                  <Footprints className="w-4 h-4" />
                </div>
                <div>
                  <span className="text-[10px] font-bold text-cyan-900 uppercase block">
                    Step Target
                  </span>
                  <span className="text-sm font-black text-slate-900">
                    {recommendedSteps.toLocaleString()}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-cyan-600 text-white rounded-xl shrink-0">
                  <Droplet className="w-4 h-4" />
                </div>
                <div>
                  <span className="text-[10px] font-bold text-cyan-900 uppercase block">
                    Water Target
                  </span>
                  <span className="text-sm font-black text-slate-900">
                    {recommendedWater} ml
                  </span>
                </div>
              </div>
            </div>

            {saveSuccessMsg && (
              <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs font-bold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{saveSuccessMsg}</span>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex flex-wrap items-center gap-2">
                {onOpenExportPdf && (
                  <button
                    type="button"
                    onClick={onOpenExportPdf}
                    className="px-4 py-2.5 text-xs font-bold bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 rounded-xl transition-all flex items-center gap-1.5 cursor-pointer"
                  >
                    <FileText className="w-4 h-4" />
                    <span>Export Health Report (.PDF)</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => downloadHealthDataReport(userProfile, dailyLog || null, "json")}
                  className="px-4 py-2.5 text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl transition-all flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>Download (.JSON)</span>
                </button>
              </div>

              <button
                type="button"
                onClick={handleSaveCalculatorToProfile}
                className="px-6 py-2.5 text-xs font-bold bg-cyan-600 hover:bg-cyan-700 text-white rounded-xl shadow-sm transition-all flex items-center gap-2 cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>Apply BMI &amp; Sync Targets to Profile</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
