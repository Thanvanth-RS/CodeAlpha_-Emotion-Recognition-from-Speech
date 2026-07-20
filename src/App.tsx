import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Mic, Activity, Cpu, Database, Award, BarChart3, TrendingUp, Info, Volume2, HelpCircle, AlertCircle, FileText } from "lucide-react";

import { EmotionType, AnalysisResult, EmotionProfile } from "./types";
import SpeechRecorder from "./components/SpeechRecorder";
import MfccPipeline from "./components/MfccPipeline";
import NetworkPlayground from "./components/NetworkPlayground";
import DatasetExplorer from "./components/DatasetExplorer";

const EMOTION_PROFILES: Record<EmotionType, EmotionProfile> = {
  happy: {
    name: "Happy",
    color: "bg-amber-500/10 text-amber-300 border-amber-500/20 shadow-xs",
    emoji: "😊",
    description: "Characterized by elevated fundamental frequency (pitch), increased pitch variability, faster speech rate, and high vocal intensity/energy.",
    typicalPitch: "High (200-350 Hz)",
    typicalIntensity: "High / Enthusiastic",
    typicalTempo: "Fast (1.2x - 1.4x)",
  },
  angry: {
    name: "Angry",
    color: "bg-rose-500/15 text-rose-300 border-rose-500/20 shadow-xs",
    emoji: "😠",
    description: "Marked by very high vocal intensity, a rapid speech rate, a sharp abrupt voice attack, and an elevated, fluctuating pitch profile.",
    typicalPitch: "Very High & Fluctuating",
    typicalIntensity: "Very Loud / Aggressive",
    typicalTempo: "Rapid (1.3x - 1.5x)",
  },
  sad: {
    name: "Sad",
    color: "bg-blue-500/10 text-blue-300 border-blue-500/20 shadow-xs",
    emoji: "😢",
    description: "Exhibits a significantly lower pitch level, reduced pitch variability (flat contour), slow tempo, and quiet, soft vocal intensity.",
    typicalPitch: "Low / Monotone",
    typicalIntensity: "Soft / Depressed",
    typicalTempo: "Very Slow (0.6x - 0.8x)",
  },
  neutral: {
    name: "Neutral",
    color: "bg-slate-500/10 text-slate-300 border-slate-500/20 shadow-xs",
    emoji: "😐",
    description: "Features moderate pitch, average standard intensity, medium stable tempo, and minimal acoustic fluctuations. Acts as control speech baseline.",
    typicalPitch: "Moderate (100-160 Hz)",
    typicalIntensity: "Standard / Stable",
    typicalTempo: "Normal (1.0x)",
  },
  fearful: {
    name: "Fearful",
    color: "bg-purple-500/15 text-purple-300 border-purple-500/20 shadow-xs",
    emoji: "😨",
    description: "Displays a highly unstable, elevated pitch contour with wide tremors, irregular speech rate, low-to-moderate intensity, and high breathiness.",
    typicalPitch: "High & Unstable",
    typicalIntensity: "Subdued / Breathless",
    typicalTempo: "Irregular / Shivering",
  },
  surprised: {
    name: "Surprised",
    color: "bg-orange-500/15 text-orange-300 border-orange-500/20 shadow-xs",
    emoji: "😲",
    description: "Shows an extremely high, sudden upward pitch shift, fast tempo, explosive voice onset, and moderate-to-high intensity.",
    typicalPitch: "Extremely High Shift",
    typicalIntensity: "Explosive Burst",
    typicalTempo: "Fast (1.3x)",
  },
  disgusted: {
    name: "Disgusted",
    color: "bg-emerald-500/10 text-emerald-300 border-emerald-500/20 shadow-xs",
    emoji: "🤢",
    description: "Characterized by low pitch, slow speech rate, reduced energy, and prominent vocal fry (raspy, creaky voice) suggesting physical repulsion.",
    typicalPitch: "Low / Grunting",
    typicalIntensity: "Moderate to Low",
    typicalTempo: "Slightly Slow (0.8x)",
  },
};

type TabType = "analyzer" | "pipeline" | "playground" | "datasets";

export default function App() {
  const [activeTab, setActiveTab] = useState<TabType>("analyzer");
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null);
  const [loadedPreset, setLoadedPreset] = useState<{ text: string; emotion: EmotionType } | null>(null);

  const handleAnalysisSuccess = (result: AnalysisResult) => {
    setAnalysisResult(result);
  };

  const handleLoadSampleFromExplorer = (text: string, emotion: EmotionType) => {
    setLoadedPreset({ text, emotion });
    setActiveTab("analyzer"); // Redirect to analysis tab to show simulation
  };

  const activeProfile = analysisResult ? EMOTION_PROFILES[analysisResult.emotion] : null;

  return (
    <div id="app-root-container" className="min-h-screen bg-slate-950 text-slate-200 flex flex-col font-sans selection:bg-indigo-500 selection:text-white">
      {/* Dynamic Header */}
      <header className="bg-slate-900/50 text-white border-b border-slate-800 shrink-0 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-indigo-600 shadow-lg shadow-indigo-600/10 flex items-center justify-center">
              <Mic className="w-5 h-5 text-white animate-pulse" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight text-white flex items-center gap-2 font-display">
                SentientAudio Studio
                <span className="text-[10px] font-mono font-bold tracking-widest bg-indigo-500/20 text-indigo-400 border border-indigo-500/20 px-2 py-0.5 rounded uppercase">v2.4.0</span>
              </h1>
              <p className="text-[11px] text-slate-400">
                Full-stack signal processing & deep neural network playground.
              </p>
            </div>
          </div>

          {/* Tab Navigation Menu */}
          <nav className="flex flex-wrap gap-1 p-1 bg-slate-950/80 rounded-xl border border-slate-800/80">
            {[
              { id: "analyzer", name: "Speech Diagnostic", icon: Mic },
              { id: "pipeline", name: "MFCC Pipeline", icon: Activity },
              { id: "playground", name: "Model Playground", icon: Cpu },
              { id: "datasets", name: "Dataset Explorer", icon: Database },
            ].map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  id={`main-nav-tab-${tab.id}`}
                  onClick={() => setActiveTab(tab.id as TabType)}
                  className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium transition duration-200 cursor-pointer ${
                    isActive
                      ? "bg-slate-900 text-indigo-400 border border-slate-800/60 shadow-xs font-semibold"
                      : "text-slate-400 hover:text-slate-200 hover:bg-slate-900/30"
                  }`}
                >
                  <Icon className={`w-3.5 h-3.5 ${isActive ? "text-indigo-400" : "text-slate-400"}`} />
                  {tab.name}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Main Body */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.15 }}
          >
            {activeTab === "analyzer" && (
              <div className="space-y-8">
                {/* Speech Input Box */}
                <SpeechRecorder
                  onAnalysisSuccess={handleAnalysisSuccess}
                  loadedPreset={loadedPreset}
                />

                {/* Analysis Outcomes Bento-Grid */}
                {analysisResult && activeProfile && (
                  <div id="analysis-outcomes-container" className="grid grid-cols-1 lg:grid-cols-12 gap-6 animate-fade-in">
                    
                    {/* Bento Core Classification Card */}
                    <div className="lg:col-span-4 bg-slate-900 border border-slate-800 p-6 rounded-2xl shadow-md flex flex-col justify-between">
                      <div className="space-y-4">
                        <div className="text-[10px] font-semibold text-slate-500 uppercase tracking-widest font-mono">Primary Detected Emotion</div>
                        <div className={`p-4 rounded-xl border flex items-center gap-4 ${activeProfile.color}`}>
                          <span className="text-4xl">{activeProfile.emoji}</span>
                          <div>
                            <h3 className="text-xl font-bold tracking-tight font-display">{activeProfile.name}</h3>
                            <p className="text-[10px] font-mono opacity-80 uppercase tracking-widest mt-0.5">
                              Confidence: {Math.round(analysisResult.confidence * 100)}%
                            </p>
                          </div>
                        </div>
                        <p className="text-xs text-slate-300 leading-relaxed italic border-l-2 border-indigo-500/40 pl-3">
                          "{activeProfile.description}"
                        </p>
                      </div>

                      <div className="space-y-2 pt-4 border-t border-slate-800/80 mt-4 text-xs font-mono">
                        <div className="flex justify-between items-center text-slate-400">
                          <span>SPEECH RATE</span>
                          <span className="font-semibold text-slate-200">{analysisResult.speechRate}</span>
                        </div>
                        <div className="flex justify-between items-center text-slate-400">
                          <span>PITCH PROFILE</span>
                          <span className="font-semibold text-slate-200">{analysisResult.pitch}</span>
                        </div>
                        <div className="flex justify-between items-center text-slate-400">
                          <span>INTENSITY</span>
                          <span className="font-semibold text-slate-200">{analysisResult.intensity}</span>
                        </div>
                      </div>
                    </div>

                    {/* Bento Speech Acoustic Explanation */}
                    <div className="lg:col-span-5 bg-slate-900 border border-slate-800 p-6 rounded-2xl shadow-md flex flex-col justify-between">
                      <div className="space-y-4">
                        <div className="flex items-center gap-2">
                          <Award className="w-5 h-5 text-indigo-400" />
                          <h4 className="text-sm font-bold text-slate-200 font-display">Acoustic Prosody Report</h4>
                        </div>
                        <p className="text-xs text-slate-300 leading-relaxed">
                          {analysisResult.justification}
                        </p>
                      </div>

                      {/* Display estimated physical audio descriptors */}
                      <div className="grid grid-cols-2 gap-3 mt-4 pt-4 border-t border-slate-800/80">
                        <div className="p-3 bg-slate-950/60 rounded-xl border border-slate-800/80 text-xs font-mono">
                          <div className="text-slate-500 text-[10px] uppercase">Spectral Centroid</div>
                          <div className="text-indigo-400 font-extrabold mt-1 text-sm font-mono">
                            {analysisResult.features.spectralCentroid.toLocaleString()} Hz
                          </div>
                          <p className="text-[9px] text-slate-500 mt-1 leading-normal">
                            Indicates frequency gravity (brightness of vocal tone).
                          </p>
                        </div>
                        <div className="p-3 bg-slate-950/60 rounded-xl border border-slate-800/80 text-xs font-mono">
                          <div className="text-slate-500 text-[10px] uppercase">Zero Crossing Rate</div>
                          <div className="text-emerald-400 font-extrabold mt-1 text-sm font-mono">
                            {(analysisResult.features.zeroCrossingRate * 100).toFixed(1)}%
                          </div>
                          <p className="text-[9px] text-slate-500 mt-1 leading-normal">
                            Rate of signchanges (correlates to noise & breathiness).
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Bento Alternative Probabilities Chart */}
                    <div className="lg:col-span-3 bg-slate-900 border border-slate-800 text-slate-200 p-6 rounded-2xl shadow-md flex flex-col justify-between">
                      <div className="space-y-4">
                        <div className="text-[10px] font-mono font-bold text-indigo-400 uppercase tracking-widest">Alternative Probability Spectrum</div>
                        <div className="space-y-3">
                          {(Object.keys(analysisResult.confidenceMap) as EmotionType[]).map((emo) => {
                            const val = analysisResult.confidenceMap[emo];
                            const profile = EMOTION_PROFILES[emo];
                            const isPrimary = emo === analysisResult.emotion;
                            return (
                              <div key={emo} className="space-y-1">
                                <div className="flex justify-between text-[10px] capitalize font-mono">
                                  <span className={isPrimary ? "font-bold text-white" : "text-slate-400"}>
                                    {profile.emoji} {emo}
                                  </span>
                                  <span className={isPrimary ? "font-bold text-indigo-400" : "text-slate-400"}>
                                    {Math.round(val * 100)}%
                                  </span>
                                </div>
                                <div className="w-full bg-slate-950 rounded-full h-1.5 overflow-hidden border border-slate-800/40">
                                  <div
                                    className={`h-full rounded-full transition-all duration-500 ${
                                      isPrimary ? "bg-indigo-500" : "bg-slate-700"
                                    }`}
                                    style={{ width: `${val * 100}%` }}
                                  ></div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>

                    {/* Bento Extracted 12 MFCC Heat Map Vector */}
                    <div className="lg:col-span-12 bg-slate-900 border border-slate-800 p-6 rounded-2xl shadow-md space-y-4">
                      <div>
                        <h4 className="text-xs font-bold text-slate-200 flex items-center gap-1.5 font-display">
                          <BarChart3 className="w-4 h-4 text-indigo-400" />
                          Extracted Mel-Frequency Cepstral Coefficients (MFCC-12 Vector Array)
                        </h4>
                        <p className="text-[10px] text-slate-400 mt-0.5">
                          Coefficients represent independent vocal tract resonance shapes. MFCC 1 maps gross amplitude energy, while higher coefficients detail localized formants.
                        </p>
                      </div>

                      <div className="grid grid-cols-6 md:grid-cols-12 gap-2 text-center font-mono">
                        {analysisResult.features.mfccEnergy.map((coef, idx) => {
                          const isPositive = coef >= 0;
                          const intensity = Math.min(100, Math.round(Math.abs(coef) * 8));
                          const styleBg = isPositive
                            ? `rgba(99, 102, 241, ${Math.min(0.9, Math.max(0.12, Math.abs(coef) / 12))})` // sleek indigo gradient
                            : `rgba(244, 63, 94, ${Math.min(0.9, Math.max(0.12, Math.abs(coef) / 12))})`; // sleek rose gradient
                          
                          const styleText = Math.abs(coef) >= 3 ? "text-white font-bold" : "text-slate-300";

                          return (
                            <div
                              key={idx}
                              className="p-3 rounded-xl border border-slate-800/60 bg-slate-950/60 flex flex-col justify-between items-center transition hover:scale-105"
                              style={{ backgroundColor: styleBg }}
                            >
                              <span className="text-[9px] text-slate-400 block mb-1 font-mono">C-{idx + 1}</span>
                              <span className={`text-xs font-mono tracking-tight ${styleText}`}>{coef.toFixed(1)}</span>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                  </div>
                )}
              </div>
            )}

            {activeTab === "pipeline" && <MfccPipeline />}

            {activeTab === "playground" && <NetworkPlayground />}

            {activeTab === "datasets" && (
              <DatasetExplorer onLoadSample={handleLoadSampleFromExplorer} />
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Footer information section */}
      <footer className="bg-slate-950 text-slate-500 py-8 mt-12 border-t border-slate-900 shrink-0">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-4">
          <div className="flex justify-center gap-6 text-[10px] font-mono">
            <span>RAVDESS REFERENCE</span>
            <span>·</span>
            <span>TESS REFERENCE</span>
            <span>·</span>
            <span>EMO-DB COMPATIBLE</span>
          </div>
          <p className="text-[11px] max-w-2xl mx-auto leading-relaxed text-slate-500">
            SentientAudio Studio is an advanced deep learning analysis workbench. Utilizing live acoustic parameterization, real-time waveform oscilloscopes, and full-stack Gemini analysis to deliver high-fidelity vocal emotion diagnostics.
          </p>
        </div>
      </footer>
    </div>
  );
}
