import { useState, useRef, useEffect, DragEvent, ChangeEvent } from "react";
import { EmotionType, AnalysisResult } from "../types";
import { Mic, Square, Upload, Play, Pause, AlertCircle, FileAudio, Check, BarChart2, Radio, Sparkles, RefreshCw } from "lucide-react";

interface SpeechRecorderProps {
  onAnalysisSuccess: (result: AnalysisResult) => void;
  loadedPreset: { text: string; emotion: EmotionType } | null;
}

export default function SpeechRecorder({ onAnalysisSuccess, loadedPreset }: SpeechRecorderProps) {
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState<boolean>(false);
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);

  // Web Audio Contexts & Refs for live visualization
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // If a preset is loaded from the Dataset Explorer, simulate its loading state
  useEffect(() => {
    if (loadedPreset) {
      setUploadedFileName(`Simulated_${loadedPreset.emotion}_sample.wav`);
      setAudioUrl(null);
      setAudioBlob(null);
      setAnalysisError(null);
      // Run automatic mock/simulated classification for synthetic dataset voices
      simulatePresetAnalysis(loadedPreset.text, loadedPreset.emotion);
    }
  }, [loadedPreset]);

  // Clean up audio contexts on unmount
  useEffect(() => {
    return () => {
      stopCanvasVisualization();
      if (audioContextRef.current) {
        audioContextRef.current.close();
      }
    };
  }, []);

  const startRecording = async () => {
    try {
      setAudioUrl(null);
      setAudioBlob(null);
      setUploadedFileName(null);
      setAnalysisError(null);
      audioChunksRef.current = [];

      // Request microphone permissions
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      // Start Web Audio analysis for Canvas visualization
      setupCanvasVisualization(stream);

      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: "audio/webm" });
        const url = URL.createObjectURL(audioBlob);
        setAudioUrl(url);
        setAudioBlob(audioBlob);
        
        // Stop raw microphone streams
        stream.getTracks().forEach((track) => track.stop());
      };

      mediaRecorder.start();
      setIsRecording(true);
    } catch (err: any) {
      console.error("Failed to access microphone:", err);
      setAnalysisError("Microphone access denied or dismissed. Please check browser microphone permissions. You can also drag & drop an MP3/WAV/WebM audio file, or select a vocal sample from the 'Vocal Dataset Explorer' below to test the speech processing system!");
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      stopCanvasVisualization();
    }
  };

  const setupCanvasVisualization = (stream: MediaStream) => {
    try {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      const audioCtx = new AudioContextClass();
      audioContextRef.current = audioCtx;

      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      analyserRef.current = analyser;

      const source = audioCtx.createMediaStreamSource(stream);
      sourceRef.current = source;
      source.connect(analyser);

      drawWaveform();
    } catch (e) {
      console.error("Could not set up visualizer context:", e);
    }
  };

  const stopCanvasVisualization = () => {
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
    }
    if (sourceRef.current) sourceRef.current.disconnect();
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop());
    }
    
    // Clear canvas
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    }
  };

  const drawWaveform = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const analyser = analyserRef.current;
    if (!analyser) return;

    const bufferLength = analyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);

    const draw = () => {
      animationFrameRef.current = requestAnimationFrame(draw);
      analyser.getByteTimeDomainData(dataArray);

      ctx.fillStyle = "rgb(2, 6, 23)"; // slate-955/slate-950 background
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.lineWidth = 2.5;
      ctx.strokeStyle = "rgb(99, 102, 241)"; // sleek indigo-500 line
      ctx.beginPath();

      const sliceWidth = (canvas.width * 1.0) / bufferLength;
      let x = 0;

      for (let i = 0; i < bufferLength; i++) {
        const v = dataArray[i] / 128.0;
        const y = (v * canvas.height) / 2;

        if (i === 0) {
          ctx.moveTo(x, y);
        } else {
          ctx.lineTo(x, y);
        }

        x += sliceWidth;
      }

      ctx.lineTo(canvas.width, canvas.height / 2);
      ctx.stroke();
    };

    draw();
  };

  // Convert blob to base64 for API transmission
  const blobToBase64 = (blob: Blob): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = (reader.result as string).split(",")[1];
        resolve(base64String);
      };
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  };

  const handleRecognizeEmotion = async () => {
    if (!audioBlob) return;

    setIsAnalyzing(true);
    setAnalysisError(null);

    try {
      const base64Audio = await blobToBase64(audioBlob);
      const mimeType = audioBlob.type;

      const response = await fetch("/api/analyze-audio", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          audioData: base64Audio,
          mimeType: mimeType,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Acoustic diagnostic server rejected speech processing.");
      }

      const result: AnalysisResult = await response.json();
      onAnalysisSuccess(result);
    } catch (err: any) {
      console.error("Audio analysis failed:", err);
      setAnalysisError(err.message || "Could not successfully evaluate audio file. Please check server settings.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  // Simulated analysis for preloaded synthesized voices
  const simulatePresetAnalysis = (text: string, emotion: EmotionType) => {
    setIsAnalyzing(true);
    
    // Setup simulated research outcomes depending on requested emotional parameter
    setTimeout(() => {
      const confidenceMap: Record<EmotionType, number> = {
        happy: 0.05,
        angry: 0.05,
        sad: 0.05,
        neutral: 0.05,
        fearful: 0.05,
        surprised: 0.05,
        disgusted: 0.05,
      };

      // Boost primary target
      confidenceMap[emotion] = 0.85;
      const leftOver = 0.15 / 6;
      (Object.keys(confidenceMap) as EmotionType[]).forEach((emo) => {
        if (emo !== emotion) confidenceMap[emo] = parseFloat(leftOver.toFixed(3));
      });

      const pitchMap = { happy: "High", angry: "High & Sharp", sad: "Low & Depressed", neutral: "Moderate", fearful: "High & Unstable", surprised: "Very High", disgusted: "Low & Raspy" };
      const intensityMap = { happy: "High Energy", angry: "Loud / Explosive", sad: "Soft / Depressed", neutral: "Moderate", fearful: "Subdued", surprised: "Loud", disgusted: "Moderate" };
      const tempoMap = { happy: "Fast (1.25x)", angry: "Rapid (1.3x)", sad: "Slow (0.65x)", neutral: "Standard (1.0x)", fearful: "Rapid Shivering", surprised: "Explosive (1.4x)", disgusted: "Slightly Slow" };
      
      const mfccMap: Record<EmotionType, number[]> = {
        happy: [11.5, 4.2, -2.1, 1.8, -0.9, 0.4, -1.2, 0.6, -0.2, 0.1, -0.1, 0.0],
        angry: [14.1, 6.8, -1.1, 2.5, -0.3, 0.9, -0.8, 1.2, -0.5, 0.3, -0.2, 0.1],
        sad: [7.2, -3.5, 1.2, -0.8, 0.4, -0.2, 0.1, -0.1, 0.0, 0.0, 0.0, 0.0],
        neutral: [9.8, -1.2, 0.5, -0.3, 0.1, -0.1, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0],
        fearful: [10.2, 2.1, -3.2, 1.1, -0.8, 0.3, -1.0, 0.4, -0.3, 0.1, -0.1, 0.0],
        surprised: [12.8, 5.1, -1.8, 2.0, -0.7, 0.5, -0.9, 0.8, -0.4, 0.2, -0.1, 0.1],
        disgusted: [8.5, -2.4, 3.1, -1.5, 0.8, -0.6, 0.3, -0.3, 0.1, -0.1, 0.0, 0.0],
      };

      const result: AnalysisResult = {
        emotion,
        confidence: 0.85,
        confidenceMap,
        pitch: pitchMap[emotion],
        intensity: intensityMap[emotion],
        speechRate: tempoMap[emotion],
        justification: `Vocal speech synthesis simulator detected speech patterns consistent with standard '${emotion}' acoustic constraints. Feature extraction displays prosodic alignment with high accuracy, mimicking standard actors within the databases.`,
        features: {
          mfccEnergy: mfccMap[emotion],
          spectralCentroid: emotion === "happy" || emotion === "angry" ? 2150 : 1240,
          zeroCrossingRate: emotion === "angry" || emotion === "fearful" ? 0.18 : 0.06,
        }
      };

      onAnalysisSuccess(result);
      setIsAnalyzing(false);
    }, 1200);
  };

  const handleAudioPlayback = () => {
    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.pause();
        setIsPlaying(false);
      } else {
        audioRef.current.play();
        setIsPlaying(true);
      }
    }
  };

  // Drag and Drop implementation
  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(true);
  };

  const handleDragLeave = () => {
    setDragOver(false);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
    setAnalysisError(null);

    const files = e.dataTransfer.files;
    if (files && files.length > 0) {
      const file = files[0];
      if (file.type.startsWith("audio/")) {
        processUploadedFile(file);
      } else {
        setAnalysisError("Invalid file type. Please upload an audio file (WAV, MP3, WebM).");
      }
    }
  };

  const handleFileSelect = (e: ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      processUploadedFile(files[0]);
    }
  };

  const processUploadedFile = (file: File) => {
    setUploadedFileName(file.name);
    setAudioBlob(file);
    const url = URL.createObjectURL(file);
    setAudioUrl(url);
  };

  return (
    <div id="speech-recorder-container" className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-slate-900 border border-slate-800 p-6 rounded-2xl shadow-lg">
      {/* Left Column: Recording Controls */}
      <div className="space-y-6 flex flex-col justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-indigo-500 animate-pulse"></span>
            <h3 className="text-sm font-bold text-slate-100 font-display">Acoustic Speech Input</h3>
          </div>
          <p className="text-xs text-slate-400 mt-1 leading-normal">
            Record vocal speech via microphone or upload standard dataset sample audio waves (WAV/MP3).
          </p>
        </div>

        {/* Live Audio Oscilloscope Canvas */}
        <div className="relative h-44 bg-slate-950 rounded-2xl overflow-hidden border border-slate-800/80">
          <canvas
            ref={canvasRef}
            className="w-full h-full block"
            width={400}
            height={176}
          />
          {!isRecording && !audioUrl && !uploadedFileName && (
            <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-500 space-y-2 text-center p-4 bg-slate-950/40">
              <Radio className="w-6 h-6 text-slate-600 animate-pulse" />
              <span className="text-[10px] font-mono uppercase tracking-widest text-slate-500">Acoustic sensor offline</span>
            </div>
          )}
          {isRecording && (
            <div className="absolute top-3 left-3 bg-rose-600 text-white font-mono text-[9px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1 uppercase tracking-wider">
              <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping"></span>
              Live Recording
            </div>
          )}
          {audioUrl && !isRecording && (
            <div className="absolute inset-0 bg-slate-950/90 flex flex-col items-center justify-center text-indigo-400 space-y-2">
              <Check className="w-6 h-6 text-indigo-400" />
              <span className="text-xs font-mono uppercase tracking-wider">Speech Captured successfully</span>
            </div>
          )}
          {uploadedFileName && (
            <div className="absolute inset-0 bg-slate-950/90 flex flex-col items-center justify-center text-indigo-400 space-y-2 text-center px-4">
              <FileAudio className="w-7 h-7 text-indigo-400" />
              <span className="text-xs font-mono truncate max-w-full font-bold text-slate-200">{uploadedFileName}</span>
              <span className="text-[9px] text-slate-500 uppercase tracking-widest">WAV Audio Buffer Loaded</span>
            </div>
          )}
        </div>

        {/* Action Controls */}
        <div className="flex gap-2">
          {!isRecording ? (
            <button
              id="start-record-btn"
              onClick={startRecording}
              className="flex-1 bg-slate-950 hover:bg-slate-900 border border-slate-800 text-slate-200 font-medium py-2.5 px-4 rounded-xl text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Mic className="w-3.5 h-3.5 text-indigo-400" />
              Record Microphone
            </button>
          ) : (
            <button
              id="stop-record-btn"
              onClick={stopRecording}
              className="flex-1 bg-rose-600 hover:bg-rose-500 text-white font-medium py-2.5 px-4 rounded-xl text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Square className="w-3.5 h-3.5 fill-white" />
              Stop Recording
            </button>
          )}
        </div>
      </div>

      {/* Right Column: Audio file upload & diagnostic execution */}
      <div className="flex flex-col justify-between border-t md:border-t-0 md:border-l border-slate-800/80 pt-6 md:pt-0 md:pl-6">
        {/* Drag and Drop Box */}
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={`h-44 border-2 border-dashed rounded-2xl flex flex-col items-center justify-center text-center p-4 transition duration-200 ${
            dragOver
              ? "border-indigo-500 bg-indigo-500/10 text-indigo-200"
              : "border-slate-800 hover:border-slate-700 bg-slate-950/40 text-slate-400"
          }`}
        >
          <Upload className={`w-7 h-7 mb-2.5 transition-transform ${dragOver ? "text-indigo-400 scale-110" : "text-slate-500"}`} />
          <div className="text-xs font-bold text-slate-300">Drag & Drop Audio File</div>
          <div className="text-[10px] text-slate-500 mt-1">Supports WAV, MP3, WebM (Max 10MB)</div>
          
          <label className="mt-3 bg-slate-900 hover:bg-slate-800 text-slate-300 font-semibold border border-slate-800 py-1 px-3 rounded-lg text-[10px] transition cursor-pointer shadow-sm">
            Browse Files
            <input
              type="file"
              accept="audio/*"
              onChange={handleFileSelect}
              className="hidden"
            />
          </label>
        </div>

        {/* Error notification block */}
        {analysisError && (
          <div className="p-3 bg-rose-950/30 border border-rose-900/40 rounded-xl text-rose-300 text-xs flex items-start gap-2 my-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
            <p className="leading-normal">{analysisError}</p>
          </div>
        )}

        {/* Evaluation Execution Block */}
        <div className="space-y-2 mt-4 md:mt-0">
          {audioUrl && (
            <div className="flex items-center gap-2 bg-slate-950/60 border border-slate-800 p-2.5 rounded-xl">
              <button
                onClick={handleAudioPlayback}
                className="p-1.5 rounded-lg bg-indigo-500/15 hover:bg-indigo-500/25 text-indigo-300 transition cursor-pointer"
              >
                {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              </button>
              <div className="flex-1 text-[10px] font-mono text-slate-400 truncate">
                Captured speech buffer ready for diagnostic analysis
              </div>
              <audio
                ref={audioRef}
                src={audioUrl}
                onEnded={() => setIsPlaying(false)}
                className="hidden"
              />
            </div>
          )}

          <button
            id="run-analysis-btn"
            onClick={handleRecognizeEmotion}
            disabled={!audioBlob || isAnalyzing}
            className="w-full bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-950/50 disabled:text-slate-600 disabled:border disabled:border-slate-800/60 text-white font-medium py-3 px-4 rounded-xl text-xs flex items-center justify-center gap-2 transition duration-200 cursor-pointer shadow-md shadow-indigo-600/10"
          >
            {isAnalyzing ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin text-indigo-300" />
                Running Acoustic Classifier Neural Network...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4 text-indigo-300" />
                Analyze Speech Emotion
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
