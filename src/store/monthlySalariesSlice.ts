import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import type { PayloadAction } from "@reduxjs/toolkit";
import { supabase } from "../supabase/supabaseClient";

export interface MonthlySalary {
  id?: number | string; // optional, Supabase will auto-generate
  employee_id: any;
  month: number;
  year: number;
  base_salary: number;
  working_days: number;
  holidays: number;
  leaves_allowed: number;
  leaves_taken: number;
  absents: number;
  salary_deduction: number;
  final_salary: number;
}

interface SalaryState {
  items: MonthlySalary[];
  loading: boolean;
  error: string | null;
}

const initialState: SalaryState = {
  items: [],
  loading: false,
  error: null,
};

// Fetch monthly salaries for a given month/year
export const fetchMonthlySalaries = createAsyncThunk(
  "monthlySalaries/fetch",
  async ({ month, year }: { month: number; year: number }) => {
    const { data, error } = await supabase
      .from("monthly_salaries")
      .select("*")
      .eq("month", month)
      .eq("year", year);
    if (error) throw error;
    return data as MonthlySalary[];
  }
);

// Add or update monthly salaries
export const addOrUpdateMonthlySalaries = createAsyncThunk(
  "monthlySalaries/addOrUpdate",
  async (salaries: MonthlySalary[]) => {
    const { error } = await supabase
      .from("monthly_salaries")
      .upsert(salaries, { onConflict: "employee_id, month, year" });

    if (error) throw error;
    return salaries;
  }
);

const salarySlice = createSlice({
  name: "monthlySalaries",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchMonthlySalaries.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchMonthlySalaries.fulfilled, (state, action: PayloadAction<MonthlySalary[]>) => {
        state.loading = false;
        state.items = action.payload;
      })
      .addCase(fetchMonthlySalaries.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message || "Failed to fetch salaries";
      })
      .addCase(addOrUpdateMonthlySalaries.pending, (state) => {
        state.loading = true;
      })
      .addCase(addOrUpdateMonthlySalaries.fulfilled, (state, action: PayloadAction<MonthlySalary[]>) => {
        state.loading = false;
        state.items = action.payload;
      })
      .addCase(addOrUpdateMonthlySalaries.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message || "Failed to update salaries";
      });
  },
});

export default salarySlice.reducer;
