import { useState } from "react";
import { useAuth } from "@/lib/auth-store";
import { AuthShell } from "./AuthShell";
import { loginUser } from "@/lib/api/auth.functions";
import { Mail, Lock, ArrowRight, LogIn } from "lucide-react";

export function LoginPage() {
  const loginSuccess = useAuth((s) => s.loginSuccess);
  const setView = useAuth((s) => s.setView);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(e: import("react").FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    
    try {
      const res = await loginUser({ data: { email: email.trim(), password } });
      if (res.ok && res.user) {
        loginSuccess(res.user);
      } else {
        setError(res.error || "Login failed");
        if (res.status === "pending") {
          setView("pending");
        }
      }
    } catch (err) {
      setError("An unexpected error occurred. Is the server running?");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell title="Welcome Back" subtitle="Log in to manage your plantation data">
      <form onSubmit={submit} className="space-y-6">
        {error && (
          <div className="flex items-center gap-2 rounded-2xl bg-red-50 px-4 py-3 text-sm font-bold text-red-700 border border-red-100 animate-shake">
            <span>⚠</span> {error}
          </div>
        )}
        
        <div className="space-y-4">
          <label className="block space-y-2">
            <span className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">Email Address</span>
            <div className="relative group">
              <Mail className="absolute left-4 top-1/2 -translate-y-1/2 size-5 text-slate-300 group-focus-within:text-emerald-600 transition-colors" />
              <input 
                type="email" 
                required 
                value={email} 
                onChange={(e) => setEmail(e.target.value)} 
                placeholder="name@company.com"
                className="h-14 w-full rounded-2xl border border-slate-200 bg-slate-50/50 pl-12 pr-4 text-sm font-bold focus:bg-white focus:border-emerald-600 focus:outline-none focus:ring-4 focus:ring-emerald-600/10 transition-all placeholder:text-slate-300" 
              />
            </div>
          </label>

          <label className="block space-y-2">
            <div className="flex justify-between items-center ml-1">
              <span className="text-xs font-black text-slate-400 uppercase tracking-widest">Password</span>
              <button type="button" onClick={() => setView("forgot")} className="text-[10px] font-black uppercase tracking-widest text-emerald-700 hover:text-emerald-800 transition-colors">Forgot?</button>
            </div>
            <div className="relative group">
              <Lock className="absolute left-4 top-1/2 -translate-y-1/2 size-5 text-slate-300 group-focus-within:text-emerald-600 transition-colors" />
              <input 
                type="password" 
                required 
                value={password} 
                onChange={(e) => setPassword(e.target.value)} 
                placeholder="••••••••"
                className="h-14 w-full rounded-2xl border border-slate-200 bg-slate-50/50 pl-12 pr-4 text-sm font-bold focus:bg-white focus:border-emerald-600 focus:outline-none focus:ring-4 focus:ring-emerald-600/10 transition-all placeholder:text-slate-300" 
              />
            </div>
          </label>
        </div>

        <div className="flex items-center gap-3 py-2">
          <input 
            id="remember"
            type="checkbox" 
            checked={remember} 
            onChange={(e) => setRemember(e.target.checked)} 
            className="size-5 rounded-lg border-slate-200 text-emerald-600 focus:ring-emerald-600 focus:ring-offset-0 transition-all cursor-pointer" 
          />
          <label htmlFor="remember" className="text-sm font-bold text-slate-600 cursor-pointer select-none">Remember this device</label>
        </div>

        <button 
          type="submit" 
          disabled={loading}
          className="group relative h-14 w-full overflow-hidden rounded-2xl bg-emerald-600 text-sm font-black uppercase tracking-[0.2em] text-white shadow-xl shadow-emerald-600/20 hover:bg-emerald-700 hover:shadow-emerald-600/30 transition-all active:scale-[0.98] disabled:opacity-50"
        >
          <div className="flex items-center justify-center gap-2 relative z-10">
            {loading ? "Verifying..." : (
              <>
                <span>Secure Sign In</span>
                <ArrowRight className="size-4 group-hover:translate-x-1 transition-transform" />
              </>
            )}
          </div>
        </button>

        <div className="text-center mt-8">
           <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">
             Not a member?{" "}
             <button type="button" onClick={() => setView("register")} className="text-emerald-700 hover:text-emerald-800 transition-colors font-black underline decoration-emerald-600/30 underline-offset-4">Create Account</button>
           </p>
        </div>
      </form>
    </AuthShell>
  );
}