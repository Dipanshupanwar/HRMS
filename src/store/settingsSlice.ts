// store/settingsSlice.ts
import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import { supabase } from "../supabase/supabaseClient";

export interface settings {
  id: number;
  payout_date: number;
  paid_leave_per_month: number;
  paid_leave_effective_from: string; // yyyy-mm-dd format
  common_leaves_allowed?: number;
  leave_reset_date?: string;
  min_full_day_hours?: string; // HH:MM
  min_half_day_hours?: string; // HH:MM
}


interface SettingsState {
  data: settings | null;
  loading: boolean;
  error: string | null;
}

const initialState: SettingsState = {
  data: null,
  loading: false,
  error: null,
};

// ✅ Fetch settings
export const fetchSettings = createAsyncThunk("settings/fetch", async () => {
  const { data, error } = await supabase.from("settings").select("*").single();
  if (error) throw error;
  return data as settings;
});

// ✅ Update settings
export const updateSettings = createAsyncThunk(
  "settings/update",
  async (updates: Partial<settings>) => {
    const { data, error } = await supabase
      .from("settings")
      .update({ ...updates, updated_at: new Date() })
      .eq("id", 1) // single row settings (id=1)
      .select()
      .single();

    if (error) throw error;
    return data as settings;
  }
);

const settingsSlice = createSlice({
  name: "settings",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchSettings.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchSettings.fulfilled, (state, action) => {
        state.loading = false;
        state.data = action.payload;
      })
      .addCase(fetchSettings.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message || "Failed to load settings";
      })
      .addCase(updateSettings.fulfilled, (state, action) => {
        state.data = action.payload;
      });
  },
});

export default settingsSlice.reducer;
