import { apiRequest } from "./api";
import type { MedicalRecord, MedicalRecordInput } from "../types/medicalRecord";

export async function getMedicalRecords(): Promise<MedicalRecord[]> {
  const data = await apiRequest<{ records: MedicalRecord[] }>("/api/medical-records");
  return data.records;
}

export async function getMedicalRecord(id: string): Promise<MedicalRecord | undefined> {
  try {
    const data = await apiRequest<{ record: MedicalRecord }>(`/api/medical-records/${id}`);
    return data.record;
  } catch {
    return undefined;
  }
}

export async function createMedicalRecord(
  input: MedicalRecordInput,
  documentFile?: File | null,
): Promise<MedicalRecord> {
  if (documentFile) {
    const form = new FormData();
    form.append("petId", input.petId);
    form.append("date", input.date);
    form.append("type", input.type);
    form.append("diagnosis", input.diagnosis);
    form.append("clinic", input.clinic);
    form.append("prescription", input.prescription);
    form.append("treatmentDetails", input.treatmentDetails ?? "");
    form.append("vetNotes", input.vetNotes);
    form.append("documentName", input.documentName);
    form.append("document", documentFile);
    const data = await apiRequest<{ record: MedicalRecord }>("/api/medical-records", {
      method: "POST",
      body: form,
    });
    return data.record;
  }

  const data = await apiRequest<{ record: MedicalRecord }>("/api/medical-records", {
    method: "POST",
    body: JSON.stringify(input),
  });
  return data.record;
}

export async function updateMedicalRecord(id: string, input: MedicalRecordInput): Promise<MedicalRecord> {
  const data = await apiRequest<{ record: MedicalRecord }>(`/api/medical-records/${id}`, {
    method: "PUT",
    body: JSON.stringify(input),
  });
  return data.record;
}

export async function deleteMedicalRecord(id: string): Promise<void> {
  await apiRequest<{ message: string }>(`/api/medical-records/${id}`, {
    method: "DELETE",
  });
}
