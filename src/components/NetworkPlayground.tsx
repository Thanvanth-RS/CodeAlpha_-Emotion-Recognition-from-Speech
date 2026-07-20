import { useState, useEffect, useRef } from "react";
import { ModelArchitecture, ModelLayer, TrainingEpoch, EmotionType } from "../types";
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from "recharts";
import { Cpu, Play, Check, RefreshCw, BarChart2, ShieldAlert } from "lucide-react";

// Standard models layout definitions
const MODEL_LAYERS: Record<ModelArchitecture, ModelLayer[]> = {
  CNN: [
    { name: "Input Spectrogram", type: "Input", shape: "12 × 40 × 1", parameters: 0, description: "Raw MFCC features (12 coefficient channels across 40 time-frames)." },
    { name: "Conv2D_Layer_1", type: "Convolutional (2D)", shape: "12 × 40 × 32", parameters: 320, description: "Extracts local visual features, speech edges, and frequency bands." },
    { name: "MaxPool2D_1", type: "Max Pooling (2D)", shape: "6 × 20 × 32", parameters: 0, description: "Downsamples feature maps to reduce dimensions and achieve translation invariance." },
    { name: "Conv2D_Layer_2", type: "Convolutional (2D)", shape: "6 × 20 × 64", parameters: 18496, description: "Extracts high-level abstract temporal/spectral combination textures." },
    { name: "MaxPool2D_2", type: "Max Pooling (2D)", shape: "3 × 10 × 64", parameters: 0, description: "Further spatial aggregation of vocal characteristics." },
    { name: "Flatten", type: "Reshaping", shape: "1920", parameters: 0, description: "Flattens 3D feature representations to a 1D vector." },
    { name: "Dense_Hidden", type: "Fully Connected", shape: "128", parameters: 245888, description: "Fully connected layer for high-level emotion mapping." },
    { name: "Dropout_0.3", type: "Regularization", shape: "128", parameters: 0, description: "Prevents overfitting by randomly silencing 30% of neurons during training." },
    { name: "Output_Softmax", type: "Fully Connected", shape: "7", parameters: 903, description: "Outputs probability distribution across 7 speech emotions." },
  ],
  LSTM: [
    { name: "Input Sequences", type: "Input", shape: "40 × 12", parameters: 0, description: "Time-series of 40 consecutive frames of 12-dimensional MFCC vectors." },
    { name: "LSTM_Layer_1", type: "Recurrent (LSTM)", shape: "40 × 64", parameters: 19712, description: "Models sequential patterns and vocal rhythms. Solves vanishing gradients." },
    { name: "LSTM_Layer_2", type: "Recurrent (LSTM)", shape: "64", parameters: 33024, description: "Extracts the final hidden state summarizing the entire speech duration." },
    { name: "Dense_Hidden", type: "Fully Connected", shape: "64", parameters: 4160, description: "Correlates temporal trajectories with emotional states." },
    { name: "Dropout_0.4", type: "Regularization", shape: "64", parameters: 0, description: "Suppresses transient acoustic noise in training." },
    { name: "Output_Softmax", type: "Fully Connected", shape: "7", parameters: 455, description: "Outputs speech emotion classification probabilities." },
  ],
  "CNN-LSTM": [
    { name: "Input Features", type: "Input", shape: "12 × 40 × 1", parameters: 0, description: "MFCC features representation." },
    { name: "TimeDistributed(Conv2D)", type: "Temporal Convolution", shape: "12 × 40 × 32", parameters: 320, description: "Extracts local patterns independently across individual temporal slices." },
    { name: "TimeDistributed(MaxPool)", type: "Temporal Pooling", shape: "6 × 20 × 32", parameters: 0, description: "Spatial downsampling while preserving sequence integrity." },
    { name: "TimeDistributed(Flatten)", type: "Temporal Flattening", shape: "40 × 3840", parameters: 0, description: "Prepares spatial features for downstream temporal analysis." },
    { name: "Bidirectional_LSTM", type: "Bi-Directional RNN", shape: "40 × 128", parameters: 2035712, description: "Analyzes vocal contours both forwards and backwards in time." },
    { name: "GlobalAveragePooling1D", type: "Pooling", shape: "128", parameters: 0, description: "Averages temporal outputs across the entire speech sample." },
    { name: "Dense_Hidden", type: "Fully Connected", shape: "64", parameters: 8256, description: "Synthesizes spatial and recurrent sequence profiles." },
    { name: "Output_Softmax", type: "Fully Connected", shape: "7", parameters: 455, description: "Calculates the final classification confidence array." },
  ],
};

const EMOTIONS_LIST: EmotionType[] = ["happy", "angry", "sad", "neutral", "fearful", "surprised", "disgusted"];

// Realistic research confusion matrix (row = true, col = pred)
const CONFUSION_MATRIX: Record<EmotionType, Record<EmotionType, number>> = {
  happy: { happy: 0.78, angry: 0.1, sad: 0.02, neutral: 0.03, fearful: 0.04, surprised: 0.02, disgusted: 0.01 },
  angry: { happy: 0.06, angry: 0.85, sad: 0.01, neutral: 0.02, fearful: 0.03, surprised: 0.01, disgusted: 0.02 },
  sad: { happy: 0.01, angry: 0.01, sad: 0.82, neutral: 0.11, fearful: 0.03, surprised: 0.01, disgusted: 0.01 },
  neutral: { happy: 0.02, angry: 0.01, sad: 0.13, neutral: 0.81, fearful: 0.02, surprised: 0.0, disgusted: 0.01 },
  fearful: { happy: 0.05, angry: 0.05, sad: 0.05, neutral: 0.04, fearful: 0.73, surprised: 0.05, disgusted: 0.03 },
  surprised: { happy: 0.11, angry: 0.03, sad: 0.01, neutral: 0.02, fearful: 0.06, surprised: 0.76, disgusted: 0.01 },
  disgusted: { happy: 0.02, angry: 0.08, sad: 0.04, neutral: 0.04, fearful: 0.03, surprised: 0.01, disgusted: 0.78 },
};

export default function NetworkPlayground() {
  const [architecture, setArchitecture] = useState<ModelArchitecture>("CNN-LSTM");
  const [isTraining, setIsTraining] = useState<boolean>(false);
  const [isTrained, setIsTrained] = useState<boolean>(false);
  const [currentEpoch, setCurrentEpoch] = useState<number>(0);
  const [trainingData, setTrainingData] = useState<TrainingEpoch[]>([]);
  const [selectedCell, setSelectedCell] = useState<{ trueEmo: EmotionType; predEmo: EmotionType; val: number } | null>(null);

  const trainingInterval = useRef<any>(null);

  const startTraining = () => {
    setIsTraining(true);
    setIsTrained(false);
    setCurrentEpoch(0);
    setTrainingData([]);

    let epoch = 1;
    const maxEpochs = 50;
    const tempHistory: TrainingEpoch[] = [];

    // Formula to simulate neural training decay
    trainingInterval.current = setInterval(() => {
      if (epoch <= maxEpochs) {
        // Simulated loss decays from ~2.2 to ~0.3
        const lossNoise = (Math.random() - 0.5) * 0.04;
        const lossFactor = architecture === "CNN-LSTM" ? 0.94 : architecture === "CNN" ? 0.93 : 0.92;
        const loss = 2.1 * Math.pow(lossFactor, epoch / 3) + 0.25 + lossNoise;
        const valLoss = loss * (1.1 + (Math.random() - 0.5) * 0.05);

        // Simulated accuracy climbs from ~15% to ~85%
        const accNoise = (Math.random() - 0.5) * 0.02;
        const limitAcc = architecture === "CNN-LSTM" ? 0.88 : architecture === "CNN" ? 0.82 : 0.79;
        const accuracy = limitAcc - (limitAcc - 0.15) * Math.exp(-epoch / 12) + accNoise;
        const valAccuracy = accuracy * (0.95 + (Math.random() - 0.5) * 0.03);

        const newEpoch: TrainingEpoch = {
          epoch,
          loss: parseFloat(Math.max(0.1, loss).toFixed(3)),
          valLoss: parseFloat(Math.max(0.1, valLoss).toFixed(3)),
          accuracy: parseFloat(Math.min(0.99, accuracy).toFixed(3)),
          valAccuracy: parseFloat(Math.min(0.99, valAccuracy).toFixed(3)),
        };

        tempHistory.push(newEpoch);
        setTrainingData([...tempHistory]);
        setCurrentEpoch(epoch);
        epoch++;
      } else {
        clearInterval(trainingInterval.current);
        setIsTraining(false);
        setIsTrained(true);
      }
    }, 80); // Speed up training visualization
  };

  useEffect(() => {
    return () => {
      if (trainingInterval.current) clearInterval(trainingInterval.current);
    };
  }, []);

  const totalParams = MODEL_LAYERS[architecture].reduce((acc, curr) => acc + curr.parameters, 0);

  return (
    <div id="neural-playground-section" className="space-y-6">
      {/* Upper Selector Dashboard */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Model Architecture Selector */}
        <div className="lg:col-span-1 bg-slate-900 border border-slate-800 p-5 rounded-2xl shadow-lg space-y-4">
          <h3 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
            <Cpu className="w-4 h-4 text-indigo-400" />
            Model Architecture
          </h3>
          <div className="space-y-2">
            {(["CNN", "LSTM", "CNN-LSTM"] as ModelArchitecture[]).map((arch) => (
              <button
                key={arch}
                id={`arch-btn-${arch}`}
                onClick={() => {
                  setArchitecture(arch);
                  setIsTrained(false);
                  setTrainingData([]);
                  setCurrentEpoch(0);
                }}
                disabled={isTraining}
                className={`w-full text-left p-3.5 rounded-xl transition border cursor-pointer ${
                  architecture === arch
                    ? "bg-slate-950 border-indigo-500/30 text-indigo-400 font-bold shadow-2xs"
                    : "bg-slate-950/40 border-transparent text-slate-400 hover:bg-slate-950/80 hover:text-slate-200"
                }`}
              >
                <div className="text-[10px] uppercase font-mono opacity-60">
                  {arch === "CNN" ? "Spatial 2D" : arch === "LSTM" ? "Recurrent Seq" : "State-Of-The-Art"}
                </div>
                <div className="text-sm mt-0.5">{arch} Network</div>
              </button>
            ))}
          </div>

          <div className="p-3 bg-slate-950/60 border border-slate-850 rounded-xl space-y-1">
            <div className="text-[9px] font-mono text-slate-500 uppercase tracking-wider">PARAMETERS COUNT</div>
            <div className="text-base font-extrabold text-indigo-400 font-mono">
              {totalParams.toLocaleString()} parameters
            </div>
          </div>
        </div>

        {/* Model Layer Inspection */}
        <div className="lg:col-span-3 bg-slate-900 text-slate-100 p-5 rounded-2xl border border-slate-800 shadow-md flex flex-col">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800 mb-4">
            <div>
              <span className="text-[10px] font-mono text-indigo-400 uppercase tracking-widest font-bold">
                Keras/TensorFlow Representation
              </span>
              <h4 className="text-sm font-bold text-white mt-0.5">{architecture} Structural Layers</h4>
            </div>
            <span className="text-xs font-mono text-slate-400">7-Class Softmax Output</span>
          </div>

          <div className="flex-1 overflow-y-auto max-h-64 pr-2 space-y-2">
            {MODEL_LAYERS[architecture].map((layer, idx) => (
              <div
                key={idx}
                className="p-3 bg-slate-950/60 rounded-xl border border-slate-850/80 flex flex-col md:flex-row md:items-center justify-between gap-2 text-xs font-mono"
              >
                <div className="space-y-1 md:max-w-[60%]">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] text-slate-500 font-bold">{idx + 1}.</span>
                    <span className="text-white font-semibold">{layer.name}</span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-900 border border-slate-800 text-indigo-400">
                      {layer.type}
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-400 leading-normal">{layer.description}</div>
                </div>
                <div className="text-right flex md:flex-col gap-4 md:gap-1 items-center md:items-end justify-between md:justify-center border-t md:border-t-0 border-slate-850 pt-1.5 md:pt-0">
                  <div>
                    <span className="text-[10px] text-slate-500 uppercase mr-1.5 md:hidden">SHAPE:</span>
                    <span className="text-indigo-400 font-semibold">{layer.shape}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 uppercase mr-1.5 md:hidden">PARAMS:</span>
                    <span className="text-slate-300">{layer.parameters.toLocaleString()}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Model Training Simulator and Confusion Matrix */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Left: Training Simulator Curves */}
        <div className="xl:col-span-7 bg-slate-900 border border-slate-800 p-6 rounded-2xl shadow-lg flex flex-col justify-between">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-sm font-bold text-slate-100 font-display">Deep Learning Training Telemetry</h4>
                <p className="text-xs text-slate-400 mt-0.5">Observe real-time model convergence and cross-validation behavior.</p>
              </div>

              {!isTraining ? (
                <button
                  id="train-model-btn"
                  onClick={startTraining}
                  className="bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-xs px-4 py-2 rounded-xl flex items-center gap-1.5 transition cursor-pointer shadow-md shadow-indigo-600/10"
                >
                  <Play className="w-3.5 h-3.5" />
                  {isTrained ? "Retrain Model" : "Train Model"}
                </button>
              ) : (
                <div className="flex items-center gap-2 text-xs font-mono font-bold text-indigo-400">
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  Epoch {currentEpoch}/50
                </div>
              )}
            </div>

            {/* Simulated TensorBoard Chart */}
            <div className="h-64 bg-slate-950/40 border border-slate-850 rounded-xl p-3 flex items-center justify-center">
              {trainingData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={trainingData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis dataKey="epoch" stroke="#475569" tick={{ fontSize: 9 }} />
                    <YAxis stroke="#475569" tick={{ fontSize: 9 }} />
                    <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', color: '#e2e8f0' }} />
                    <Legend wrapperStyle={{ fontSize: 9 }} />
                    <Line type="monotone" dataKey="accuracy" stroke="#6366f1" name="Training Acc" strokeWidth={2} dot={false} />
                    <Line type="monotone" dataKey="valAccuracy" stroke="#3b82f6" name="Validation Acc" strokeWidth={2} dot={false} />
                    <Line type="monotone" dataKey="loss" stroke="#ef4444" name="Training Loss" strokeWidth={1.5} strokeDasharray="3 3" dot={false} />
                    <Line type="monotone" dataKey="valLoss" stroke="#f59e0b" name="Validation Loss" strokeWidth={1.5} strokeDasharray="3 3" dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <div className="text-center space-y-2">
                  <Cpu className="w-8 h-8 text-slate-700 mx-auto animate-pulse" />
                  <span className="block text-xs font-mono text-slate-500 uppercase">Awaiting Deep Training Initiator</span>
                </div>
              )}
            </div>
          </div>

          {/* Model Health/Accuracy status indicators */}
          {trainingData.length > 0 && (
            <div className="grid grid-cols-4 gap-2 pt-4 border-t border-slate-800 mt-4 text-xs font-mono text-center">
              <div>
                <div className="text-slate-500 text-[10px]">TRAIN LOSS</div>
                <div className="text-slate-300 font-bold">{trainingData[trainingData.length - 1].loss}</div>
              </div>
              <div>
                <div className="text-slate-500 text-[10px]">VAL LOSS</div>
                <div className="text-slate-300 font-bold">{trainingData[trainingData.length - 1].valLoss}</div>
              </div>
              <div>
                <div className="text-slate-500 text-[10px]">TRAIN ACC</div>
                <div className="text-indigo-400 font-extrabold">{(trainingData[trainingData.length - 1].accuracy * 100).toFixed(1)}%</div>
              </div>
              <div>
                <div className="text-slate-500 text-[10px]">VAL ACC</div>
                <div className="text-blue-400 font-extrabold">{(trainingData[trainingData.length - 1].valAccuracy * 100).toFixed(1)}%</div>
              </div>
            </div>
          )}
        </div>

        {/* Right: Validation Confusion Matrix */}
        <div className="xl:col-span-5 bg-slate-900 border border-slate-800 p-6 rounded-2xl shadow-lg flex flex-col justify-between">
          <div className="space-y-4">
            <div>
              <h4 className="text-sm font-bold text-slate-100 font-display">Research Confusion Matrix</h4>
              <p className="text-xs text-slate-400 mt-0.5">Displays classification accuracies and cross-emotion overlap.</p>
            </div>

            {/* Simulated Confusion Matrix Grid */}
            <div className="overflow-x-auto">
              <div className="min-w-[280px] grid grid-cols-8 gap-1 text-center font-mono">
                {/* Empty cell corner */}
                <div className="text-[8px] flex items-center justify-center font-bold text-slate-500">True \ Pred</div>
                {EMOTIONS_LIST.map((emo) => (
                  <div key={emo} className="text-[9px] capitalize font-bold text-slate-400 truncate px-0.5">
                    {emo.substring(0, 4)}
                  </div>
                ))}

                {EMOTIONS_LIST.map((trueEmo) => (
                  <div key={trueEmo} className="grid grid-cols-8 col-span-8 gap-1 items-center">
                    <div className="text-[9px] capitalize font-bold text-slate-400 text-left truncate">
                      {trueEmo}
                    </div>
                    {EMOTIONS_LIST.map((predEmo) => {
                      const val = CONFUSION_MATRIX[trueEmo][predEmo];
                      const isDiagonal = trueEmo === predEmo;
                      let bg = "bg-slate-950/60 text-slate-500";
                      
                      if (isDiagonal) {
                        bg = val > 0.8 ? "bg-indigo-600 text-white font-bold" : "bg-indigo-500 text-white font-bold";
                      } else if (val > 0.08) {
                        bg = "bg-rose-950/40 border border-rose-900/40 text-rose-300 font-semibold";
                      }

                      return (
                        <button
                          key={predEmo}
                          id={`cm-${trueEmo}-${predEmo}`}
                          onClick={() => setSelectedCell({ trueEmo, predEmo, val })}
                          className={`aspect-square rounded-md text-[10px] flex items-center justify-center transition hover:scale-105 cursor-pointer ${bg}`}
                        >
                          {Math.round(val * 100)}
                        </button>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Micro Detail Inspection Block */}
          <div className="mt-4 pt-3 border-t border-slate-800 min-h-[60px] text-xs">
            {selectedCell ? (
              <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-850 flex items-start gap-2">
                <BarChart2 className="w-4 h-4 text-indigo-400 mt-0.5 shrink-0" />
                <div>
                  <div className="font-bold text-slate-200">
                    Overlap Analysis: <span className="capitalize text-indigo-400">{selectedCell.trueEmo}</span> vs <span className="capitalize text-blue-400">{selectedCell.predEmo}</span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1 leading-normal">
                    {selectedCell.trueEmo === selectedCell.predEmo
                      ? `Model correctly classifies vocal samples of '${selectedCell.trueEmo}' with ${Math.round(selectedCell.val * 100)}% reliability.`
                      : `In ${Math.round(selectedCell.val * 100)}% of recordings, the model misidentifies spoken '${selectedCell.trueEmo}' as '${selectedCell.predEmo}'. This is highly common due to similar acoustic pitch variables.`}
                  </p>
                </div>
              </div>
            ) : (
              <div className="text-slate-500 text-center italic text-xs py-2">
                Click any coordinate on the confusion matrix to evaluate vocal feature overlap.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
