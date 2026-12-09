import type { SkinAnalysisResult } from "../services/aiService";

export interface Prediction extends SkinAnalysisResult {
  id: string;
  petId: string;
  petName: string;
  petSpecies: string;
  petBreed: string;
  date: string;
  time: string;
  imageUrl: string;
  provider?: string;
}

export interface SymptomAssessment {
  id: string;
  petId: string;
  petName: string;
  species: string;
  symptoms: Record<string, string>;
  predictedDisease: string;
  confidence: number;
  level: "Low" | "Medium" | "High" | "Emergency";
  urgency: "Low" | "Medium" | "High" | "Emergency";
  topDiseases: Array<{ name: string; confidence: number }>;
  explanation: string;
  action: string;
  recommendation: string;
  modelType?: string;
  createdAt?: string;
}
