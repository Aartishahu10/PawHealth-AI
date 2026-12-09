import { apiRequest } from "./api";
import type { Prediction, SymptomAssessment } from "../types/prediction";

export interface SkinAnalysisResult {
  id?: string;
  condition: string;
  confidence: number;
  urgency: "Low" | "Medium" | "High" | "Emergency";
  explanation: string;
  recommendation: string;
  topConditions: Array<{ name: string; confidence: number }>;
  provider?: string;
}

export async function analyzeSkinImage(petId: string, image: File): Promise<Prediction> {
  const form = new FormData();
  form.append("petId", petId);
  form.append("image", image);
  const data = await apiRequest<{ prediction: Prediction }>("/api/predictions/skin", {
    method: "POST",
    body: form,
  });
  return data.prediction;
}

export async function predictSymptoms(
  petId: string,
  symptoms: Record<string, string>,
): Promise<SymptomAssessment> {
  const data = await apiRequest<{ assessment: SymptomAssessment }>("/api/predictions/symptoms", {
    method: "POST",
    body: JSON.stringify({ petId, symptoms }),
  });
  return data.assessment;
}
