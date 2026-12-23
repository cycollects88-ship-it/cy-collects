import React, {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  useCallback,
} from "react";
import { supabase } from "../utils/supabase-client";
import { User, Session, AuthError } from "@supabase/supabase-js";
import { attachGuestOrdersByPhone } from "../ops/guestAttach";
import { getPasswordResetRedirectUrl } from "../components/auth/passwordResetRedirect";

/**
 * User metadata type for signup
 */
export interface UserMetadata {
  full_name?: string;
  avatar_url?: string;
  [key: string]: string | number | boolean | undefined;
}

/**
 * Profile update type for user data changes
 */
export interface ProfileUpdate {
  email?: string;
  password?: string;
  data?: UserMetadata;
}

export interface AuthContextProps {
  user: User | null;
  session: Session | null;
  loading: boolean;
  signUp: (email: string, password: string, userDetails?: UserMetadata) => Promise<{ error: AuthError | null }>;
  signIn: (email: string, password: string) => Promise<{ error: AuthError | null }>;
  signOut: () => Promise<{ error: AuthError | null }>;
  resetPassword: (email: string) => Promise<{ error: AuthError | null }>;
  updatePassword: (password: string) => Promise<{ error: AuthError | null }>;
  updateProfile: (updates: UserMetadata) => Promise<{ error: AuthError | null }>;
  resendConfirmationEmail: (email: string) => Promise<{ error: AuthError | null }>;
}

const AuthContext = createContext<AuthContextProps | undefined>(undefined);

export const useAuthContext = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuthContext must be used within an AuthProvider");
  }
  return context;
};

interface AuthProviderProps {
  children: React.ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  /** Avoid re-attaching the same phone on every render for one session user. */
  const lastAttachKeyRef = useRef<string | null>(null);

  useEffect(() => {
    let mounted = true;

    // Get initial session
    const getInitialSession = async () => {
      try {
        const { data: { session }, error } = await supabase.auth.getSession();
        
        if (error) {
          console.error("Error getting session:", error);
        }
        
        if (mounted) {
          setSession(session);
          setUser(session?.user ?? null);
          setLoading(false);
        }
      } catch (error) {
        console.error("Error in getInitialSession:", error);
        if (mounted) {
          setLoading(false);
        }
      }
    };

    getInitialSession();

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        if (mounted) {
          setSession(session);
          setUser(session?.user ?? null);
          setLoading(false);
        }
      }
    );

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  /**
   * Guest→account: when a signed-in user has phone_number metadata, attach
   * historical guest customers/orders by phone only (idempotent).
   */
  useEffect(() => {
    if (user === null) {
      lastAttachKeyRef.current = null;
      return;
    }

    const phoneRaw = user.user_metadata?.phone_number;
    if (typeof phoneRaw !== "string" || phoneRaw.trim().length === 0) {
      return;
    }

    const attachKey = [user.id, phoneRaw.trim()].join(":");
    if (lastAttachKeyRef.current === attachKey) {
      return;
    }
    lastAttachKeyRef.current = attachKey;

    void attachGuestOrdersByPhone(supabase, phoneRaw).then((result) => {
      if (!result.ok && result.error === "phone_owned") {
        console.warn("Guest phone attach skipped: phone already linked to another account.");
      }
    });
  }, [user]);

  const signUp = useCallback(async (email: string, password: string, userDetails?: UserMetadata) => {
    try {
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: userDetails
        }
      });

      if (error) {
        console.error("Sign up error:", error);
        return { error };
      }

      return { error: null };
    } catch (error) {
      console.error("Sign up error:", error);
      return { error: error as AuthError };
    }
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        console.error("Sign in error:", error);
        return { error };
      }

      return { error: null };
    } catch (error) {
      console.error("Sign in error:", error);
      return { error: error as AuthError };
    }
  }, []);

  const signOut = useCallback(async () => {
    try {
      const { error } = await supabase.auth.signOut();
      if (error) {
        console.error("Sign out error:", error);
        return { error };
      }
      return { error: null };
    } catch (error) {
      console.error("Sign out error:", error);
      return { error: error as AuthError };
    }
  }, []);

  /**
   * Sends a password-reset email. Localhost returns to the local reset page;
   * every other host returns to the public CY Collects site.
   *
   * @param email - Account email address.
   * @returns Supabase auth error, if the request failed.
   */
  const resetPassword = useCallback(async (email: string) => {
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: getPasswordResetRedirectUrl(),
      });

      if (error) {
        console.error("Reset password error:", error);
        return { error };
      }

      return { error: null };
    } catch (error) {
      console.error("Reset password error:", error);
      return { error: error as AuthError };
    }
  }, []);

  const updatePassword = useCallback(async (password: string) => {
    try {
      const { error } = await supabase.auth.updateUser({
        password: password
      });

      if (error) {
        console.error("Update password error:", error);
        return { error };
      }

      return { error: null };
    } catch (error) {
      console.error("Update password error:", error);
      return { error: error as AuthError };
    }
  }, []);

  const updateProfile = useCallback(async (updates: UserMetadata) => {
    try {
      const { error } = await supabase.auth.updateUser({
        data: updates
      });

      if (error) {
        console.error("Update profile error:", error);
        return { error };
      }

      return { error: null };
    } catch (error) {
      console.error("Update profile error:", error);
      return { error: error as AuthError };
    }
  }, []);

  const resendConfirmationEmail = useCallback(async (email: string) => {
    try {
      const { error } = await supabase.auth.resend({
        type: "signup",
        email: email,
      });

      if (error) {
        console.error("Resend confirmation error:", error);
        return { error };
      }

      return { error: null };
    } catch (error) {
      console.error("Resend confirmation error:", error);
      return { error: error as AuthError };
    }
  }, []);

  // Don't use useMemo - just create the value directly to ensure updates propagate
  const value: AuthContextProps = {
    user,
    session,
    loading,
    signUp,
    signIn,
    signOut,
    resetPassword,
    updatePassword,
    updateProfile,
    resendConfirmationEmail,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};
