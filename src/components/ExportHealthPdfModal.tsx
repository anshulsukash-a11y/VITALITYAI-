import React, { useMemo, useState } from "react";
import {
  UserProfile,
  DailyLog,
  WalkEntry,
  FoodAnalysis,
  ExercisePlan,
  WearableHealthPayload,
} from "../types";
import {
  exportHealthReportPDF,
  filterHealthRecordsByDateRange,
  mergeAndSortDailyLogs,
  PdfExportSections,
} from "../lib/pdfExportService";
import { downloadHealthDataReport } from "../lib/wearableService";
import {
  FileText,
  Download,
  Calendar,
  X,
  CheckCircle2,
  FileSpreadsheet,
  FileJson,
  AlertCircle,
} from "lucide-react";

type PeriodPreset = "today" | "7d" | "30d" | "90d" | "all" | "custom";

interface ExportHealthPdfModalProps {
  isOpen: boolean;
  onClose: () => void;
  userProfile: UserProfile;
  dailyLog: DailyLog | null;
  historyLogs: DailyLog[];
  walkEntries: WalkEntry[];
  foodHistory: FoodAnalysis[];
  activePlan: ExercisePlan | null;
  connectedWearable: WearableHealthPayload | null;
}

function formatIsoOffset(daysAgo: number): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return d.toISOString().split("T")[0];
}

const PRESETS: Array<{ id: PeriodPreset; label: string }> = [
  { id: "today", label: "Today" },
  { id: "7d", label: "Last 7 Days" },
  { id: "30d", label: "Last 30 Days" },
  { id: "90d", label: "Last 90 Days" },
  { id: "all", label: "All Time" },
  { id: "custom", label: "Custom" },
];

export const ExportHealthPdfModal: React.FC<ExportHealthPdfModalProps> = ({
  isOpen,
  onClose,
  userProfile,
  dailyLog,
  historyLogs,
  walkEntries,
  foodHistory,
  activePlan,
  connectedWearable,
}) => {
  const todayStr = new Date().toISOString().split("T")[0];

  const earliestDate = useMemo(() => {
    const allLogs = mergeAndSortDailyLogs(historyLogs, dailyLog);
    const dates: string[] = [
      ...allLogs.map((l) => l.date),
      ...walkEntries.map((w) => w.timestamp.split("T")[0]),
      ...foodHistory.map((f) => f.timestamp.split("T")[0]),
    ].filter(Boolean);
    if (dates.length === 0) return todayStr;
    return dates.sort()[0];
  }, [historyLogs, dailyLog, walkEntries, foodHistory, todayStr]);

  const [preset, setPreset] = useState<PeriodPreset>("all");
  const [customStart, setCustomStart] = useState<string>(earliestDate);
  const [customEnd, setCustomEnd] = useState<string>(todayStr);
  const [sections, setSections] = useState<PdfExportSections>({
    includeProfile: true,
    includeDailyLogs: true,
    includeWalks: true,
    includeNutrition: true,
    includeWorkout: true,
  });
  const [exportStatus, setExportStatus] = useState<string | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);

  const { startDate, endDate, periodLabel } = useMemo(() => {
    switch (preset) {
      case "today":
        return { startDate: todayStr, endDate: todayStr, periodLabel: "Today" };
      case "7d":
        return {
          startDate: formatIsoOffset(6),
          endDate: todayStr,
          periodLabel: "Last 7 Days",
        };
      case "30d":
        return {
          startDate: formatIsoOffset(29),
          endDate: todayStr,
          periodLabel: "Last 30 Days",
        };
      case "90d":
        return {
          startDate: formatIsoOffset(89),
          endDate: todayStr,
          periodLabel: "Last 90 Days",
        };
      case "custom":
        return {
          startDate: customStart || earliestDate,
          endDate: customEnd || todayStr,
          periodLabel: "Custom Period",
        };
      case "all":
      default:
        return {
          startDate: earliestDate,
          endDate: todayStr,
          periodLabel: "All Time",
        };
    }
  }, [preset, todayStr, customStart, customEnd, earliestDate]);

  const previewCounts = useMemo(() => {
    const res = filterHealthRecordsByDateRange(
      { dailyLog, historyLogs, walkEntries, foodHistory },
      startDate,
      endDate
    );
    return {
      daily: res.dailyLogs.length,
      walks: res.walks.length,
      foods: res.foods.length,
    };
  }, [dailyLog, historyLogs, walkEntries, foodHistory, startDate, endDate]);

  if (!isOpen) return null;

  const toggleSection = (key: keyof PdfExportSections) => {
    setExportError(null);
    setSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleDownloadPdf = () => {
    setExportError(null);
    setExportStatus(null);

    if (
      !sections.includeProfile &&
      !sections.includeDailyLogs &&
      !sections.includeWalks &&
      !sections.includeNutrition &&
      !sections.includeWorkout
    ) {
      setExportError("Select at least one health data section to include in the PDF.");
      return;
    }

    if (startDate > endDate) {
      setExportError("The start date must be on or before the end date.");
      return;
    }

    try {
      const { fileName } = exportHealthReportPDF({
        userProfile,
        dailyLog,
        historyLogs,
        walkEntries,
        foodHistory,
        activePlan,
        connectedWearable,
        startDate,
        endDate,
        periodLabel,
        sections,
      });
      setExportStatus(`Downloaded "${fileName}" successfully.`);
    } catch (err: any) {
      setExportError(err?.message || "Could not generate the PDF report.");
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
      <div className="w-full max-w-lg rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="bg-slate-900 text-white px-6 py-4 flex items-start justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-rose-500/20 border border-rose-400/30 flex items-center justify-center text-rose-300 shrink-0">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold">Export Health Data as PDF</h3>
              <p className="text-xs text-slate-300 mt-0.5">
                Choose a time period and the health records to include
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close export modal"
            className="p-1 text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5 overflow-y-auto text-slate-800">
          {/* Date Period Selection */}
          <div className="space-y-2.5">
            <label className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
              <Calendar className="w-3.5 h-3.5 text-cyan-600" />
              <span>Time Period</span>
            </label>
            <div className="grid grid-cols-3 gap-2">
              {PRESETS.map((p) => {
                const active = preset === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setExportError(null);
                      setExportStatus(null);
                      setPreset(p.id);
                    }}
                    className={`px-3 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                      active
                        ? "bg-cyan-600 border-cyan-600 text-white shadow-xs"
                        : "bg-slate-50 border-slate-200 text-slate-700 hover:border-cyan-400"
                    }`}
                  >
                    {p.label}
                  </button>
                );
              })}
            </div>

            {preset === "custom" && (
              <div className="grid grid-cols-2 gap-3 pt-1">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
                    From
                  </label>
                  <input
                    type="date"
                    value={customStart}
                    max={todayStr}
                    onChange={(e) => setCustomStart(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-cyan-500"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
                    To
                  </label>
                  <input
                    type="date"
                    value={customEnd}
                    max={todayStr}
                    onChange={(e) => setCustomEnd(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-cyan-500"
                  />
                </div>
              </div>
            )}

            <p className="text-[11px] text-slate-500">
              Range: <span className="font-semibold text-slate-800">{startDate}</span> to{" "}
              <span className="font-semibold text-slate-800">{endDate}</span> —{" "}
              <span className="font-semibold text-cyan-700">
                {previewCounts.daily} daily logs
              </span>
              ,{" "}
              <span className="font-semibold text-cyan-700">
                {previewCounts.walks} walks
              </span>
              ,{" "}
              <span className="font-semibold text-cyan-700">
                {previewCounts.foods} meals
              </span>
            </p>
          </div>

          {/* Section Checkboxes */}
          <div className="space-y-2">
            <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Health Data Sections
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {[
                {
                  key: "includeProfile" as const,
                  label: "Profile, BMI & Vitals",
                  desc: "Weight, BMI, HR, SpO2, Temp",
                },
                {
                  key: "includeDailyLogs" as const,
                  label: "Daily Activity Summary",
                  desc: `${previewCounts.daily} day${previewCounts.daily === 1 ? "" : "s"} & period KPIs`,
                },
                {
                  key: "includeWalks" as const,
                  label: "Walk & Cardio Sessions",
                  desc: `${previewCounts.walks} recorded session${previewCounts.walks === 1 ? "" : "s"}`,
                },
                {
                  key: "includeNutrition" as const,
                  label: "Nutrition & Calorie Logs",
                  desc: `${previewCounts.foods} meal analysis record${previewCounts.foods === 1 ? "" : "s"}`,
                },
                {
                  key: "includeWorkout" as const,
                  label: "Active Workout Circuit",
                  desc: activePlan ? activePlan.title : "No active plan",
                },
              ].map((item) => (
                <label
                  key={item.key}
                  className={`flex items-start gap-2.5 p-3 rounded-xl border cursor-pointer transition-all ${
                    sections[item.key]
                      ? "bg-sky-50/70 border-cyan-300"
                      : "bg-slate-50 border-slate-200 hover:border-slate-300"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={sections[item.key]}
                    onChange={() => toggleSection(item.key)}
                    className="mt-0.5 accent-cyan-600 w-4 h-4 rounded"
                  />
                  <div className="min-w-0">
                    <span className="text-xs font-bold text-slate-900 block">
                      {item.label}
                    </span>
                    <span className="text-[10px] text-slate-500 block truncate">
                      {item.desc}
                    </span>
                  </div>
                </label>
              ))}
            </div>
          </div>

          {exportError && (
            <div className="bg-rose-50 border border-rose-200 rounded-xl p-3 text-xs text-rose-800 flex items-center gap-2 font-semibold">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{exportError}</span>
            </div>
          )}

          {exportStatus && (
            <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 text-xs text-emerald-800 flex items-center gap-2 font-semibold">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{exportStatus}</span>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => downloadHealthDataReport(userProfile, dailyLog, "csv")}
              className="px-3 py-2 bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 text-xs font-bold rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
              <span>CSV</span>
            </button>
            <button
              type="button"
              onClick={() => downloadHealthDataReport(userProfile, dailyLog, "json")}
              className="px-3 py-2 bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 text-xs font-bold rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <FileJson className="w-3.5 h-3.5 text-indigo-600" />
              <span>JSON</span>
            </button>
          </div>

          <button
            type="button"
            onClick={handleDownloadPdf}
            className="px-5 py-2.5 bg-cyan-600 hover:bg-cyan-700 text-white text-xs font-bold rounded-xl shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Download PDF Report</span>
          </button>
        </div>
      </div>
    </div>
  );
};
