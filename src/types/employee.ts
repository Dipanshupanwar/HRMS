export type Department =
  | "Engineering"
  | "Human Resources"
  | "Finance"
  | "Sales"
  | "Marketing"
  | "Operations";

export interface Employee {
  id: number; // bigint from Supabase (auto-generated)
  employee_id: string|number; // custom ID (e.g., EMP-1001)
  first_name: string;
  last_name: string;
  email: string;
 // required if DB column NOT NULL
  phone: string;
  address: string;
  joining_date: string; // ISO date string
  department: Department | string;
  position: string;
  created_at?: string;
  password?: string;
  role?: string;
  profile_image_path : string
  city?: string;
  state?: string;
  pincode?: string; // Optional
  country?: string;
   countrie?: string;
  status?: "active" | "inactive" | "on_leave"; // Optional
  country_code?: string; // Optional
  isoCode?: string;
  state_code?: string;
  city_code?: string;
  leave_allowed?: number;
}

// 👇 For creating new employees (no id, no created_at)
export type NewEmployee = Omit<Employee, "id" | "created_at">
