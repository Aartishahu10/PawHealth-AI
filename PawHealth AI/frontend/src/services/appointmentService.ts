import { apiRequest } from "./api";
import type { Appointment, AppointmentInput } from "../types/appointment";

export async function getAppointments(): Promise<Appointment[]> {
  const data = await apiRequest<{ appointments: Appointment[] }>("/api/appointments");
  return data.appointments;
}

export async function createAppointment(input: AppointmentInput): Promise<Appointment> {
  const data = await apiRequest<{ appointment: Appointment }>("/api/appointments", {
    method: "POST",
    body: JSON.stringify(input),
  });
  return data.appointment;
}

export async function updateAppointment(
  id: string,
  updates: Partial<Pick<Appointment, "date" | "time" | "notes" | "doctorNotes" | "status">>,
): Promise<Appointment> {
  const data = await apiRequest<{ appointment: Appointment }>(`/api/appointments/${id}`, {
    method: "PATCH",
    body: JSON.stringify(updates),
  });
  return data.appointment;
}

export async function cancelAppointment(id: string): Promise<Appointment> {
  return updateAppointment(id, { status: "Cancelled" });
}
