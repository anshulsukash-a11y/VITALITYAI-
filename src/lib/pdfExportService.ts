import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import {
  UserProfile,
  DailyLog,
  WalkEntry,
  FoodAnalysis,
  ExercisePlan,
  WearableHealthPayload,
} from "../types";
import { calculateClinicalBodyFat } from "./wearableService";

export interface PdfExportSections {
  includeProfile: boolean;
  includeDailyLogs: boolean;
  includeWalks: boolean;
  includeNutrition: boolean;
  includeWorkout: boolean;
}

export interface HealthPdfExportOptions {
  userProfile: UserProfile;
  dailyLog: DailyLog | null;
  historyLogs: DailyLog[];
  walkEntries: WalkEntry[];
  foodHistory: FoodAnalysis[];
  activePlan: ExercisePlan | null;
  connectedWearable: WearableHealthPayload | null;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  periodLabel: string;
  sections: PdfExportSections;
}

export function extractDateKey(isoOrDate: string): string {
  if (!isoOrDate) return "";
  return isoOrDate.split("T")[0];
}

export function mergeAndSortDailyLogs(
  historyLogs: DailyLog[],
  dailyLog: DailyLog | null
): DailyLog[] {
  const map = new Map<string, DailyLog>();
  for (const log of historyLogs) {
    if (log?.date) {
      map.set(log.date, log);
    }
  }
  if (dailyLog?.date) {
    map.set(dailyLog.date, dailyLog);
  }
  return Array.from(map.values()).sort((a, b) => a.date.localeCompare(b.date));
}

export function filterHealthRecordsByDateRange(
  params: {
    dailyLog: DailyLog | null;
    historyLogs: DailyLog[];
    walkEntries: WalkEntry[];
    foodHistory: FoodAnalysis[];
  },
  startDate: string,
  endDate: string
) {
  const allLogs = mergeAndSortDailyLogs(params.historyLogs, params.dailyLog);
  const inRange = (dateStr: string) => {
    const key = extractDateKey(dateStr);
    if (!key) return false;
    if (startDate && key < startDate) return false;
    if (endDate && key > endDate) return false;
    return true;
  };

  return {
    dailyLogs: allLogs.filter((l) => inRange(l.date)),
    walks: params.walkEntries
      .filter((w) => inRange(w.timestamp))
      .sort((a, b) => a.timestamp.localeCompare(b.timestamp)),
    foods: params.foodHistory
      .filter((f) => inRange(f.timestamp))
      .sort((a, b) => a.timestamp.localeCompare(b.timestamp)),
  };
}

function getBmiLabel(bmi: number): string {
  if (bmi < 18.5) return "Underweight";
  if (bmi < 23) return "Optimal Healthy (ICMR)";
  if (bmi < 25) return "Healthy (WHO) / Action Zone (ICMR)";
  if (bmi < 30) return "Overweight";
  return "Obese Class";
}

function formatShortDateTime(iso: string): string {
  try {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return iso.slice(0, 16);
    return d.toLocaleString(undefined, {
      year: "numeric",
      month: "short",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso.slice(0, 16);
  }
}

export function exportHealthReportPDF(options: HealthPdfExportOptions): {
  fileName: string;
  totalRows: number;
} {
  const {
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
  } = options;

  const filtered = filterHealthRecordsByDateRange(
    { dailyLog, historyLogs, walkEntries, foodHistory },
    startDate,
    endDate
  );

  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 14;
  const contentWidth = pageWidth - margin * 2;
  let cursorY = 0;

  // Brand Header Banner
  doc.setFillColor(15, 23, 42); // slate-900
  doc.rect(0, 0, pageWidth, 34, "F");
  doc.setFillColor(8, 145, 178); // cyan-600 accent strip
  doc.rect(0, 34, pageWidth, 2, "F");

  // Brand mark
  doc.setFillColor(8, 145, 178);
  doc.roundedRect(margin, 9, 10, 10, 2.2, 2.2, "F");
  doc.setDrawColor(255, 255, 255);
  doc.setLineWidth(1);
  doc.circle(margin + 5, 14, 2.6);

  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(17);
  doc.text("VitalityAI Health Report", margin + 14, 15.5);

  doc.setTextColor(186, 230, 253); // sky-200
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.text(
    `Personal Health & Fitness Summary  •  ${periodLabel} (${startDate} to ${endDate})`,
    margin + 14,
    22
  );

  doc.setTextColor(203, 213, 225);
  doc.setFontSize(8);
  doc.text(
    `Profile: ${userProfile.name || "Athlete"}  •  Generated: ${new Date().toLocaleString()}`,
    margin + 14,
    28
  );

  cursorY = 44;

  const ensureSpace = (needed: number) => {
    if (cursorY + needed > pageHeight - 18) {
      doc.addPage();
      cursorY = 18;
    }
  };

  const drawSectionHeading = (title: string) => {
    ensureSpace(14);
    doc.setFillColor(8, 145, 178);
    doc.rect(margin, cursorY - 3.5, 2.5, 5.5, "F");
    doc.setTextColor(15, 23, 42);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.text(title, margin + 5, cursorY + 0.5);
    cursorY += 5;
  };

  const getLastTableY = (): number => {
    const anyDoc = doc as unknown as { lastAutoTable?: { finalY?: number } };
    return anyDoc.lastAutoTable?.finalY ?? cursorY;
  };

  // Section 1: Profile & Clinical Body Diagnostics
  if (sections.includeProfile) {
    drawSectionHeading("Profile, Body Diagnostics & Vitals");

    const bmi = Number(
      (userProfile.weight / Math.pow(userProfile.height / 100, 2)).toFixed(1)
    );
    const bodyFat =
      userProfile.bodyFatPct ??
      calculateClinicalBodyFat(bmi, userProfile.age, userProfile.gender);
    const hr =
      dailyLog?.heartRate ?? connectedWearable?.heartRate ?? userProfile.heartRate;
    const spo2 =
      dailyLog?.spo2 ?? connectedWearable?.spo2 ?? userProfile.spo2;
    const temp = connectedWearable?.skinTempC;
    const source =
      userProfile.connectedDeviceName || connectedWearable?.sourceName || "VitalityAI Profile";

    autoTable(doc, {
      startY: cursorY,
      margin: { left: margin, right: margin },
      theme: "grid",
      styles: {
        fontSize: 8.5,
        cellPadding: 3,
        textColor: [30, 41, 59],
        lineColor: [226, 232, 240],
      },
      headStyles: {
        fillColor: [241, 245, 249],
        textColor: [15, 23, 42],
        fontStyle: "bold",
      },
      columnStyles: {
        0: { fontStyle: "bold", cellWidth: 38, fillColor: [248, 250, 252] },
        1: { cellWidth: 53 },
        2: { fontStyle: "bold", cellWidth: 38, fillColor: [248, 250, 252] },
        3: { cellWidth: 53 },
      },
      body: [
        [
          "Name",
          userProfile.name || "Athlete",
          "Age / Sex",
          `${userProfile.age} yrs / ${userProfile.gender}`,
        ],
        [
          "Height / Weight",
          `${userProfile.height} cm / ${userProfile.weight} kg`,
          "Target Weight",
          `${userProfile.targetWeight} kg`,
        ],
        [
          "BMI Score",
          `${bmi} (${getBmiLabel(bmi)})`,
          "Est. Body Fat",
          `${bodyFat}%`,
        ],
        [
          "Heart Rate",
          hr !== undefined ? `${hr} BPM` : "Not recorded",
          "Blood Oxygen (SpO2)",
          spo2 !== undefined ? `${spo2}%` : "Not recorded",
        ],
        [
          "Skin / Body Temp",
          temp !== undefined ? `${temp}°C` : "Not recorded",
          "Activity Level",
          userProfile.activityLevel.replace(/_/g, " "),
        ],
        [
          "Daily Targets",
          `${userProfile.stepGoal.toLocaleString()} steps  •  ${userProfile.waterGoal} ml`,
          "Calorie Target",
          `${userProfile.calorieGoal.toLocaleString()} kcal / day`,
        ],
        [
          "Last Health Source",
          source,
          "Last Synced",
          userProfile.lastHealthSync
            ? formatShortDateTime(userProfile.lastHealthSync)
            : "Current session",
        ],
      ],
    });

    cursorY = getLastTableY() + 9;
  }

  // Section 2: Period Summary KPIs & Daily Activity Logs
  if (sections.includeDailyLogs) {
    drawSectionHeading(`Period Summary & Daily Activity Logs (${filtered.dailyLogs.length} days)`);

    const count = filtered.dailyLogs.length;
    const totalSteps = filtered.dailyLogs.reduce((s, l) => s + (l.steps || 0), 0);
    const totalWater = filtered.dailyLogs.reduce((s, l) => s + (l.waterIntake || 0), 0);
    const totalBurned = filtered.dailyLogs.reduce((s, l) => s + (l.caloriesBurned || 0), 0);
    const totalConsumed = filtered.dailyLogs.reduce((s, l) => s + (l.caloriesConsumed || 0), 0);
    const avgSteps = count > 0 ? Math.round(totalSteps / count) : 0;
    const avgMinutes =
      count > 0
        ? Math.round(
            filtered.dailyLogs.reduce((s, l) => s + (l.activeMinutes || 0), 0) / count
          )
        : 0;

    // Compact KPI strip
    ensureSpace(20);
    const kpis = [
      { label: "TOTAL STEPS", value: totalSteps.toLocaleString() },
      { label: "AVG STEPS / DAY", value: avgSteps.toLocaleString() },
      { label: "TOTAL WATER", value: `${(totalWater / 1000).toFixed(2)} L` },
      { label: "CALORIES BURNED", value: `${totalBurned.toLocaleString()} kcal` },
      { label: "CALORIES LOGGED", value: `${totalConsumed.toLocaleString()} kcal` },
      { label: "AVG ACTIVE MIN", value: `${avgMinutes} min` },
    ];
    const gap = 2.5;
    const boxW = (contentWidth - gap * (kpis.length - 1)) / kpis.length;
    kpis.forEach((k, i) => {
      const x = margin + i * (boxW + gap);
      doc.setFillColor(240, 249, 255); // sky-50
      doc.setDrawColor(186, 230, 253);
      doc.roundedRect(x, cursorY, boxW, 14, 1.8, 1.8, "FD");
      doc.setTextColor(8, 145, 178);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(6.2);
      doc.text(k.label, x + boxW / 2, cursorY + 4.8, { align: "center" });
      doc.setTextColor(15, 23, 42);
      doc.setFontSize(9);
      doc.text(k.value, x + boxW / 2, cursorY + 10.6, { align: "center" });
    });
    cursorY += 18;

    if (count > 0) {
      autoTable(doc, {
        startY: cursorY,
        margin: { left: margin, right: margin },
        theme: "striped",
        headStyles: {
          fillColor: [15, 23, 42],
          textColor: [255, 255, 255],
          fontSize: 8,
          fontStyle: "bold",
        },
        styles: {
          fontSize: 8,
          cellPadding: 2.5,
          textColor: [30, 41, 59],
        },
        head: [
          [
            "Date",
            "Steps",
            "Water (ml)",
            "Burned (kcal)",
            "Consumed (kcal)",
            "Active Min",
            "Speed (km/h)",
            "HR / SpO2",
          ],
        ],
        body: filtered.dailyLogs.map((log) => [
          log.date,
          (log.steps || 0).toLocaleString(),
          (log.waterIntake || 0).toLocaleString(),
          (log.caloriesBurned || 0).toLocaleString(),
          (log.caloriesConsumed || 0).toLocaleString(),
          String(log.activeMinutes || 0),
          (log.avgWalkingSpeed || 0).toFixed(1),
          `${log.heartRate ? `${log.heartRate} bpm` : "—"} / ${
            log.spo2 ? `${log.spo2}%` : "—"
          }`,
        ]),
      });
      cursorY = getLastTableY() + 9;
    } else {
      ensureSpace(10);
      doc.setTextColor(100, 116, 139);
      doc.setFont("helvetica", "italic");
      doc.setFontSize(9);
      doc.text("No daily activity logs recorded during this date range.", margin, cursorY + 4);
      cursorY += 11;
    }
  }

  // Section 3: Walk & Cardio Sessions
  if (sections.includeWalks) {
    drawSectionHeading(`Walk & Cardio Sessions (${filtered.walks.length} entries)`);
    if (filtered.walks.length > 0) {
      autoTable(doc, {
        startY: cursorY,
        margin: { left: margin, right: margin },
        theme: "striped",
        headStyles: {
          fillColor: [8, 145, 178],
          textColor: [255, 255, 255],
          fontSize: 8,
          fontStyle: "bold",
        },
        styles: {
          fontSize: 8,
          cellPadding: 2.5,
          textColor: [30, 41, 59],
        },
        head: [["Date & Time", "Steps", "Duration (min)", "Distance (km)", "Avg Speed", "Calories"]],
        body: filtered.walks.map((w) => [
          formatShortDateTime(w.timestamp),
          w.steps.toLocaleString(),
          Math.round(w.durationSeconds / 60).toString(),
          w.distanceKm.toFixed(2),
          `${w.averageSpeed.toFixed(1)} km/h`,
          `${w.calories} kcal`,
        ]),
      });
      cursorY = getLastTableY() + 9;
    } else {
      ensureSpace(10);
      doc.setTextColor(100, 116, 139);
      doc.setFont("helvetica", "italic");
      doc.setFontSize(9);
      doc.text("No walk sessions recorded during this date range.", margin, cursorY + 4);
      cursorY += 11;
    }
  }

  // Section 4: Nutrition & Food Analysis History
  if (sections.includeNutrition) {
    drawSectionHeading(`Nutrition & Food Calorie Log (${filtered.foods.length} meals)`);
    if (filtered.foods.length > 0) {
      autoTable(doc, {
        startY: cursorY,
        margin: { left: margin, right: margin },
        theme: "striped",
        headStyles: {
          fillColor: [16, 185, 129],
          textColor: [255, 255, 255],
          fontSize: 8,
          fontStyle: "bold",
        },
        styles: {
          fontSize: 8,
          cellPadding: 2.5,
          textColor: [30, 41, 59],
        },
        head: [["Date & Time", "Meal", "Calories", "Protein", "Carbs", "Fat", "Rating"]],
        body: filtered.foods.map((f) => [
          formatShortDateTime(f.timestamp),
          f.foodName,
          `${f.calories} kcal`,
          `${f.protein} g`,
          `${f.carbs} g`,
          `${f.fat} g`,
          f.isHealthy ? "Healthy" : "Moderate / Limit",
        ]),
      });
      cursorY = getLastTableY() + 9;
    } else {
      ensureSpace(10);
      doc.setTextColor(100, 116, 139);
      doc.setFont("helvetica", "italic");
      doc.setFontSize(9);
      doc.text("No meal analyses recorded during this date range.", margin, cursorY + 4);
      cursorY += 11;
    }
  }

  // Section 5: Active Workout Circuit
  if (sections.includeWorkout && activePlan) {
    drawSectionHeading(`Active Workout Plan: ${activePlan.title}`);
    doc.setTextColor(71, 85, 105);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.text(
      `Difficulty: ${activePlan.difficulty}  •  Duration: ${activePlan.durationWeeks} weeks`,
      margin,
      cursorY + 2
    );
    cursorY += 6;

    autoTable(doc, {
      startY: cursorY,
      margin: { left: margin, right: margin },
      theme: "grid",
      headStyles: {
        fillColor: [51, 65, 85],
        textColor: [255, 255, 255],
        fontSize: 8,
      },
      styles: {
        fontSize: 8,
        cellPadding: 2.5,
        textColor: [30, 41, 59],
      },
      head: [["Exercise", "Category", "Sets", "Reps / Duration", "Completed Days"]],
      body: activePlan.exercises.map((ex) => [
        ex.name,
        ex.category,
        String(ex.sets),
        ex.durationSeconds ? `${ex.durationSeconds}s` : `${ex.reps} reps`,
        String(Object.keys(ex.completedDays || {}).length),
      ]),
    });
    cursorY = getLastTableY() + 9;
  }

  // Consistent Footer on Every Page
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setDrawColor(226, 232, 240);
    doc.line(margin, pageHeight - 12, pageWidth - margin, pageHeight - 12);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text(
      "VitalityAI Health Report  •  Informational wellness summary (not a medical diagnosis).",
      margin,
      pageHeight - 7.5
    );
    doc.text(`Page ${i} of ${totalPages}`, pageWidth - margin, pageHeight - 7.5, {
      align: "right",
    });
  }

  const safeStart = startDate || "start";
  const safeEnd = endDate || new Date().toISOString().split("T")[0];
  const fileName = `vitality_health_report_${safeStart}_to_${safeEnd}.pdf`;
  doc.save(fileName);

  return {
    fileName,
    totalRows:
      (sections.includeDailyLogs ? filtered.dailyLogs.length : 0) +
      (sections.includeWalks ? filtered.walks.length : 0) +
      (sections.includeNutrition ? filtered.foods.length : 0),
  };
}
