import { useState } from "react";
import { useAuth } from "@/lib/auth-store";
import { AuthShell } from "./AuthShell";
import { Lock, ShieldCheck, AlertCircle } from "lucide-react";

export function ResetPasswordPage() {
  const resetEmail = useAuth((s) => s.resetEmail);
  const resetPassword = useAuth((s) => s.resetPassword);
  const setView = useAuth((s) => s.setView);
  const [pw, setPw] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");

  function submit(e: import("react").FormEvent) {
    e.preventDefault();
    if (!resetEmail) return setView("login");
    if (pw.length < 6) return setError("Credential keys must be at least 6 characters.");
    if (pw !== confirm) return setError("Credential keys do not match.");
    resetPassword(resetEmail, pw);
  }

  return (
    <AuthShell title="Set New Credentials" subtitle={resetEmail ? `Authorizing recovery for ${resetEmail}` : "Credential update protocol."}>
      <form onSubmit={submit} className="space-y-8">
        {error && (
          <div className="flex items-center gap-3 rounded-2xl bg-red-50 px-5 py-4 text-sm font-bold text-red-700 border border-red-100 animate-shake">
            <AlertCircle className="size-5 shrink-0" />
            <p>{error}</p>
          </div>
        )}

        <div className="space-y-6">
          <label className="block space-y-2">
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">New Security Key</span>
            <div className="relative group">
              <Lock className="absolute left-4 top-1/2 -translate-y-1/2 size-5 text-slate-300 group-focus-within:text-emerald-600 transition-colors" />
              <input 
                type="password" 
                required 
                value={pw} 
                onChange={(e) => setPw(e.target.value)} 
                placeholder="••••••••"
                className="h-16 w-full rounded-2xl border border-slate-200 bg-slate-50/50 pl-12 pr-4 text-base font-bold focus:bg-white focus:border-emerald-600 focus:outline-none focus:ring-4 focus:ring-emerald-600/10 transition-all outline-none" 
              />
            </div>
          </label>

          <label className="block space-y-2">
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Confirm Security Key</span>
            <div className="relative group">
              <Lock className="absolute left-4 top-1/2 -translate-y-1/2 size-5 text-slate-300 group-focus-within:text-emerald-600 transition-colors" />
              <input 
                type="password" 
                required 
                value={confirm} 
                onChange={(e) => setConfirm(e.target.value)} 
                placeholder="••••••••"
                className="h-16 w-full rounded-2xl border border-slate-200 bg-slate-50/50 pl-12 pr-4 text-base font-bold focus:bg-white focus:border-emerald-600 focus:outline-none focus:ring-4 focus:ring-emerald-600/10 transition-all outline-none" 
              />
            </div>
          </label>
        </div>

        <button 
          type="submit" 
          className="group relative h-16 w-full overflow-hidden rounded-2xl bg-emerald-600 text-[10px] font-black uppercase tracking-[0.2em] text-white shadow-xl shadow-emerald-600/20 hover:bg-emerald-700 transition-all active:scale-[0.98] flex items-center justify-center gap-3"
        >
          <ShieldCheck className="size-5" />
          <span>Commit New Credentials</span>
        </button>

        <div className="text-center pt-4">
           <button 
             type="button" 
             onClick={() => setView("login")} 
             className="text-[10px] font-black uppercase tracking-widest text-slate-400 hover:text-slate-600 transition-colors"
           >
             Abort Recovery Sequence
           </button>
        </div>
      </form>
    </AuthShell>
  );
}