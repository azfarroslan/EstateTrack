import { useState } from "react";
import { useAuth } from "@/lib/auth-store";
import { useEstate } from "@/lib/estate-store";
import { AuthShell } from "./AuthShell";
import { registerUser } from "@/lib/api/auth.functions";
import { User, Mail, Lock, MapPin, ArrowRight } from "lucide-react";

const fieldCls =
  "h-14 w-full rounded-2xl border border-slate-200 bg-slate-50/50 pl-12 pr-4 text-sm font-bold focus:bg-white focus:border-emerald-600 focus:outline-none focus:ring-4 focus:ring-emerald-600/10 transition-all placeholder:text-slate-300";

const iconCls = "absolute left-4 top-1/2 -translate-y-1/2 size-5 text-slate-300 group-focus-within:text-emerald-600 transition-colors";

function Field({ label, id, icon: Icon, children }: { label: string; id: string; icon: any; children: import("react").ReactNode }) {
  return (
    <label className="block space-y-2" htmlFor={id}>
      <span className="mb-1 block text-xs font-black text-slate-400 uppercase tracking-widest ml-1">{label}</span>
      <div className="relative group">
        <Icon className={iconCls} />
        {children}
      </div>
    </label>
  );
}

export function RegisterPage() {
  const registerSuccess = useAuth((s) => s.registerSuccess);
  const setView = useAuth((s) => s.setView);
  const plots = useEstate((s) => s.plots);
  const [form, setForm] = useState({
    full_name: "",
    email: "",
    password: "",
    confirm: "",
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  function update<K extends keyof typeof form>(k: K, v: (typeof form)[K]) {
    setForm((f) => ({ ...f, [k]: v }));
  }

  async function submit(e: import("react").FormEvent) {
    e.preventDefault();
    setError("");
    if (!form.full_name.trim()) return setError("Full name is required.");
    if (form.password.length < 6) return setError("Password must be at least 6 characters.");
    if (form.password !== form.confirm) return setError("Passwords do not match.");
    
    setLoading(true);
    try {
      const res = await registerUser({
        data: {
          full_name: form.full_name.trim(),
          email: form.email.trim(),
          password: form.password,
          requested_plot_id: 1, // Default to plot 1 as field is removed
        }
      });
      if (res.ok && res.userId) {
        registerSuccess(res.userId);
      } else {
        setError(res.error || "Registration failed");
      }
    } catch (err) {
      setError("An unexpected error occurred. Is the server running?");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell title="Join EstateTrack" subtitle="Register to manage your plantation sector">
      <form onSubmit={submit} className="space-y-6">
        {error && (
          <div className="flex items-center gap-2 rounded-2xl bg-red-50 px-4 py-3 text-sm font-bold text-red-700 border border-red-100 animate-shake">
            <span>⚠</span> {error}
          </div>
        )}

        <div className="space-y-4">
          <Field label="Full Name" id="full_name" icon={User}>
            <input id="full_name" required disabled={loading} value={form.full_name} onChange={(e) => update("full_name", e.target.value)} placeholder="" className={fieldCls} />
          </Field>

          <Field label="Email Address" id="email" icon={Mail}>
            <input id="email" type="email" autoComplete="email" required disabled={loading} value={form.email} onChange={(e) => update("email", e.target.value)} placeholder="" className={fieldCls} />
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Password" id="password" icon={Lock}>
              <input id="password" type="password" autoComplete="new-password" required disabled={loading} value={form.password} onChange={(e) => update("password", e.target.value)} placeholder="" className={fieldCls} />
            </Field>
            <Field label="Confirm" id="confirm" icon={Lock}>
              <input id="confirm" type="password" autoComplete="new-password" required disabled={loading} value={form.confirm} onChange={(e) => update("confirm", e.target.value)} placeholder="" className={fieldCls} />
            </Field>
          </div>
        </div>

        <button 
          type="submit" 
          disabled={loading}
          className="group relative h-14 w-full overflow-hidden rounded-2xl bg-emerald-600 text-sm font-black uppercase tracking-[0.2em] text-white shadow-xl shadow-emerald-600/20 hover:bg-emerald-700 hover:shadow-emerald-600/30 transition-all active:scale-[0.98] disabled:opacity-50"
        >
          <div className="flex items-center justify-center gap-2 relative z-10">
            {loading ? "Processing..." : (
              <>
                <span>Request Access</span>
                <ArrowRight className="size-4 group-hover:translate-x-1 transition-transform" />
              </>
            )}
          </div>
        </button>

        <div className="text-center mt-8">
           <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">
             Already registered?{" "}
             <button type="button" onClick={() => setView("login")} className="text-emerald-700 hover:text-emerald-800 transition-colors font-black underline decoration-emerald-600/30 underline-offset-4">Sign In</button>
           </p>
        </div>
      </form>
    </AuthShell>
  );
}