import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import { supabase } from "../supabase/supabaseClient";

interface AttendanceState {
  records: Record<string, { status: string; total_work_seconds: number; checks_in?: string; checks_out?: string; on_break?: boolean }>;
  holidays: string[];
  loading: boolean;
  error: string | null;
}

const initialState: AttendanceState = {
  records: {},
  holidays: [],
  loading: false,
  error: null,
};

// Helper to format YYYY-MM-DD
function formatDate(year: number, month: number, day: number): string {
  const mm = String(month + 1).padStart(2, "0"); // ✅ still store as 1-based date string
  const dd = String(day).padStart(2, "0");
  return `${year}-${mm}-${dd}`;
}

// Helper to build the Redux key consistently
function buildKey(empId: number, year: number, month: number, day: number) {
  return `${empId}-${year}-${month}-${day}`; // ✅ keep 0-based month here
}

export const fetchAttendanceData = createAsyncThunk(
  "attendance/fetchAttendanceData",
  async (
    {
      month,
      year,
      totalDays,
      employeeId, // ✅ optional
    }: { month: number; year: number; totalDays: number; employeeId?: number|null },
    { rejectWithValue }
  ) => {
    try {
      const start = formatDate(year, month, 1);
      const end = formatDate(year, month, totalDays);

      // 1️⃣ Attendance
      let attQuery = supabase
        .from("attendance")
        .select("employee_id, date, status, total_work_seconds, clock_in, clock_out, on_break")
        .gte("date", start)
        .lte("date", end);

      if (employeeId) attQuery = attQuery.eq("employee_id", employeeId);

      const { data: attData, error: attError } = await attQuery;
      if (attError) throw attError;

      const records: Record<string, { status: string; total_work_seconds: number; checks_in?: string; checks_out?: string; on_break?: boolean }> = {};
      attData?.forEach((row) => {
        const d = new Date(row.date);
        const key = buildKey(row.employee_id, d.getFullYear(), d.getMonth(), d.getDate());
        records[key] = {
            status: row.status,
            total_work_seconds: row.total_work_seconds || 0,
            checks_in: row.clock_in,
            checks_out: row.clock_out,
            on_break: row.on_break 
        };
      });

      // 2️⃣ Holidays
      const { data: holidayData, error: holidayError } = await supabase
        .from("holidays")
        .select("date, type")
        .gte("date", start)
        .lte("date", end);
      if (holidayError) throw holidayError;

      const holidays =
        holidayData?.filter((h) => ["public", "weekend", "optional"].includes(h.type))
          .map((h) => {
            const d = new Date(h.date);
            return formatDate(d.getFullYear(), d.getMonth(), d.getDate());
          }) || [];

      // 3️⃣ Leave Applications (approved + partiallyApproved) -> REMOVED LOGIC
      // 4️⃣ Leave Days (approved + restricted) -> REMOVED LOGIC

       console.log("this are the records" ,records, holidays);
      return { records, holidays };
    } catch (err: any) {
      return rejectWithValue(err.message || "Failed to fetch attendance data");
    }
  }
);


export const updateAttendance = createAsyncThunk(
  "attendance/updateAttendance",
  async (
    { empId, year, month, day, status }: { empId: number; year: number; month: number; day: number; status: string },
    { rejectWithValue }
  ) => {
    try {
      const dateStr = formatDate(year, month, day);
      const { error } = await supabase
        .from("attendance")
        .upsert(
          { employee_id: empId, date: dateStr, status },
          { onConflict: ["employee_id", "date"] } as any 
        );
      if (error) throw error;

      const key = buildKey(empId, year, month, day);
      return { key, status };
    } catch (err: any) {
      return rejectWithValue(err.message || "Failed to update attendance");
    }
  }
);

const attendanceSlice = createSlice({
  name: "attendance",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchAttendanceData.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchAttendanceData.fulfilled, (state, action) => {
        state.loading = false;
        state.records = action.payload.records;
        state.holidays = action.payload.holidays;
      })
      .addCase(fetchAttendanceData.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })
      .addCase(updateAttendance.fulfilled, (state, action) => {
         // Update nicely if record exists, else create new simple one
         const existing = state.records[action.payload.key];
         state.records[action.payload.key] = {
             status: action.payload.status,
             total_work_seconds: existing ? existing.total_work_seconds : 0,
             checks_in: existing ? existing.checks_in : undefined,
             checks_out: existing ? existing.checks_out : undefined,
             on_break: existing ? existing.on_break : undefined
         };
      })
      .addCase(updateAttendance.rejected, (state, action) => {
        state.error = action.payload as string;
      });
  },
});

export default attendanceSlice.reducer;
