export type PetGender = "Female" | "Male";

export interface Pet {
  id: string;
  name: string;
  species: string;
  breed: string;
  gender: PetGender;
  dateOfBirth: string;
  age: number;
  weight: number;
  color: string;
  notes: string;
  photo: string;
  healthStatus: "Healthy" | "Needs attention";
}

export type PetInput = Omit<Pet, "id" | "healthStatus">;