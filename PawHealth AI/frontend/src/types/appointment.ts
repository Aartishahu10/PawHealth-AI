export type AppointmentStatus = "Upcoming" | "Confirmed" | "Completed" | "Past" | "Cancelled";

export interface Appointment {
  id: string;
  petId: string;
  petName: string;
  petSpecies?: string;
  ownerId?: string;
  ownerName?: string;
  vetId: string;
  vetName: string;
  clinicName: string;
  address: string;
  date: string;
  time: string;
  type: string;
  reason: string;
  notes: string;
  doctorNotes?: string;
  status: AppointmentStatus;
}

export type AppointmentInput = {
  petId: string;
  vetId: string;
  date: string;
  time: string;
  type: string;
  reason: string;
  notes: string;
};
