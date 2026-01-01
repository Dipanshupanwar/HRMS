// store/supportDataSlice.ts
import { createSlice, createAsyncThunk, type PayloadAction } from "@reduxjs/toolkit";
import { supabase } from "../supabase/supabaseClient";

export interface Support {
  id: number;
  created_at: string;
  subject: string;
  description: string;
  employee_id: number;
  status?: string;
  category?: string;
}

interface SupportState {
  items: Support[];
  loading: boolean;
  error: string | null;
}

const initialState: SupportState = {
  items: [],
  loading: false,
  error: null,
};

// ✅ Fetch all supports
export const fetchSupports = createAsyncThunk(
  "supports/fetchAll",
  async (_, { rejectWithValue }) => {
    const { data, error } = await supabase
      .from("support")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) return rejectWithValue(error.message);
    return data as Support[];
  }
);

// ✅ Mark query closed
export const markSupportClosed = createAsyncThunk(
  "supports/markClosed",
  async (id: number, { rejectWithValue }) => {
    const { error } = await supabase
      .from("support")
      .update({ status: "closed" })
      .eq("id", id);
    if (error) return rejectWithValue(error.message);
    return id;
  }
);

const supportDataSlice = createSlice({
  name: "supports",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      // fetch
      .addCase(fetchSupports.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchSupports.fulfilled, (state, action: PayloadAction<Support[]>) => {
        state.loading = false;
        state.items = action.payload;
      })
      .addCase(fetchSupports.rejected, (state, action) => {
        state.loading = false;
        state.error = (action.payload as string) || action.error.message || null;
      })
      // mark closed
      .addCase(markSupportClosed.fulfilled, (state, action) => {
        state.items = state.items.map((s) =>
          s.id === action.payload ? { ...s, status: "closed" } : s
        );
      })
      .addCase(markSupportClosed.rejected, (state, action) => {
        state.error = (action.payload as string) || action.error.message || null;
      });
  },
});

export default supportDataSlice.reducer;
