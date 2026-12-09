import type { VetClinic } from "./vet";

export type UserRole = "pet_owner" | "doctor" | "admin";

export interface NotificationPreferences {
  vaccinations: boolean;
  appointments: boolean;
  aiAlerts: boolean;
  urgency: boolean;
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  avatar: string;
  initials: string;
  isActive: boolean;
  notificationPreferences?: NotificationPreferences;
  doctorProfile?: VetClinic;
}

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
  phone?: string;
  role: "pet_owner" | "doctor";
  clinicName?: string;
  specialization?: string;
  licenseNumber?: string;
  address?: string;
}
