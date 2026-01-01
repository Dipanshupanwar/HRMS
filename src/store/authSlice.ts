import { createSlice} from "@reduxjs/toolkit";
import type { PayloadAction } from "@reduxjs/toolkit";
import type { Employee } from "../types/employee";

interface AuthState {
  user: Employee | null;
  type?: "admin" | "employee" | null;
}
const initialState: AuthState = {
  user: null,
  type: null,
};

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    setUser(state, action: PayloadAction<{ user: Employee; type: "admin" | "employee" }>) {
      state.user = action.payload.user;
      state.type = action.payload.type;
    },
    logout(state) {
      state.user = null;
      state.type = null;
    },
  },
});

export const { setUser, logout } = authSlice.actions;
export default authSlice.reducer;
