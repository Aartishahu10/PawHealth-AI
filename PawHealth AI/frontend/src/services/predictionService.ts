import { apiRequest } from "./api";
import type { Prediction, SymptomAssessment } from "../types/prediction";

export async function getPredictions(): Promise<Prediction[]> {
  const data = await apiRequest<{ predictions: Prediction[] }>("/api/predictions");
  return data.predictions;
}

export async function getPrediction(id: string): Promise<Prediction | undefined> {
  try {
    const data = await apiRequest<{ prediction: Prediction }>(`/api/predictions/${id}`);
    return data.prediction;
  } catch {
    return undefined;
  }
}

export async function getSymptomAssessments(): Promise<SymptomAssessment[]> {
  const data = await apiRequest<{ assessments: SymptomAssessment[] }>("/api/predictions/symptoms");
  return data.assessments;
}
