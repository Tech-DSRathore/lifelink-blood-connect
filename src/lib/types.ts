export const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"] as const;
export type BloodGroup = (typeof BLOOD_GROUPS)[number];
export type UserType = "individual" | "hospital";

export interface Profile {
  id: string;
  user_type: UserType;
  full_name: string;
  phone: string | null;
  blood_group: BloodGroup | null;
  address: string | null;
  city: string | null;
  age: number | null;
  last_donation: string | null;
  is_available: boolean;
  created_at: string;
}

export interface BloodRequest {
  id: string;
  requester_id: string;
  patient_name: string;
  blood_group: BloodGroup;
  units: number;
  location: string;
  contact_phone: string | null;
  is_emergency: boolean;
  status: "pending" | "fulfilled" | "cancelled";
  created_at: string;
}

export interface Camp {
  id: string;
  organizer_id: string;
  name: string;
  camp_date: string;
  time_slot: string;
  venue: string;
  city: string | null;
  capacity: number;
  description: string | null;
  created_at: string;
}

export interface InventoryRow {
  hospital_id: string;
  blood_group: BloodGroup;
  units: number;
}

export interface DonorResult {
  id: string;
  full_name: string;
  blood_group: BloodGroup;
  city: string | null;
  phone: string | null;
}

export interface BankResult {
  hospital_id: string;
  hospital_name: string;
  city: string | null;
  address: string | null;
  phone: string | null;
  blood_group: BloodGroup;
  units: number;
}

/** Date a donor becomes eligible again (90 days after last whole-blood donation). */
export const nextEligibleDate = (lastDonation: string | null): Date | null => {
  if (!lastDonation) return null;
  const d = new Date(lastDonation);
  d.setDate(d.getDate() + 90);
  return d;
};

export const formatDate = (value: string | Date | null | undefined) => {
  if (!value) return "—";
  const d = typeof value === "string" ? new Date(value) : value;
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
};

/** Today's date as YYYY-MM-DD in the user's local time zone. */
export const todayISO = () => {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
};
