import { createSlice } from "@reduxjs/toolkit";
import type { PayloadAction } from "@reduxjs/toolkit";
import type { User, AuthState } from "../../types/auth";

const initialState: AuthState = {
  user: null,
  isAuthenticated: false,
  rememberMe: false,
  isInitialized: false
};

const authSlice = createSlice({
  name: "auth",

  initialState,

  reducers: {
    signIn: (
      state,
      action: PayloadAction<{
        user: User;
        rememberMe: boolean;
      }>
    ) => {
      state.user = action.payload.user;

      state.isAuthenticated = true;

      state.rememberMe = action.payload.rememberMe;
      state.isInitialized = true;
    },

    signOut: (state) => {
      state.user = null;

      state.isAuthenticated = false;

      state.rememberMe = false;
      state.isInitialized = true;
    },

    initializeWithoutSession: (state) => {
      state.isInitialized = true;
    },

    updateProfile: (
      state,
      action: PayloadAction<{
        displayName: string;
      }>
    ) => {
      if (state.user) {
        state.user.displayName = action.payload.displayName;
      }
    }
  }
});

export const { signIn, signOut, initializeWithoutSession, updateProfile } = authSlice.actions;

export default authSlice.reducer;
