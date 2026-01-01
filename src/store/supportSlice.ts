import { createSlice } from "@reduxjs/toolkit";
import type { PayloadAction } from "@reduxjs/toolkit";

interface SupportState {
  menuOpen: number | null;
  closingQueryId: number | null;
  chatQueryId: number | null;
  expandedQueryId: number | null;
}

const initialState: SupportState = {
  menuOpen: null,
  closingQueryId: null,
  chatQueryId: null,
  expandedQueryId: null,
};

export const supportSlice = createSlice({
  name: "support",
  initialState,
  reducers: {
    setMenuOpen: (state, action: PayloadAction<number | null>) => {
      state.menuOpen = action.payload;
    },
    setClosingQuery: (state, action: PayloadAction<number | null>) => {
      state.closingQueryId = action.payload;
    },
    setChatQuery: (state, action: PayloadAction<number | null>) => {
      state.chatQueryId = action.payload;
    },
    setExpandedQuery: (state, action: PayloadAction<number | null>) => {
      state.expandedQueryId = action.payload;
    },
    resetSupportState: (state) => {
      state.menuOpen = null;
      state.closingQueryId = null;
      state.chatQueryId = null;
      state.expandedQueryId = null;
    },
  },
});

export const {
  setMenuOpen,
  setClosingQuery,
  setChatQuery,
  setExpandedQuery,
  resetSupportState,
} = supportSlice.actions;

export default supportSlice.reducer;
