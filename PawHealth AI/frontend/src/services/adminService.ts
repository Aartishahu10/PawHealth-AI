import { apiRequest } from "./api";
import type { AuthUser } from "../types/auth";
import type { VetClinic } from "../types/vet";

export interface AdminOverviewStats {
  totalUsers: number;
  petOwners: number;
  doctors: number;
  pets: number;
  appointments: number;
  upcomingAppointments: number;
  medicalRecords: number;
  vaccinations: number;
  skinPredictions: number;
  symptomAssessments: number;
}

export interface ActivityLogItem {
  id: string;
  actorId?: string;
  actorEmail: string;
  actorRole: string;
  action: string;
  targetType: string;
  targetId: string;
  details: string;
  createdAt: string;
}

export async function getAdminOverview(): Promise<{
  stats: AdminOverviewStats;
  recentLogs: ActivityLogItem[];
}> {
  return apiRequest("/api/admin/overview");
}

export async function getAdminUsers(): Promise<AuthUser[]> {
  const data = await apiRequest<{ users: AuthUser[] }>("/api/admin/users");
  return data.users;
}

export async function updateAdminUser(
  userId: string,
  updates: Partial<{ isActive: boolean; role: AuthUser["role"]; name: string }>,
): Promise<AuthUser> {
  const data = await apiRequest<{ user: AuthUser }>(`/api/admin/users/${userId}`, {
    method: "PATCH",
    body: JSON.stringify(updates),
  });
  return data.user;
}

export async function createAdminDoctor(payload: {
  name: string;
  email: string;
  password?: string;
  phone?: string;
  clinicName: string;
  specialization: string;
  licenseNumber?: string;
  address?: string;
  nextAvailable?: string;
  services?: string[];
  availabilitySlots?: string[];
}): Promise<VetClinic> {
  const data = await apiRequest<{ doctor: VetClinic }>("/api/admin/doctors", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return data.doctor;
}

export async function updateAdminDoctor(
  doctorId: string,
  updates: Partial<VetClinic>,
): Promise<VetClinic> {
  const data = await apiRequest<{ doctor: VetClinic }>(`/api/admin/doctors/${doctorId}`, {
    method: "PATCH",
    body: JSON.stringify(updates),
  });
  return data.doctor;
}

export async function deleteAdminDoctor(doctorId: string): Promise<void> {
  await apiRequest(`/api/admin/doctors/${doctorId}`, { method: "DELETE" });
}
