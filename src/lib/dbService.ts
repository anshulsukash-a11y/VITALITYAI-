import { doc, getDoc, setDoc, updateDoc, collection, getDocs, limit, query } from "firebase/firestore";
import { db, auth, OperationType, buildFirestoreErrorInfo } from "./firebase";
import {
  UserProfile,
  DailyLog,
  WalkEntry,
  ExercisePlan,
  FoodAnalysis,
  WearableHealthPayload,
} from "../types";

// Only hit Firestore when a real Firebase Auth user is signed in
function hasAuthenticatedUser(uid: string): boolean {
  return Boolean(auth.currentUser && auth.currentUser.uid === uid);
}

// Strip undefined fields so Firestore setDoc never throws "Unsupported field value: undefined"
function cleanFirestoreData<T extends Record<string, any>>(obj: T): T {
  const cleaned: Record<string, any> = {};
  for (const [key, value] of Object.entries(obj)) {
    if (value !== undefined) {
      cleaned[key] = value;
    }
  }
  return cleaned as T;
}

function logFirestoreWarning(error: unknown, op: OperationType, path: string) {
  const info = buildFirestoreErrorInfo(error, op, path);
  console.warn("Firestore Error (falling back to local copy):", JSON.stringify(info));
}

// 1. User Profile Helpers
export async function safeGetProfile(uid: string): Promise<UserProfile | null> {
  if (hasAuthenticatedUser(uid)) {
    const path = `users/${uid}`;
    try {
      const profileRef = doc(db, "users", uid);
      const snap = await getDoc(profileRef);
      if (snap.exists()) {
        const data = snap.data() as UserProfile;
        localStorage.setItem(`vitality_profile_${uid}`, JSON.stringify(cleanFirestoreData(data)));
        return data;
      }
    } catch (err) {
      logFirestoreWarning(err, OperationType.GET, path);
    }
  }

  const local = localStorage.getItem(`vitality_profile_${uid}`);
  return local ? JSON.parse(local) : null;
}

export async function safeSaveProfile(uid: string, profile: UserProfile): Promise<void> {
  const cleanedProfile = cleanFirestoreData(profile);
  localStorage.setItem(`vitality_profile_${uid}`, JSON.stringify(cleanedProfile));

  if (hasAuthenticatedUser(uid)) {
    const path = `users/${uid}`;
    try {
      const profileRef = doc(db, "users", uid);
      await setDoc(profileRef, cleanedProfile, { merge: true });
    } catch (err) {
      logFirestoreWarning(err, OperationType.WRITE, path);
    }
  }
}

// 2. Daily Log Helpers
export async function safeGetDailyLog(uid: string, date: string): Promise<DailyLog | null> {
  if (hasAuthenticatedUser(uid)) {
    const path = `users/${uid}/dailyLogs/${date}`;
    try {
      const dailyLogRef = doc(db, "users", uid, "dailyLogs", date);
      const snap = await getDoc(dailyLogRef);
      if (snap.exists()) {
        return snap.data() as DailyLog;
      }
    } catch (err) {
      logFirestoreWarning(err, OperationType.GET, path);
    }
  }

  const localLogsStr = localStorage.getItem(`vitality_daily_logs_${uid}`);
  if (localLogsStr) {
    const logs = JSON.parse(localLogsStr);
    return logs[date] || null;
  }
  return null;
}

export async function safeSaveDailyLog(uid: string, date: string, log: DailyLog): Promise<void> {
  const cleanedLog = cleanFirestoreData(log);
  const localLogsStr = localStorage.getItem(`vitality_daily_logs_${uid}`) || "{}";
  const logs = JSON.parse(localLogsStr);
  logs[date] = cleanedLog;
  localStorage.setItem(`vitality_daily_logs_${uid}`, JSON.stringify(logs));

  if (hasAuthenticatedUser(uid)) {
    const path = `users/${uid}/dailyLogs/${date}`;
    try {
      const dailyLogRef = doc(db, "users", uid, "dailyLogs", date);
      await setDoc(dailyLogRef, cleanedLog, { merge: true });
    } catch (err) {
      logFirestoreWarning(err, OperationType.WRITE, path);
    }
  }
}

export async function safeSaveDailyLogsBatch(uid: string, logsToSave: DailyLog[]): Promise<void> {
  if (!logsToSave || logsToSave.length === 0) return;

  const localLogsStr = localStorage.getItem(`vitality_daily_logs_${uid}`) || "{}";
  const logs: Record<string, DailyLog> = JSON.parse(localLogsStr);
  const cleanedBatch = logsToSave.map((l) => {
    const cleaned = cleanFirestoreData(l);
    logs[cleaned.date] = cleaned;
    return cleaned;
  });
  localStorage.setItem(`vitality_daily_logs_${uid}`, JSON.stringify(logs));

  if (hasAuthenticatedUser(uid)) {
    // Cap parallel cloud writes to the 90 most recent imported days to prevent throttling
    const recent = [...cleanedBatch]
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 90);
    await Promise.all(
      recent.map(async (cleanedLog) => {
        const path = `users/${uid}/dailyLogs/${cleanedLog.date}`;
        try {
          const dailyLogRef = doc(db, "users", uid, "dailyLogs", cleanedLog.date);
          await setDoc(dailyLogRef, cleanedLog, { merge: true });
        } catch (err) {
          logFirestoreWarning(err, OperationType.WRITE, path);
        }
      })
    );
  }
}

export async function safeGetDailyLogs(uid: string): Promise<DailyLog[]> {
  const byDate = new Map<string, DailyLog>();

  // Always seed from localStorage copy first so recently imported records are never lost
  const localLogsStr = localStorage.getItem(`vitality_daily_logs_${uid}`);
  if (localLogsStr) {
    try {
      const localLogs = JSON.parse(localLogsStr) as Record<string, DailyLog>;
      for (const item of Object.values(localLogs)) {
        if (item?.date) {
          byDate.set(item.date, item);
        }
      }
    } catch {
      // Ignore malformed localStorage cache
    }
  }

  if (hasAuthenticatedUser(uid)) {
    const path = `users/${uid}/dailyLogs`;
    try {
      const logsColl = query(collection(db, "users", uid, "dailyLogs"), limit(180));
      const snap = await getDocs(logsColl);
      for (const d of snap.docs) {
        const cloudLog = d.data() as DailyLog;
        if (!cloudLog?.date) continue;
        const localLog = byDate.get(cloudLog.date);
        if (
          !localLog ||
          (cloudLog.lastUpdated || "") >= (localLog.lastUpdated || "")
        ) {
          byDate.set(cloudLog.date, cloudLog);
        }
      }
    } catch (err) {
      logFirestoreWarning(err, OperationType.LIST, path);
    }
  }

  return Array.from(byDate.values()).sort((a, b) => a.date.localeCompare(b.date));
}

// 3. Walk Entry Helpers
export async function safeGetWalkEntries(uid: string): Promise<WalkEntry[]> {
  if (hasAuthenticatedUser(uid)) {
    const path = `users/${uid}/walkEntries`;
    try {
      const walksColl = query(collection(db, "users", uid, "walkEntries"), limit(50));
      const snap = await getDocs(walksColl);
      return snap.docs.map((d) => d.data() as WalkEntry);
    } catch (err) {
      logFirestoreWarning(err, OperationType.LIST, path);
    }
  }

  const localWalksStr = localStorage.getItem(`vitality_walks_${uid}`);
  return localWalksStr ? JSON.parse(localWalksStr) : [];
}

export async function safeSaveWalkEntry(uid: string, entry: WalkEntry): Promise<void> {
  const cleanedEntry = cleanFirestoreData(entry);
  const localWalksStr = localStorage.getItem(`vitality_walks_${uid}`) || "[]";
  const walks: WalkEntry[] = JSON.parse(localWalksStr);
  const filtered = walks.filter((w) => w.walkId !== cleanedEntry.walkId);
  filtered.push(cleanedEntry);
  localStorage.setItem(`vitality_walks_${uid}`, JSON.stringify(filtered));

  if (hasAuthenticatedUser(uid)) {
    const path = `users/${uid}/walkEntries/${cleanedEntry.walkId}`;
    try {
      const walkEntryRef = doc(db, "users", uid, "walkEntries", cleanedEntry.walkId);
      await setDoc(walkEntryRef, cleanedEntry, { merge: true });
    } catch (err) {
      logFirestoreWarning(err, OperationType.WRITE, path);
    }
  }
}

// 4. Exercise Plan Helpers
export async function safeGetExercisePlans(uid: string): Promise<ExercisePlan[]> {
  if (hasAuthenticatedUser(uid)) {
    const path = `users/${uid}/exercisePlans`;
    try {
      const plansColl = query(collection(db, "users", uid, "exercisePlans"), limit(30));
      const snap = await getDocs(plansColl);
      return snap.docs.map((d) => d.data() as ExercisePlan);
    } catch (err) {
      logFirestoreWarning(err, OperationType.LIST, path);
    }
  }

  const localPlansStr = localStorage.getItem(`vitality_plans_${uid}`);
  return localPlansStr ? JSON.parse(localPlansStr) : [];
}

export async function safeSaveExercisePlan(uid: string, plan: ExercisePlan): Promise<void> {
  const cleanedPlan = cleanFirestoreData(plan);
  const localPlansStr = localStorage.getItem(`vitality_plans_${uid}`) || "[]";
  let plans: ExercisePlan[] = JSON.parse(localPlansStr);
  const existingIdx = plans.findIndex((p) => p.planId === cleanedPlan.planId);
  if (existingIdx > -1) {
    plans[existingIdx] = cleanedPlan;
  } else {
    plans.push(cleanedPlan);
  }
  localStorage.setItem(`vitality_plans_${uid}`, JSON.stringify(plans));

  if (hasAuthenticatedUser(uid)) {
    const path = `users/${uid}/exercisePlans/${cleanedPlan.planId}`;
    try {
      const planRef = doc(db, "users", uid, "exercisePlans", cleanedPlan.planId);
      await setDoc(planRef, cleanedPlan, { merge: true });
    } catch (err) {
      logFirestoreWarning(err, OperationType.WRITE, path);
    }
  }
}

export async function safeDeactivateAllPlansExcept(uid: string, planId: string): Promise<void> {
  const localPlansStr = localStorage.getItem(`vitality_plans_${uid}`) || "[]";
  let plans: ExercisePlan[] = JSON.parse(localPlansStr);
  plans = plans.map((p) => {
    if (p.planId !== planId) {
      return { ...p, isActive: false };
    }
    return p;
  });
  localStorage.setItem(`vitality_plans_${uid}`, JSON.stringify(plans));

  if (hasAuthenticatedUser(uid)) {
    const path = `users/${uid}/exercisePlans`;
    try {
      const plansColl = query(collection(db, "users", uid, "exercisePlans"), limit(30));
      const snap = await getDocs(plansColl);
      const batchPromises = snap.docs.map(async (d) => {
        if (d.id !== planId) {
          const ref = doc(db, "users", uid, "exercisePlans", d.id);
          return updateDoc(ref, { isActive: false });
        }
      });
      await Promise.all(batchPromises);
    } catch (err) {
      logFirestoreWarning(err, OperationType.UPDATE, path);
    }
  }
}

// 5. Food Analysis Helpers
export async function safeGetFoodAnalyses(uid: string): Promise<FoodAnalysis[]> {
  if (hasAuthenticatedUser(uid)) {
    const path = `users/${uid}/foodAnalyses`;
    try {
      const foodsColl = query(collection(db, "users", uid, "foodAnalyses"), limit(50));
      const snap = await getDocs(foodsColl);
      return snap.docs.map((d) => d.data() as FoodAnalysis);
    } catch (err) {
      logFirestoreWarning(err, OperationType.LIST, path);
    }
  }

  const localFoodsStr = localStorage.getItem(`vitality_foods_${uid}`);
  return localFoodsStr ? JSON.parse(localFoodsStr) : [];
}

export async function safeSaveFoodAnalysis(uid: string, analysis: FoodAnalysis): Promise<void> {
  const cleanedAnalysis = cleanFirestoreData(analysis);
  const localFoodsStr = localStorage.getItem(`vitality_foods_${uid}`) || "[]";
  const foods = JSON.parse(localFoodsStr);
  foods.push(cleanedAnalysis);
  localStorage.setItem(`vitality_foods_${uid}`, JSON.stringify(foods));

  if (hasAuthenticatedUser(uid)) {
    const path = `users/${uid}/foodAnalyses/${cleanedAnalysis.analysisId}`;
    try {
      const foodRef = doc(db, "users", uid, "foodAnalyses", cleanedAnalysis.analysisId);
      await setDoc(foodRef, cleanedAnalysis, { merge: true });
    } catch (err) {
      logFirestoreWarning(err, OperationType.WRITE, path);
    }
  }
}

// 6. Persistent Health Data Sync Session Helpers
export function getSavedWearableSession(uid: string): {
  payload: WearableHealthPayload | null;
  gattLogs: string[];
} {
  try {
    const raw =
      localStorage.getItem(`vitality_health_session_${uid}`) ||
      localStorage.getItem(`vitality_ble_session_${uid}`);
    if (raw) {
      return JSON.parse(raw);
    }
  } catch (err) {
    console.warn("Failed to read saved health sync session:", err);
  }
  return { payload: null, gattLogs: [] };
}

export function saveWearableSession(
  uid: string,
  payload: WearableHealthPayload | null,
  gattLogs: string[]
): void {
  try {
    if (!payload) {
      localStorage.removeItem(`vitality_health_session_${uid}`);
      localStorage.removeItem(`vitality_ble_session_${uid}`);
      return;
    }
    localStorage.setItem(
      `vitality_health_session_${uid}`,
      JSON.stringify({ payload: cleanFirestoreData(payload), gattLogs })
    );
  } catch (err) {
    console.warn("Failed to save health sync session:", err);
  }
}
