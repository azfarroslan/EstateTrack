import { useState } from "react";
import { useAuth } from "@/lib/auth-store";
import { AuthShell } from "./AuthShell";
import { Mail, ArrowRight, CheckCircle2, AlertCircle } from "lucide-react";

export function ForgotPasswordPage() {
  const requestReset = useAuth((s) => s.requestReset);
  const setView = useAuth((s) => s.setView);
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [valid, setValid] = useState(true);

  function submit(e: import("react").FormEvent) {
    e.preventDefault();
    const ok = requestReset(email.trim());
    setValid(ok);
    if (ok) {
      setSent(true);
      setTimeout(() => setView("reset"), 2000);
    }
  }

  return (
    <AuthShell title="Protocol Recovery" subtitle="Initiate credential reset sequence via secure email link.">
      <form onSubmit={submit} className="space-y-8">
        {!valid && (
          <div className="flex items-center gap-3 rounded-2xl bg-red-50 px-5 py-4 text-sm font-bold text-red-700 border border-red-100 animate-shake">
            <AlertCircle className="size-5 shrink-0" />
            <p>Registry Error: Identity path not found.</p>
          </div>
        )}
        
        {sent && (
          <div className="flex items-center gap-3 rounded-2xl bg-emerald-50 px-5 py-4 text-sm font-bold text-emerald-700 border border-emerald-100 animate-in slide-in-from-top-2">
            <CheckCircle2 className="size-5 shrink-0" />
            <p>Verification link dispatched. Transitioning...</p>
          </div>
        )}

        <label className="block space-y-2">
          <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Registered Email Path</span>
          <div className="relative group">
            <Mail className="absolute left-4 top-1/2 -translate-y-1/2 size-5 text-slate-300 group-focus-within:text-emerald-600 transition-colors" />
            <input 
              type="email" 
              required 
              value={email} 
              onChange={(e) => setEmail(e.target.value)} 
              placeholder="name@company.com"
              className="h-16 w-full rounded-2xl border border-slate-200 bg-slate-50/50 pl-12 pr-4 text-base font-bold focus:bg-white focus:border-emerald-600 focus:outline-none focus:ring-4 focus:ring-emerald-600/10 transition-all outline-none" 
            />
          </div>
        </label>

        <button 
          type="submit" 
          className="group relative h-16 w-full overflow-hidden rounded-2xl bg-slate-900 text-[10px] font-black uppercase tracking-[0.2em] text-white shadow-xl shadow-slate-900/10 hover:bg-emerald-600 transition-all active:scale-[0.98] flex items-center justify-center gap-3"
        >
          <span>Transmit Reset Link</span>
          <ArrowRight className="size-4 group-hover:translate-x-1 transition-transform" />
        </button>

        <div className="text-center pt-4">
           <button 
             type="button" 
             onClick={() => setView("login")} 
             className="text-[10px] font-black uppercase tracking-widest text-emerald-700 hover:text-emerald-800 transition-colors underline decoration-emerald-600/30 underline-offset-8"
           >
             Return to Secure Sign In
           </button>
        </div>
      </form>
    </AuthShell>
  );
}