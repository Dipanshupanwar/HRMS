export interface User {
  id?: string;
  first_name: string;
  email: string;
  password: string;
  role: "admin" | "employee";
}

export interface Employee {
 id: number; // UUID from Supabase
 employee_id: string | undefined |number; // your custom ID (e.g., EMP-1001)
 first_name: string;
 last_name: string;
 email: string;
 state: string;
 city: string;
 pincode : number;
 profile_image_path :string;

 phone: string;
 address: string;
 joining_date: string; // ISO date string
 department: string;
 position: string;
 created_at?: string;
 password?: string;
  role: "admin" | "employee";
}

export type EmployeeInsert = Omit<Employee, 'id'>;
export type UserInsert = Omit<User, 'id'>;

export interface AttendanceRecord {
  id?: number;
  employee_id: number;
  date: string;
  clock_in?: string | null;
  clock_out?: string | null;
  status: string;
  day_started: boolean;
  day_start_at?: string | null;
  total_work_seconds: number;
  total_break_seconds: number;
  breaks_count: number;
  last_break_start?: string | null;
  on_break: boolean;
  display_time_text?: string;
  daily_plans?: string;
  daily_updates?: string;
  break_logs?: { start: string; end: string | null }[];
}