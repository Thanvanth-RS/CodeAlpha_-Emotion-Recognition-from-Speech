export type EmotionType = "happy" | "angry" | "sad" | "neutral" | "fearful" | "surprised" | "disgusted";

export interface EmotionProfile {
  name: string;
  color: string;
  emoji: string;
  description: string;
  typicalPitch: string;
  typicalIntensity: string;
  typicalTempo: string;
}

export interface MFCCFeatures {
  mfccEnergy: number[];
  spectralCentroid: number;
  zeroCrossingRate: number;
}

export interface AnalysisResult {
  emotion: EmotionType;
  confidence: number;
  confidenceMap: Record<EmotionType, number>;
  pitch: string;
  intensity: string;
  speechRate: string;
  justification: string;
  features: MFCCFeatures;
}

export interface PipelineStep {
  id: string;
  name: string;
  formula: string;
  description: string;
  acousticConcept: string;
  inputDescription: string;
  outputDescription: string;
}

export interface ModelLayer {
  name: string;
  type: string;
  shape: string;
  parameters: number;
  description: string;
}

export type ModelArchitecture = "CNN" | "LSTM" | "CNN-LSTM";

export interface DatasetInfo {
  id: string;
  name: string;
  fullName: string;
  origin: string;
  size: string;
  speakers: string;
  emotions: string[];
  description: string;
  samplingRate: string;
}

export interface TrainingEpoch {
  epoch: number;
  loss: number;
  valLoss: number;
  accuracy: number;
  valAccuracy: number;
}
