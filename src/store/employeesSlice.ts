import { createAsyncThunk, createSlice, type PayloadAction } from "@reduxjs/toolkit";
import { supabase } from "../supabase/supabaseClient";
import type { Employee, NewEmployee } from "../types/employee";

export interface EmployeesState {
  items: Employee[];        // Active employees
  deletedItems: Employee[]; // Soft-deleted employees
  loading: boolean;
  error?: string | null;
}

const initialState: EmployeesState = {
  items: [],
  deletedItems: [],
  loading: false,
  error: null,
};

// =============================
// 🔹 FETCH ACTIVE EMPLOYEES
// =============================
export const fetchEmployees = createAsyncThunk(
  "employees/fetchAll",
  async (_, { rejectWithValue }) => {
    const { data, error } = await supabase
      .from("users")
      .select("*")
      .eq("role", "employee")
      .eq("is_active", true)
      .order("created_at", { ascending: false });

    if (error) return rejectWithValue(error.message);
    return data as Employee[];
  }
);

// =============================
// 🔹 FETCH DELETED EMPLOYEES
// =============================
export const fetchDeletedEmployees = createAsyncThunk(
  "employees/fetchDeleted",
   async (_, { rejectWithValue }) => {
    const { data, error } = await supabase
      .from("users")
      .select("*") // ✅ all fields
      .eq("role", "employee") // only employee role
      .order("created_at", { ascending: false }); // sort latest first

    if (error) return rejectWithValue(error.message);
    return data as Employee[];
   }
);

// =============================
// 🔹 FETCH EMPLOYEE BY ID
// =============================
export const fetchEmployeeById = createAsyncThunk(
  "employees/fetchById",
  async (id: number, { rejectWithValue }) => {
    const { data, error } = await supabase
      .from("users")
      .select("*")
      .eq("id", id)
      .eq("role", "employee")
      .single();

    if (error) return rejectWithValue(error.message);
    return data as Employee;
  }
);

// =============================
// 🔹 ADD EMPLOYEE
// =============================
export const addEmployee = createAsyncThunk(
  "employees/add",
  async (payload: NewEmployee, { rejectWithValue }) => {
    // 1. Fetch Default Monthly Leave Setting
    const { data: settingsData } = await supabase
      .from("settings")
      .select("paid_leave_per_month")
      .single();

    const monthlyLimit = settingsData?.paid_leave_per_month || 1.0;

    // 2. Add Monthly Leave to Payload
    const finalPayload = {
      ...payload,
      monthly_leave_allowed: monthlyLimit,
    };

    const { data, error } = await supabase
      .from("users")
      .insert(finalPayload)
      .select("*")
      .single();

    if (error) return rejectWithValue(error.message);
    return data as Employee;
  }
);

// =============================
// 🔹 UPDATE EMPLOYEE
// =============================
export const updateEmployee = createAsyncThunk(
  "employees/update",
  async (
    { id, changes }: { id: number; changes: Partial<NewEmployee> },
    { rejectWithValue }
  ) => {
    const { data, error } = await supabase
      .from("users")
      .update(changes)
      .eq("id", id)
      .select("*")
      .single();

    if (error) return rejectWithValue(error.message);
    return data as Employee;
  }
);

// =============================
// 🔹 SOFT DELETE EMPLOYEE
// =============================
export const deleteEmployee = createAsyncThunk(
  "employees/delete",
  async (id: number, { rejectWithValue }) => {
    const { data, error } = await supabase
      .from("users")
      .update({ is_active: false })
      .eq("id", id)
      .select("*")
      .single();

    if (error) return rejectWithValue(error.message);
    return data as Employee; // 👈 return full employee for deletedItems array
  }
);

// =============================
// 🔹 RESTORE EMPLOYEE
// =============================
export const restoreEmployee = createAsyncThunk(
  "employees/restore",
  async (id: number, { rejectWithValue }) => {
    const { data, error } = await supabase
      .from("users")
      .update({ is_active: true })
      .eq("id", id)
      .select("*")
      .single();

    if (error) return rejectWithValue(error.message);
    return data as Employee;
  }
);

// =============================
// 🔹 PERMANENT DELETE EMPLOYEE
// =============================
export const permanentDeleteEmployee = createAsyncThunk(
  "employees/permanentDelete",
  async (id: number, { rejectWithValue }) => {
    const { error } = await supabase.from("users").delete().eq("id", id);
    if (error) return rejectWithValue(error.message);
    return id;
  }
);

// =============================
// 🔹 SLICE
// =============================
const employeesSlice = createSlice({
  name: "employees",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
  builder
    // ===== ACTIVE EMPLOYEES =====
    .addCase(fetchEmployees.pending, (state) => {
      state.loading = true;
      state.error = null;
    })
    .addCase(fetchEmployees.fulfilled, (state, action: PayloadAction<Employee[]>) => {
      state.items = action.payload;
      state.loading = false;
    })
    .addCase(fetchEmployees.rejected, (state, action) => {
      state.loading = false;
      state.error = (action.payload as string) || action.error.message || null;
    })

    // ===== DELETED EMPLOYEES =====
    .addCase(fetchDeletedEmployees.pending, (state) => {
      state.loading = true;
      state.error = null;
    })
    .addCase(fetchDeletedEmployees.fulfilled, (state, action: PayloadAction<Employee[]>) => {
      state.deletedItems = action.payload;
      state.loading = false;
    })
    .addCase(fetchDeletedEmployees.rejected, (state, action) => {
      state.loading = false;
      state.error = (action.payload as string) || action.error.message || null;
    })

    // ===== ADD =====
    .addCase(addEmployee.fulfilled, (state, action) => {
      state.items.unshift(action.payload);
    })

    // ===== UPDATE =====
    .addCase(updateEmployee.fulfilled, (state, action) => {
      const idx = state.items.findIndex((e) => e.id === action.payload.id);
      if (idx !== -1) state.items[idx] = action.payload;
    })

    // ===== SOFT DELETE =====
    .addCase(deleteEmployee.fulfilled, (state, action) => {
      state.items = state.items.filter((e) => e.id !== action.payload.id);
      state.deletedItems.unshift(action.payload);
      state.loading = false;
    })

    // ===== RESTORE =====
    .addCase(restoreEmployee.fulfilled, (state, action) => {
      state.deletedItems = state.deletedItems.filter((e) => e.id !== action.payload.id);
      state.items.unshift(action.payload);
    })

    // ===== PERMANENT DELETE =====
    .addCase(permanentDeleteEmployee.fulfilled, (state, action) => {
      state.deletedItems = state.deletedItems.filter((e) => e.id !== action.payload);
    });
}
});

export default employeesSlice.reducer;
