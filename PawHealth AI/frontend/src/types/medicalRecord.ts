export type MedicalRecordType = "Examination" | "Diagnosis" | "Prescription" | "Lab Report" | "Surgery";

export interface MedicalRecord {
  id: string;
  petId: string;
  petName: string;
  date: string;
  type: MedicalRecordType;
  diagnosis: string;
  clinic: string;
  prescription: string;
  treatmentDetails?: string;
  vetNotes: string;
  documentName: string;
  documentUrl?: string;
}

export type MedicalRecordInput = Omit<MedicalRecord, "id" | "petName"> & { petName?: string };
