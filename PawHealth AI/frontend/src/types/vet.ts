export interface VetClinic {
  id: string;
  userId?: string;
  name: string;
  clinicName?: string;
  vetName: string;
  specialization?: string;
  licenseNumber?: string;
  address: string;
  distance: number;
  rating: number;
  phone: string;
  services: string[];
  isOpen: boolean;
  isApproved?: boolean;
  openingHours: string[];
  availabilitySlots?: string[];
  about: string;
  nextAvailable: string;
  image: string;
  email?: string;
}
