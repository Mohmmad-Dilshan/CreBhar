export interface UserProfile {
  id: number;
  name: string;
  dob: string | null;
  phone: string | null;
  email: string | null;
  addressPerm: string | null;
  addressCurr: string | null;
  bloodGroup: string | null;
  emergencyName: string | null;
  emergencyPhone: string | null;
  githubUrl: string | null;
  linkedinUrl: string | null;
  portfolioUrl: string | null;
  photoPath: string | null;
  updatedAt: string;
}

export interface ProfileField {
  id: number;
  key: string;
  value: string;
  category: string;
  sortOrder: number;
}

export interface UpdateProfileInput {
  name: string;
  dob?: string | null;
  phone?: string | null;
  email?: string | null;
  addressPerm?: string | null;
  addressCurr?: string | null;
  bloodGroup?: string | null;
  emergencyName?: string | null;
  emergencyPhone?: string | null;
  githubUrl?: string | null;
  linkedinUrl?: string | null;
  portfolioUrl?: string | null;
  photoPath?: string | null;
}

export interface AddProfileFieldInput {
  key: string;
  value: string;
  category?: string;
}
