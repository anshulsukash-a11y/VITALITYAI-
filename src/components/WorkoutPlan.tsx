import React, { useState, useEffect } from "react";
import { ExercisePlan, Exercise } from "../types";
import { Dumbbell, Calendar, Play, CheckCircle, RefreshCw, AlertCircle, Clock, Trash2 } from "lucide-react";
import { motion } from "motion/react";

interface WorkoutPlanProps {
  activePlan: ExercisePlan | null;
  onUpdateExerciseCompleted: (exerciseName: string, dateStr: string, completed: boolean) => void;
  onClearActivePlan: () => void;
}

export default function WorkoutPlan({
  activePlan,
  onUpdateExerciseCompleted,
  onClearActivePlan,
}: WorkoutPlanProps) {
  const [activeSessionExercise, setActiveSessionExercise] = useState<Exercise | null>(null);
  const [timerSeconds, setTimerSeconds] = useState(0);
  const [isTimerRunning, setIsTimerRunning] = useState(false);

  const todayStr = new Date().toISOString().split("T")[0];

  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;
    if (isTimerRunning && timerSeconds > 0) {
      interval = setInterval(() => {
        setTimerSeconds((prev) => prev - 1);
      }, 1000);
    } else if (timerSeconds === 0 && isTimerRunning) {
      setIsTimerRunning(false);
      if (typeof window !== "undefined" && "Notification" in window) {
        new Notification("Workout set completed! Great job.");
      }
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isTimerRunning, timerSeconds]);

  const handleStartTimer = (exercise: Exercise) => {
    setActiveSessionExercise(exercise);
    setTimerSeconds(exercise.durationSeconds || 60);
    setIsTimerRunning(true);
  };

  const handlePauseResume = () => {
    setIsTimerRunning(!isTimerRunning);
  };

  const handleStopTimer = () => {
    setIsTimerRunning(false);
    setActiveSessionExercise(null);
  };

  if (!activePlan) {
    return (
      <div className="bg-white border border-slate-200/60 rounded-2xl p-8 shadow-sm text-center max-w-xl mx-auto my-8">
        <Dumbbell className="w-16 h-16 text-cyan-500 mx-auto mb-4 animate-pulse" />
        <h2 className="text-xl font-bold text-slate-900 tracking-tight">No Active Workout Plan Selected</h2>
        <p className="text-xs text-slate-400 mt-2 mb-6 leading-relaxed">
          Open the <span className="font-semibold text-cyan-600">Vitality Coach</span> tab and click "Generate 4-Week AI Plan" or ask Coach Gemini to draft one customized to your body.
        </p>
        <div className="p-4 bg-slate-50 rounded-xl border border-slate-200/60 flex gap-2.5 items-start text-left text-xs text-slate-500">
          <AlertCircle className="w-5 h-5 text-cyan-600 shrink-0 mt-0.5" />
          <span>
            Once generated, your customized routine will be imported right here. You can track individual exercise checklists, use interactive countdown timers, and sync progress indicators!
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      
      {/* Exercises & Checklist Panel */}
      <div className="lg:col-span-8 space-y-6">
        <div className="bg-white border border-slate-200/60 rounded-2xl p-6 shadow-sm">
          
          <div className="flex flex-col sm:flex-row justify-between sm:items-start gap-4 border-b border-slate-100 pb-5 mb-5">
            <div>
              <div className="flex items-center gap-2 mb-1.5">
                <span className="px-2.5 py-1 bg-cyan-50 text-cyan-600 font-bold text-xs rounded-lg">
                  {activePlan.difficulty} Plan
                </span>
                <span className="text-xs text-slate-400 font-semibold flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5" />
                  {activePlan.durationWeeks} Weeks
                </span>
              </div>
              <h2 className="text-xl font-bold text-slate-900 tracking-tight">{activePlan.title}</h2>
              <p className="text-xs text-slate-400 mt-1">{activePlan.description}</p>
            </div>
            
            <button
              onClick={onClearActivePlan}
              className="px-3 py-1.5 text-xs font-bold text-rose-600 bg-rose-50 hover:bg-rose-100 rounded-lg transition-all self-start flex items-center gap-1 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" /> Delete Plan
            </button>
          </div>

          <div className="space-y-3">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Today's Active Circuit</h3>
            
            {activePlan.exercises.map((exercise, idx) => {
              const isCompleted = exercise.completedDays?.[todayStr] || false;
              return (
                <div
                  key={idx}
                  className={`border p-4 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all ${
                    isCompleted
                      ? "bg-cyan-50/20 border-cyan-100"
                      : "bg-slate-50/20 border-slate-100 hover:border-cyan-200"
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <button
                      onClick={() => onUpdateExerciseCompleted(exercise.name, todayStr, !isCompleted)}
                      className={`w-6 h-6 rounded-lg border-2 mt-0.5 flex items-center justify-center transition-all shrink-0 cursor-pointer ${
                        isCompleted
                          ? "bg-cyan-600 border-cyan-600 text-white font-bold"
                          : "border-slate-300 bg-white hover:border-cyan-500"
                      }`}
                    >
                      {isCompleted && "✓"}
                    </button>
                    <div>
                      <h4 className={`text-sm font-bold ${isCompleted ? "text-slate-400 line-through" : "text-slate-800"}`}>
                        {exercise.name}
                      </h4>
                      <div className="flex flex-wrap items-center gap-2 mt-1">
                        <span className="text-[10px] font-bold bg-slate-100 text-slate-500 px-2 py-0.5 rounded-md uppercase tracking-wider">
                          {exercise.category}
                        </span>
                        <span className="text-xs text-slate-500 font-medium">
                          {exercise.sets} sets × {exercise.reps} reps
                        </span>
                        {exercise.durationSeconds && (
                          <span className="text-xs text-cyan-600 font-bold flex items-center gap-0.5">
                            <Clock className="w-3 h-3" />
                            {Math.floor(exercise.durationSeconds / 60)}m {exercise.durationSeconds % 60}s
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {exercise.durationSeconds && (
                    <button
                      onClick={() => handleStartTimer(exercise)}
                      className="px-3 py-1.5 text-xs font-bold bg-cyan-50 hover:bg-cyan-100 text-cyan-600 rounded-lg transition-all self-end sm:self-center flex items-center gap-1 cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5" /> Start Set Timer
                    </button>
                  )}
                </div>
              );
            })}
          </div>

        </div>
      </div>

      {/* Interactive Workout Timer Sidebar */}
      <div className="lg:col-span-4">
        <div className="bg-white border border-slate-200/60 rounded-2xl p-6 shadow-sm sticky top-6">
          <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-4 flex items-center gap-1.5">
            <Clock className="w-4 h-4 text-cyan-600" />
            Coaching set Timer
          </h3>

          {activeSessionExercise ? (
            <div className="text-center space-y-4 py-4">
              <div>
                <span className="text-xs font-bold text-cyan-600 uppercase tracking-wider block mb-1">
                  Active Circuit Target
                </span>
                <span className="text-base font-bold text-slate-800 line-clamp-1">{activeSessionExercise.name}</span>
                <span className="text-xs text-slate-400">
                  {activeSessionExercise.sets} sets × {activeSessionExercise.reps} reps
                </span>
              </div>

              {/* Graphical Timer Bubble */}
              <div className="relative w-36 h-36 mx-auto flex items-center justify-center">
                <svg className="absolute w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                  <circle cx="18" cy="18" r="16" fill="transparent" stroke="#F1F5F9" strokeWidth="2.5" />
                  <circle
                    cx="18"
                    cy="18"
                    r="16"
                    fill="transparent"
                    stroke="#0891b2"
                    strokeWidth="2.5"
                    strokeDasharray="100"
                    strokeDashoffset={100 - (timerSeconds / (activeSessionExercise.durationSeconds || 60)) * 100}
                    strokeLinecap="round"
                  />
                </svg>
                <div className="z-10">
                  <span className="text-3xl font-black text-cyan-600">
                    {Math.floor(timerSeconds / 60)}:{(timerSeconds % 60).toString().padStart(2, "0")}
                  </span>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">Remaining</p>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-2 justify-center">
                <button
                  onClick={handlePauseResume}
                  className={`px-4 py-2 text-xs font-bold rounded-lg border transition-all cursor-pointer ${
                    isTimerRunning
                      ? "bg-amber-50 text-amber-600 border-amber-200"
                      : "bg-cyan-50 text-cyan-600 border-cyan-200"
                  }`}
                >
                  {isTimerRunning ? "Pause" : "Resume"}
                </button>
                <button
                  onClick={handleStopTimer}
                  className="px-4 py-2 text-xs font-bold rounded-lg bg-slate-50 border border-slate-100 hover:bg-slate-100 text-slate-500 transition-all cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          ) : (
            <div className="text-center py-8 text-slate-400">
              <Play className="w-10 h-10 mx-auto text-slate-200 mb-2" />
              <p className="text-xs font-medium">No active countdown. Start a timed exercise from your circuit list above!</p>
            </div>
          )}
        </div>
      </div>

    </div>
  );
}
