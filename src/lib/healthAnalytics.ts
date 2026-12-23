import { DailyLog, LabBiomarker, UserProfile, WearableHealthPayload } from "../types";
import { mergeAndSortDailyLogs } from "./pdfExportService";

export type AnalyticsWindow = "7d" | "14d" | "30d" | "all";

export interface SparkPoint {
  date: string;
  label: string;
  value: number;
}

export interface VitalStat {
  id: string;
  label: string;
  unit: string;
  latest: number;
  avg: number;
  min: number;
  max: number;
  deltaPct: number | null; // Recent half vs earlier half
  trendDirection: "up" | "down" | "flat";
  higherIsBetter: boolean;
  status: "optimal" | "good" | "attention" | "neutral";
  statusLabel: string;
  points: SparkPoint[];
  accentColor: string;
}

export interface HealthInsightItem {
  id: string;
  category: "movement" | "recovery" | "heart" | "hydration" | "body";
  tone: "positive" | "info" | "attention";
  title: string;
  detail: string;
}

export interface HealthAnalyticsResult {
  daysAnalyzed: number;
  dateRangeLabel: string;
  movementScore: number;
  recoveryScore: number;
  hydrationScore: number;
  stepGoalDays: number;
  waterGoalDays: number;
  vitals: VitalStat[];
  insights: HealthInsightItem[];
  sourceLabel: string | null;
  summaryNote: string | null;
  extractedHighlights: string[];
  labMarkers: LabBiomarker[];
}

function clamp(n: number, min = 0, max = 100): number {
  return Math.max(min, Math.min(max, n));
}

function shortDate(dateStr: string): string {
  const parts = dateStr.split("-");
  if (parts.length === 3) {
    return `${parts[1]}/${parts[2]}`;
  }
  return dateStr;
}

function computeStats(
  values: Array<{ date: string; value: number }>
): { latest: number; avg: number; min: number; max: number; deltaPct: number | null } {
  const nums = values.map((v) => v.value);
  const latest = nums[nums.length - 1];
  const sum = nums.reduce((a, b) => a + b, 0);
  const avg = sum / nums.length;
  const min = Math.min(...nums);
  const max = Math.max(...nums);

  let deltaPct: number | null = null;
  if (nums.length >= 2) {
    const mid = Math.floor(nums.length / 2);
    const early = nums.slice(0, mid);
    const late = nums.slice(mid);
    const earlyAvg = early.reduce((a, b) => a + b, 0) / early.length;
    const lateAvg = late.reduce((a, b) => a + b, 0) / late.length;
    if (earlyAvg > 0) {
      deltaPct = Number((((lateAvg - earlyAvg) / earlyAvg) * 100).toFixed(1));
    }
  }

  return {
    latest: Number(latest.toFixed(1)),
    avg: Number(avg.toFixed(1)),
    min: Number(min.toFixed(1)),
    max: Number(max.toFixed(1)),
    deltaPct,
  };
}

function toTrendDirection(deltaPct: number | null): "up" | "down" | "flat" {
  if (deltaPct === null || Math.abs(deltaPct) < 1) return "flat";
  return deltaPct > 0 ? "up" : "down";
}

export function analyzeHealthData(params: {
  historyLogs: DailyLog[];
  dailyLog: DailyLog | null;
  userProfile: UserProfile;
  connectedWearable?: WearableHealthPayload | null;
  window: AnalyticsWindow;
}): HealthAnalyticsResult {
  const { historyLogs, dailyLog, userProfile, connectedWearable, window } = params;

  // Merge connectedWearable.records directly as a live guarantee so imported data always reflects immediately
  const combinedLogs = mergeAndSortDailyLogs(historyLogs, dailyLog);
  const byDate = new Map<string, DailyLog>();
  for (const log of combinedLogs) {
    if (log?.date) byDate.set(log.date, log);
  }
  if (connectedWearable?.records && connectedWearable.records.length > 0) {
    for (const rec of connectedWearable.records) {
      if (!rec?.date) continue;
      const prev = byDate.get(rec.date);
      byDate.set(rec.date, {
        logId: prev?.logId ?? rec.date,
        userId: prev?.userId ?? userProfile.userId,
        date: rec.date,
        steps: rec.steps ?? prev?.steps ?? 0,
        waterIntake: rec.waterIntake ?? prev?.waterIntake ?? 0,
        caloriesBurned: rec.caloriesBurned ?? prev?.caloriesBurned ?? 0,
        caloriesConsumed: prev?.caloriesConsumed ?? 0,
        activeMinutes: rec.activeMinutes ?? prev?.activeMinutes ?? 0,
        avgWalkingSpeed: rec.avgWalkingSpeed ?? prev?.avgWalkingSpeed ?? 0,
        heartRate: rec.heartRate ?? prev?.heartRate,
        spo2: rec.spo2 ?? prev?.spo2,
        skinTempC: rec.skinTempC ?? prev?.skinTempC,
        hrv: rec.hrv ?? prev?.hrv,
        sleepHours: rec.sleepHours ?? prev?.sleepHours,
        recoveryScore: rec.recoveryScore ?? prev?.recoveryScore,
        vo2Max: rec.vo2Max ?? prev?.vo2Max,
        weight: rec.weight ?? prev?.weight,
        syncSource: prev?.syncSource ?? connectedWearable.sourceName,
        lastUpdated: prev?.lastUpdated ?? connectedWearable.timestamp,
      });
    }
  }
  const allLogs = Array.from(byDate.values()).sort((a, b) => a.date.localeCompare(b.date));

  let logs = allLogs;
  if (window !== "all") {
    const days = window === "7d" ? 7 : window === "14d" ? 14 : 30;
    logs = allLogs.slice(-days);
  }

  const daysAnalyzed = logs.length;
  const dateRangeLabel =
    daysAnalyzed > 1
      ? `${logs[0].date} → ${logs[daysAnalyzed - 1].date}`
      : daysAnalyzed === 1
      ? logs[0].date
      : "No logs yet";

  // Helper to collect dated series for a metric
  const buildSeries = (
    getter: (log: DailyLog) => number | undefined,
    fallbackLatest?: number
  ): Array<{ date: string; value: number }> => {
    const series: Array<{ date: string; value: number }> = [];
    for (const log of logs) {
      const v = getter(log);
      if (v !== undefined && Number.isFinite(v)) {
        series.push({ date: log.date, value: v });
      }
    }
    if (series.length === 0 && fallbackLatest !== undefined && Number.isFinite(fallbackLatest)) {
      series.push({
        date: dailyLog?.date || new Date().toISOString().split("T")[0],
        value: fallbackLatest,
      });
    }
    return series;
  };

  const stepsSeries = buildSeries((l) => (l.steps > 0 ? l.steps : undefined));
  const waterSeries = buildSeries((l) => (l.waterIntake > 0 ? l.waterIntake : undefined));
  const caloriesSeries = buildSeries((l) =>
    l.caloriesBurned > 0 ? l.caloriesBurned : undefined
  );
  const activeMinSeries = buildSeries((l) =>
    l.activeMinutes > 0 ? l.activeMinutes : undefined
  );
  const hrSeries = buildSeries(
    (l) => l.heartRate,
    connectedWearable?.heartRate ?? userProfile.heartRate
  );
  const spo2Series = buildSeries(
    (l) => l.spo2,
    connectedWearable?.spo2 ?? userProfile.spo2
  );
  const tempSeries = buildSeries((l) => l.skinTempC, connectedWearable?.skinTempC);
  const hrvSeries = buildSeries((l) => l.hrv, connectedWearable?.hrv);
  const sleepSeries = buildSeries((l) => l.sleepHours, connectedWearable?.sleepHours);
  const vo2Series = buildSeries((l) => l.vo2Max, connectedWearable?.vo2Max);
  const weightSeries = buildSeries((l) => l.weight, userProfile.weight);
  const recoverySeries = buildSeries((l) => l.recoveryScore, connectedWearable?.recoveryScore);

  const stepGoalDays = logs.filter((l) => (l.steps || 0) >= userProfile.stepGoal).length;
  const waterGoalDays = logs.filter((l) => (l.waterIntake || 0) >= userProfile.waterGoal).length;

  // 1. Movement Score (0-100): steps vs goal + active minutes vs 45 min + consistency
  const avgSteps =
    stepsSeries.length > 0
      ? stepsSeries.reduce((s, p) => s + p.value, 0) / stepsSeries.length
      : 0;
  const avgActiveMin =
    activeMinSeries.length > 0
      ? activeMinSeries.reduce((s, p) => s + p.value, 0) / activeMinSeries.length
      : 0;
  const stepRatio = clamp((avgSteps / Math.max(1000, userProfile.stepGoal)) * 100);
  const activeRatio = clamp((avgActiveMin / 45) * 100);
  const consistencyBonus =
    daysAnalyzed > 0 ? (stepGoalDays / daysAnalyzed) * 15 : 0;
  const movementScore = Math.round(clamp(stepRatio * 0.55 + activeRatio * 0.3 + consistencyBonus));

  // 2. Recovery Index (0-100): directly uses imported recovery score if present, else blends vitals
  let recoveryScore = 72;
  if (recoverySeries.length > 0) {
    recoveryScore = Math.round(
      clamp(recoverySeries[recoverySeries.length - 1].value)
    );
  } else {
    const components: Array<{ score: number; weight: number }> = [];
    if (hrSeries.length > 0) {
      const hr = hrSeries[hrSeries.length - 1].value;
      const hrScore =
        hr <= 58 ? 96 : hr <= 65 ? 90 : hr <= 72 ? 82 : hr <= 80 ? 72 : 58;
      components.push({ score: hrScore, weight: 0.35 });
    }
    if (spo2Series.length > 0) {
      const o2 = spo2Series[spo2Series.length - 1].value;
      const o2Score = o2 >= 98 ? 96 : o2 >= 96 ? 88 : o2 >= 94 ? 74 : 52;
      components.push({ score: o2Score, weight: 0.25 });
    }
    if (hrvSeries.length > 0) {
      const hrv = hrvSeries[hrvSeries.length - 1].value;
      const hrvScore = hrv >= 70 ? 95 : hrv >= 50 ? 84 : hrv >= 35 ? 70 : 55;
      components.push({ score: hrvScore, weight: 0.25 });
    }
    if (sleepSeries.length > 0) {
      const slp = sleepSeries[sleepSeries.length - 1].value;
      const slpScore =
        slp >= 7.5 && slp <= 9 ? 95 : slp >= 6.5 ? 80 : slp >= 5.5 ? 64 : 48;
      components.push({ score: slpScore, weight: 0.3 });
    }
    if (tempSeries.length > 0) {
      const tmp = tempSeries[tempSeries.length - 1].value;
      const diff = Math.abs(tmp - 36.4);
      const tScore = diff <= 0.4 ? 94 : diff <= 0.8 ? 82 : 62;
      components.push({ score: tScore, weight: 0.15 });
    }
    if (components.length > 0) {
      const wSum = components.reduce((s, c) => s + c.weight, 0);
      recoveryScore = Math.round(
        clamp(components.reduce((s, c) => s + c.score * c.weight, 0) / wSum)
      );
    } else {
      // Fall back to balanced movement/hydration readiness baseline
      recoveryScore = Math.round(clamp(55 + stepRatio * 0.25 + activeRatio * 0.1));
    }
  }

  // 3. Hydration Balance Score (0-100)
  const avgWater =
    waterSeries.length > 0
      ? waterSeries.reduce((s, p) => s + p.value, 0) / waterSeries.length
      : 0;
  const hydrationScore = Math.round(
    clamp((avgWater / Math.max(500, userProfile.waterGoal)) * 85 + (daysAnalyzed > 0 ? (waterGoalDays / daysAnalyzed) * 15 : 0))
  );

  // Build Apple Health-style Vital Highlight Cards
  const vitals: VitalStat[] = [];

  if (stepsSeries.length > 0) {
    const st = computeStats(stepsSeries);
    const pctGoal = Math.round((st.avg / Math.max(1, userProfile.stepGoal)) * 100);
    vitals.push({
      id: "steps",
      label: "Daily Steps",
      unit: "steps",
      ...st,
      trendDirection: toTrendDirection(st.deltaPct),
      higherIsBetter: true,
      status: pctGoal >= 95 ? "optimal" : pctGoal >= 70 ? "good" : "attention",
      statusLabel: `${pctGoal}% of daily goal`,
      points: stepsSeries.map((p) => ({ ...p, label: shortDate(p.date) })),
      accentColor: "#06b6d4",
    });
  }

  if (hrSeries.length > 0) {
    const st = computeStats(hrSeries);
    vitals.push({
      id: "hr",
      label: "Resting Heart Rate",
      unit: "BPM",
      ...st,
      trendDirection: toTrendDirection(st.deltaPct),
      higherIsBetter: false,
      status: st.latest <= 65 ? "optimal" : st.latest <= 76 ? "good" : "attention",
      statusLabel:
        st.latest <= 65
          ? "Athletic / Optimal"
          : st.latest <= 76
          ? "Normal Range"
          : "Elevated Trend",
      points: hrSeries.map((p) => ({ ...p, label: shortDate(p.date) })),
      accentColor: "#f43f5e",
    });
  }

  if (spo2Series.length > 0) {
    const st = computeStats(spo2Series);
    vitals.push({
      id: "spo2",
      label: "Blood Oxygen (SpO2)",
      unit: "%",
      ...st,
      trendDirection: toTrendDirection(st.deltaPct),
      higherIsBetter: true,
      status: st.latest >= 96 ? "optimal" : st.latest >= 94 ? "good" : "attention",
      statusLabel: st.latest >= 96 ? "Optimal Saturation" : st.latest >= 94 ? "Watch Range" : "Low Reading",
      points: spo2Series.map((p) => ({ ...p, label: shortDate(p.date) })),
      accentColor: "#10b981",
    });
  }

  if (hrvSeries.length > 0) {
    const st = computeStats(hrvSeries);
    vitals.push({
      id: "hrv",
      label: "Heart Rate Variability",
      unit: "ms",
      ...st,
      trendDirection: toTrendDirection(st.deltaPct),
      higherIsBetter: true,
      status: st.latest >= 55 ? "optimal" : st.latest >= 35 ? "good" : "attention",
      statusLabel: st.latest >= 55 ? "Well Recovered" : st.latest >= 35 ? "Moderate Balance" : "Higher Strain",
      points: hrvSeries.map((p) => ({ ...p, label: shortDate(p.date) })),
      accentColor: "#8b5cf6",
    });
  }

  if (sleepSeries.length > 0) {
    const st = computeStats(sleepSeries);
    vitals.push({
      id: "sleep",
      label: "Sleep Duration",
      unit: "hrs",
      ...st,
      trendDirection: toTrendDirection(st.deltaPct),
      higherIsBetter: true,
      status: st.avg >= 7.2 ? "optimal" : st.avg >= 6.2 ? "good" : "attention",
      statusLabel: st.avg >= 7.2 ? "Restorative Target" : st.avg >= 6.2 ? "Slightly Below Target" : "Sleep Debt",
      points: sleepSeries.map((p) => ({ ...p, label: shortDate(p.date) })),
      accentColor: "#6366f1",
    });
  }

  if (tempSeries.length > 0) {
    const st = computeStats(tempSeries);
    const dev = Number((st.latest - st.avg).toFixed(1));
    vitals.push({
      id: "temp",
      label: "Skin / Body Temp",
      unit: "°C",
      ...st,
      trendDirection: toTrendDirection(st.deltaPct),
      higherIsBetter: false,
      status: Math.abs(dev) <= 0.4 ? "optimal" : "attention",
      statusLabel: `${dev >= 0 ? "+" : ""}${dev}°C vs avg`,
      points: tempSeries.map((p) => ({ ...p, label: shortDate(p.date) })),
      accentColor: "#f59e0b",
    });
  }

  if (caloriesSeries.length > 0) {
    const st = computeStats(caloriesSeries);
    vitals.push({
      id: "calories",
      label: "Active Burn",
      unit: "kcal",
      ...st,
      trendDirection: toTrendDirection(st.deltaPct),
      higherIsBetter: true,
      status: st.avg >= 350 ? "optimal" : st.avg >= 200 ? "good" : "neutral",
      statusLabel: `Avg ${Math.round(st.avg)} kcal / day`,
      points: caloriesSeries.map((p) => ({ ...p, label: shortDate(p.date) })),
      accentColor: "#f97316",
    });
  }

  if (waterSeries.length > 0) {
    const st = computeStats(waterSeries);
    const pctGoal = Math.round((st.avg / Math.max(1, userProfile.waterGoal)) * 100);
    vitals.push({
      id: "water",
      label: "Hydration",
      unit: "ml",
      ...st,
      trendDirection: toTrendDirection(st.deltaPct),
      higherIsBetter: true,
      status: pctGoal >= 90 ? "optimal" : pctGoal >= 65 ? "good" : "attention",
      statusLabel: `${pctGoal}% of daily goal`,
      points: waterSeries.map((p) => ({ ...p, label: shortDate(p.date) })),
      accentColor: "#0ea5e9",
    });
  }

  if (weightSeries.length > 0) {
    const st = computeStats(weightSeries);
    const diffToTarget = Number((st.latest - userProfile.targetWeight).toFixed(1));
    vitals.push({
      id: "weight",
      label: "Body Weight",
      unit: "kg",
      ...st,
      trendDirection: toTrendDirection(st.deltaPct),
      higherIsBetter: userProfile.targetWeight > st.latest,
      status: Math.abs(diffToTarget) <= 1.5 ? "optimal" : "neutral",
      statusLabel:
        diffToTarget === 0
          ? "At target weight"
          : `${Math.abs(diffToTarget)} kg ${diffToTarget > 0 ? "above" : "below"} target`,
      points: weightSeries.map((p) => ({ ...p, label: shortDate(p.date) })),
      accentColor: "#14b8a6",
    });
  }

  if (vo2Series.length > 0) {
    const st = computeStats(vo2Series);
    vitals.push({
      id: "vo2",
      label: "VO2 Max",
      unit: "mL/kg",
      ...st,
      trendDirection: toTrendDirection(st.deltaPct),
      higherIsBetter: true,
      status: st.latest >= 45 ? "optimal" : st.latest >= 35 ? "good" : "attention",
      statusLabel: st.latest >= 45 ? "High Cardio Fitness" : st.latest >= 35 ? "Good Fitness" : "Build Aerobic Base",
      points: vo2Series.map((p) => ({ ...p, label: shortDate(p.date) })),
      accentColor: "#ec4899",
    });
  }

  // Generate Concrete Data-Driven Insights
  const insights: HealthInsightItem[] = [];

  if (stepsSeries.length > 0) {
    const stepStat = vitals.find((v) => v.id === "steps")!;
    if (stepStat.avg >= userProfile.stepGoal) {
      insights.push({
        id: "steps_hit",
        category: "movement",
        tone: "positive",
        title: "Strong Daily Movement",
        detail: `You averaged ${Math.round(stepStat.avg).toLocaleString()} steps/day and hit your target on ${stepGoalDays} of ${daysAnalyzed} days.`,
      });
    } else {
      const gap = Math.round(userProfile.stepGoal - stepStat.avg);
      insights.push({
        id: "steps_gap",
        category: "movement",
        tone: "info",
        title: `${gap.toLocaleString()} Steps Short of Goal Average`,
        detail: `Adding a 15-minute brisk walk (~1,600 steps) would raise your ${daysAnalyzed}-day average above ${userProfile.stepGoal.toLocaleString()} steps.`,
      });
    }
  }

  if (hrSeries.length > 0) {
    const hrStat = vitals.find((v) => v.id === "hr")!;
    insights.push({
      id: "hr_note",
      category: "heart",
      tone: hrStat.latest <= 72 ? "positive" : "attention",
      title: hrStat.latest <= 72 ? "Healthy Resting Heart Rate" : "Heart Rate Trending Higher",
      detail: `Latest reading is ${hrStat.latest} BPM (range ${hrStat.min}–${hrStat.max} BPM across logged data).`,
    });
  }

  if (sleepSeries.length > 0) {
    const sleepStat = vitals.find((v) => v.id === "sleep")!;
    insights.push({
      id: "sleep_note",
      category: "recovery",
      tone: sleepStat.avg >= 7 ? "positive" : "attention",
      title: sleepStat.avg >= 7 ? "Consistent Sleep Recovery" : "Sleep Deficit Detected",
      detail: `Averaging ${sleepStat.avg} hrs/night (min ${sleepStat.min}h, max ${sleepStat.max}h). Aim for 7–8.5 hrs for peak metabolic recovery.`,
    });
  } else if (waterSeries.length > 0) {
    const waterStat = vitals.find((v) => v.id === "water")!;
    insights.push({
      id: "water_note",
      category: "hydration",
      tone: waterStat.avg >= userProfile.waterGoal * 0.85 ? "positive" : "attention",
      title:
        waterStat.avg >= userProfile.waterGoal * 0.85
          ? "Solid Hydration Consistency"
          : "Boost Daily Hydration",
      detail: `Averaging ${Math.round(waterStat.avg)} ml/day vs ${userProfile.waterGoal} ml goal (${waterGoalDays}/${daysAnalyzed} days met).`,
    });
  }

  if (spo2Series.length > 0) {
    const o2Stat = vitals.find((v) => v.id === "spo2")!;
    insights.push({
      id: "spo2_note",
      category: "recovery",
      tone: o2Stat.latest >= 96 ? "positive" : "attention",
      title: o2Stat.latest >= 96 ? "Optimal Blood Oxygenation" : "Monitor SpO2 Trend",
      detail: `Latest SpO2 is ${o2Stat.latest}% (average ${o2Stat.avg}%, min ${o2Stat.min}%).`,
    });
  }

  if (insights.length < 3) {
    const bmi = Number(
      (userProfile.weight / Math.pow(userProfile.height / 100, 2)).toFixed(1)
    );
    insights.push({
      id: "bmi_note",
      category: "body",
      tone: bmi >= 18.5 && bmi < 23 ? "positive" : "info",
      title: `Current BMI: ${bmi}`,
      detail: `Import multi-day CSV, JSON, or PDF exports from Ultrahuman or Apple Health to unlock deeper HRV, sleep, and heart-rate trend analysis.`,
    });
  }

  return {
    daysAnalyzed,
    dateRangeLabel,
    movementScore,
    recoveryScore,
    hydrationScore,
    stepGoalDays,
    waterGoalDays,
    vitals,
    insights: insights.slice(0, 4),
    sourceLabel: connectedWearable?.sourceName || userProfile.connectedDeviceName || null,
    summaryNote: connectedWearable?.summaryNote || null,
    extractedHighlights: connectedWearable?.highlights || [],
    labMarkers: connectedWearable?.labMarkers || [],
  };
}
