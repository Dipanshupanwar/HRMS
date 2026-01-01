import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import type { PayloadAction } from "@reduxjs/toolkit";
import { supabase } from "../supabase/supabaseClient";

export interface EmployeeProfile {
  id: number;
  first_name: string;
  last_name: string;
  email: string;
  phone?: string;
  state?: string;
  city?: string;
  pincode?: string;
  address?: string;
  department?: string;
  role?: string;
  joining_date?: string;
  profile_image_path?: string;
  employee_id?: string;
}

interface ProfileState {
  profile: EmployeeProfile | null;
  loading: boolean;
  saving: boolean;
}

const initialState: ProfileState = {
  profile: null,
  loading: false,
  saving: false,
};

// Fetch profile
export const fetchProfile = createAsyncThunk(
  "profile/fetchProfile",
  async (userId: number | string, { rejectWithValue }) => {
    const { data, error } = await supabase.from("users").select("*").eq("id", userId).single();
    if (error) return rejectWithValue(error.message);
    return data as EmployeeProfile;
  }
);

// Update profile
export const updateProfile = createAsyncThunk(
  "profile/updateProfile",
  async (profile: EmployeeProfile, { rejectWithValue }) => {
    const { data, error } = await supabase.from("users").update(profile).eq("id", profile.id).select().single();
    if (error) return rejectWithValue(error.message);
    return data as EmployeeProfile;
  }
);

const profileSlice = createSlice({
  name: "profile",
  initialState,
  reducers: {
    updateLocalProfile(state, action: PayloadAction<Partial<EmployeeProfile>>) {
      if (state.profile) state.profile = { ...state.profile, ...action.payload };
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchProfile.pending, (state) => { state.loading = true; })
      .addCase(fetchProfile.fulfilled, (state, action) => { state.loading = false; state.profile = action.payload; })
      .addCase(fetchProfile.rejected, (state) => { state.loading = false; state.profile = null; })
      .addCase(updateProfile.pending, (state) => { state.saving = true; })
      .addCase(updateProfile.fulfilled, (state, action) => { state.saving = false; state.profile = action.payload; })
      .addCase(updateProfile.rejected, (state) => { state.saving = false; });
  },
});

export const { updateLocalProfile } = profileSlice.actions;
export default profileSlice.reducer;
