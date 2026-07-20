import { useState } from "react";
import { DatasetInfo, EmotionType } from "../types";
import { Play, Volume2, Database, Info, Sparkles, Check } from "lucide-react";

interface DatasetExplorerProps {
  onLoadSample: (audioText: string, emotion: EmotionType) => void;
}

export const DATASETS: DatasetInfo[] = [
  {
    id: "ravdess",
    name: "RAVDESS",
    fullName: "Ryerson Audio-Visual Database of Emotional Speech and Song",
    origin: "Ryerson University, Canada (2018)",
    size: "7,356 recordings (Speech + Song)",
    speakers: "24 professional actors (12 male, 12 female)",
    emotions: ["neutral", "calm", "happy", "sad", "angry", "fearful", "disgusted", "surprised"],
    description: "One of the most widely used datasets in speech emotion recognition. It features professional actors vocalizing two neutral statements: 'Kids are talking by the door' and 'Dogs are sitting by the door', in North American accent, with varying intensity (normal vs strong).",
    samplingRate: "48 kHz (uncompressed 16-bit PCM WAV)",
  },
  {
    id: "tess",
    name: "TESS",
    fullName: "Toronto Emotional Speech Set",
    origin: "University of Toronto, Canada (2010)",
    size: "2,800 recordings",
    speakers: "2 female speakers (aged 26 and 64)",
    emotions: ["neutral", "happy", "sad", "angry", "fearful", "disgusted", "surprised"],
    description: "Designed to explore age-related differences in speech and emotional prosody. It features two English speakers pronouncing a set of 200 target monosyllabic words within the standard carrier phrase: 'Say the word [word]'.",
    samplingRate: "24.4 kHz (16-bit WAV)",
  },
  {
    id: "emodb",
    name: "EMO-DB",
    fullName: "Berlin Database of Emotional Speech (Aachen / Berlin)",
    origin: "Technical University of Berlin, Germany (2005)",
    size: "535 recordings",
    speakers: "10 German actors (5 male, 5 female)",
    emotions: ["neutral", "happy", "sad", "angry", "fearful", "disgusted", "boredom"],
    description: "A prominent European database of German everyday sentences spoken with emotional expressions. Actors spoken 10 sentences (e.g. 'Der Lappen liegt auf dem Tisch') in neutral, anger, fear, joy, sadness, disgust, and boredom.",
    samplingRate: "16 kHz (16-bit WAV)",
  }
];

const PRESET_PHRASES = [
  { phrase: "Kids are talking by the door.", dataset: "RAVDESS" },
  { phrase: "Dogs are sitting by the door.", dataset: "RAVDESS" },
  { phrase: "Say the word book.", dataset: "TESS" },
  { phrase: "Say the word love.", dataset: "TESS" },
  { phrase: "Der Lappen liegt auf dem Tisch.", language: "German", dataset: "EMO-DB" },
];

const EMOTION_PROFILES: Record<EmotionType, { pitch: number; rate: number; volume: number; description: string }> = {
  happy: { pitch: 1.5, rate: 1.25, volume: 1.0, description: "High pitch, fast rate, and energetic volume." },
  angry: { pitch: 1.1, rate: 1.3, volume: 1.0, description: "Slightly elevated sharp pitch, aggressive rapid rate." },
  sad: { pitch: 0.75, rate: 0.65, volume: 0.5, description: "Low depressed pitch, elongated slow rate, soft volume." },
  neutral: { pitch: 1.0, rate: 1.0, volume: 0.8, description: "Standard flat pitch, moderate rate, and stable volume." },
  fearful: { pitch: 1.4, rate: 1.35, volume: 0.6, description: "Very high unstable pitch, rapid shivering tempo." },
  surprised: { pitch: 1.5, rate: 1.4, volume: 1.0, description: "Extremely high pitch, fast explosive tempo." },
  disgusted: { pitch: 0.85, rate: 0.8, volume: 0.7, description: "Low raspy pitch, slower rate with vocal fry." },
};

export default function DatasetExplorer({ onLoadSample }: DatasetExplorerProps) {
  const [selectedDataset, setSelectedDataset] = useState<string>("ravdess");
  const [customText, setCustomText] = useState<string>("Kids are talking by the door.");
  const [synthesisEmotion, setSynthesisEmotion] = useState<EmotionType>("happy");
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);
  const [successLoad, setSuccessLoad] = useState<boolean>(false);

  const handleSpeak = () => {
    if (!window.speechSynthesis) {
      alert("Speech Synthesis is not supported in this browser.");
      return;
    }

    window.speechSynthesis.cancel();
    setIsSpeaking(true);

    const utterance = new SpeechSynthesisUtterance(customText);
    const profile = EMOTION_PROFILES[synthesisEmotion];
    
    utterance.pitch = profile.pitch;
    utterance.rate = profile.rate;
    utterance.volume = profile.volume;

    // Try to find a suitable voice
    const voices = window.speechSynthesis.getVoices();
    if (voices.length > 0) {
      if (customText.includes("Der Lappen")) {
        // Prefer German voice for EMO-DB
        const deVoice = voices.find(v => v.lang.startsWith("de"));
        if (deVoice) utterance.voice = deVoice;
      } else {
        // Standard English voice
        const enVoice = voices.find(v => v.lang.startsWith("en"));
        if (enVoice) utterance.voice = enVoice;
      }
    }

    utterance.onend = () => {
      setIsSpeaking(false);
    };

    utterance.onerror = () => {
      setIsSpeaking(false);
    };

    window.speechSynthesis.speak(utterance);
  };

  const handleLoadIntoAnalyzer = () => {
    onLoadSample(customText, synthesisEmotion);
    setSuccessLoad(true);
    setTimeout(() => setSuccessLoad(false), 2000);
  };

  const dataset = DATASETS.find((d) => d.id === selectedDataset) || DATASETS[0];

  return (
    <div id="dataset-explorer-section" className="space-y-6">
      {/* Upper Grid - Dataset Selector and Details */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left List */}
        <div className="lg:col-span-1 space-y-3 bg-slate-900 p-4 rounded-2xl border border-slate-800 shadow-lg">
          <h3 className="text-sm font-semibold text-slate-100 flex items-center gap-2 px-1">
            <Database className="w-4 h-4 text-indigo-400" />
            Vocal Emotion Datasets
          </h3>
          <div className="space-y-2">
            {DATASETS.map((d) => (
              <button
                key={d.id}
                id={`dataset-tab-${d.id}`}
                onClick={() => setSelectedDataset(d.id)}
                className={`w-full text-left p-3.5 rounded-xl transition duration-200 border cursor-pointer ${
                  selectedDataset === d.id
                    ? "bg-slate-950 border-indigo-500/30 text-indigo-400 shadow-2xs"
                    : "bg-slate-950/40 hover:bg-slate-950/80 border-transparent text-slate-400 hover:text-slate-300"
                }`}
              >
                <div className="font-bold text-sm tracking-tight">{d.name}</div>
                <div className="text-xs opacity-75 mt-0.5 line-clamp-1">{d.fullName}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Right Info Details */}
        <div className="lg:col-span-2 bg-slate-900 text-slate-100 p-6 rounded-2xl border border-slate-800 shadow-md flex flex-col justify-between">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3 mb-4">
              <div>
                <span className="text-xs font-mono text-indigo-400 font-semibold tracking-wider uppercase px-2 py-0.5 rounded-md bg-indigo-500/10 border border-indigo-500/20">
                  Dataset Profile
                </span>
                <h2 className="text-xl font-bold text-white mt-1 font-display">{dataset.name}</h2>
              </div>
              <div className="text-right text-xs font-mono text-slate-400">
                <div>Sample Rate: {dataset.samplingRate}</div>
                <div>Origin: {dataset.origin}</div>
              </div>
            </div>

            <p className="text-slate-300 text-sm leading-relaxed mb-4">{dataset.description}</p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-mono">
              <div className="p-3 bg-slate-950/60 rounded-xl border border-slate-800/60">
                <div className="text-slate-500 mb-1">DATASET SIZE</div>
                <div className="text-slate-200 font-semibold">{dataset.size}</div>
              </div>
              <div className="p-3 bg-slate-950/60 rounded-xl border border-slate-800/60">
                <div className="text-slate-500 mb-1">SPEAKERS & ACTORS</div>
                <div className="text-slate-200 font-semibold">{dataset.speakers}</div>
              </div>
            </div>
          </div>

          <div className="mt-5 pt-3 border-t border-slate-800/60">
            <div className="text-xs font-semibold text-slate-400 mb-2">ANNOTATED EMOTIONS</div>
            <div className="flex flex-wrap gap-1.5">
              {dataset.emotions.map((emo) => (
                <span
                  key={emo}
                  className="px-2 py-1 rounded bg-slate-950/60 border border-slate-800 text-slate-300 text-xs capitalize"
                >
                  {emo}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Dataset Synthesis Lab */}
      <div className="bg-slate-900 p-6 rounded-2xl border border-slate-800 shadow-lg space-y-6">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-lg bg-indigo-500/10 text-indigo-400">
            <Sparkles className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-100 font-display">Acoustic Simulation Sandbox</h3>
            <p className="text-xs text-slate-400">Synthesize dataset sentences using customized acoustic parameter profiles.</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Phrase Selector & Custom Input */}
          <div className="md:col-span-1 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1.5 uppercase tracking-wider">
                Select Phrase Preset
              </label>
              <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1 border border-slate-800 bg-slate-950/40 rounded-xl p-1.5">
                {PRESET_PHRASES.map((item, idx) => (
                  <button
                    key={idx}
                    onClick={() => setCustomText(item.phrase)}
                    className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs transition cursor-pointer ${
                      customText === item.phrase
                        ? "bg-slate-800 text-indigo-400 font-semibold border border-slate-800/60"
                        : "hover:bg-slate-900/40 text-slate-300"
                    }`}
                  >
                    <div className="truncate">{item.phrase}</div>
                    <div className="text-[10px] opacity-60 mt-0.5">Dataset: {item.dataset}</div>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1.5 uppercase tracking-wider">
                Custom Spoken Text
              </label>
              <textarea
                value={customText}
                onChange={(e) => setCustomText(e.target.value)}
                placeholder="Type your own sentence to synthesize..."
                className="w-full text-xs p-3 rounded-xl border border-slate-800 bg-slate-950 text-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-500 min-h-[70px] resize-none"
              />
            </div>
          </div>

          {/* Emotion Acoustics Configuration */}
          <div className="md:col-span-1 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1.5 uppercase tracking-wider">
                Select Speech Prosody Target
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                {(Object.keys(EMOTION_PROFILES) as EmotionType[]).map((emo) => (
                  <button
                    key={emo}
                    onClick={() => setSynthesisEmotion(emo)}
                    className={`px-3 py-2 rounded-xl border text-xs capitalize font-medium transition cursor-pointer ${
                      synthesisEmotion === emo
                        ? "bg-indigo-600 border-indigo-600 text-white shadow-xs"
                        : "bg-slate-950/40 hover:bg-slate-950/80 border-slate-850 text-slate-400"
                    }`}
                  >
                    {emo}
                  </button>
                ))}
              </div>
            </div>

            <div className="bg-slate-950/60 p-4 rounded-xl border border-slate-850 text-xs space-y-2.5">
              <div className="font-bold text-slate-300">Acoustic Blueprint:</div>
              <p className="text-slate-400 leading-relaxed italic">
                "{EMOTION_PROFILES[synthesisEmotion].description}"
              </p>
              <div className="grid grid-cols-3 gap-2 pt-1 border-t border-slate-800 text-[10px] font-mono text-slate-500">
                <div>
                  <div className="text-slate-500">PITCH MULTIPLIER</div>
                  <div className="text-slate-300 font-semibold">{EMOTION_PROFILES[synthesisEmotion].pitch}x</div>
                </div>
                <div>
                  <div className="text-slate-500">TEMPO RATE</div>
                  <div className="text-slate-300 font-semibold">{EMOTION_PROFILES[synthesisEmotion].rate}x</div>
                </div>
                <div>
                  <div className="text-slate-500">GAIN AMPLITUDE</div>
                  <div className="text-slate-300 font-semibold">{EMOTION_PROFILES[synthesisEmotion].volume}x</div>
                </div>
              </div>
            </div>
          </div>

          {/* Action & Simulation Output */}
          <div className="md:col-span-1 flex flex-col justify-between border-t md:border-t-0 md:border-l border-slate-800/80 pt-4 md:pt-0 md:pl-6">
            <div className="space-y-4">
              <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                Audio Synthesis Simulation
              </div>
              <div className="p-4 bg-slate-950/80 rounded-xl border border-slate-850 flex items-center justify-center min-h-[100px]">
                {isSpeaking ? (
                  <div className="flex flex-col items-center gap-2">
                    <div className="flex items-end gap-1 h-8">
                      <div className="w-1 bg-indigo-400 rounded-full animate-[bounce_0.6s_infinite_100ms] h-4"></div>
                      <div className="w-1 bg-indigo-400 rounded-full animate-[bounce_0.6s_infinite_200ms] h-7"></div>
                      <div className="w-1 bg-indigo-400 rounded-full animate-[bounce_0.6s_infinite_300ms] h-5"></div>
                      <div className="w-1 bg-indigo-400 rounded-full animate-[bounce_0.6s_infinite_400ms] h-8"></div>
                      <div className="w-1 bg-indigo-400 rounded-full animate-[bounce_0.6s_infinite_500ms] h-3"></div>
                    </div>
                    <span className="text-[10px] font-mono text-indigo-400 animate-pulse uppercase">Synthesizing wave...</span>
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-1.5 text-center">
                    <Volume2 className="w-6 h-6 text-slate-500 animate-pulse" />
                    <span className="text-[10px] font-mono text-slate-500 uppercase">Acoustic model idle</span>
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-2 mt-4 md:mt-0">
              <button
                id="synthesize-audio-btn"
                onClick={handleSpeak}
                disabled={isSpeaking || !customText}
                className="w-full bg-slate-950 hover:bg-slate-850 border border-slate-800 disabled:bg-slate-950/20 disabled:text-slate-600 text-slate-200 font-medium py-2.5 px-4 rounded-xl text-xs flex items-center justify-center gap-2 transition cursor-pointer"
              >
                <Play className="w-3.5 h-3.5 text-indigo-400" />
                Play Synthesized Audio
              </button>

              <button
                id="load-to-analyzer-btn"
                onClick={handleLoadIntoAnalyzer}
                className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-medium py-2.5 px-4 rounded-xl text-xs flex items-center justify-center gap-2 transition cursor-pointer shadow-md shadow-indigo-600/10"
              >
                {successLoad ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-indigo-200" />
                    Loaded into Analyzer!
                  </>
                ) : (
                  <>
                    <Info className="w-3.5 h-3.5 text-indigo-200" />
                    Load Audio into Analyzer
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
