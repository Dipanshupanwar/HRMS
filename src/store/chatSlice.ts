// store/chatSlice.ts
import { createSlice, createAsyncThunk} from "@reduxjs/toolkit";
import type { PayloadAction } from "@reduxjs/toolkit";
import { supabase } from "../supabase/supabaseClient";

export interface Message {
  id: number;
  query_id: number;
  sender: number;
  message: string;
  created_at: string;
  time: string;
}

interface ChatState {
  messages: Record<number, Message[]>;
  loading: boolean;
}

const initialState: ChatState = {
  messages: {},
  loading: false,
};

// ✅ Async thunk for fetching messages
export const fetchChatMessages = createAsyncThunk(
  "chat/fetchMessages",
  async (query_id: number) => {
    const { data, error } = await supabase
      .from("messages")
      .select("*")
      .eq("query_id", query_id)
      .order("created_at", { ascending: true });

    if (error) throw new Error(error.message);

    return {
      query_id,
      messages: data.map((msg) => ({
        ...msg,
        time: new Date(msg.created_at).toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
      })),
    };
  }
);

const chatSlice = createSlice({
  name: "chat",
  initialState,
  reducers: {
    // ✅ Set complete messages for a query
    setMessages: (
      state,
      action: PayloadAction<{ query_id: number; messages: Message[] }>
    ) => {
      state.messages[action.payload.query_id] = action.payload.messages;
    },

    // ✅ Add a single message
    addMessage: (
      state,
      action: PayloadAction<{ query_id: number; message: Message }>
    ) => {
      if (!state.messages[action.payload.query_id]) {
        state.messages[action.payload.query_id] = [];
      }
      state.messages[action.payload.query_id].push(action.payload.message);
    },

    // ✅ Clear all messages for a query
    clearMessages: (state, action: PayloadAction<number>) => {
      state.messages[action.payload] = [];
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchChatMessages.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchChatMessages.fulfilled, (state, action) => {
        state.loading = false;
        state.messages[action.payload.query_id] = action.payload.messages;
      })
      .addCase(fetchChatMessages.rejected, (state) => {
        state.loading = false;
      });
  },
});

export const { setMessages, addMessage, clearMessages } = chatSlice.actions;
export default chatSlice.reducer;
