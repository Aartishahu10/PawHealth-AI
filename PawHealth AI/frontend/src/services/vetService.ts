import { apiRequest } from "./api";
import type { VetClinic } from "../types/vet";

export async function getVets(includeUnapproved = false): Promise<VetClinic[]> {
  const query = includeUnapproved ? "?includeUnapproved=true" : "";
  const data = await apiRequest<{ doctors: VetClinic[] }>(`/api/doctors${query}`);
  return data.doctors;
}

export async function getVet(id: string): Promise<VetClinic | undefined> {
  try {
    const data = await apiRequest<{ doctor: VetClinic }>(`/api/doctors/${id}`);
    return data.doctor;
  } catch {
    return undefined;
  }
}

export async function updateDoctorProfile(id: string, updates: Partial<VetClinic>): Promise<VetClinic> {
  const data = await apiRequest<{ doctor: VetClinic }>(`/api/doctors/${id}`, {
    method: "PUT",
    body: JSON.stringify(updates),
  });
  return data.doctor;
}
