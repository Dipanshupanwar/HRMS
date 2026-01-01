// store/notificationsSlice.ts
import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import { supabase } from "../supabase/supabaseClient";

// ✅ Fetch notifications
export const fetchNotifications = createAsyncThunk("notifications/fetch", async () => {
  const { data, error } = await supabase
    .from("notifications")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) throw error;
  return data;
});

// ✅ Mark all as read
export const markAllRead = createAsyncThunk("notifications/markAllRead", async () => {
  const { error } = await supabase
    .from("notifications")
    .update({ status: "read" })
    .eq("status", "unread");

  if (error) throw error;
  return true;
});

// ✅ Mark single as read
export const markNotificationRead = createAsyncThunk(
  "notifications/markNotificationRead",
  async (id: number) => {
    const { error } = await supabase
      .from("notifications")
      .update({ status: "read" })
      .eq("id", id);

    if (error) throw error;
    return id;
  }
);

// ✅ Delete single notification
export const deleteNotification = createAsyncThunk(
  "notifications/deleteNotification",
  async (id: number) => {
    const { error } = await supabase.from("notifications").delete().eq("id", id);
    if (error) throw error;
    return id;
  }
);

// ✅ Delete multiple notifications
export const deleteNotifications = createAsyncThunk(
  "notifications/deleteNotifications",
  async (ids: number[]) => {
    const { error } = await supabase.from("notifications").delete().in("id", ids);
    if (error) throw error;
    return ids;
  }
);

const notificationsSlice = createSlice({
  name: "notifications",
  initialState: {
    items: [] as any[],
    loading: false,
    error: null as string | null,
  },
  reducers: {},
  extraReducers: (builder) => {
    builder
      // fetch
      .addCase(fetchNotifications.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchNotifications.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload;
      })
      .addCase(fetchNotifications.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message || "Failed to fetch notifications";
      })

      // mark all read
      .addCase(markAllRead.fulfilled, (state) => {
        state.items = state.items.map((n) => ({ ...n, status: "read" }));
      })

      // mark one read
      .addCase(markNotificationRead.fulfilled, (state, action) => {
        state.items = state.items.map((n) =>
          n.id === action.payload ? { ...n, status: "read" } : n
        );
      })

      // delete single
      .addCase(deleteNotification.fulfilled, (state, action) => {
        state.items = state.items.filter((n) => n.id !== action.payload);
      })

      // delete multiple
      .addCase(deleteNotifications.fulfilled, (state, action) => {
        state.items = state.items.filter((n) => !action.payload.includes(n.id));
      });
  },
});

export default notificationsSlice.reducer;
