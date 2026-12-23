import { WearableHealthPayload, UserProfile, DailyLog } from "../types";

export const MANUAL_HEALTH_SOURCES = [
  "Manual Entry",
  "Ultrahuman Ring AIR / M1",
  "Apple Watch / Apple Health",
  "Samsung Galaxy Watch",
  "Fitbit",
  "Garmin",
  "Whoop / Oura Ring",
  "Smart BMI Scale",
  "Clinical / Lab Report",
];

function withTimeout<T>(promise: Promise<T>, ms: number, label = "TIMEOUT"): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(label)), ms);
    promise
      .then((val) => {
        clearTimeout(timer);
        resolve(val);
      })
      .catch((err) => {
        clearTimeout(timer);
        reject(err);
      });
  });
}

export function calculateClinicalBodyFat(bmi: number, age: number, gender: string): number {
  const sexFactor = gender.toLowerCase() === "male" ? 1 : 0;
  const bf = 1.2 * bmi + 0.23 * age - 10.8 * sexFactor - 5.4;
  return Number(Math.max(5, Math.min(55, bf)).toFixed(1));
}

export interface ManualHealthInput {
  sourceName?: string;
  weight?: number;
  height?: number;
  age?: number;
  gender?: string;
  bodyFatPct?: number;
  steps?: number;
  caloriesBurned?: number;
  waterIntake?: number;
  activeMinutes?: number;
  avgWalkingSpeed?: number;
  heartRate?: number;
  spo2?: number;
  skinTempC?: number;
}

export function buildManualHealthPayload(
  input: ManualHealthInput,
  currentProfile: UserProfile
): { payload: WearableHealthPayload; summaryParts: string[] } {
  const finalWeight = input.weight ?? currentProfile.weight;
  const finalHeight = input.height ?? currentProfile.height;
  const finalAge = input.age ?? currentProfile.age;
  const finalGender = input.gender ?? currentProfile.gender;
  const bmi = Number((finalWeight / Math.pow(finalHeight / 100, 2)).toFixed(1));
  const bodyFatPct =
    input.bodyFatPct ?? calculateClinicalBodyFat(bmi, finalAge, finalGender);

  const summaryParts = [
    input.weight !== undefined ? `${input.weight} kg` : null,
    input.height !== undefined ? `${input.height} cm` : null,
    input.steps !== undefined ? `${input.steps.toLocaleString()} steps` : null,
    input.caloriesBurned !== undefined ? `${input.caloriesBurned} kcal` : null,
    input.waterIntake !== undefined ? `${input.waterIntake} ml` : null,
    input.activeMinutes !== undefined ? `${input.activeMinutes} min` : null,
    input.avgWalkingSpeed !== undefined ? `${input.avgWalkingSpeed} km/h` : null,
    input.heartRate !== undefined ? `${input.heartRate} BPM` : null,
    input.spo2 !== undefined ? `${input.spo2}% SpO2` : null,
    input.skinTempC !== undefined ? `${input.skinTempC}°C` : null,
    input.bodyFatPct !== undefined ? `${input.bodyFatPct}% BF` : null,
  ].filter((v): v is string => Boolean(v));

  return {
    summaryParts,
    payload: {
      sourceName: input.sourceName?.trim() || "Manual Entry",
      sourceType: "manual",
      weight: input.weight,
      height: input.height,
      age: input.age,
      gender: input.gender,
      bmi,
      bodyFatPct,
      steps: input.steps,
      caloriesBurned: input.caloriesBurned,
      waterIntake: input.waterIntake,
      activeMinutes: input.activeMinutes,
      avgWalkingSpeed: input.avgWalkingSpeed,
      heartRate: input.heartRate,
      spo2: input.spo2,
      skinTempC: input.skinTempC,
      timestamp: new Date().toISOString(),
    },
  };
}

export function formatHealthMetricSummary(payload: WearableHealthPayload): string[] {
  const parts = [
    payload.records && payload.records.length > 1
      ? `${payload.records.length} days analyzed`
      : null,
    payload.labMarkers && payload.labMarkers.length > 0
      ? `${payload.labMarkers.length} lab markers`
      : null,
    payload.steps !== undefined ? `${payload.steps.toLocaleString()} steps` : null,
    payload.caloriesBurned !== undefined ? `${payload.caloriesBurned} kcal` : null,
    payload.waterIntake !== undefined ? `${payload.waterIntake} ml water` : null,
    payload.activeMinutes !== undefined ? `${payload.activeMinutes} min active` : null,
    payload.avgWalkingSpeed !== undefined ? `${payload.avgWalkingSpeed} km/h` : null,
    payload.weight !== undefined ? `Weight ${payload.weight} kg` : null,
    payload.height !== undefined ? `Height ${payload.height} cm` : null,
    payload.heartRate !== undefined ? `HR ${payload.heartRate} BPM` : null,
    payload.spo2 !== undefined ? `SpO2 ${payload.spo2}%` : null,
    payload.hrv !== undefined ? `HRV ${payload.hrv} ms` : null,
    payload.sleepHours !== undefined ? `Sleep ${payload.sleepHours}h` : null,
    payload.recoveryScore !== undefined ? `Recovery ${payload.recoveryScore}` : null,
    payload.vo2Max !== undefined ? `VO2 ${payload.vo2Max}` : null,
    payload.skinTempC !== undefined ? `Temp ${payload.skinTempC}°C` : null,
  ].filter((v): v is string => Boolean(v));
  return parts;
}

/**
 * Queries Google Fit REST API using the user's OAuth accessToken if available.
 */
export async function syncGoogleFitOrCloudHealth(
  accessToken: string | null,
  userProfile: UserProfile,
  userEmail?: string | null
): Promise<{ payload: WearableHealthPayload; syncLog: string[] }> {
  const syncLog: string[] = [];
  let steps: number | undefined;
  let caloriesBurned: number | undefined;
  let weight: number | undefined;

  if (accessToken) {
    try {
      syncLog.push("Querying Google Fit REST API with your Google OAuth token...");
      const endTimeMillis = Date.now();
      const startTimeMillis = endTimeMillis - 24 * 60 * 60 * 1000;

      const response = await withTimeout(
        fetch("https://www.googleapis.com/fitness/v1/users/me/dataset:aggregate", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            aggregateBy: [
              { dataTypeName: "com.google.step_count.delta" },
              { dataTypeName: "com.google.calories.expended" },
              { dataTypeName: "com.google.weight" },
            ],
            bucketByTime: { durationMillis: 86400000 },
            startTimeMillis,
            endTimeMillis,
          }),
        }),
        5000,
        "GOOGLE_FIT_TIMEOUT"
      );

      if (response.ok) {
        const data = await response.json();
        const buckets = data?.bucket || [];
        for (const b of buckets) {
          for (const ds of b.dataset || []) {
            for (const pt of ds.point || []) {
              const val = pt.value?.[0]?.intVal ?? pt.value?.[0]?.fpVal;
              if (ds.dataSourceId?.includes("step_count") && val > 0) {
                steps = Math.round(val);
              } else if (ds.dataSourceId?.includes("calories") && val > 0) {
                caloriesBurned = Math.round(val);
              } else if (ds.dataSourceId?.includes("weight") && val > 25) {
                weight = Number(val.toFixed(1));
              }
            }
          }
        }
        syncLog.push(
          steps || caloriesBurned || weight
            ? `Fetched live Google Fit data: ${[
                steps ? `${steps.toLocaleString()} steps` : null,
                caloriesBurned ? `${caloriesBurned} kcal` : null,
                weight ? `${weight} kg` : null,
              ]
                .filter(Boolean)
                .join(", ")}`
            : "Connected to Google Fit — no new records logged in the last 24 hours."
        );
      } else {
        syncLog.push(
          `Google Fit API returned HTTP ${response.status}. Your account is signed in and Firestore cloud sync is active.`
        );
      }
    } catch {
      syncLog.push(
        "Could not reach Google Fit API directly. Your Firestore cloud backup remains active."
      );
    }
  } else {
    syncLog.push(
      `Signed in as ${userEmail || "Google User"} — Firebase Firestore cloud sync is active.`
    );
  }

  const finalWeight = weight ?? userProfile.weight;
  const bmi = Number((finalWeight / Math.pow(userProfile.height / 100, 2)).toFixed(1));
  const bodyFatPct = calculateClinicalBodyFat(bmi, userProfile.age, userProfile.gender);

  return {
    syncLog,
    payload: {
      sourceName: `Google Cloud (${userEmail || "Google Account"})`,
      sourceType: "google_cloud",
      weight,
      height: userProfile.height,
      age: userProfile.age,
      gender: userProfile.gender,
      bmi,
      bodyFatPct,
      steps,
      caloriesBurned,
      timestamp: new Date().toISOString(),
    },
  };
}

// Quote-aware CSV line parser supporting comma, semicolon, or tab delimiters
function parseCsvRow(line: string, delimiter = ","): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      result.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

function detectCsvDelimiter(headerLine: string): string {
  const counts = [
    { d: ",", c: (headerLine.match(/,/g) || []).length },
    { d: ";", c: (headerLine.match(/;/g) || []).length },
    { d: "\t", c: (headerLine.match(/\t/g) || []).length },
  ].sort((a, b) => b.c - a.c);
  return counts[0].c > 0 ? counts[0].d : ",";
}

function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
      } else {
        reject(new Error("Could not read PDF file content."));
      }
    };
    reader.onerror = () => reject(new Error("Failed to read PDF file."));
    reader.readAsDataURL(file);
  });
}

function pickNumber(obj: Record<string, any>, keys: string[]): number | undefined {
  for (const key of keys) {
    const raw = obj[key];
    if (raw === undefined || raw === null || raw === "") continue;
    if (typeof raw === "number" && Number.isFinite(raw)) return raw;
    if (typeof raw === "string") {
      const cleaned = raw.replace(/,/g, "").match(/-?\d+(\.\d+)?/);
      if (cleaned) {
        const n = Number(cleaned[0]);
        if (Number.isFinite(n)) return n;
      }
    } else if (typeof raw === "object") {
      const nested =
        raw.value ?? raw.avg ?? raw.average ?? raw.qty ?? raw.latest ?? raw.score ?? raw.total;
      if (nested !== undefined && nested !== null) {
        const n = Number(String(nested).replace(/,/g, ""));
        if (Number.isFinite(n)) return n;
      }
    }
  }
  return undefined;
}

function normalizeRecordDate(raw: unknown, fallbackDate: string): string {
  if (raw === null || raw === undefined) return fallbackDate;
  if (typeof raw === "number" && Number.isFinite(raw)) {
    const ms = raw < 1e12 ? raw * 1000 : raw;
    const d = new Date(ms);
    if (!isNaN(d.getTime()) && d.getFullYear() >= 2000 && d.getFullYear() <= 2100) {
      return d.toISOString().split("T")[0];
    }
    return fallbackDate;
  }
  const s = String(raw).trim();
  if (!s) return fallbackDate;

  // Epoch numeric string
  if (/^\d{10,13}$/.test(s)) {
    const n = Number(s);
    const ms = n < 1e12 ? n * 1000 : n;
    const d = new Date(ms);
    if (!isNaN(d.getTime()) && d.getFullYear() >= 2000 && d.getFullYear() <= 2100) {
      return d.toISOString().split("T")[0];
    }
  }

  // YYYY-MM-DD or YYYY/MM/DD
  const ymd = s.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
  if (ymd) {
    return `${ymd[1]}-${ymd[2].padStart(2, "0")}-${ymd[3].padStart(2, "0")}`;
  }

  // DD/MM/YYYY or DD-MM-YYYY (common in India / UK / Europe)
  const dmy = s.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})/);
  if (dmy) {
    const a = Number(dmy[1]);
    const b = Number(dmy[2]);
    const year = dmy[3];
    // If first part > 12, definitely DD/MM/YYYY; default to DD/MM/YYYY when ambiguous unless second > 12
    const day = b > 12 ? b : a;
    const month = b > 12 ? a : b;
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    }
  }

  // Standard Date.parse fallback (e.g. "Dec 15, 2026" or "2026-12-10 08:00:00 +0530")
  const normalizedTz = s.replace(/^(\d{4}-\d{2}-\d{2})\s+(\d{2}:\d{2}:\d{2})\s+([+-]\d{2})(\d{2})$/, "$1T$2$3:$4");
  const parsed = new Date(normalizedTz);
  if (!isNaN(parsed.getTime()) && parsed.getFullYear() >= 2000 && parsed.getFullYear() <= 2100) {
    return parsed.toISOString().split("T")[0];
  }
  return fallbackDate;
}

type RecordEntry = NonNullable<WearableHealthPayload["records"]>[number];

function applyMetricByName(
  target: RecordEntry,
  metricNameRaw: string,
  rawVal: number,
  sumCumulative = false
): boolean {
  const n = metricNameRaw.toLowerCase().replace(/[\s\-./]+/g, "_");
  if (!Number.isFinite(rawVal)) return false;

  if (n.includes("step") && !n.includes("goal") && !n.includes("length")) {
    if (rawVal > 0 && rawVal < 250000) {
      target.steps = sumCumulative
        ? Math.round((target.steps || 0) + rawVal)
        : Math.round(rawVal);
      return true;
    }
  } else if (n.includes("hrv") || n.includes("rmssd") || n.includes("sdnn") || n.includes("variability")) {
    if (rawVal >= 5 && rawVal <= 250) {
      target.hrv = Math.round(rawVal);
      return true;
    }
  } else if (n.includes("sleep_score") || n.includes("recovery") || n.includes("readiness")) {
    if (rawVal >= 0 && rawVal <= 100) {
      target.recoveryScore = Math.round(rawVal);
      return true;
    }
  } else if (n.includes("sleep") || n.includes("asleep")) {
    if (rawVal > 1200 && rawVal <= 86400) {
      target.sleepHours = Number((rawVal / 3600).toFixed(1));
      return true;
    } else if (rawVal > 20 && rawVal <= 1200) {
      target.sleepHours = Number((rawVal / 60).toFixed(1));
      return true;
    } else if (rawVal >= 0.5 && rawVal <= 20) {
      target.sleepHours = Number(rawVal.toFixed(1));
      return true;
    }
  } else if (n.includes("vo2")) {
    if (rawVal >= 15 && rawVal <= 95) {
      target.vo2Max = Number(rawVal.toFixed(1));
      return true;
    }
  } else if (n.includes("spo2") || n.includes("oxygen") || n.includes("blood_o2")) {
    const pct = rawVal > 0 && rawVal <= 1 ? rawVal * 100 : rawVal;
    if (pct >= 70 && pct <= 100) {
      target.spo2 = Math.round(pct);
      return true;
    }
  } else if (
    n.includes("heart") ||
    n.includes("rhr") ||
    n === "hr" ||
    n.includes("bpm") ||
    n.includes("pulse")
  ) {
    if (rawVal >= 30 && rawVal <= 230) {
      target.heartRate = Math.round(rawVal);
      return true;
    }
  } else if (n.includes("temp")) {
    const c = rawVal > 60 && rawVal < 115 ? ((rawVal - 32) * 5) / 9 : rawVal;
    if (c > 20 && c < 45) {
      target.skinTempC = Number(c.toFixed(1));
      return true;
    }
  } else if (n.includes("weight") || n.includes("body_mass")) {
    const isLbs = n.includes("lb") || n.includes("pound");
    const kg = isLbs ? rawVal * 0.453592 : rawVal;
    if (kg > 20 && kg < 300) {
      target.weight = Number(kg.toFixed(1));
      return true;
    }
  } else if (n.includes("body_fat") || n.includes("bodyfat") || n.includes("fat_pct")) {
    const pct = rawVal > 0 && rawVal <= 1 ? rawVal * 100 : rawVal;
    if (pct >= 3 && pct <= 65) {
      target.bodyFatPct = Number(pct.toFixed(1));
      return true;
    }
  } else if (n.includes("water") || n.includes("hydration") || n.includes("fluid")) {
    const ml = n.includes("liter") || (n.endsWith("_l") && rawVal < 15) ? rawVal * 1000 : rawVal;
    if (ml > 0 && ml <= 20000) {
      target.waterIntake = sumCumulative ? Math.round((target.waterIntake || 0) + ml) : Math.round(ml);
      return true;
    }
  } else if (
    (n.includes("calor") || n.includes("kcal") || n.includes("active_energy") || n.includes("energy_burned")) &&
    !n.includes("goal") &&
    !n.includes("consumed") &&
    !n.includes("basal")
  ) {
    if (rawVal > 0 && rawVal < 20000) {
      target.caloriesBurned = sumCumulative
        ? Math.round((target.caloriesBurned || 0) + rawVal)
        : Math.round(rawVal);
      return true;
    }
  } else if (n.includes("active_min") || n.includes("exercise_time") || n.includes("workout_min")) {
    if (rawVal > 0 && rawVal <= 1440) {
      target.activeMinutes = sumCumulative
        ? Math.round((target.activeMinutes || 0) + rawVal)
        : Math.round(rawVal);
      return true;
    }
  } else if (n.includes("speed") || n.includes("pace")) {
    if (rawVal > 0 && rawVal < 40) {
      target.avgWalkingSpeed = Number(rawVal.toFixed(1));
      return true;
    }
  } else if (n.includes("height")) {
    if (rawVal > 80 && rawVal < 250) {
      target.height = Math.round(rawVal);
      return true;
    }
  }
  return false;
}

function mergeRecordIntoMap(map: Map<string, RecordEntry>, rec: RecordEntry) {
  const existing = map.get(rec.date);
  if (!existing) {
    map.set(rec.date, { ...rec });
    return;
  }
  map.set(rec.date, {
    ...existing,
    weight: rec.weight ?? existing.weight,
    height: rec.height ?? existing.height,
    bodyFatPct: rec.bodyFatPct ?? existing.bodyFatPct,
    steps: rec.steps ?? existing.steps,
    caloriesBurned: rec.caloriesBurned ?? existing.caloriesBurned,
    waterIntake: rec.waterIntake ?? existing.waterIntake,
    activeMinutes: rec.activeMinutes ?? existing.activeMinutes,
    avgWalkingSpeed: rec.avgWalkingSpeed ?? existing.avgWalkingSpeed,
    heartRate: rec.heartRate ?? existing.heartRate,
    spo2: rec.spo2 ?? existing.spo2,
    skinTempC: rec.skinTempC ?? existing.skinTempC,
    hrv: rec.hrv ?? existing.hrv,
    sleepHours: rec.sleepHours ?? existing.sleepHours,
    recoveryScore: rec.recoveryScore ?? existing.recoveryScore,
    vo2Max: rec.vo2Max ?? existing.vo2Max,
  });
}

function extractMetricsFromObject(rawObj: Record<string, any>) {
  const normalized: Record<string, any> = {};
  for (const [k, v] of Object.entries(rawObj)) {
    if (v !== null && v !== undefined && !Array.isArray(v)) {
      normalized[k] = v;
      normalized[k.toLowerCase().replace(/[\s_\-.]+/g, "")] = v;
    }
  }

  const out: {
    dateRaw?: unknown;
    weight?: number;
    height?: number;
    age?: number;
    gender?: string;
    bodyFatPct?: number;
    steps?: number;
    caloriesBurned?: number;
    waterIntake?: number;
    activeMinutes?: number;
    avgWalkingSpeed?: number;
    heartRate?: number;
    spo2?: number;
    skinTempC?: number;
    hrv?: number;
    sleepHours?: number;
    recoveryScore?: number;
    vo2Max?: number;
  } = {};

  out.dateRaw =
    normalized.date ??
    normalized.day ??
    normalized.timestamp ??
    normalized.exporttimestamp ??
    normalized.recordedat ??
    normalized.startdate ??
    normalized.calendardate;

  const w = pickNumber(normalized, ["weightkg", "weight", "bodymass", "bodyweight"]);
  if (w !== undefined && w > 20 && w < 300) out.weight = Number(w.toFixed(1));

  const h = pickNumber(normalized, ["heightcm", "height"]);
  if (h !== undefined && h > 80 && h < 250) out.height = Math.round(h);

  const a = pickNumber(normalized, ["age", "ageyears"]);
  if (a !== undefined && a >= 5 && a <= 120) out.age = Math.round(a);

  const rawGender = normalized.gender ?? normalized.sex;
  if (typeof rawGender === "string" && rawGender.trim()) {
    out.gender = rawGender.trim().toLowerCase();
  }

  const bf = pickNumber(normalized, ["bodyfatpct", "bodyfat", "bodyfatpercent", "fatpercentage"]);
  if (bf !== undefined && bf >= 3 && bf <= 65) out.bodyFatPct = Number(bf.toFixed(1));

  const s = pickNumber(normalized, [
    "stepstoday",
    "steps",
    "stepcount",
    "totalsteps",
    "dailysteps",
    "stepscount",
  ]);
  if (s !== undefined && s > 0) out.steps = Math.round(s);

  const cal = pickNumber(normalized, [
    "caloriesburnedkcal",
    "caloriesburned",
    "activecalories",
    "activeenergy",
    "activekcal",
    "energyburned",
    "calories",
    "kcal",
  ]);
  if (cal !== undefined && cal > 0) out.caloriesBurned = Math.round(cal);

  const wat = pickNumber(normalized, [
    "waterintakeml",
    "waterintake",
    "waterml",
    "water",
    "hydrationml",
    "fluidintake",
  ]);
  if (wat !== undefined && wat > 0) out.waterIntake = Math.round(wat);

  const act = pickNumber(normalized, [
    "activeminutes",
    "durationminutes",
    "workoutminutes",
    "exercisetime",
    "minutes",
  ]);
  if (act !== undefined && act > 0 && act <= 1440) out.activeMinutes = Math.round(act);

  const spd = pickNumber(normalized, [
    "avgwalkingspeedkmh",
    "avgwalkingspeed",
    "speedkmh",
    "walkingspeed",
    "speed",
  ]);
  if (spd !== undefined && spd > 0 && spd < 40) out.avgWalkingSpeed = Number(spd.toFixed(1));

  const hr = pickNumber(normalized, [
    "heartratebpm",
    "heartrate",
    "restingheartrate",
    "nightrhr",
    "avgsleephr",
    "avghr",
    "rhr",
    "bpm",
    "hr",
    "pulse",
  ]);
  if (hr !== undefined && hr >= 30 && hr <= 230) out.heartRate = Math.round(hr);

  const o2 = pickNumber(normalized, [
    "spo2pct",
    "spo2",
    "oxygensaturation",
    "bloodoxygensaturation",
    "avgspo2",
    "bloodoxygen",
  ]);
  if (o2 !== undefined) {
    const pct = o2 > 0 && o2 <= 1 ? o2 * 100 : o2;
    if (pct >= 70 && pct <= 100) out.spo2 = Math.round(pct);
  }

  const tmp = pickNumber(normalized, [
    "skintempc",
    "skintemp",
    "wristtemperature",
    "bodytemp",
    "bodytemperature",
    "temperature",
    "temp",
    "tempc",
  ]);
  if (tmp !== undefined) {
    const c = tmp > 60 && tmp < 115 ? ((tmp - 32) * 5) / 9 : tmp;
    if (c > 20 && c < 45) out.skinTempC = Number(c.toFixed(1));
  }

  const hrv = pickNumber(normalized, [
    "hrvms",
    "hrv",
    "rmssd",
    "sdnn",
    "avghrv",
    "heartratevariability",
  ]);
  if (hrv !== undefined && hrv >= 5 && hrv <= 250) out.hrv = Math.round(hrv);

  const slp = pickNumber(normalized, [
    "sleephours",
    "sleepduration",
    "totalsleep",
    "sleephrs",
    "asleep",
    "timeasleep",
    "sleep",
  ]);
  if (slp !== undefined) {
    if (slp > 1200 && slp <= 86400) out.sleepHours = Number((slp / 3600).toFixed(1));
    else if (slp > 20 && slp <= 1200) out.sleepHours = Number((slp / 60).toFixed(1));
    else if (slp >= 0.5 && slp <= 20) out.sleepHours = Number(slp.toFixed(1));
  }

  const rec = pickNumber(normalized, [
    "recoveryscore",
    "recoveryindex",
    "recovery",
    "readinessscore",
    "readiness",
    "sleepscore",
  ]);
  if (rec !== undefined && rec >= 0 && rec <= 100) out.recoveryScore = Math.round(rec);

  const vo2 = pickNumber(normalized, ["vo2max", "vo2"]);
  if (vo2 !== undefined && vo2 >= 15 && vo2 <= 95) out.vo2Max = Number(vo2.toFixed(1));

  return out;
}

function hasAnyRecordMetric(r: RecordEntry): boolean {
  return (
    r.weight !== undefined ||
    r.steps !== undefined ||
    r.caloriesBurned !== undefined ||
    r.waterIntake !== undefined ||
    r.activeMinutes !== undefined ||
    r.avgWalkingSpeed !== undefined ||
    r.heartRate !== undefined ||
    r.spo2 !== undefined ||
    r.skinTempC !== undefined ||
    r.hrv !== undefined ||
    r.sleepHours !== undefined ||
    r.recoveryScore !== undefined ||
    r.vo2Max !== undefined
  );
}

/**
 * Parses uploaded JSON, CSV, or PDF health data files into a structured WearableHealthPayload
 * supporting Ultrahuman, Apple Health, Fitbit, Garmin, VitalityAI exports, and lab PDFs.
 */
export async function parseUploadedHealthFile(
  file: File,
  currentProfile: UserProfile
): Promise<WearableHealthPayload> {
  const todayStr = new Date().toISOString().split("T")[0];
  const ext = file.name.split(".").pop()?.toLowerCase() || "";
  const isPdf = ext === "pdf" || file.type === "application/pdf";
  const isJson = ext === "json" || file.type === "application/json";
  const isCsv = ext === "csv" || file.type === "text/csv";

  let weight: number | undefined;
  let height: number | undefined;
  let age: number | undefined;
  let gender: string | undefined;
  let bodyFatPct: number | undefined;
  let steps: number | undefined;
  let caloriesBurned: number | undefined;
  let waterIntake: number | undefined;
  let activeMinutes: number | undefined;
  let avgWalkingSpeed: number | undefined;
  let heartRate: number | undefined;
  let spo2: number | undefined;
  let skinTempC: number | undefined;
  let hrv: number | undefined;
  let sleepHours: number | undefined;
  let recoveryScore: number | undefined;
  let vo2Max: number | undefined;
  let sourceLabel: string | undefined;
  let summaryNote: string | undefined;
  let highlights: string[] | undefined;
  let labMarkers: WearableHealthPayload["labMarkers"] | undefined;
  let detectedType: "json" | "csv" | "pdf" | undefined;
  const recordMap = new Map<string, RecordEntry>();

  if (isPdf) {
    detectedType = "pdf";
    const pdfBase64 = await readFileAsBase64(file);
    const response = await fetch("/api/health/parse-pdf", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pdfBase64, fileName: file.name }),
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(data?.error || "Failed to parse the PDF health file.");
    }

    const m = data?.metrics || {};
    sourceLabel = m.sourceLabel;
    summaryNote = m.summary;
    highlights = Array.isArray(m.highlights) ? m.highlights : undefined;
    labMarkers = Array.isArray(m.labMarkers) ? m.labMarkers : undefined;
    weight = m.weight !== undefined ? Number(Number(m.weight).toFixed(1)) : undefined;
    height = m.height !== undefined ? Math.round(Number(m.height)) : undefined;
    age = m.age !== undefined ? Math.round(Number(m.age)) : undefined;
    gender = typeof m.gender === "string" ? m.gender : undefined;
    bodyFatPct = m.bodyFatPct !== undefined ? Number(Number(m.bodyFatPct).toFixed(1)) : undefined;
    steps = m.steps !== undefined ? Math.round(Number(m.steps)) : undefined;
    caloriesBurned = m.caloriesBurned !== undefined ? Math.round(Number(m.caloriesBurned)) : undefined;
    waterIntake = m.waterIntake !== undefined ? Math.round(Number(m.waterIntake)) : undefined;
    activeMinutes = m.activeMinutes !== undefined ? Math.round(Number(m.activeMinutes)) : undefined;
    avgWalkingSpeed = m.avgWalkingSpeed !== undefined ? Number(Number(m.avgWalkingSpeed).toFixed(1)) : undefined;
    heartRate = m.heartRate !== undefined ? Math.round(Number(m.heartRate)) : undefined;
    spo2 = m.spo2 !== undefined ? Math.round(Number(m.spo2)) : undefined;
    skinTempC = m.skinTempC !== undefined ? Number(Number(m.skinTempC).toFixed(1)) : undefined;
    hrv = m.hrv !== undefined ? Math.round(Number(m.hrv)) : undefined;
    sleepHours = m.sleepHours !== undefined ? Number(Number(m.sleepHours).toFixed(1)) : undefined;
    recoveryScore = m.recoveryScore !== undefined ? Math.round(Number(m.recoveryScore)) : undefined;
    vo2Max = m.vo2Max !== undefined ? Number(Number(m.vo2Max).toFixed(1)) : undefined;

    if (Array.isArray(m.dailyRecords) && m.dailyRecords.length > 0) {
      for (const dr of m.dailyRecords) {
        if (!dr?.date) continue;
        const normalizedRec: RecordEntry = {
          date: normalizeRecordDate(dr.date, todayStr),
          weight: dr.weight !== undefined ? Number(Number(dr.weight).toFixed(1)) : undefined,
          steps: dr.steps !== undefined ? Math.round(Number(dr.steps)) : undefined,
          caloriesBurned: dr.caloriesBurned !== undefined ? Math.round(Number(dr.caloriesBurned)) : undefined,
          waterIntake: dr.waterIntake !== undefined ? Math.round(Number(dr.waterIntake)) : undefined,
          activeMinutes: dr.activeMinutes !== undefined ? Math.round(Number(dr.activeMinutes)) : undefined,
          avgWalkingSpeed: dr.avgWalkingSpeed !== undefined ? Number(Number(dr.avgWalkingSpeed).toFixed(1)) : undefined,
          heartRate: dr.heartRate !== undefined ? Math.round(Number(dr.heartRate)) : undefined,
          spo2: dr.spo2 !== undefined ? Math.round(Number(dr.spo2)) : undefined,
          skinTempC: dr.skinTempC !== undefined ? Number(Number(dr.skinTempC).toFixed(1)) : undefined,
          hrv: dr.hrv !== undefined ? Math.round(Number(dr.hrv)) : undefined,
          sleepHours: dr.sleepHours !== undefined ? Number(Number(dr.sleepHours).toFixed(1)) : undefined,
          recoveryScore: dr.recoveryScore !== undefined ? Math.round(Number(dr.recoveryScore)) : undefined,
          vo2Max: dr.vo2Max !== undefined ? Number(Number(dr.vo2Max).toFixed(1)) : undefined,
        };
        if (hasAnyRecordMetric(normalizedRec)) {
          mergeRecordIntoMap(recordMap, normalizedRec);
        }
      }
    }

    const singleRec: RecordEntry = {
      date: todayStr,
      weight,
      height,
      bodyFatPct,
      steps,
      caloriesBurned,
      waterIntake,
      activeMinutes,
      avgWalkingSpeed,
      heartRate,
      spo2,
      skinTempC,
      hrv,
      sleepHours,
      recoveryScore,
      vo2Max,
    };
    if (recordMap.size === 0 && hasAnyRecordMetric(singleRec)) {
      mergeRecordIntoMap(recordMap, singleRec);
    }
  } else {
    const rawText = await file.text();
    const trimmed = rawText.replace(/^\uFEFF/, "").trim();

    if (isJson || trimmed.startsWith("{") || trimmed.startsWith("[")) {
      detectedType = "json";
      let json: any;
      try {
        json = JSON.parse(trimmed);
      } catch {
        throw new Error("This JSON file could not be read. Please verify it contains valid JSON.");
      }

      // Format A: Ultrahuman metric_data format
      const uhMetricData = Array.isArray(json?.data?.metric_data)
        ? json.data.metric_data
        : Array.isArray(json?.metric_data)
        ? json.metric_data
        : null;
      if (uhMetricData) {
        sourceLabel = "Ultrahuman Export";
        for (const item of uhMetricData) {
          const typeName = String(item?.type || "");
          const obj = item?.object || item;
          if (!typeName || !obj) continue;

          if (typeName.includes("sleep") && typeof obj === "object") {
            const d = normalizeRecordDate(obj.day_start_timestamp ?? obj.date, todayStr);
            const rec: RecordEntry = { date: d };
            const totalSleep = obj.total_sleep ?? obj.sleep_duration;
            if (typeof totalSleep === "number") applyMetricByName(rec, "sleep", totalSleep);
            if (typeof obj.sleep_score === "number") applyMetricByName(rec, "sleep_score", obj.sleep_score);
            if (hasAnyRecordMetric(rec)) mergeRecordIntoMap(recordMap, rec);
          }

          const values = Array.isArray(obj?.values) ? obj.values : null;
          if (values && values.length > 0) {
            const dailyBuckets = new Map<string, number[]>();
            for (const v of values) {
              const num = Number(v?.value ?? v?.qty);
              if (!Number.isFinite(num)) continue;
              const d = normalizeRecordDate(v?.timestamp ?? v?.date, todayStr);
              if (!dailyBuckets.has(d)) dailyBuckets.set(d, []);
              dailyBuckets.get(d)!.push(num);
            }
            const isCumulative = typeName.includes("step") || typeName.includes("calor");
            dailyBuckets.forEach((nums, d) => {
              const agg = isCumulative
                ? nums.reduce((a, b) => a + b, 0)
                : nums.reduce((a, b) => a + b, 0) / nums.length;
              const rec: RecordEntry = { date: d };
              if (applyMetricByName(rec, typeName, agg)) {
                mergeRecordIntoMap(recordMap, rec);
              }
            });
          } else if (typeof obj?.value === "number" || typeof obj?.avg === "number") {
            const val = Number(obj.value ?? obj.avg);
            const d = normalizeRecordDate(obj.day_start_timestamp ?? obj.timestamp ?? obj.date, todayStr);
            const rec: RecordEntry = { date: d };
            if (applyMetricByName(rec, typeName, val)) {
              mergeRecordIntoMap(recordMap, rec);
            }
          }
        }
      }

      // Format B: Apple Health Auto Export ({ data: { metrics: [{ name, data: [{ date, qty }] }] } })
      const appleMetrics =
        Array.isArray(json?.data?.metrics) && json.data.metrics.some((m: any) => m?.name && Array.isArray(m?.data))
          ? json.data.metrics
          : Array.isArray(json?.metrics) && json.metrics.some((m: any) => m?.name && Array.isArray(m?.data))
          ? json.metrics
          : null;
      if (appleMetrics) {
        sourceLabel = sourceLabel || "Apple Health Export";
        for (const metric of appleMetrics) {
          const metricName = String(metric?.name || "");
          const isCumulative =
            metricName.includes("step") ||
            metricName.includes("energy") ||
            metricName.includes("water") ||
            metricName.includes("exercise_time");
          for (const pt of metric.data) {
            if (!pt || typeof pt !== "object") continue;
            const d = normalizeRecordDate(pt.date ?? pt.startDate ?? pt.timestamp, todayStr);
            const rawVal = Number(
              pt.qty ?? pt.value ?? pt.Avg ?? pt.avg ?? pt.totalSleep ?? pt.asleep
            );
            if (!Number.isFinite(rawVal)) continue;
            const existing = recordMap.get(d) ?? { date: d };
            if (applyMetricByName(existing, metricName, rawVal, isCumulative)) {
              recordMap.set(d, existing);
            }
          }
        }
      }

      // Format C: Date-keyed dictionary ({ "2026-12-01": { steps: 8000 }, ... })
      if (
        recordMap.size === 0 &&
        json &&
        typeof json === "object" &&
        !Array.isArray(json)
      ) {
        const dateKeys = Object.keys(json).filter((k) => /^\d{4}-\d{2}-\d{2}/.test(k));
        if (dateKeys.length > 0) {
          for (const k of dateKeys) {
            const entry = json[k];
            if (!entry || typeof entry !== "object") continue;
            const m = extractMetricsFromObject(entry);
            const rec: RecordEntry = {
              date: normalizeRecordDate(k, todayStr),
              weight: m.weight,
              height: m.height,
              bodyFatPct: m.bodyFatPct,
              steps: m.steps,
              caloriesBurned: m.caloriesBurned,
              waterIntake: m.waterIntake,
              activeMinutes: m.activeMinutes,
              avgWalkingSpeed: m.avgWalkingSpeed,
              heartRate: m.heartRate,
              spo2: m.spo2,
              skinTempC: m.skinTempC,
              hrv: m.hrv,
              sleepHours: m.sleepHours,
              recoveryScore: m.recoveryScore,
              vo2Max: m.vo2Max,
            };
            if (hasAnyRecordMetric(rec)) mergeRecordIntoMap(recordMap, rec);
          }
        }
      }

      // Format D: Generic arrays or single nested object
      if (recordMap.size === 0) {
        const candidateList: any[] = Array.isArray(json)
          ? json
          : Array.isArray(json?.records)
          ? json.records
          : Array.isArray(json?.entries)
          ? json.entries
          : Array.isArray(json?.history)
          ? json.history
          : Array.isArray(json?.daily)
          ? json.daily
          : Array.isArray(json?.days)
          ? json.days
          : Array.isArray(json?.summaries)
          ? json.summaries
          : Array.isArray(json?.data?.metrics)
          ? json.data.metrics
          : Array.isArray(json?.data)
          ? json.data
          : [json?.data?.metrics || json?.metrics || json?.data || json?.summary || json?.profile || json];

        candidateList.forEach((entry, idx) => {
          if (!entry || typeof entry !== "object") return;
          const fallbackDate = new Date(Date.now() - (candidateList.length - 1 - idx) * 86400000)
            .toISOString()
            .split("T")[0];

          // Support long-format entries: { date, type/metric/name, value/qty }
          const metricTag = entry.type ?? entry.metric ?? entry.name;
          const metricVal = entry.value ?? entry.qty;
          if (typeof metricTag === "string" && metricVal !== undefined && metricVal !== null) {
            const num = Number(String(metricVal).replace(/,/g, ""));
            if (Number.isFinite(num)) {
              const d = normalizeRecordDate(
                entry.date ?? entry.startDate ?? entry.timestamp ?? entry.day,
                fallbackDate
              );
              const existing = recordMap.get(d) ?? { date: d };
              if (applyMetricByName(existing, metricTag, num, true)) {
                recordMap.set(d, existing);
                return;
              }
            }
          }

          const m = extractMetricsFromObject(entry);
          const date = normalizeRecordDate(m.dateRaw, fallbackDate);
          const rec: RecordEntry = {
            date,
            weight: m.weight,
            height: m.height,
            bodyFatPct: m.bodyFatPct,
            steps: m.steps,
            caloriesBurned: m.caloriesBurned,
            waterIntake: m.waterIntake,
            activeMinutes: m.activeMinutes,
            avgWalkingSpeed: m.avgWalkingSpeed,
            heartRate: m.heartRate,
            spo2: m.spo2,
            skinTempC: m.skinTempC,
            hrv: m.hrv,
            sleepHours: m.sleepHours,
            recoveryScore: m.recoveryScore,
            vo2Max: m.vo2Max,
          };

          if (hasAnyRecordMetric(rec)) {
            mergeRecordIntoMap(recordMap, rec);
          }

          if (m.age !== undefined) age = m.age;
          if (m.gender !== undefined) gender = m.gender;
          if (m.height !== undefined) height = m.height;
        });
      }
    } else if (isCsv || trimmed.includes(",") || trimmed.includes(";") || trimmed.includes("\t")) {
      detectedType = "csv";
      const lines = trimmed
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);
      if (lines.length < 2) {
        throw new Error("CSV file must include a header row and at least one data row.");
      }

      const delimiter = detectCsvDelimiter(lines[0]);
      const headers = parseCsvRow(lines[0], delimiter).map((h) =>
        h.replace(/^\uFEFF/, "").toLowerCase().trim()
      );
      const dataLines = lines.slice(1);

      // Detect long-format CSV (e.g., date, metric/type/name, value/qty)
      const dateCol = headers.findIndex(
        (h) => h.includes("date") || h === "day" || h.includes("timestamp") || h.includes("recorded")
      );
      const typeCol = headers.findIndex(
        (h) => h === "type" || h === "metric" || h === "name" || h.includes("metric_name")
      );
      const valCol = headers.findIndex(
        (h) => h === "value" || h === "qty" || h === "amount" || h === "reading"
      );

      if (typeCol >= 0 && valCol >= 0) {
        dataLines.forEach((line, idx) => {
          const cols = parseCsvRow(line, delimiter);
          const metricName = cols[typeCol];
          const rawStr = cols[valCol];
          if (!metricName || !rawStr) return;
          const num = parseFloat(rawStr.replace(/,/g, ""));
          if (!Number.isFinite(num)) return;
          const fallbackDate = new Date(Date.now() - (dataLines.length - 1 - idx) * 86400000)
            .toISOString()
            .split("T")[0];
          const d = dateCol >= 0 ? normalizeRecordDate(cols[dateCol], fallbackDate) : todayStr;
          const existing = recordMap.get(d) ?? { date: d };
          if (applyMetricByName(existing, metricName, num, true)) {
            recordMap.set(d, existing);
          }
        });
      }

      // Standard wide-format CSV (also fallback if long-format produced nothing)
      if (recordMap.size === 0) {
        dataLines.forEach((line, idx) => {
          const values = parseCsvRow(line, delimiter);
          const fallbackDate = new Date(Date.now() - (dataLines.length - 1 - idx) * 86400000)
            .toISOString()
            .split("T")[0];
          const row: RecordEntry = { date: fallbackDate };
          let hasMetric = false;

          headers.forEach((h, colIdx) => {
            const raw = values[colIdx];
            if (!raw) return;

            if (
              h.includes("date") ||
              h === "day" ||
              h.includes("timestamp") ||
              h.includes("recorded")
            ) {
              row.date = normalizeRecordDate(raw, row.date);
              return;
            }
            if (h.includes("gender") || h.includes("sex")) {
              const g = raw.toLowerCase();
              if (g === "male" || g === "female" || g === "other") gender = g;
              return;
            }

            const cleaned = raw.replace(/,/g, "").match(/-?\d+(\.\d+)?/);
            if (!cleaned) return;
            const num = parseFloat(cleaned[0]);
            if (!Number.isFinite(num)) return;

            if (h === "age" && num >= 5 && num <= 120) {
              age = Math.round(num);
              return;
            }
            if (h.includes("height") && num > 80 && num < 250) {
              row.height = Math.round(num);
              height = row.height;
              return;
            }

            if (applyMetricByName(row, h, num, false)) {
              hasMetric = true;
            }
          });

          if (hasMetric) {
            mergeRecordIntoMap(recordMap, row);
          }
        });
      }
    } else {
      throw new Error(
        "Unsupported file format. Please upload a .JSON, .CSV, or .PDF health data file."
      );
    }
  }

  const importedRecords = Array.from(recordMap.values()).sort((a, b) =>
    a.date.localeCompare(b.date)
  );

  // Pull the latest available value for each metric across importedRecords so no partial latest row hides earlier metrics
  for (let i = importedRecords.length - 1; i >= 0; i--) {
    const rec = importedRecords[i];
    if (weight === undefined && rec.weight !== undefined) weight = rec.weight;
    if (height === undefined && rec.height !== undefined) height = rec.height;
    if (bodyFatPct === undefined && rec.bodyFatPct !== undefined) bodyFatPct = rec.bodyFatPct;
    if (steps === undefined && rec.steps !== undefined) steps = rec.steps;
    if (caloriesBurned === undefined && rec.caloriesBurned !== undefined) caloriesBurned = rec.caloriesBurned;
    if (waterIntake === undefined && rec.waterIntake !== undefined) waterIntake = rec.waterIntake;
    if (activeMinutes === undefined && rec.activeMinutes !== undefined) activeMinutes = rec.activeMinutes;
    if (avgWalkingSpeed === undefined && rec.avgWalkingSpeed !== undefined) avgWalkingSpeed = rec.avgWalkingSpeed;
    if (heartRate === undefined && rec.heartRate !== undefined) heartRate = rec.heartRate;
    if (spo2 === undefined && rec.spo2 !== undefined) spo2 = rec.spo2;
    if (skinTempC === undefined && rec.skinTempC !== undefined) skinTempC = rec.skinTempC;
    if (hrv === undefined && rec.hrv !== undefined) hrv = rec.hrv;
    if (sleepHours === undefined && rec.sleepHours !== undefined) sleepHours = rec.sleepHours;
    if (recoveryScore === undefined && rec.recoveryScore !== undefined) recoveryScore = rec.recoveryScore;
    if (vo2Max === undefined && rec.vo2Max !== undefined) vo2Max = rec.vo2Max;
  }

  const finalWeight = weight ?? currentProfile.weight;
  const finalHeight = height ?? currentProfile.height;
  const finalAge = age ?? currentProfile.age;
  const finalGender = gender ?? currentProfile.gender;
  const bmi = Number((finalWeight / Math.pow(finalHeight / 100, 2)).toFixed(1));
  const resolvedBodyFat = bodyFatPct ?? calculateClinicalBodyFat(bmi, finalAge, finalGender);

  const labelPrefix = sourceLabel
    ? `${sourceLabel} (${file.name})`
    : `Uploaded File (${file.name})`;

  return {
    sourceName: labelPrefix,
    sourceType: "health_file",
    fileType: detectedType,
    summaryNote:
      summaryNote ||
      (importedRecords.length > 1
        ? `Analyzed ${importedRecords.length} dated records (${importedRecords[0].date} to ${importedRecords[importedRecords.length - 1].date}).`
        : importedRecords.length === 1
        ? `Analyzed health readings for ${importedRecords[0].date}.`
        : undefined),
    highlights,
    labMarkers,
    weight,
    height,
    age,
    gender,
    bmi,
    bodyFatPct: resolvedBodyFat,
    steps,
    caloriesBurned,
    waterIntake,
    activeMinutes,
    avgWalkingSpeed,
    heartRate,
    spo2,
    skinTempC,
    hrv,
    sleepHours,
    recoveryScore,
    vo2Max,
    records: importedRecords.length > 0 ? importedRecords : undefined,
    timestamp: new Date().toISOString(),
  };
}

/**
 * Triggers a direct browser download of the user's health data in JSON or CSV format.
 */
export function downloadHealthDataReport(
  userProfile: UserProfile,
  dailyLog: DailyLog | null,
  format: "json" | "csv"
) {
  const bmi = Number((userProfile.weight / Math.pow(userProfile.height / 100, 2)).toFixed(1));
  const bodyFatPct =
    userProfile.bodyFatPct || calculateClinicalBodyFat(bmi, userProfile.age, userProfile.gender);

  const record = {
    exportTimestamp: new Date().toISOString(),
    sourceName: userProfile.connectedDeviceName || "VitalityAI Profile",
    userId: userProfile.userId,
    name: userProfile.name,
    age: userProfile.age,
    gender: userProfile.gender,
    heightCm: userProfile.height,
    weightKg: userProfile.weight,
    targetWeightKg: userProfile.targetWeight,
    bmi,
    bodyFatPct,
    heartRateBpm: dailyLog?.heartRate ?? userProfile.heartRate ?? "",
    spo2Pct: dailyLog?.spo2 ?? userProfile.spo2 ?? "",
    stepsToday: dailyLog?.steps ?? 0,
    stepGoal: userProfile.stepGoal,
    caloriesBurnedKcal: dailyLog?.caloriesBurned ?? 0,
    caloriesConsumedKcal: dailyLog?.caloriesConsumed ?? 0,
    calorieGoalKcal: userProfile.calorieGoal,
    waterIntakeMl: dailyLog?.waterIntake ?? 0,
    waterGoalMl: userProfile.waterGoal,
    activeMinutes: dailyLog?.activeMinutes ?? 0,
    avgWalkingSpeedKmh: dailyLog?.avgWalkingSpeed ?? 0,
  };

  let content = "";
  let mimeType = "application/json";
  let ext = "json";

  if (format === "json") {
    content = JSON.stringify(record, null, 2);
  } else {
    mimeType = "text/csv;charset=utf-8;";
    ext = "csv";
    const headers = Object.keys(record).join(",");
    const values = Object.values(record)
      .map((v) => `"${String(v).replace(/"/g, '""')}"`)
      .join(",");
    content = `${headers}\n${values}\n`;
  }

  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `vitality_health_data_${new Date().toISOString().split("T")[0]}.${ext}`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
