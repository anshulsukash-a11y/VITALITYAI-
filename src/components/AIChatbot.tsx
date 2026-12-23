import React, { useState, useRef, useEffect } from "react";
import { UserProfile, ChatMessage, ExercisePlan } from "../types";
import { Bot, Send, Sparkles, User, Dumbbell, Apple, Activity, RefreshCw } from "lucide-react";
import { motion } from "motion/react";

interface AIChatbotProps {
  userProfile: UserProfile;
  chatMessages: ChatMessage[];
  onSendMessage: (msg: string) => void;
  onImportWorkoutPlan: (plan: ExercisePlan) => void;
  isLoading: boolean;
}

export default function AIChatbot({
  userProfile,
  chatMessages,
  onSendMessage,
  onImportWorkoutPlan,
  isLoading,
}: AIChatbotProps) {
  const [inputText, setInputText] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatMessages, isLoading]);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim()) return;
    onSendMessage(inputText.trim());
    setInputText("");
  };

  // Helper to instantly generate a custom tailored exercise plan based on profile & assign to active plan
  const handleQuickPlanGenerator = () => {
    const goalName = userProfile.bmi > 25 ? "Weight Loss & Calorie Burn" : "Hypertrophy & Endurance Building";
    const planId = "plan_" + Date.now();
    const mockPlan: ExercisePlan = {
      planId,
      userId: userProfile.userId,
      title: `AI Tailored ${goalName}`,
      description: `Personalized AI fitness plan crafted by Coach Gemini. Formulated specifically for a BMI of ${userProfile.bmi.toFixed(1)} (${userProfile.activityLevel} profile).`,
      durationWeeks: 4,
      difficulty: userProfile.activityLevel === "sedentary" ? "Beginner" : "Intermediate",
      createdAt: new Date().toISOString(),
      isActive: true,
      exercises: [
        {
          name: "Brisk Walk intervals (6.0 km/h pace)",
          sets: 1,
          reps: 1,
          durationSeconds: 900,
          category: "Cardio",
          completedDays: {},
        },
        {
          name: "Bodyweight Air Squats",
          sets: 3,
          reps: 12,
          category: "Lower Body Strength",
          completedDays: {},
        },
        {
          name: "Push-ups (Incline or Standard)",
          sets: 3,
          reps: 10,
          category: "Upper Body Strength",
          completedDays: {},
        },
        {
          name: "Plank Hold",
          sets: 3,
          reps: 1,
          durationSeconds: 45,
          category: "Core Stability",
          completedDays: {},
        },
        {
          name: "Jumping Jacks (Cardio Burst)",
          sets: 2,
          reps: 30,
          durationSeconds: 30,
          category: "Cardio",
          completedDays: {},
        }
      ],
    };

    onImportWorkoutPlan(mockPlan);
    onSendMessage("Coach, I successfully loaded the AI custom training plan you generated into my Workout Planner!");
  };

  const handleQuickChatSuggestion = (prompt: string) => {
    onSendMessage(prompt);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 bg-white border border-slate-200/60 rounded-2xl p-6 shadow-sm min-h-[550px] lg:h-[calc(100vh-220px)] overflow-hidden">
      
      {/* Quick Coaching Actions - Left Sidebar */}
      <div className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-slate-100 pb-6 lg:pb-0 lg:pr-6 flex flex-col justify-between gap-4">
        <div className="space-y-4">
          <div className="p-4 bg-cyan-50/40 rounded-xl border border-cyan-100/30">
            <h3 className="text-xs font-bold text-cyan-900 flex items-center gap-1.5 mb-1.5 uppercase tracking-wider">
              <Sparkles className="w-4 h-4 text-cyan-600" />
              Dynamic AI Quick Actions
            </h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              Instantly craft personalized fitness routines and diet insights tuned to your biometrics.
            </p>
          </div>

          <div className="space-y-2">
            <button
              onClick={handleQuickPlanGenerator}
              className="w-full p-3 bg-slate-50 hover:bg-cyan-50 hover:text-cyan-700 hover:border-cyan-200 text-left rounded-xl border border-slate-100 transition-all text-xs font-bold flex items-center gap-2 cursor-pointer"
            >
              <Dumbbell className="w-4 h-4 text-cyan-600" />
              Generate 4-Week AI Plan
            </button>
            <button
              onClick={() => handleQuickChatSuggestion("Can you break down a highly detailed nutrition and calorie deficit strategy based on my BMI and target weight?")}
              className="w-full p-3 bg-slate-50 hover:bg-cyan-50 hover:text-cyan-700 hover:border-cyan-200 text-left rounded-xl border border-slate-100 transition-all text-xs font-bold flex items-center gap-2 cursor-pointer"
            >
              <Apple className="w-4 h-4 text-cyan-600" />
              Discuss Diet & Calorie Limit
            </button>
            <button
              onClick={() => handleQuickChatSuggestion("How fast should I walk and what pace is optimal for fat burning versus cardiovascular health? Please analyze my physical profile.")}
              className="w-full p-3 bg-slate-50 hover:bg-cyan-50 hover:text-cyan-700 hover:border-cyan-200 text-left rounded-xl border border-slate-100 transition-all text-xs font-bold flex items-center gap-2 cursor-pointer"
            >
              <Activity className="w-4 h-4 text-cyan-600" />
              Optimal Walking Speed Tips
            </button>
          </div>
        </div>

        {/* Dynamic Coach Recommendation banner to match bottom right of Mockup HTML */}
        <div className="bg-gradient-to-br from-cyan-900 to-cyan-950 p-4 rounded-xl shadow-sm text-white relative overflow-hidden shrink-0">
          <div className="relative z-10">
            <p className="text-[10px] font-bold opacity-75 uppercase tracking-wider mb-1.5">Coach Recommendation</p>
            <p className="text-xs font-medium leading-relaxed">
              Based on your activity profiles and BMI parameters today, we suggest maintaining a steady water intake of at least 250ml every 2 hours.
            </p>
          </div>
          <div className="absolute -bottom-4 -right-4 w-16 h-16 bg-white/10 rounded-full blur-xl"></div>
        </div>
      </div>

      {/* Main Chat Interface - Right Panel */}
      <div className="lg:col-span-8 flex flex-col justify-between h-full pl-0 lg:pl-6 overflow-hidden">
        
        {/* Chat History Header */}
        <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4 shrink-0">
          <div className="flex items-center gap-3">
            <div className="relative">
              <span className="w-2.5 h-2.5 bg-green-500 border-2 border-white rounded-full absolute bottom-0 right-0"></span>
              <div className="w-10 h-10 rounded-full bg-cyan-100 flex items-center justify-center text-cyan-600 font-bold italic shadow-xs">
                AI
              </div>
            </div>
            <div>
              <p className="text-sm font-bold text-slate-900">Vitality Coach</p>
              <p className="text-[10px] text-green-500 flex items-center gap-1 font-semibold uppercase tracking-wider">
                <span className="w-1.5 h-1.5 bg-green-500 rounded-full"></span> Personalizing plan...
              </p>
            </div>
          </div>
        </div>

        {/* Messages Scroll Area */}
        <div className="flex-1 overflow-y-auto space-y-4 pr-1 mb-4 scrollbar-thin">
          {chatMessages.length === 0 && (
            <div className="flex flex-col items-center justify-center h-full text-center text-slate-400 p-8">
              <div className="w-12 h-12 rounded-full bg-cyan-50 flex items-center justify-center text-cyan-600 mb-3">
                <Bot className="w-6 h-6" />
              </div>
              <p className="text-sm font-bold text-slate-700">Hey {userProfile.name || "friend"}, I'm your Vitality Coach!</p>
              <p className="text-xs text-slate-400 max-w-sm mt-1 leading-relaxed">
                Ask me for workout suggestions, diet optimization, aerobic walking pacing, water reminders, or let me formulate an elite fitness schedule!
              </p>
            </div>
          )}

          {chatMessages.map((msg) => {
            const isAI = msg.role === "assistant";
            return (
              <div key={msg.id} className={`flex gap-3 ${isAI ? "justify-start" : "justify-end"}`}>
                {isAI && (
                  <div className="w-8 h-8 rounded-full bg-cyan-50 text-cyan-600 flex items-center justify-center shrink-0 mt-0.5 text-xs font-bold italic border border-cyan-100">
                    AI
                  </div>
                )}
                <div className={`max-w-[85%] rounded-2xl p-4 text-sm leading-relaxed ${
                  isAI
                    ? "bg-slate-100 text-slate-700 rounded-tl-none border border-slate-200"
                    : "bg-cyan-600 text-white rounded-tr-none shadow-sm shadow-cyan-100/50"
                }`}>
                  <p className="whitespace-pre-line font-medium">{msg.content}</p>
                  <span className={`text-[9px] block mt-2 text-right font-bold uppercase tracking-wider ${
                    isAI ? "text-slate-400" : "text-cyan-200"
                  }`}>
                    {new Date(msg.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                  </span>
                </div>
                {!isAI && (
                  <div className="w-8 h-8 rounded-full bg-slate-200 text-slate-700 flex items-center justify-center shrink-0 mt-0.5 text-xs font-bold uppercase">
                    {userProfile.name?.charAt(0) || "U"}
                  </div>
                )}
              </div>
            );
          })}

          {isLoading && (
            <div className="flex gap-3 justify-start">
              <div className="w-8 h-8 rounded-full bg-cyan-50 text-cyan-600 flex items-center justify-center shrink-0 animate-spin border border-cyan-100">
                <RefreshCw className="w-4 h-4" />
              </div>
              <div className="bg-slate-100 text-slate-400 border border-slate-200 rounded-2xl rounded-tl-none p-4 text-xs italic flex items-center gap-1 font-medium">
                <span>Vitality Coach is analyzing physiological indicators & drafting instructions...</span>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input Form matching the Mockup footer bar exactly */}
        <form onSubmit={handleSend} className="p-2 bg-slate-50 rounded-xl flex gap-2 items-center shrink-0">
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder="Ask your coach anything..."
            disabled={isLoading}
            className="flex-1 bg-white border border-slate-200 rounded-full px-5 py-3 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-cyan-500"
          />
          <button
            type="submit"
            disabled={isLoading || !inputText.trim()}
            className="w-11 h-11 bg-cyan-600 rounded-full flex items-center justify-center text-white shadow-lg shadow-cyan-200/50 hover:bg-cyan-700 transition-all cursor-pointer shrink-0 disabled:opacity-50"
          >
            ➔
          </button>
        </form>

      </div>

    </div>
  );
}
