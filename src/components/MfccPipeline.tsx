import { useState } from "react";
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, LineChart, Line, BarChart, Bar } from "recharts";
import { Sliders, Activity, Info, ChevronRight, RefreshCw } from "lucide-react";

interface PipelineStep {
  id: number;
  name: string;
  formula: string;
  description: string;
  concept: string;
  input: string;
  output: string;
}

const PIPELINE_STEPS: PipelineStep[] = [
  {
    id: 1,
    name: "Pre-Emphasis",
    formula: "y[t] = x[t] - α · x[t-1]  (where α ≈ 0.97)",
    description: "Applies a first-order high-pass filter to the audio signal. Speech signals naturally roll off at high frequencies (spectral tilt) due to the physiology of human vocal cords. Pre-emphasis boosts high-frequency components to balance the spectrum.",
    concept: "Compensates for the high-frequency roll-off of voice, improving signal-to-noise ratio during subsequent spectral analysis.",
    input: "Raw digital speech signal waveform, which has low amplitude at higher frequencies.",
    output: "Pre-emphasized signal with amplified high-frequency details (rapid ripples)."
  },
  {
    id: 2,
    name: "Framing & Windowing",
    formula: "w[n] = 0.54 - 0.46 · cos(2πn / (N-1))",
    description: "Vocal tract shapes change slowly, so we split speech into short, stationary 'frames' of 20-40 ms. To prevent spectral leakage (abrupt jumps at frame boundaries), each frame is multiplied by a Hamming window, smoothing the edges to zero.",
    concept: "Enables stationary Fourier analysis while preventing artificial high-frequency harmonics at the boundary discontinuities of the frame.",
    input: "Continuous pre-emphasized signal segmented into 25ms chunks.",
    output: "Hamming-windowed frames, tapered at both ends."
  },
  {
    id: 3,
    name: "Fast Fourier Transform (FFT)",
    formula: "P[f] = (1 / N) · |FFT(x_windowed)|^2",
    description: "Converts each stationary, windowed frame from the time domain into the frequency domain. This computes the power spectrum, showing the amplitude of different frequencies (formants) present in that short slice of speech.",
    concept: "Reveals the dominant harmonic frequencies and formants which correspond to vowels and vocal tract shapes.",
    input: "A 25ms tapered time-domain windowed frame.",
    output: "A power spectrum showing power spectral density across standard linear frequencies (Hz)."
  },
  {
    id: 4,
    name: "Mel Filterbank Integration",
    formula: "Mel(f) = 1127 · ln(1 + f / 700)",
    description: "Human pitch perception is non-linear—we are much better at distinguishing small pitch changes at low frequencies than at high ones. The Mel Filterbank applies a series of overlapping triangular bandpass filters spaced along the logarithmic Mel scale.",
    concept: "Transforms physical frequency (Hz) into subjective pitch (Mels), mimicking the critical bands of the human cochlea.",
    input: "Linear frequency power spectrum (FFT output).",
    output: "Filterbank energies (typically 26 to 40 channels of power aggregates)."
  },
  {
    id: 5,
    name: "Discrete Cosine Transform (DCT)",
    formula: "MFCC[i] = Σ log(Mel_Energy[k]) · cos(i · (k - 0.5)π / M)",
    description: "Takes the logarithm of the Mel filterbank energies and applies the Discrete Cosine Transform. This decorrelates the filterbank channels (since adjacent channels are highly correlated) and compacts the signal energy into 12-13 coefficients.",
    concept: "Yields a highly compressed representation of the vocal tract envelope, separating the excitation source (pitch) from the vocal filter.",
    input: "Logarithmic Mel-scale filterbank energy vector.",
    output: "12-13 Mel-Frequency Cepstral Coefficients (MFCCs) representing the acoustic signature."
  }
];

export default function MfccPipeline() {
  const [activeStep, setActiveStep] = useState<number>(1);
  const [frequencyFactor, setFrequencyFactor] = useState<number>(1);

  // Generate interactive dataset based on chosen step and slider state
  const getPreEmphasisData = () => {
    const data = [];
    for (let i = 0; i < 60; i++) {
      const raw = Math.sin(i * 0.15) + 0.3 * Math.sin(i * 0.9 * frequencyFactor);
      // Pre-emphasis filter: y[t] = x[t] - 0.97 * x[t-1]
      const prevRaw = i > 0 ? Math.sin((i - 1) * 0.15) + 0.3 * Math.sin((i - 1) * 0.9 * frequencyFactor) : 0;
      const filtered = raw - 0.95 * prevRaw;
      data.push({
        time: i,
        "Raw Waveform": parseFloat(raw.toFixed(3)),
        "Pre-Emphasized": parseFloat(filtered.toFixed(3)),
      });
    }
    return data;
  };

  const getWindowingData = () => {
    const data = [];
    const N = 60;
    for (let n = 0; n < N; n++) {
      const hamming = 0.54 - 0.46 * Math.cos((2 * Math.PI * n) / (N - 1));
      const signal = Math.sin(n * 0.3 * frequencyFactor);
      const windowed = signal * hamming;
      data.push({
        sample: n,
        "Hamming Window": parseFloat(hamming.toFixed(3)),
        "Windowed Frame": parseFloat(windowed.toFixed(3)),
      });
    }
    return data;
  };

  const getFftData = () => {
    const data = [];
    // Simulate frequency response with 3 vocal formants (peaks)
    for (let f = 0; f <= 100; f++) {
      const peak1 = Math.exp(-Math.pow(f - 18 * frequencyFactor, 2) / 20);
      const peak2 = 0.6 * Math.exp(-Math.pow(f - 45 * frequencyFactor, 2) / 35);
      const peak3 = 0.3 * Math.exp(-Math.pow(f - 75 * frequencyFactor, 2) / 50);
      const noise = 0.05 * Math.random();
      const magnitude = peak1 + peak2 + peak3 + noise;
      data.push({
        freq: `${f * 40}Hz`,
        "Spectral Power": parseFloat(magnitude.toFixed(3)),
      });
    }
    return data;
  };

  const getMelData = () => {
    const data = [];
    // Simulate 10 overlapping triangular filters
    for (let hz = 0; hz <= 100; hz++) {
      const item: any = { hz: hz * 40 };
      for (let filterIdx = 1; filterIdx <= 5; filterIdx++) {
        const center = filterIdx * 20 * frequencyFactor;
        const width = 20 * frequencyFactor;
        let gain = 0;
        if (hz >= center - width && hz <= center) {
          gain = (hz - (center - width)) / width;
        } else if (hz > center && hz <= center + width) {
          gain = (center + width - hz) / width;
        }
        item[`Filter ${filterIdx}`] = parseFloat(gain.toFixed(2));
      }
      data.push(item);
    }
    return data;
  };

  const getDctData = () => {
    // Generate 12 coefficients (standard MFCC count)
    const baseCoeffs = [12.4, -4.2, 2.1, -1.8, 0.9, -1.2, 0.4, -0.6, 0.1, -0.3, 0.2, -0.1];
    return baseCoeffs.map((val, idx) => ({
      coef: `MFCC ${idx + 1}`,
      Value: parseFloat((val * frequencyFactor).toFixed(2)),
    }));
  };

  return (
    <div id="mfcc-pipeline-section" className="bg-slate-900 p-6 rounded-2xl border border-slate-800 shadow-lg space-y-6">
      {/* Header and Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-800">
        <div>
          <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2 font-display">
            <Activity className="w-5 h-5 text-indigo-400 animate-pulse" />
            Speech Signal Processing Pipeline
          </h3>
          <p className="text-xs text-slate-400 mt-1">
            Mel-Frequency Cepstral Coefficients (MFCCs) transform digital air vibration waves into mathematical voice signatures.
          </p>
        </div>

        {/* Interactive Parameter Tuner */}
        <div className="flex items-center gap-3 bg-slate-950/60 px-4 py-2 rounded-xl border border-slate-850">
          <Sliders className="w-4 h-4 text-slate-400" />
          <div className="flex flex-col">
            <span className="text-[10px] font-mono text-slate-500 uppercase tracking-wider">Input Pitch Tuning</span>
            <div className="flex items-center gap-2">
              <input
                type="range"
                min="0.5"
                max="1.5"
                step="0.1"
                value={frequencyFactor}
                onChange={(e) => setFrequencyFactor(parseFloat(e.target.value))}
                className="w-24 h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-indigo-500"
              />
              <span className="text-[10px] font-mono font-bold text-indigo-400 w-8">
                {Math.round(frequencyFactor * 100)}%
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Stepper Node Progress */}
      <div className="flex flex-wrap items-center justify-between gap-2 p-1.5 bg-slate-950/50 rounded-xl border border-slate-850">
        {PIPELINE_STEPS.map((step) => (
          <button
            key={step.id}
            id={`mfcc-step-btn-${step.id}`}
            onClick={() => setActiveStep(step.id)}
            className={`flex-1 min-w-[130px] p-3 rounded-lg text-left transition duration-200 cursor-pointer ${
              activeStep === step.id
                ? "bg-slate-800 text-indigo-400 border border-slate-800/80 shadow-xs font-semibold"
                : "hover:bg-slate-900/40 text-slate-400 hover:text-slate-200"
            }`}
          >
            <div className="text-[9px] font-mono opacity-50 uppercase tracking-widest">Step 0{step.id}</div>
            <div className="text-xs font-bold truncate mt-0.5">{step.name}</div>
          </button>
        ))}
      </div>

      {/* Details Area */}
      {PIPELINE_STEPS.filter((s) => s.id === activeStep).map((step) => (
        <div key={step.id} className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-2">
          {/* Scientific Context */}
          <div className="lg:col-span-5 space-y-5 flex flex-col justify-between">
            <div className="space-y-4">
              <div>
                <span className="text-[10px] font-mono font-semibold tracking-widest text-indigo-400 uppercase">
                  Stage 0{step.id} Mechanism
                </span>
                <h4 className="text-base font-bold text-slate-100 mt-0.5 font-display">{step.name}</h4>
              </div>

              {/* Math Box */}
              <div className="p-4 bg-slate-950/80 rounded-xl border border-slate-850 font-mono text-xs text-white/90 relative overflow-hidden flex flex-col justify-center min-h-[70px]">
                <div className="absolute right-3 top-2 text-[8px] text-slate-500 uppercase font-bold tracking-widest">Formula</div>
                <div className="text-indigo-400 font-bold overflow-x-auto whitespace-nowrap">{step.formula}</div>
              </div>

              <div className="space-y-3 text-xs leading-relaxed text-slate-300">
                <p>{step.description}</p>
                <div className="p-3.5 bg-indigo-500/10 border border-indigo-500/25 rounded-xl text-indigo-200 flex gap-2">
                  <Info className="w-4 h-4 shrink-0 mt-0.5 text-indigo-400" />
                  <p className="leading-normal">
                    <span className="font-bold text-indigo-300">Acoustic Logic:</span> {step.concept}
                  </p>
                </div>
              </div>
            </div>

            {/* Inputs / Outputs list */}
            <div className="space-y-2 border-t border-slate-800 pt-4">
              <div className="grid grid-cols-2 gap-4 text-xs">
                <div>
                  <div className="text-[9px] font-mono text-slate-500 uppercase tracking-wider">SIGNAL INPUT</div>
                  <div className="text-slate-300 mt-1 font-medium leading-normal">{step.input}</div>
                </div>
                <div>
                  <div className="text-[9px] font-mono text-slate-500 uppercase tracking-wider">TRANSFORMED OUTPUT</div>
                  <div className="text-indigo-300 mt-1 font-medium leading-normal">{step.output}</div>
                </div>
              </div>
            </div>
          </div>

          {/* Interactive Chart Visualizer */}
          <div className="lg:col-span-7 bg-slate-950/40 border border-slate-850 rounded-2xl p-4 flex flex-col justify-between min-h-[350px]">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800/60">
              <span className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-pulse"></span>
                Interactive Signal Visualizer Output
              </span>
              <span className="text-[10px] font-mono text-slate-500">Step {step.id} representation</span>
            </div>

            {/* Chart Area */}
            <div className="h-64 w-full flex items-center justify-center pt-4 text-slate-300">
              {step.id === 1 && (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={getPreEmphasisData()}>
                    <defs>
                      <linearGradient id="colorRaw" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#475569" stopOpacity={0.2}/>
                        <stop offset="95%" stopColor="#475569" stopOpacity={0.01}/>
                      </linearGradient>
                      <linearGradient id="colorFilt" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#6366f1" stopOpacity={0.4}/>
                        <stop offset="95%" stopColor="#6366f1" stopOpacity={0.01}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis dataKey="time" hide />
                    <YAxis domain={[-2, 2]} stroke="#475569" tick={{ fontSize: 9 }} />
                    <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', color: '#e2e8f0' }} />
                    <Area type="monotone" dataKey="Raw Waveform" stroke="#475569" fillOpacity={1} fill="url(#colorRaw)" strokeWidth={1.5} />
                    <Area type="monotone" dataKey="Pre-Emphasized" stroke="#6366f1" fillOpacity={1} fill="url(#colorFilt)" strokeWidth={2} />
                  </AreaChart>
                </ResponsiveContainer>
              )}

              {step.id === 2 && (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={getWindowingData()}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis dataKey="sample" hide />
                    <YAxis domain={[-1.2, 1.2]} stroke="#475569" tick={{ fontSize: 9 }} />
                    <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', color: '#e2e8f0' }} />
                    <Line type="monotone" dataKey="Hamming Window" stroke="#a855f7" strokeWidth={2.5} strokeDasharray="5 5" dot={false} />
                    <Line type="monotone" dataKey="Windowed Frame" stroke="#6366f1" strokeWidth={2} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              )}

              {step.id === 3 && (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={getFftData()}>
                    <defs>
                      <linearGradient id="colorSpectral" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#6366f1" stopOpacity={0.5}/>
                        <stop offset="95%" stopColor="#6366f1" stopOpacity={0.05}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis dataKey="freq" stroke="#475569" tick={{ fontSize: 9 }} interval={15} />
                    <YAxis domain={[0, 1.5]} stroke="#475569" tick={{ fontSize: 9 }} />
                    <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', color: '#e2e8f0' }} />
                    <Area type="monotone" dataKey="Spectral Power" stroke="#6366f1" fillOpacity={1} fill="url(#colorSpectral)" strokeWidth={2} />
                  </AreaChart>
                </ResponsiveContainer>
              )}

              {step.id === 4 && (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={getMelData()}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis dataKey="hz" stroke="#475569" tick={{ fontSize: 9 }} interval={15} />
                    <YAxis domain={[0, 1.2]} stroke="#475569" tick={{ fontSize: 9 }} />
                    <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', color: '#e2e8f0' }} />
                    <Line type="monotone" dataKey="Filter 1" stroke="#3b82f6" strokeWidth={2} dot={false} />
                    <Line type="monotone" dataKey="Filter 2" stroke="#10b981" strokeWidth={2} dot={false} />
                    <Line type="monotone" dataKey="Filter 3" stroke="#f59e0b" strokeWidth={2} dot={false} />
                    <Line type="monotone" dataKey="Filter 4" stroke="#ec4899" strokeWidth={2} dot={false} />
                    <Line type="monotone" dataKey="Filter 5" stroke="#8b5cf6" strokeWidth={2} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              )}

              {step.id === 5 && (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={getDctData()}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis dataKey="coef" stroke="#475569" tick={{ fontSize: 9 }} />
                    <YAxis stroke="#475569" tick={{ fontSize: 9 }} />
                    <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', color: '#e2e8f0' }} />
                    <Bar dataKey="Value" fill="#6366f1" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>

            {/* Instruction Footer */}
            <div className="text-[10px] text-slate-500 font-mono text-center pt-2 mt-2 border-t border-slate-800">
              {step.id === 1 && "Adjust input pitch slider above to modulate the raw speech signal frequencies."}
              {step.id === 2 && "The purple dashed line shows the Hamming Window scaling multiplier."}
              {step.id === 3 && "Peaks in this graph represent formants (F1, F2, F3) of simulated speech."}
              {step.id === 4 && "Observe how filterbandwidth increases at higher Hz channels (logarithmic scale)."}
              {step.id === 5 && "MFCC-1 represents overall energy, while higher indices represent vocal details."}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
