import { useMemo, useState, useEffect } from "react";
import { type AppUser, type UserRole } from "@/lib/auth-store";
import { useEstate, formatDateTime } from "@/lib/estate-store";
import { getAllUsers, approveUser, denyUser } from "@/lib/api/users.functions";
import { format } from "date-fns";
import { 
  UserCheck, 
  Users, 
  ShieldAlert, 
  Clock, 
  MapPin, 
  Mail, 
  Calendar,
  X,
  CheckCircle2,
  CheckCircle,
  XCircle,
  AlertTriangle,
  ArrowRight
} from "lucide-react";
import { toast } from "sonner";

export function ApprovalsModule() {
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const plots = useEstate((s) => s.plots);
  const [editing, setEditing] = useState<any | null>(null);

  useEffect(() => {
    fetchUsers();
  }, []);

  async function fetchUsers() {
    setLoading(true);
    try {
      const res = await getAllUsers();
      if (res.ok && res.users) {
        setUsers(res.users);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  const pending = useMemo(() => users.filter((u) => u.status === "pending"), [users]);
  const active = useMemo(() => users.filter((u) => u.status === "active"), [users]);
  const denied = useMemo(() => users.filter((u) => u.status === "denied"), [users]);

  async function handleApprove(id: number, role: UserRole, plotIds: number[]) {
    try {
      const res = await approveUser({ data: { id, role, plot_ids: plotIds } });
      if (res.ok) {
        toast.success("Security clearance granted. Account activated.");
        fetchUsers();
        setEditing(null);
      } else {
        toast.error(res.error || "Approval failed.");
      }
    } catch (err) {
      toast.error("Failed to approve user.");
    }
  }

  async function handleDeny(id: number) {
    try {
      const res = await denyUser({ data: { id } });
      if (res.ok) {
        toast.success("Access request denied.");
        fetchUsers();
      } else {
        toast.error(res.error || "Action failed.");
      }
    } catch (err) {
      toast.error("Failed to deny user.");
    }
  }

  return (
    <section className="space-y-12 animate-in fade-in duration-700">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-1">
          <h2 className="text-3xl font-black tracking-tight text-slate-900 uppercase italic">Access Provisioning</h2>
          <p className="text-slate-500 text-xs font-bold uppercase tracking-widest opacity-60">Authorize field personnel and delegate operational authority.</p>
        </div>
      </header>

      {/* PROVISIONING METRICS */}
      <div className="grid gap-4 md:grid-cols-3">
         <div className="p-8 rounded-[2.5rem] border border-slate-100 bg-white shadow-xl shadow-slate-200/50 flex flex-col justify-center relative overflow-hidden">
            <div className="absolute top-0 right-0 p-6 opacity-5"><UserCheck className="size-16" /></div>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Awaiting Authorization</p>
            <p className={`text-4xl font-black tracking-tighter ${pending.length > 0 ? 'text-amber-500' : 'text-slate-900'}`}>{pending.length}</p>
         </div>
         <div className="p-8 rounded-[2.5rem] border border-slate-100 bg-emerald-600 text-white shadow-xl shadow-emerald-600/20 flex flex-col justify-center relative overflow-hidden">
            <div className="absolute top-0 right-0 p-6 opacity-10"><Users className="size-16" /></div>
            <p className="text-[10px] font-black text-emerald-200 uppercase tracking-widest mb-1">Verified Personnel</p>
            <p className="text-4xl font-black tracking-tighter">{active.length}</p>
         </div>
         <div className="p-8 rounded-[2.5rem] border border-slate-100 bg-slate-50 flex flex-col justify-center">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Revoked Access</p>
            <p className="text-4xl font-black text-slate-900 tracking-tighter">{denied.length}</p>
         </div>
      </div>

      <div className="space-y-8">
        <div className="flex items-center gap-3">
            <div className="size-10 rounded-2xl bg-amber-50 flex items-center justify-center text-amber-600">
              <Clock className="size-5" />
            </div>
            <h3 className="text-xs font-black text-slate-900 uppercase tracking-[0.2em]">Pending Credentials Queue</h3>
            <div className="flex-1 h-px bg-slate-100" />
        </div>
        
        <div className="bg-white rounded-[2.5rem] shadow-2xl shadow-slate-200/50 border border-slate-200/60 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/30 text-left">
                  <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-slate-400">Request Identity</th>
                  <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-slate-400">Timeline</th>
                  <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-slate-400 text-right">Security Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {pending.map((u) => (
                  <tr key={u.id} className="group hover:bg-slate-50 transition-all duration-200">
                    <td className="px-8 py-6">
                      <div className="flex items-center gap-4">
                         <div className="size-12 rounded-[1.25rem] bg-slate-100 flex items-center justify-center text-slate-400 border border-slate-200 shadow-inner italic font-black">
                            {u.full_name.charAt(0)}
                         </div>
                         <div>
                            <p className="font-black text-slate-800 text-base uppercase italic">{u.full_name}</p>
                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1 flex items-center gap-1.5"><Mail className="size-3 text-slate-300" /> {u.email}</p>
                         </div>
                      </div>
                    </td>
                    <td className="px-8 py-6">
                      <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-100 text-slate-500">
                         <Calendar className="size-3.5" />
                         <span className="text-[10px] font-black uppercase tracking-widest">{format(new Date(u.created_at), 'dd MMM yyyy')}</span>
                      </div>
                    </td>
                    <td className="px-8 py-6 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => setEditing(u)}
                          className="h-10 px-5 rounded-xl bg-emerald-600 text-[10px] font-black text-white uppercase tracking-widest hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-600/10 flex items-center gap-2"
                        >
                          <ShieldAlert className="size-3.5" />
                          Review & Authorize
                        </button>
                        <button
                          onClick={() => { if (confirm(`Purge ${u.full_name}'s access request?`)) handleDeny(u.id); }}
                          className="h-10 px-5 rounded-xl bg-white border border-slate-200 text-[10px] font-black text-red-500 uppercase tracking-widest hover:bg-red-50 hover:border-red-100 transition-all flex items-center gap-2"
                        >
                          <X className="size-3.5" />
                          Deny
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {loading ? (
                  <tr>
                    <td colSpan={3} className="px-8 py-24 text-center text-xs text-slate-400 animate-pulse font-black tracking-[0.3em] uppercase italic">
                      Synchronizing Global Identity Provider...
                    </td>
                  </tr>
                ) : pending.length === 0 && (
                  <tr>
                    <td colSpan={3} className="px-8 py-24 text-center">
                       <UserCheck className="size-12 text-slate-100 mx-auto mb-4" />
                       <p className="text-xs font-black text-slate-300 uppercase tracking-[0.3em]">No pending access requests</p>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {active.length > 0 && (
        <div className="space-y-8">
           <div className="flex items-center gap-3">
              <div className="size-10 rounded-2xl bg-emerald-50 flex items-center justify-center text-emerald-600">
                <Users className="size-5" />
              </div>
              <h3 className="text-xs font-black text-slate-900 uppercase tracking-[0.2em]">Authorized Personnel Registry</h3>
              <div className="flex-1 h-px bg-slate-100" />
           </div>
           <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
             {active.map((u) => (
               <article key={u.id} className="bg-white rounded-[2.5rem] p-8 border border-slate-100 shadow-xl shadow-slate-200/50 hover:border-emerald-200 transition-all duration-300 group">
                 <div className="flex items-center gap-4 mb-6">
                    <div className="size-14 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-500 border border-slate-200 overflow-hidden shadow-inner group-hover:scale-105 transition-transform">
                       {u.profile_picture ? (
                         <img src={u.profile_picture} alt="" className="w-full h-full object-cover" />
                       ) : (
                         <span className="text-xl font-black italic">{u.full_name.charAt(0)}</span>
                       )}
                    </div>
                    <div>
                       <p className="font-black text-slate-900 uppercase italic tracking-tight">{u.full_name}</p>
                       <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-1">{u.email}</p>
                    </div>
                 </div>
                 
                 <div className="flex items-center justify-between pt-6 border-t border-slate-50">
                    <div className={`px-4 py-1.5 rounded-xl text-[9px] font-black uppercase tracking-widest ${u.role === "admin" ? "bg-slate-900 text-white" : u.role === "worker" ? "bg-amber-50 text-amber-700 border border-amber-100" : "bg-emerald-50 text-emerald-700 border border-emerald-100"}`}>
                       {u.role === "admin" ? "Root Admin" : u.role === "worker" ? "Field Worker" : "Lead Mandor"}
                    </div>
                    <div className="flex items-center gap-1.5 text-[9px] font-black text-slate-400 uppercase tracking-widest">
                       <MapPin className="size-3" />
                       {u.assigned_plot_ids?.length || 0} Sectors
                    </div>
                 </div>
               </article>
             ))}
           </div>
        </div>
      )}

      {editing && (
        <ApproveModal
          user={editing}
          plots={plots}
          onClose={() => setEditing(null)}
          onSave={(role, plotIds) => {
            handleApprove(editing.id, role, plotIds);
          }}
        />
      )}
    </section>
  );
}

function ApproveModal({
  user, plots, onClose, onSave,
}: {
  user: any;
  plots: { id: number; code: string; name: string }[];
  onClose: () => void;
  onSave: (role: UserRole, plotIds: number[]) => void;
}) {
  const [role, setRole] = useState<UserRole>("supervisor");
  const [plotIds, setPlotIds] = useState<number[]>([]);
  const [error, setError] = useState("");

  function submit(e: import("react").FormEvent) {
    e.preventDefault();
    if (plotIds.length === 0) return setError("Assign at least one sector for operational clearance.");
    onSave(role, plotIds);
  }

  return (
    <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 grid place-items-center bg-slate-900/60 backdrop-blur-sm p-4 animate-in fade-in zoom-in-95 duration-200">
      <form onSubmit={submit} className="w-full max-w-xl space-y-8 rounded-[2.5rem] bg-white p-10 shadow-2xl border border-white/20 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-40 h-40 bg-emerald-50 rounded-bl-[6rem] -mr-16 -mt-16 pointer-events-none" />
        
        <button type="button" onClick={onClose} className="absolute right-8 top-8 text-slate-400 hover:text-slate-600 transition-colors z-10">
          <X className="size-6" />
        </button>

        <div className="relative z-10">
           <h3 className="text-2xl font-black text-slate-900 tracking-tight leading-none uppercase italic">Review Access Request</h3>
           <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mt-3">{user.full_name} · {user.email}</p>
        </div>
        
        {error && <p className="rounded-[1.5rem] bg-red-50 px-5 py-4 text-sm font-bold text-red-700 border border-red-100 flex items-center gap-3 animate-shake">⚠ {error}</p>}
        
        <fieldset className="space-y-4 relative z-10">
          <legend className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] ml-1">Designated System Role</legend>
          <div className="grid grid-cols-2 gap-4">
            {(["supervisor", "worker"] as const).map((r) => (
              <label key={r} className={`flex cursor-pointer items-center gap-3 rounded-2xl border p-5 transition-all duration-300 ${role === r ? "border-emerald-600 bg-emerald-50/50 ring-2 ring-emerald-600/10 shadow-lg shadow-emerald-600/5" : "border-slate-100 bg-slate-50/50 hover:border-slate-200"}`}>
                <input
                  type="radio"
                  name="role"
                  value={r}
                  checked={role === r}
                  onChange={() => setRole(r)}
                  className="size-5 text-emerald-600 border-slate-300 focus:ring-emerald-600"
                />
                <span className="text-sm font-black uppercase italic tracking-tight">{r === "worker" ? "Field Worker" : "Lead Mandor"}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className="space-y-4 relative z-10">
          <legend className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] ml-1">Sector Jurisdiction Assignments</legend>
          <div className="grid grid-cols-2 gap-3 max-h-48 overflow-y-auto pr-2 custom-scrollbar">
            {plots.map((p) => {
              const checked = plotIds.includes(p.id);
              return (
                <label key={p.id} className={`flex cursor-pointer items-center gap-3 rounded-2xl border p-4 transition-all duration-300 ${checked ? "border-slate-900 bg-slate-900 text-white shadow-xl shadow-slate-900/20" : "border-slate-100 bg-slate-50/50 hover:border-slate-200"}`}>
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={(e) =>
                      setPlotIds((cur) =>
                        e.target.checked ? [...cur, p.id] : cur.filter((x) => x !== p.id),
                      )
                    }
                    className="hidden"
                  />
                  <div className={`size-5 rounded-lg border-2 flex items-center justify-center transition-all ${checked ? 'border-emerald-400 bg-emerald-500' : 'border-slate-200 bg-white'}`}>
                     {checked && <CheckCircle2 className="size-3 text-white" />}
                  </div>
                  <span className="text-[10px] font-black uppercase tracking-widest">{p.code}</span>
                </label>
              );
            })}
          </div>
        </fieldset>

        <div className="flex justify-end gap-4 pt-8 border-t border-slate-100 relative z-10">
          <button type="button" onClick={onClose} className="px-8 py-3 text-xs font-black text-slate-400 hover:text-slate-900 transition-colors uppercase tracking-widest">Cancel</button>
          <button type="submit" className="h-14 px-10 rounded-2xl bg-slate-900 text-xs font-black uppercase tracking-[0.2em] text-white hover:bg-emerald-600 transition-all shadow-xl shadow-slate-900/10 flex items-center gap-2">
            Activate Identity Core
            <ArrowRight className="size-4" />
          </button>
        </div>
      </form>
    </div>
  );
}