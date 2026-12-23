export interface UserProfile {
  userId: string;
  name: string;
  age: number;
  gender: string;
  height: number; // in cm
  weight: number; // in kg
  bmi: number;
  bodyFatPct?: number;
  heartRate?: number; // resting/live bpm
  spo2?: number; // blood oxygen %
  connectedDeviceName?: string;
  lastHealthSync?: string;
  activityLevel: "sedentary" | "light" | "moderate" | "active" | "very_active";
  targetWeight: number; // in kg
  stepGoal: number;
  waterGoal: number; // in ml
  calorieGoal: number; // in kcal
  createdAt: string;
}

export interface DailyLog {
  logId: string; // YYYY-MM-DD
  userId: string;
  date: string; // YYYY-MM-DD
  steps: number;
  waterIntake: number; // in ml
  caloriesBurned: number; // kcal
  caloriesConsumed: number; // kcal
  activeMinutes: number;
  avgWalkingSpeed: number; // km/h
  heartRate?: number; // bpm
  spo2?: number; // %
  skinTempC?: number; // °C
  hrv?: number; // ms
  sleepHours?: number; // hours
  recoveryScore?: number; // 0-100
  vo2Max?: number;
  weight?: number; // kg
  syncSource?: string;
  lastUpdated: string;
}

export interface ImportedHealthRecord {
  date: string; // YYYY-MM-DD
  weight?: number;
  height?: number;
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
}

export interface LabBiomarker {
  name: string;
  value: string;
  unit?: string;
  referenceRange?: string;
  status?: "normal" | "high" | "low";
}

export interface WearableHealthPayload {
  sourceName: string;
  sourceType: "manual" | "google_cloud" | "health_file";
  weight?: number; // kg
  height?: number; // cm
  age?: number;
  gender?: string;
  bmi?: number;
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
  fileType?: "json" | "csv" | "pdf";
  summaryNote?: string;
  highlights?: string[];
  labMarkers?: LabBiomarker[];
  records?: ImportedHealthRecord[];
  timestamp: string;
}

export interface WaterEntry {
  entryId: string;
  userId: string;
  amount: number; // ml
  timestamp: string;
}

export interface WalkEntry {
  walkId: string;
  userId: string;
  durationSeconds: number;
  steps: number;
  averageSpeed: number; // km/h
  distanceKm: number;
  calories: number;
  timestamp: string;
}

export interface Exercise {
  name: string;
  sets: number;
  reps: number;
  durationSeconds?: number;
  category: string;
  completedDays?: { [key: string]: boolean }; // date-string map
}

export interface ExercisePlan {
  planId: string;
  userId: string;
  title: string;
  description: string;
  durationWeeks: number;
  difficulty: "Beginner" | "Intermediate" | "Advanced";
  exercises: Exercise[];
  createdAt: string;
  isActive: boolean;
}

export interface FoodComponentItem {
  name: string;
  quantity: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

export interface FoodAnalysis {
  analysisId: string;
  userId: string;
  imageUrl?: string;
  foodName: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber?: number;
  dietType: string;
  portionSize: string;
  cuisineRegion?: string;
  cookingMethod?: string;
  glycemicIndex?: "Low" | "Medium" | "High";
  spiceLevel?: "Mild" | "Medium" | "Medium-Hot" | "Fiery";
  confidenceScore?: number;
  isIndianFood?: boolean;
  detectedItems?: FoodComponentItem[];
  isHealthy: boolean;
  isHealthyReason: string;
  recommendation: string;
  timestamp: string;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
}
