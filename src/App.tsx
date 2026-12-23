import React, { useState, useEffect, useRef } from "react";
import { auth, ensureUserSession, db, isFallbackMode, signInWithGoogle, logOut, getFriendlyAuthError } from "./lib/firebase";
import { User } from "firebase/auth";
import { collection, addDoc } from "firebase/firestore";
import { UserProfile, DailyLog, WalkEntry, WaterEntry, ExercisePlan, FoodAnalysis, ChatMessage, WearableHealthPayload } from "./types";
import {
  safeGetProfile,
  safeSaveProfile,
  safeGetDailyLog,
  safeSaveDailyLog,
  safeSaveDailyLogsBatch,
  safeGetDailyLogs,
  safeGetWalkEntries,
  safeSaveWalkEntry,
  safeGetExercisePlans,
  safeSaveExercisePlan,
  safeDeactivateAllPlansExcept,
  safeGetFoodAnalyses,
  safeSaveFoodAnalysis,
  getSavedWearableSession,
  saveWearableSession,
} from "./lib/dbService";
import { Dumbbell, Activity, Bot, Utensils, RefreshCw, Footprints, AlertCircle, X } from "lucide-react";
import BMIWidget from "./components/BMIWidget";
import Dashboard from "./components/Dashboard";
import AIChatbot from "./components/AIChatbot";
import WorkoutPlan from "./components/WorkoutPlan";
import FoodAnalyzer from "./components/FoodAnalyzer";
import { PWAInstallButton } from "./components/PWAInstallButton";
import { OfflineIndicator } from "./components/OfflineIndicator";
import { ExportHealthPdfModal } from "./components/ExportHealthPdfModal";

const TABS = [
  { id: "dashboard", label: "Dashboard", icon: Footprints },
  { id: "bmi", label: "BMI & Diagnostics", icon: Activity },
  { id: "coach", label: "AI Personal Trainer", icon: Bot },
  { id: "workout", label: "Workout Circuit", icon: Dumbbell },
  { id: "nutrition", label: "Food Calorie Vision", icon: Utensils },
];

export default function App() {
  const [activeTab, setActiveTab] = useState("dashboard");
  const [userId, setUserId] = useState<string | null>(null);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [dailyLog, setDailyLog] = useState<DailyLog | null>(null);
  const [isLocalMode, setIsLocalMode] = useState(false);
  
  // Lists
  const [historyLogs, setHistoryLogs] = useState<DailyLog[]>([]);
  const [walkEntries, setWalkEntries] = useState<WalkEntry[]>([]);
  const [activePlan, setActivePlan] = useState<ExercisePlan | null>(null);
  const [foodHistory, setFoodHistory] = useState<FoodAnalysis[]>([]);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [connectedWearable, setConnectedWearable] = useState<WearableHealthPayload | null>(null);
  const [healthSyncLogs, setHealthSyncLogs] = useState<string[]>([]);

  // Refs prevent stale closures / batching races during rapid updates
  const userProfileRef = useRef<UserProfile | null>(null);
  const dailyLogRef = useRef<DailyLog | null>(null);
  const healthSyncLogsRef = useRef<string[]>([]);

  useEffect(() => {
    userProfileRef.current = userProfile;
  }, [userProfile]);
  useEffect(() => {
    dailyLogRef.current = dailyLog;
  }, [dailyLog]);
  useEffect(() => {
    healthSyncLogsRef.current = healthSyncLogs;
  }, [healthSyncLogs]);

  // Status flags
  const [isLoading, setIsLoading] = useState(true);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [authError, setAuthError] = useState<{
    code: string;
    message: string;
    actionHint?: string;
  } | null>(null);
  const [isChatLoading, setIsChatLoading] = useState(false);
  const [showExportPdfModal, setShowExportPdfModal] = useState(false);

  const todayStr = new Date().toISOString().split("T")[0];

  // 1. Authenticate user (Google Auth or local guest session) & retrieve/initialize metrics
  useEffect(() => {
    const unsubscribe = ensureUserSession(async (uid, user) => {
      setUserId(uid);
      setFirebaseUser(user);
      setIsLocalMode(isFallbackMode || !user);
      if (user) {
        setAuthError(null);
      }
      await loadOrCreateUserData(uid, user);
    });
    return () => {
      if (typeof unsubscribe === "function") unsubscribe();
    };
  }, []);

  const handleGoogleSignIn = async (withFitnessScopes = false) => {
    setAuthError(null);
    setIsSigningIn(true);
    try {
      const { user } = await signInWithGoogle(withFitnessScopes);
      if (user) {
        setUserId(user.uid);
        setFirebaseUser(user);
        setIsLocalMode(false);
        setAuthError(null);
      }
    } catch (err: any) {
      const friendly = getFriendlyAuthError(err);
      setAuthError(friendly);
      console.warn("Google sign-in error:", friendly.code, err);
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    setAuthError(null);
    try {
      await logOut();
    } catch (err: any) {
      console.warn("Sign-out notification:", err);
      setAuthError(getFriendlyAuthError(err));
    }
  };

  const loadOrCreateUserData = async (uid: string, user: User | null = null) => {
    setIsLoading(true);
    try {
      // a. Get/Set user profile
      let profileData = await safeGetProfile(uid);

      if (!profileData) {
        profileData = {
          userId: uid,
          name: user?.displayName || "Athlete",
          age: 26,
          gender: "male",
          height: 178,
          weight: 74,
          bmi: 23.4,
          activityLevel: "moderate",
          targetWeight: 70,
          stepGoal: 10000,
          waterGoal: 2500,
          calorieGoal: 2300,
          createdAt: new Date().toISOString(),
        };
        await safeSaveProfile(uid, profileData);
      } else if (user?.displayName && profileData.name === "Athlete") {
        profileData.name = user.displayName;
        await safeSaveProfile(uid, profileData);
      }
      setUserProfile(profileData);

      // b. Get/Set Daily Log for Today
      let logData = await safeGetDailyLog(uid, todayStr);

      if (!logData) {
        logData = {
          logId: todayStr,
          userId: uid,
          date: todayStr,
          steps: 4200, // Pre-load standard baseline steps to make the screen look alive
          waterIntake: 750, // Preloaded some hydration
          caloriesBurned: 180,
          caloriesConsumed: 0,
          activeMinutes: 15,
          avgWalkingSpeed: 5.2,
          lastUpdated: new Date().toISOString(),
        };
        await safeSaveDailyLog(uid, todayStr, logData);
      }
      setDailyLog(logData);

      // c. Restore previously synced health data session
      const savedSession = getSavedWearableSession(uid);
      if (savedSession.payload) {
        setConnectedWearable(savedSession.payload);
        setHealthSyncLogs(savedSession.gattLogs || []);
      } else {
        setConnectedWearable(null);
        setHealthSyncLogs([]);
      }

      // d. Load lists (Walk log entries, food analyses, workout plans, and daily summaries)
      await refreshHistory(uid, logData);
    } catch (err) {
      console.error("Error loading user profile & logs:", err);
    } finally {
      setIsLoading(false);
    }
  };

  const refreshHistory = async (
    uid: string,
    currentDailyLog: DailyLog,
    hasRealSession?: boolean
  ) => {
    try {
      // Daily summaries for trends (Recharts)
      const fetchedLogs = await safeGetDailyLogs(uid);
      const hasImportedData =
        hasRealSession ?? Boolean(getSavedWearableSession(uid).payload);

      // Only show sample preview days for brand-new users who have not imported or logged multi-day data
      if (fetchedLogs.length <= 1 && !hasImportedData) {
        const simulated: DailyLog[] = [
          {
            logId: "2026-06-25",
            userId: uid,
            date: "2026-06-25",
            steps: 7100,
            waterIntake: 1800,
            caloriesBurned: 310,
            caloriesConsumed: 1950,
            activeMinutes: 35,
            avgWalkingSpeed: 4.8,
            lastUpdated: new Date().toISOString(),
          },
          {
            logId: "2026-06-26",
            userId: uid,
            date: "2026-06-26",
            steps: 8900,
            waterIntake: 2250,
            caloriesBurned: 380,
            caloriesConsumed: 2200,
            activeMinutes: 40,
            avgWalkingSpeed: 5.1,
            lastUpdated: new Date().toISOString(),
          },
          {
            logId: "2026-06-27",
            userId: uid,
            date: "2026-06-27",
            steps: 10400,
            waterIntake: 2600,
            caloriesBurned: 450,
            caloriesConsumed: 1800,
            activeMinutes: 48,
            avgWalkingSpeed: 5.4,
            lastUpdated: new Date().toISOString(),
          },
          {
            logId: "2026-06-28",
            userId: uid,
            date: "2026-06-28",
            steps: 5200,
            waterIntake: 1500,
            caloriesBurned: 220,
            caloriesConsumed: 2400,
            activeMinutes: 22,
            avgWalkingSpeed: 4.6,
            lastUpdated: new Date().toISOString(),
          },
          {
            logId: "2026-06-29",
            userId: uid,
            date: "2026-06-29",
            steps: 9200,
            waterIntake: 2400,
            caloriesBurned: 400,
            caloriesConsumed: 2100,
            activeMinutes: 42,
            avgWalkingSpeed: 5.2,
            lastUpdated: new Date().toISOString(),
          },
          {
            logId: "2026-06-30",
            userId: uid,
            date: "2026-06-30",
            steps: 11100,
            waterIntake: 2800,
            caloriesBurned: 490,
            caloriesConsumed: 1850,
            activeMinutes: 52,
            avgWalkingSpeed: 5.5,
            lastUpdated: new Date().toISOString(),
          },
        ];

        // Seed them into state for visualization (without spamming Firestore)
        setHistoryLogs([...simulated, currentDailyLog]);
      } else {
        setHistoryLogs(fetchedLogs);
      }

      // Walk logs
      const fetchedWalks = await safeGetWalkEntries(uid);
      const walks = fetchedWalks.sort((a, b) => b.timestamp.localeCompare(a.timestamp));
      setWalkEntries(walks);

      // Exercise Plan
      const plans = await safeGetExercisePlans(uid);
      const active = plans.find((p) => p.isActive) || null;
      setActivePlan(active);

      // Food analyses
      const fetchedFoods = await safeGetFoodAnalyses(uid);
      const foods = fetchedFoods.sort((a, b) => b.timestamp.localeCompare(a.timestamp));
      setFoodHistory(foods);

    } catch (err) {
      console.error("Error fetching subcollections:", err);
    }
  };

  // 2. State Updaters & Loggers
  const handleUpdateProfile = async (updatedFields: Partial<UserProfile>) => {
    if (!userId || !userProfile) return;
    try {
      const newProfile = { ...userProfile, ...updatedFields };
      await safeSaveProfile(userId, newProfile);
      setUserProfile(newProfile);
      console.log("Profile updated successfully!");
    } catch (err) {
      console.error("Failed to update profile:", err);
    }
  };

  const handleSyncWearableData = async (
    payload: WearableHealthPayload,
    gattLogs?: string[],
    options?: { skipHistoryRefresh?: boolean }
  ) => {
    const latestProfile = userProfileRef.current;
    if (!userId || !latestProfile) return;
    try {
      setConnectedWearable(payload);
      const nextLogs = gattLogs && gattLogs.length > 0 ? gattLogs : healthSyncLogsRef.current;
      if (gattLogs && gattLogs.length > 0) {
        healthSyncLogsRef.current = gattLogs;
        setHealthSyncLogs(gattLogs);
      }
      saveWearableSession(userId, payload, nextLogs);

      const newWeight = payload.weight ?? latestProfile.weight;
      const newHeight = payload.height ?? latestProfile.height;
      const newAge = payload.age ?? latestProfile.age;
      const newGender = payload.gender ?? latestProfile.gender;
      const newBmi = payload.bmi ?? Number((newWeight / Math.pow(newHeight / 100, 2)).toFixed(1));

      const updatedProfile: UserProfile = {
        ...latestProfile,
        weight: newWeight,
        height: newHeight,
        age: newAge,
        gender: newGender,
        bmi: newBmi,
        bodyFatPct: payload.bodyFatPct ?? latestProfile.bodyFatPct,
        heartRate: payload.heartRate ?? latestProfile.heartRate,
        spo2: payload.spo2 ?? latestProfile.spo2,
        connectedDeviceName: payload.sourceName,
        lastHealthSync: payload.timestamp,
      };
      userProfileRef.current = updatedProfile;
      setUserProfile(updatedProfile);
      await safeSaveProfile(userId, updatedProfile);

      const latestLog = dailyLogRef.current;
      if (latestLog) {
        const existingLogs = await safeGetDailyLogs(userId);
        const existingByDate = new Map<string, DailyLog>();
        for (const item of existingLogs) {
          existingByDate.set(item.date, item);
        }

        const mergedImportedLogs: DailyLog[] = [];
        if (payload.records && payload.records.length > 0) {
          for (const rec of payload.records) {
            if (!rec.date) continue;
            const prevForDate = existingByDate.get(rec.date);
            const isToday = rec.date === todayStr;
            const baseLog: DailyLog = prevForDate ?? {
              logId: rec.date,
              userId,
              date: rec.date,
              steps: isToday ? latestLog.steps : 0,
              waterIntake: isToday ? latestLog.waterIntake : 0,
              caloriesBurned: isToday ? latestLog.caloriesBurned : 0,
              caloriesConsumed: isToday ? latestLog.caloriesConsumed : 0,
              activeMinutes: isToday ? latestLog.activeMinutes : 0,
              avgWalkingSpeed: isToday ? latestLog.avgWalkingSpeed : 0,
              lastUpdated: new Date().toISOString(),
            };

            const mergedDay: DailyLog = {
              ...baseLog,
              steps: rec.steps ?? baseLog.steps,
              caloriesBurned: rec.caloriesBurned ?? baseLog.caloriesBurned,
              waterIntake: rec.waterIntake ?? baseLog.waterIntake,
              activeMinutes: rec.activeMinutes ?? baseLog.activeMinutes,
              avgWalkingSpeed: rec.avgWalkingSpeed ?? baseLog.avgWalkingSpeed,
              heartRate: rec.heartRate ?? baseLog.heartRate,
              spo2: rec.spo2 ?? baseLog.spo2,
              skinTempC: rec.skinTempC ?? baseLog.skinTempC,
              hrv: rec.hrv ?? baseLog.hrv,
              sleepHours: rec.sleepHours ?? baseLog.sleepHours,
              recoveryScore: rec.recoveryScore ?? baseLog.recoveryScore,
              vo2Max: rec.vo2Max ?? baseLog.vo2Max,
              weight: rec.weight ?? baseLog.weight,
              syncSource: payload.sourceName,
              lastUpdated: new Date().toISOString(),
            };

            existingByDate.set(rec.date, mergedDay);
            mergedImportedLogs.push(mergedDay);
          }

          await safeSaveDailyLogsBatch(userId, mergedImportedLogs);
        }

        const hasTodayInImport = Boolean(
          payload.records?.some((r) => r.date === todayStr)
        );
        const isHistoricalMultiDayOnly =
          Boolean(payload.records && payload.records.length > 0 && !hasTodayInImport);
        const todayFromImport = existingByDate.get(todayStr);

        const updatedLog: DailyLog = isHistoricalMultiDayOnly
          ? {
              ...(todayFromImport ?? latestLog),
              heartRate: payload.heartRate ?? todayFromImport?.heartRate ?? latestLog.heartRate,
              spo2: payload.spo2 ?? todayFromImport?.spo2 ?? latestLog.spo2,
              skinTempC: payload.skinTempC ?? todayFromImport?.skinTempC ?? latestLog.skinTempC,
              hrv: payload.hrv ?? todayFromImport?.hrv ?? latestLog.hrv,
              sleepHours: payload.sleepHours ?? todayFromImport?.sleepHours ?? latestLog.sleepHours,
              recoveryScore:
                payload.recoveryScore ?? todayFromImport?.recoveryScore ?? latestLog.recoveryScore,
              vo2Max: payload.vo2Max ?? todayFromImport?.vo2Max ?? latestLog.vo2Max,
              weight: payload.weight ?? todayFromImport?.weight ?? latestLog.weight,
              syncSource: payload.sourceName,
              lastUpdated: new Date().toISOString(),
            }
          : {
              ...(todayFromImport ?? latestLog),
              steps: payload.steps ?? todayFromImport?.steps ?? latestLog.steps,
              caloriesBurned:
                payload.caloriesBurned ?? todayFromImport?.caloriesBurned ?? latestLog.caloriesBurned,
              waterIntake:
                payload.waterIntake ?? todayFromImport?.waterIntake ?? latestLog.waterIntake,
              activeMinutes:
                payload.activeMinutes ?? todayFromImport?.activeMinutes ?? latestLog.activeMinutes,
              avgWalkingSpeed:
                payload.avgWalkingSpeed ?? todayFromImport?.avgWalkingSpeed ?? latestLog.avgWalkingSpeed,
              heartRate: payload.heartRate ?? todayFromImport?.heartRate ?? latestLog.heartRate,
              spo2: payload.spo2 ?? todayFromImport?.spo2 ?? latestLog.spo2,
              skinTempC: payload.skinTempC ?? todayFromImport?.skinTempC ?? latestLog.skinTempC,
              hrv: payload.hrv ?? todayFromImport?.hrv ?? latestLog.hrv,
              sleepHours: payload.sleepHours ?? todayFromImport?.sleepHours ?? latestLog.sleepHours,
              recoveryScore:
                payload.recoveryScore ?? todayFromImport?.recoveryScore ?? latestLog.recoveryScore,
              vo2Max: payload.vo2Max ?? todayFromImport?.vo2Max ?? latestLog.vo2Max,
              weight: payload.weight ?? todayFromImport?.weight ?? latestLog.weight,
              syncSource: payload.sourceName,
              lastUpdated: new Date().toISOString(),
            };

        dailyLogRef.current = updatedLog;
        setDailyLog(updatedLog);
        await safeSaveDailyLog(userId, todayStr, updatedLog);

        setHistoryLogs((prev) => {
          const byDate = new Map<string, DailyLog>();
          // Keep existing logs except old simulated June placeholder dates once real data is imported
          for (const item of prev) {
            if (!item.date.startsWith("2026-06-") || item.syncSource) {
              byDate.set(item.date, item);
            }
          }
          for (const dayLog of mergedImportedLogs) {
            byDate.set(dayLog.date, dayLog);
          }
          byDate.set(todayStr, updatedLog);
          return Array.from(byDate.values()).sort((a, b) => a.date.localeCompare(b.date));
        });

        if (!options?.skipHistoryRefresh && payload.steps && payload.steps > 500 && !isHistoricalMultiDayOnly) {
          const durationMins = payload.activeMinutes || Math.round(payload.steps / 160);
          const speed = payload.avgWalkingSpeed || updatedLog.avgWalkingSpeed || 5.3;
          const walkLog: WalkEntry = {
            walkId: `wearable_${todayStr}`,
            userId,
            durationSeconds: durationMins * 60,
            steps: payload.steps,
            averageSpeed: speed,
            distanceKm: Number(((payload.steps * 0.75) / 1000).toFixed(2)),
            calories: payload.caloriesBurned || Math.round(durationMins * 6.5),
            timestamp: payload.timestamp,
          };
          await safeSaveWalkEntry(userId, walkLog);
        }

        if (!options?.skipHistoryRefresh) {
          await refreshHistory(userId, updatedLog, true);
        }
      }
    } catch (err) {
      console.error("Failed to sync wearable health data:", err);
    }
  };

  const handleDisconnectWearable = () => {
    setConnectedWearable(null);
    setHealthSyncLogs([]);
    if (userId) {
      saveWearableSession(userId, null, []);
    }
  };

  const handleLogWater = async (amount: number) => {
    if (!userId || !dailyLog) return;
    try {
      const newWaterIntake = dailyLog.waterIntake + amount;
      
      const updatedLog = {
        ...dailyLog,
        waterIntake: newWaterIntake,
        lastUpdated: new Date().toISOString(),
      };

      await safeSaveDailyLog(userId, todayStr, updatedLog);
      setDailyLog(updatedLog);

      // Update in history list
      setHistoryLogs((prev) =>
        prev.map((log) => (log.logId === todayStr ? updatedLog : log))
      );

      // Log single water entry only when authenticated with Firebase Firestore
      if (auth.currentUser && auth.currentUser.uid === userId) {
        try {
          const waterEntryRef = collection(db, "users", userId, "waterEntries");
          const waterLog: WaterEntry = {
            entryId: "water_" + Date.now(),
            userId,
            amount,
            timestamp: new Date().toISOString(),
          };
          await addDoc(waterEntryRef, waterLog);
        } catch (err) {
          console.warn("Water entry subcollection logging failed/skipped:", err);
        }
      }

    } catch (err) {
      console.error("Failed to log water intake:", err);
    }
  };

  const handleLogWalk = async (steps: number, durationMinutes: number, speedKmh: number) => {
    if (!userId || !dailyLog) return;
    try {
      const estimatedCalorieBurn = Math.round(durationMinutes * 6.5);
      const distance = (steps * 0.75) / 1000;

      // Add single session log entry
      const walkLog: WalkEntry = {
        walkId: "walk_" + Date.now(),
        userId,
        durationSeconds: durationMinutes * 60,
        steps,
        averageSpeed: speedKmh,
        distanceKm: distance,
        calories: estimatedCalorieBurn,
        timestamp: new Date().toISOString(),
      };
      await safeSaveWalkEntry(userId, walkLog);

      // Update Daily Aggregate Log
      const totalSteps = dailyLog.steps + steps;
      const totalCalBurn = dailyLog.caloriesBurned + estimatedCalorieBurn;
      const totalMinutes = dailyLog.activeMinutes + durationMinutes;
      const avgSpeed = parseFloat(((dailyLog.avgWalkingSpeed + speedKmh) / 2).toFixed(1));

      const updatedLog = {
        ...dailyLog,
        steps: totalSteps,
        caloriesBurned: totalCalBurn,
        activeMinutes: totalMinutes,
        avgWalkingSpeed: avgSpeed,
        lastUpdated: new Date().toISOString(),
      };

      await safeSaveDailyLog(userId, todayStr, updatedLog);
      setDailyLog(updatedLog);

      // Refresh listings
      await refreshHistory(userId, updatedLog);

    } catch (err) {
      console.error("Failed to log walk session:", err);
    }
  };

  // 3. AI Coach Actions
  const handleSendMessage = async (text: string) => {
    if (!userId || !userProfile) return;

    const userMsg: ChatMessage = {
      id: "msg_" + Date.now(),
      role: "user",
      content: text,
      timestamp: new Date().toISOString(),
    };

    setChatMessages((prev) => [...prev, userMsg]);
    setIsChatLoading(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: text,
          history: chatMessages,
          userProfile,
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to contact Coach Gemini.");
      }

      const data = await response.json();

      const coachMsg: ChatMessage = {
        id: "msg_" + Date.now() + "_coach",
        role: "assistant",
        content: data.reply,
        timestamp: new Date().toISOString(),
      };

      setChatMessages((prev) => [...prev, coachMsg]);
    } catch (err: any) {
      console.error(err);
      const errorMsg: ChatMessage = {
        id: "msg_" + Date.now() + "_err",
        role: "assistant",
        content: "Sorry, I am facing connectivity issues at the moment. Please ensure that the GEMINI_API_KEY secret is correctly set in your AI Studio panel.",
        timestamp: new Date().toISOString(),
      };
      setChatMessages((prev) => [...prev, errorMsg]);
    } finally {
      setIsChatLoading(false);
    }
  };

  const handleImportWorkoutPlan = async (plan: ExercisePlan) => {
    if (!userId) return;
    try {
      // 1. Set all other plans to inactive
      await safeDeactivateAllPlansExcept(userId, plan.planId);

      // 2. Set new plan as active in database
      await safeSaveExercisePlan(userId, plan);
      setActivePlan(plan);

      // Shift to the workout tab so they can see it instantly!
      setActiveTab("workout");
    } catch (err) {
      console.error("Failed to import workout plan:", err);
    }
  };

  const handleUpdateExerciseCompleted = async (exerciseName: string, dateStr: string, completed: boolean) => {
    if (!userId || !activePlan) return;
    try {
      const updatedExercises = activePlan.exercises.map((ex) => {
        if (ex.name === exerciseName) {
          const updatedCompleted = { ...(ex.completedDays || {}) };
          if (completed) {
            updatedCompleted[dateStr] = true;
          } else {
            delete updatedCompleted[dateStr];
          }
          return { ...ex, completedDays: updatedCompleted };
        }
        return ex;
      });

      const updatedPlan = { ...activePlan, exercises: updatedExercises };
      await safeSaveExercisePlan(userId, updatedPlan);
      setActivePlan(updatedPlan);

      // Trigger active workout calories burned on complete!
      if (completed) {
        if (dailyLog) {
          const calBurnUpdate = dailyLog.caloriesBurned + 75; // average 75 kcal per completed exercise set
          const minutesUpdate = dailyLog.activeMinutes + 5; // average 5 min active duration
          const updatedLog = {
            ...dailyLog,
            caloriesBurned: calBurnUpdate,
            activeMinutes: minutesUpdate,
          };
          await safeSaveDailyLog(userId, todayStr, updatedLog);
          setDailyLog(updatedLog);
          setHistoryLogs((prev) => prev.map((l) => l.logId === todayStr ? updatedLog : l));
        }
      }

    } catch (err) {
      console.error("Failed to complete exercise set:", err);
    }
  };

  const handleClearActivePlan = async () => {
    if (!userId || !activePlan) return;
    try {
      const updatedPlan = { ...activePlan, isActive: false };
      await safeSaveExercisePlan(userId, updatedPlan);
      setActivePlan(null);
    } catch (err) {
      console.error("Failed to deactivate workout plan:", err);
    }
  };

  const handleAddFoodAnalysis = async (analysis: FoodAnalysis) => {
    if (!userId) return;
    try {
      // 1. Save to subcollection
      await safeSaveFoodAnalysis(userId, analysis);

      // 2. Update today's consumed calories
      if (dailyLog) {
        const newConsumed = dailyLog.caloriesConsumed + analysis.calories;
        const updatedLog = {
          ...dailyLog,
          caloriesConsumed: newConsumed,
          lastUpdated: new Date().toISOString(),
        };
        await safeSaveDailyLog(userId, todayStr, updatedLog);
        setDailyLog(updatedLog);
      }

      // Refresh UI state
      await refreshHistory(userId, dailyLog!);
    } catch (err) {
      console.error("Failed to add food analysis log:", err);
    }
  };

  return (
    <div className="min-h-screen bg-[#F3F4F6] text-slate-800 antialiased font-sans flex flex-col">
      
      {/* Premium Polish Header */}
      <nav className="h-16 bg-white border-b border-slate-200 px-4 sm:px-8 flex items-center justify-between gap-4 shrink-0 sticky top-0 z-40 shadow-sm">
        <div className="flex items-center gap-3 shrink-0">
          <div className="w-8 h-8 bg-cyan-600 rounded-lg flex items-center justify-center shadow-xs">
            <div className="w-4 h-4 border-2 border-white rounded-full"></div>
          </div>
          <span className="font-bold text-xl tracking-tight text-slate-900">
            Vitality<span className="text-cyan-600">AI</span>
          </span>
        </div>

        {/* Navigation Tabs - Equally spaced across the top bar */}
        <div className="hidden md:grid md:grid-cols-5 flex-1 max-w-4xl mx-auto text-sm font-medium text-slate-500 h-16">
          {TABS.map((tab) => {
            const isSelected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`h-16 w-full flex items-center justify-center text-center px-2 border-b-2 font-semibold transition-all cursor-pointer ${
                  isSelected
                    ? "text-cyan-600 border-cyan-600"
                    : "text-slate-500 border-transparent hover:text-slate-800"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <PWAInstallButton variant="header" />
          {userProfile && (
            <div className="text-right hidden lg:block shrink-0">
              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">DAILY TARGET</p>
              <p className="text-xs font-bold text-slate-900">
                {dailyLog ? Math.min(Math.round((dailyLog.steps / userProfile.stepGoal) * 100), 100) : 0}% Complete
              </p>
            </div>
          )}
        </div>
      </nav>

      {/* Mobile-only Navigation Bar - Equally spaced */}
      <div className="md:hidden bg-white border-b border-slate-200 px-2 py-2 grid grid-cols-5 gap-1 shrink-0">
        {TABS.map((tab) => {
          const isSelected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-1.5 py-2 rounded-xl text-[11px] font-bold text-center flex items-center justify-center leading-tight transition-all cursor-pointer ${
                isSelected
                  ? "bg-cyan-600 text-white shadow-xs"
                  : "bg-slate-100 hover:bg-slate-200 text-slate-600"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Main Panel Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8 space-y-8">
        
        {authError && !isLoading && (
          <div className="bg-rose-50 border border-rose-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-rose-900">
                <div className="flex items-start gap-2.5">
                  <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                  <div className="space-y-1 text-xs">
                    <p className="font-bold">
                      {authError.message}
                      {authError.code && (
                        <span className="ml-2 font-mono text-[10px] font-semibold text-rose-700 bg-rose-100 px-1.5 py-0.5 rounded">
                          {authError.code}
                        </span>
                      )}
                    </p>
                    {authError.actionHint && (
                      <p className="text-rose-700 leading-relaxed">{authError.actionHint}</p>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setAuthError(null)}
                    aria-label="Dismiss sign-in error"
                    className="p-1.5 text-rose-500 hover:text-rose-800 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
        )}

        {!isLocalMode && firebaseUser && !isLoading && (
          <div className="bg-emerald-50/90 border-l-4 border-emerald-500 p-3 sm:px-4 rounded-r-xl shadow-xs flex items-center justify-between text-xs text-emerald-900 animate-fade-in">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
              <span className="font-bold">Cloud Sync Enabled</span>
              <span className="text-emerald-700 hidden sm:inline">• Connected to Firebase Firestore as {firebaseUser.email || firebaseUser.displayName}</span>
            </div>
            <button
              onClick={handleSignOut}
              className="text-xs font-semibold text-emerald-800 hover:text-emerald-950 underline cursor-pointer"
            >
              Sign out
            </button>
          </div>
        )}

        {isLoading ? (
          <div className="h-96 flex flex-col items-center justify-center text-slate-500 space-y-3">
            <RefreshCw className="w-8 h-8 text-cyan-600 animate-spin" />
            <p className="text-sm font-semibold">Configuring zero-trust authentication & local data stores...</p>
          </div>
        ) : (
          <>
            {/* Dynamic Content Views */}
            <div className="transition-opacity duration-300">
              {activeTab === "dashboard" && userProfile && dailyLog && (
                <Dashboard
                  userProfile={userProfile}
                  dailyLog={dailyLog}
                  historyLogs={historyLogs}
                  walkEntries={walkEntries}
                  connectedWearable={connectedWearable}
                  onLogWater={handleLogWater}
                  onLogWalk={handleLogWalk}
                  onSyncWearableData={handleSyncWearableData}
                  onNavigateToBmi={() => setActiveTab("bmi")}
                  onOpenExportPdf={() => setShowExportPdfModal(true)}
                />
              )}

              {activeTab === "bmi" && userProfile && (
                <BMIWidget
                  userProfile={userProfile}
                  dailyLog={dailyLog}
                  historyLogs={historyLogs}
                  firebaseUser={firebaseUser}
                  isLocalMode={isLocalMode}
                  isSigningIn={isSigningIn}
                  authError={authError}
                  onClearAuthError={() => setAuthError(null)}
                  connectedWearable={connectedWearable}
                  healthSyncLogs={healthSyncLogs}
                  onUpdateProfile={handleUpdateProfile}
                  onSyncWearableData={handleSyncWearableData}
                  onDisconnectWearable={handleDisconnectWearable}
                  onGoogleSignIn={handleGoogleSignIn}
                  onNavigateToDashboard={() => setActiveTab("dashboard")}
                  onOpenExportPdf={() => setShowExportPdfModal(true)}
                />
              )}

              {activeTab === "coach" && userProfile && (
                <AIChatbot
                  userProfile={userProfile}
                  chatMessages={chatMessages}
                  onSendMessage={handleSendMessage}
                  onImportWorkoutPlan={handleImportWorkoutPlan}
                  isLoading={isChatLoading}
                />
              )}

              {activeTab === "workout" && (
                <WorkoutPlan
                  activePlan={activePlan}
                  onUpdateExerciseCompleted={handleUpdateExerciseCompleted}
                  onClearActivePlan={handleClearActivePlan}
                />
              )}

              {activeTab === "nutrition" && userProfile && (
                <FoodAnalyzer
                  userProfile={userProfile}
                  foodHistory={foodHistory}
                  onAddFoodAnalysis={handleAddFoodAnalysis}
                />
              )}
            </div>
          </>
        )}

      </main>

      {/* Footer */}
      <footer className="h-14 bg-slate-900 px-6 sm:px-8 flex items-center justify-center text-[10px] text-slate-400 shrink-0 font-medium tracking-wide uppercase py-3 sm:py-0">
        <div>© 2026 Vitality AI Health Systems</div>
      </footer>

      <OfflineIndicator />

      {userProfile && (
        <ExportHealthPdfModal
          isOpen={showExportPdfModal}
          onClose={() => setShowExportPdfModal(false)}
          userProfile={userProfile}
          dailyLog={dailyLog}
          historyLogs={historyLogs}
          walkEntries={walkEntries}
          foodHistory={foodHistory}
          activePlan={activePlan}
          connectedWearable={connectedWearable}
        />
      )}

    </div>
  );
}
