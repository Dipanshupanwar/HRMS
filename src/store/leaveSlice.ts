import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import { supabase } from "../supabase/supabaseClient";



export const fetchUpcomingLeaves = createAsyncThunk(
  "leave/fetchUpcomingLeaves",
  async (_, { rejectWithValue }) => {
    try {
      const today = new Date().toISOString().split("T")[0];

      const { data, error } = await supabase
        .from("leave_days")
        .select(`
          id,
          date,
          is_half_day,
          leave_status,
          leave_applications (
            id,
            employee_id,
            leave_type,
            reason,
            users:employee_id (
              employee_id,
              first_name,
              last_name
            )
          )
        `)
        .gt("date", today)
        .eq("leave_status", "approved")
        .order("date", { ascending: true });

      if (error) throw error;

      console.log("✅ Upcoming leaves with users:", data);
      return data;
    } catch (err: any) {
      console.error("🔥 fetchUpcomingLeaves failed:", err);
      return rejectWithValue(err.message || "Failed to fetch upcoming leaves");
    }
  }
);


// ✅ Fetch leaves + leave days
export const fetchLeaves = createAsyncThunk(
  "leave/fetchLeaves",
  async (employee_id: number | string | undefined, { rejectWithValue }) => {
    try {
      console.log("📌 fetchLeaves called for employee:", employee_id);

      if (!employee_id) throw new Error("Employee ID is missing");

      const empIdNumber = typeof employee_id === "string" ? Number(employee_id) : employee_id;

      // ✅ Fetch leave_applications with related leave_days in one query
      const { data, error } = await supabase
        .from("leave_applications")
        .select(
          `
          *,
          leave_days (
            id,
            date,
            is_half_day,
            leave_status
          )
        `
        )
        .eq("employee_id", empIdNumber)
        .order("applied_at", { ascending: false });

      if (error) {
        console.error("❌ Supabase fetch error:", error);
        throw error;
      }

      console.log("✅ Leaves with days fetched:", data);
      return data;
    } catch (err: any) {
      console.error("🔥 fetchLeaves failed:", err);
      return rejectWithValue(err.message || "Failed to fetch leaves");
    }
  }
);

// ✅ Async thunk to add leave
export const addLeave = createAsyncThunk(
  "leave/addLeave",
  async (
    {
      employee_id,
      leave_type,
      reason,
      dates,
    }: {
      employee_id: number | string | undefined;
      leave_type: string;
      reason: string;
      dates: { date: string; is_half_day: boolean }[];
    },
    { rejectWithValue, dispatch }
  ) => {
    try {
      console.log("📌 addLeave called with:", { employee_id, leave_type, reason, dates });

      if (!employee_id) throw new Error("Employee ID is missing");
      const empIdNumber = typeof employee_id === "string" ? Number(employee_id) : employee_id;

      // Insert into leave_applications
      const { data: leaveApp, error: leaveError } = await supabase
        .from("leave_applications")
        .insert([
          {
            employee_id: empIdNumber,
            leave_type,
            reason,
            status: "awaiting",
            applied_at: new Date().toISOString(),
          },
        ])
        .select()
        .single();

      if (leaveError) throw leaveError;

      console.log("✅ leave_applications inserted:", leaveApp);

      // Insert into leave_days
      const leaveDays = dates.map((d) => ({
        leave_id: leaveApp.id,
        date: d.date,
        is_half_day: d.is_half_day,
        leave_status: "awaiting",
      }));

      const { error: daysError } = await supabase.from("leave_days").insert(leaveDays);
      if (daysError) throw daysError;

      console.log("✅ leave_days inserted:", leaveDays);

      // Refresh history
      dispatch(fetchLeaves(empIdNumber));

      return { leaveApp, leaveDays };
    } catch (err: any) {
      console.error("🔥 addLeave failed:", err);
      return rejectWithValue(err.message || "Failed to apply leave");
    }
  }
);

const leaveSlice = createSlice({
  name: "leave",
initialState: {
  leaves: [] as any[],           // employee ki puri history
  upcomingLeaves: [] as any[],   // sirf future approved leaves
  loading: false,
  error: null as string | null,
},
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchLeaves.pending, (state) => {
        state.loading = true;
        state.error = null;
        console.log("⏳ fetchLeaves.pending...");
      })
      .addCase(fetchLeaves.fulfilled, (state, action) => {
        state.loading = false;
        state.leaves = action.payload || [];
        console.log("✅ fetchLeaves.fulfilled - leaves stored:", action.payload);
      })
      .addCase(fetchLeaves.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
        console.error("❌ fetchLeaves.rejected:", action.payload);
      })
      .addCase(addLeave.pending, (state) => {
        state.loading = true;
        state.error = null;
        console.log("⏳ addLeave.pending...");
      })
      .addCase(addLeave.fulfilled, (state) => {
        state.loading = false;
        console.log("✅ addLeave.fulfilled - leave added & refreshed");
      })
      .addCase(addLeave.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
        console.error("❌ addLeave.rejected:", action.payload);
      })
       // ✅ ADD THIS FOR UPCOMING LEAVES
    .addCase(fetchUpcomingLeaves.pending, (state) => {
      state.loading = true;
      state.error = null;
      console.log("⏳ fetchUpcomingLeaves.pending...");
    })
    .addCase(fetchUpcomingLeaves.fulfilled, (state, action) => {
      state.loading = false;
      state.upcomingLeaves = action.payload || [];
      console.log("✅ fetchUpcomingLeaves.fulfilled - upcoming leaves stored:", action.payload);
    })
    .addCase(fetchUpcomingLeaves.rejected, (state, action) => {
      state.loading = false;
      state.error = action.payload as string;
      console.error("❌ fetchUpcomingLeaves.rejected:", action.payload);
    })
  },
});

export default leaveSlice.reducer;
