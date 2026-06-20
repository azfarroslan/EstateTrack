import { useAuth, useCurrentUser } from "@/lib/auth-store";
import { AuthShell } from "./AuthShell";
import { Clock, ShieldAlert, LogOut, ArrowLeft } from "lucide-react";

export function PendingApprovalPage() {
  const logout = useAuth((s) => s.logout);
  const user = useCurrentUser();

  return (
    <AuthShell title="Security Clearance Pending" subtitle="Your credentials are being verified by the Digital Core.">
      <div className="space-y-8 text-center">
        <div className="relative mx-auto w-24 h-24">
           <div className="absolute inset-0 bg-amber-500/20 rounded-[2rem] blur-xl animate-pulse" />
           <div className="relative flex h-24 w-24 items-center justify-center rounded-[2.5rem] bg-amber-500 text-white shadow-xl shadow-amber-500/20">
              <Clock className="size-10" />
           </div>
        </div>

        <div className="space-y-3">
           <p className="text-lg font-black text-slate-900 tracking-tight leading-relaxed">
             Awaiting Activation & <br />
             <span className="text-amber-600 italic">Sector Assignment.</span>
           </p>
           <p className="text-sm text-slate-500 font-medium leading-relaxed">
             Your account is currently in a secure staging state. Management must authorize your role and map your operating plots.
           </p>
        </div>

        {user && (
          <div className="rounded-[2rem] bg-slate-50 p-6 border border-slate-100 shadow-inner relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-24 h-24 bg-amber-500/5 rounded-bl-[4rem] -mr-8 -mt-8 pointer-events-none" />
            <div className="relative z-10">
               <p className="text-xs font-black text-slate-400 uppercase tracking-widest mb-1">Authenticated ID</p>
               <p className="font-black text-slate-900 uppercase italic tracking-tight">{user.full_name}</p>
               <p className="text-[10px] text-slate-400 font-bold tracking-wider mt-1">{user.email}</p>
               <div className="mt-4 inline-flex items-center gap-2 rounded-xl bg-amber-100 px-3 py-1.5 text-[9px] font-black text-amber-700 border border-amber-200 uppercase tracking-[0.2em]">
                  <div className="size-1.5 rounded-full bg-amber-600 animate-pulse" />
                  Status: Pending Audit
               </div>
            </div>
          </div>
        )}

        <div className="space-y-4 pt-4">
           <button 
             onClick={logout} 
             className="group h-14 w-full rounded-2xl bg-slate-900 text-[10px] font-black uppercase tracking-[0.2em] text-white shadow-xl shadow-slate-900/10 hover:bg-emerald-600 transition-all active:scale-[0.98] flex items-center justify-center gap-2"
           >
             <LogOut className="size-4 group-hover:-translate-x-1 transition-transform" />
             Back to Sign In
           </button>
           <p className="text-[9px] text-slate-300 font-black uppercase tracking-[0.3em]">
             System Verified · Digital Production Core
           </p>
        </div>
      </div>
    </AuthShell>
  );
}

export function UnauthorizedPage({ onBack }: { onBack: () => void }) {
  return (
    <AuthShell title="403 · Restricted Access" subtitle="Unauthorized entry detected by security protocol.">
      <div className="space-y-8 text-center">
        <div className="relative mx-auto w-24 h-24">
           <div className="absolute inset-0 bg-red-600/20 rounded-[2rem] blur-xl" />
           <div className="relative flex h-24 w-24 items-center justify-center rounded-[2.5rem] bg-red-600 text-white shadow-xl shadow-red-600/20">
              <ShieldAlert className="size-10" />
           </div>
        </div>

        <div className="space-y-3">
           <p className="text-lg font-black text-slate-900 tracking-tight leading-relaxed">
             Access Denied: <br />
             <span className="text-red-600 italic">Insufficient Authority.</span>
           </p>
           <p className="text-sm text-slate-500 font-medium leading-relaxed">
             Your current credentials do not provide clearance for this administrative sector. Access violations are logged for operational audits.
           </p>
        </div>

        <div className="pt-6">
           <button 
             onClick={onBack} 
             className="group h-14 w-full rounded-2xl bg-emerald-600 text-[10px] font-black uppercase tracking-[0.2em] text-white shadow-xl shadow-emerald-600/20 hover:bg-emerald-700 transition-all active:scale-[0.98] flex items-center justify-center gap-2"
           >
             <ArrowLeft className="size-4 group-hover:-translate-x-1 transition-transform" />
             Return to Dashboard
           </button>
        </div>
      </div>
    </AuthShell>
  );
}