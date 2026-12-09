import { apiRequest } from "./api";
import type { Pet, PetInput } from "../types/pet";

export async function getPets(): Promise<Pet[]> {
  const data = await apiRequest<{ pets: Pet[] }>("/api/pets");
  return data.pets;
}

export async function getPet(id: string): Promise<Pet | undefined> {
  try {
    const data = await apiRequest<{ pet: Pet }>(`/api/pets/${id}`);
    return data.pet;
  } catch {
    return undefined;
  }
}

export async function createPet(input: PetInput): Promise<Pet> {
  const data = await apiRequest<{ pet: Pet }>("/api/pets", {
    method: "POST",
    body: JSON.stringify(input),
  });
  return data.pet;
}

export async function updatePet(id: string, input: Partial<PetInput> & { healthStatus?: Pet["healthStatus"] }): Promise<Pet> {
  const data = await apiRequest<{ pet: Pet }>(`/api/pets/${id}`, {
    method: "PUT",
    body: JSON.stringify(input),
  });
  return data.pet;
}

export async function deletePet(id: string): Promise<void> {
  await apiRequest<{ message: string }>(`/api/pets/${id}`, {
    method: "DELETE",
  });
}
