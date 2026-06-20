import { create } from "zustand";
import { persist } from "zustand/middleware";
import { getMe } from "./api/users.functions";

export type UserRole = "admin" | "supervisor" | "worker";
export type UserStatus = "pending" | "active" | "denied";

export interface AppUser {
  id: number;
  full_name: string;
  email: string;
  password?: string; 
  role: UserRole | null;
  status: UserStatus;
  profile_picture: string | null;
  requested_plot_id?: number;
  assigned_plot_ids: number[];
  created_at: string;
}

export type AuthView =
  | "login"
  | "register"
  | "forgot"
  | "reset"
  | "pending"
  | "unauthorized"
  | "app";

interface AuthState {
  currentUser: AppUser | null;
  view: AuthView;
  resetEmail: string | null;
  setView: (v: AuthView) => void;
  loginSuccess: (user: AppUser) => void;
  registerSuccess: (userId: number) => void;
  refreshUser: () => Promise<void>;
  logout: () => void;
}

export const useAuth = create<AuthState>()(
  persist(
    (set, get) => ({
      currentUser: null,
      view: "login",
      resetEmail: null,
      setView: (v) => set({ view: v }),
      loginSuccess: (user) => set({ currentUser: user, view: "app" }),
      registerSuccess: (userId) => set({ view: "pending" }), // We don't log them in yet, they are pending
      refreshUser: async () => {
        const user = get().currentUser;
        if (!user) return;
        
        try {
          const res = await getMe({ data: { id: user.id } });
          if (res.ok && res.user) {
            set({ currentUser: res.user as AppUser });
          }
        } catch (err) {
          console.error("Refresh user failed", err);
        }
      },
      logout: () => set({ currentUser: null, view: "login" }),
    }),
    { name: "estatetrack-auth-v2" }, // Version 2 to clear old localstorage
  ),
);

export function useCurrentUser(): AppUser | null {
  return useAuth((s) => s.currentUser);
}
