import { createContext, useContext, useEffect, useReducer } from "react";
import { supabase, getSession, fetchProfile } from "@/lib/supabase";

const AuthContext = createContext(null);

const initialState = {
  user: null,
  profile: null,
  session: null,
  loading: true,
};

function reducer(state, action) {
  switch (action.type) {
    case "SET_SESSION":
      return { ...state, session: action.session, user: action.user, loading: false };
    case "SET_PROFILE":
      return { ...state, profile: action.profile };
    case "CLEAR":
      return { ...initialState, loading: false };
    default:
      return state;
  }
}

export function AuthProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, initialState);

  useEffect(() => {
    // Initial session check
    getSession().then(async (session) => {
      if (session) {
        dispatch({ type: "SET_SESSION", session, user: session.user });
        const profile = await fetchProfile(session.user.id).catch(() => null);
        dispatch({ type: "SET_PROFILE", profile });
      } else {
        dispatch({ type: "CLEAR" });
      }
    });

    // Listen to auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (session) {
        dispatch({ type: "SET_SESSION", session, user: session.user });
        const profile = await fetchProfile(session.user.id).catch(() => null);
        dispatch({ type: "SET_PROFILE", profile });
      } else {
        dispatch({ type: "CLEAR" });
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  return <AuthContext.Provider value={state}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
