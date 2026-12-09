export type VaccinationStatus = "Upcoming" | "Completed" | "Overdue";

export interface Vaccination {
  id: string;
  petId: string;
  petName: string;
  vaccineName: string;
  vaccinationDate: string;
  nextDueDate: string;
  status: VaccinationStatus;
  clinic: string;
  notes: string;
  reminder: string;
}

export type VaccinationInput = Omit<Vaccination, "id" | "petName"> & { petName?: string };