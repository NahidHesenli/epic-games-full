import { combineReducers, configureStore } from "@reduxjs/toolkit";
import { backendApi } from "../services/backendApi";
import { storefrontChanges, storefrontTags } from "../services/storefrontChanges";
import authReducer, { signIn, signOut } from "../features/auth/authSlice";
import { loginBackend, logoutBackend, restoreBackendSession, setSessionClearedHandler } from "../services/backendSession";

const combinedReducer = combineReducers({
  [backendApi.reducerPath]: backendApi.reducer,

  auth: authReducer
});

export type RootState = ReturnType<typeof combinedReducer>;

export const store = configureStore({
  reducer: combinedReducer,

  middleware: (getDefaultMiddleware) => getDefaultMiddleware().concat(backendApi.middleware)
});

export type AppDispatch = typeof store.dispatch;

storefrontChanges?.addEventListener("message", () => {
  store.dispatch(backendApi.util.invalidateTags([...storefrontTags, "Admin"]));
});

setSessionClearedHandler(() => {
  store.dispatch(signOut());

  store.dispatch(backendApi.util.resetApiState());
});

export function startBackendSession(email: string, password: string, rememberMe: boolean) {
  return async (dispatch: AppDispatch) => {
    const user = await loginBackend(email, password, rememberMe);

    dispatch(backendApi.util.resetApiState());

    dispatch(
      signIn({
        user,
        rememberMe
      })
    );

    return user;
  };
}

export function restoreSession() {
  return async (dispatch: AppDispatch) => {
    const user = await restoreBackendSession();
    if (user) {
      dispatch(backendApi.util.resetApiState());
      dispatch(
        signIn({
          user,
          rememberMe: localStorage.getItem("epic-games-remember-session") === "true"
        })
      );
    } else {
      dispatch(signOut());
    }
  };
}

export function endBackendSession() {
  return async () => {
    await logoutBackend();
  };
}
