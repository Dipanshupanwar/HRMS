// store/salariesSlice.ts
import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import { supabase } from "../supabase/supabaseClient";

// Salary type
export interface Salary {
  id: number;
  employee_id: number;
  basic_salary: number;
provident_fund: number;
  effective_date: string;
  professional_tax?: number;
  other_deduction?: number;
  hra?: number;
  other_allowance?: number;
  position?: string;
}

interface SalaryState {
  items: Salary[];
  employeeSalaries: { [employeeId: number]: Salary[] };
  loading: boolean;
  error: string | null;
}

const initialState: SalaryState = {
  items: [],
  employeeSalaries: {},
  loading: false,
  error: null,
};

// ---------------------- Thunks ----------------------

// Fetch all salaries
export const fetchSalaries = createAsyncThunk("salaries/fetch", async () => {
  const { data, error } = await supabase.from("employee_salaries").select("*");
  if (error) throw error;
  return data as Salary[];
});

// Fetch salaries by employee
export const fetchSalariesByEmployee = createAsyncThunk(
  "salaries/fetchByEmployee",
  async (employeeId: number) => {
    const { data, error } = await supabase
      .from("employee_salaries")
      .select("*")
      .eq("employee_id", employeeId)
      .order("effective_date", { ascending: false });

    if (error) throw error;
    return { employeeId, salaries: data as Salary[] };
  }
);

// Add or update salary (upsert)
// Add or update salary (upsert)
export const addSalary = createAsyncThunk(
  "salaries/add",
  async (payload: Omit<Salary, "id">) => {
    let positionToSave = payload.position;

    // 1. If position is missing (First Time), fetch from users table
    if (!positionToSave) {
      const { data: userData, error: userError } = await supabase
        .from("users")
        .select("position")
        .eq("id", payload.employee_id)
        .single();
      
      if (!userError && userData) {
        positionToSave = userData.position;
      }
    }

    const { data, error } = await supabase
      .from("employee_salaries")
      .upsert(
        {
          ...payload,
          position: positionToSave,
          professional_tax: payload.professional_tax ?? 0,
          other_deduction: payload.other_deduction ?? 0,
        },
        { onConflict: "employee_id, effective_date" } // ye important hai
      )
      .select()
      .single();

    if (error) throw error;

    // 3. Side Effect: Update User's Position if Increment & Updated & Effective
    if (payload.position) { // Only if explicitly provided (Increment)
       const today = new Date().toISOString().split('T')[0];
       // If effective date is today or past
       if (payload.effective_date <= today) {
          await supabase
            .from("users")
            .update({ position: payload.position })
            .eq("id", payload.employee_id);
       }
    }

    return data as Salary;
  }
);


// Update salary by ID
export const updateSalary = createAsyncThunk(
  "salaries/update",
  async (payload: Salary) => {
    const { data, error } = await supabase
      .from("employee_salaries")
      .update({
        basic_salary: payload.basic_salary,
      provident_fund: payload.provident_fund,
        effective_date: payload.effective_date,
        professional_tax: payload.professional_tax?? 0,
        other_deduction: payload.other_deduction ?? 0,
        hra: payload.hra ?? 0,
        other_allowance : payload.other_allowance ?? 0,
      })
      .eq("id", payload.id)
      .select()
      .single();

    if (error) throw error;
    return data as Salary;
  }
);

// Delete salary
export const deleteSalary = createAsyncThunk(
  "salaries/delete",
  async (id: number) => {
    const { error } = await supabase.from("employee_salaries").delete().eq("id", id);
    if (error) throw error;
    return id;
  }
);

// ---------------------- Slice ----------------------

const salariesSlice = createSlice({
  name: "salaries",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    // Helper to update items & employeeSalaries
    const upsertSalary = (state: SalaryState, salary: Salary) => {
      // Global list
      const idx = state.items.findIndex((s) => s.id === salary.id);
      if (idx >= 0) state.items[idx] = salary;
      else state.items.push(salary);

      // Per-employee list
      if (!state.employeeSalaries[salary.employee_id]) {
        state.employeeSalaries[salary.employee_id] = [];
      }
      const empArr = state.employeeSalaries[salary.employee_id];
      const empIdx = empArr.findIndex((s) => s.id === salary.id);
      if (empIdx >= 0) empArr[empIdx] = salary;
      else empArr.push(salary);
    };

    builder
      // ---------------- Fetch all ----------------
      .addCase(fetchSalaries.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchSalaries.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload;
      })
      .addCase(fetchSalaries.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message || "Failed to fetch salaries";
      })

      // ---------------- Fetch by employee ----------------
      .addCase(fetchSalariesByEmployee.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchSalariesByEmployee.fulfilled, (state, action) => {
        state.loading = false;
        state.employeeSalaries[action.payload.employeeId] =
          action.payload.salaries;
      })
      .addCase(fetchSalariesByEmployee.rejected, (state, action) => {
        state.loading = false;
        state.error =
          action.error.message || "Failed to fetch employee salaries";
      })

      // ---------------- Add (upsert) ----------------
      .addCase(addSalary.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(addSalary.fulfilled, (state, action) => {
        state.loading = false;
        upsertSalary(state, action.payload);
      })
      .addCase(addSalary.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message || "Failed to add salary";
      })

      // ---------------- Update ----------------
      .addCase(updateSalary.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(updateSalary.fulfilled, (state, action) => {
        state.loading = false;
        upsertSalary(state, action.payload);
      })
      .addCase(updateSalary.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message || "Failed to update salary";
      })

      // ---------------- Delete ----------------
      .addCase(deleteSalary.fulfilled, (state, action) => {
        const id = action.payload;
        state.items = state.items.filter((s) => s.id !== id);
        for (const empId in state.employeeSalaries) {
          state.employeeSalaries[empId] = state.employeeSalaries[empId].filter(
            (s) => s.id !== id
          );
        }
      });
  },
});

export default salariesSlice.reducer;
