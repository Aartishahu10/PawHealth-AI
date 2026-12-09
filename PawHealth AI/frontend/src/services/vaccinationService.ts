import { apiRequest } from "./api";
import type { Vaccination, VaccinationInput } from "../types/vaccination";

export async function getVaccinations(): Promise<Vaccination[]> {
  const data = await apiRequest<{ vaccinations: Vaccination[] }>("/api/vaccinations");
  return data.vaccinations;
}

export async function getVaccination(id: string): Promise<Vaccination | undefined> {
  try {
    const data = await apiRequest<{ vaccination: Vaccination }>(`/api/vaccinations/${id}`);
    return data.vaccination;
  } catch {
    return undefined;
  }
}

export async function createVaccination(input: VaccinationInput): Promise<Vaccination> {
  const data = await apiRequest<{ vaccination: Vaccination }>("/api/vaccinations", {
    method: "POST",
    body: JSON.stringify(input),
  });
  return data.vaccination;
}

export async function updateVaccination(id: string, input: VaccinationInput): Promise<Vaccination> {
  const data = await apiRequest<{ vaccination: Vaccination }>(`/api/vaccinations/${id}`, {
    method: "PUT",
    body: JSON.stringify(input),
  });
  return data.vaccination;
}

export async function deleteVaccination(id: string): Promise<void> {
  await apiRequest<{ message: string }>(`/api/vaccinations/${id}`, {
    method: "DELETE",
  });
}
