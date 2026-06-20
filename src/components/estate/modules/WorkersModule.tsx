import { useMemo, useState, useEffect, useRef } from "react";
import { useEstate } from "@/lib/estate-store";
import { getAllUsers, updateUser as updateUserDb, deleteUser as deleteUserDb } from "@/lib/api/users.functions";
import { 
  Users, 
  Search, 
  Filter, 
  Edit3, 
  Globe, 
  CreditCard, 
  ShieldCheck, 
  Mail, 
  Trash2, 
  AlertTriangle, 
  X, 
  CheckCircle,
  Camera
} from "lucide-react";
import { toast } from "sonner";
import { compressImage } from "@/lib/utils";

const NATIONALITIES = ["Malaysia", "Indonesia", "Myanmar", "India", "Sri Lanka", "Vietnam", "Bangladesh", "Nepal"];

export function WorkersModule() {
  const [users, setUsers] = useState<any[]>([]);
  const plots = useEstate((s) => s.plots);
  
  const [activeView, setActiveView] = useState<"workers" | "supervisors">("workers");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [filterPlot, setFilterPlot] = useState<number | "all">("all");
  const [editing, setEditing] = useState<any | null>(null);

  useEffect(() => {
    fetchData();
  }, []);

  async function fetchData() {
    setLoading(true);
    try {
      const res = await getAllUsers();
      if (res.ok && res.users) {
        // Filter for active workers and supervisors
        setUsers(res.users.filter((u: any) => u.status === "active" && u.role !== "admin"));
      } else {
        setError(res.error || "Failed to fetch workforce data.");
      }
    } catch (err) {
      setError("Database error. Is XAMPP running?");
    } finally {
      setLoading(false);
    }
  }

  const filtered = useMemo(() => {
    return users.filter((u) => {
      // Role filter based on active view
      const roleMatch = activeView === "workers" ? u.role === "worker" : u.role === "supervisor";
      if (!roleMatch) return false;

      // Plot filter
      if (filterPlot !== "all" && !u.assigned_plot_ids?.includes(filterPlot)) return false;

      // Search filter
      const q = search.toLowerCase();
      if (!q) return true;
      return (
        u.full_name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        (u.id_passport && u.id_passport.toLowerCase().includes(q)) ||
        (u.nationality && u.nationality.toLowerCase().includes(q))
      );
    });
  }, [users, activeView, search, filterPlot]);

  async function handleUpdateUser(data: any) {
    try {
      const res = await updateUserDb({ data: { id: editing!.id, ...data } });
      if (res.ok) {
        toast.success("Personnel parameters updated.");
        fetchData();
        setEditing(null);
      } else {
        toast.error(res.error);
      }
    } catch (err) {
      toast.error("Failed to update user profile.");
    }
  }

  async function handleDeleteUser(id: number, name: string) {
    if (!confirm(`Are you sure you want to permanently DELETE the account for ${name}? This action cannot be undone.`)) return;
    
    try {
      const res = await deleteUserDb({ data: { id } });
      if (res.ok) {
        toast.success("Personnel record purged.");
        fetchData();
      } else {
        toast.error(res.error);
      }
    } catch (err) {
      toast.error("Failed to delete user account.");
    }
  }

  const workerCount = users.filter(u => u.role === 'worker').length;
  const supervisorCount = users.filter(u => u.role === 'supervisor').length;

  return (
    <section className="space-y-12 animate-in fade-in duration-700">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-1">
          <h2 className="text-3xl font-black tracking-tight text-slate-900 uppercase italic">Workforce Core</h2>
          <p className="text-slate-500 text-xs font-bold uppercase tracking-widest opacity-60">Strategic human resource allocation and sector access.</p>
        </div>
        <div className="flex p-1.5 bg-slate-100 rounded-[1.25rem] shadow-inner">
          <button
            onClick={() => setActiveView("workers")}
            className={`px-6 py-2 text-xs font-black uppercase tracking-[0.1em] transition-all rounded-xl ${activeView === "workers" ? "bg-white text-emerald-600 shadow-xl shadow-emerald-600/5 ring-1 ring-slate-200" : "text-slate-500 hover:text-slate-800"}`}
          >
            Field Workers
          </button>
          <button
            onClick={() => setActiveView("supervisors")}
            className={`px-6 py-2 text-xs font-black uppercase tracking-[0.1em] transition-all rounded-xl ${activeView === "supervisors" ? "bg-white text-emerald-600 shadow-xl shadow-emerald-600/5 ring-1 ring-slate-200" : "text-slate-500 hover:text-slate-800"}`}
          >
            Supervisors
          </button>
        </div>
      </header>

      {error && (
        <div className="rounded-[1.5rem] bg-red-50 p-5 text-sm font-bold text-red-700 border border-red-100 flex gap-3 items-center animate-shake">
          <AlertTriangle className="size-5" /> {error}
        </div>
      )}

      {/* WORKFORCE METRICS */}
      <div className="grid gap-4 md:grid-cols-4">
         <div className="p-6 rounded-[2rem] border border-slate-100 bg-white shadow-xl shadow-slate-200/50">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Active Workers</p>
            <p className="text-3xl font-black text-slate-900 tracking-tighter">{workerCount}</p>
         </div>
         <div className="p-6 rounded-[2rem] border border-slate-100 bg-white shadow-xl shadow-slate-200/50">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Field Supervisors</p>
            <p className="text-3xl font-black text-slate-900 tracking-tighter">{supervisorCount}</p>
         </div>
         <div className="p-6 rounded-[2rem] border border-slate-100 bg-emerald-600 text-white shadow-xl shadow-emerald-600/20">
            <p className="text-[10px] font-black text-emerald-200 uppercase tracking-widest mb-1">Deployment Rate</p>
            <p className="text-3xl font-black tracking-tighter">100%</p>
         </div>
         <div className="p-6 rounded-[2rem] border border-slate-100 bg-slate-50">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Nationalities</p>
            <p className="text-3xl font-black text-slate-900 tracking-tighter">{new Set(users.map(u => u.nationality)).size}</p>
         </div>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <div className="md:col-span-2 relative group">
           <Search className="absolute left-4 top-1/2 -translate-y-1/2 size-5 text-slate-300 group-focus-within:text-emerald-600 transition-colors" />
           <input
             value={search}
             onChange={(e) => setSearch(e.target.value)}
             placeholder="Audit by identity name, email, or credential ID..."
             className="h-14 w-full rounded-2xl border border-slate-200 bg-white pl-12 pr-4 text-sm font-bold focus:border-emerald-600 focus:ring-4 focus:ring-emerald-600/10 transition-all outline-none"
           />
        </div>
        <div className="relative group">
           <Filter className="absolute left-4 top-1/2 -translate-y-1/2 size-5 text-slate-300 group-focus-within:text-emerald-600 transition-colors pointer-events-none" />
           <select
             value={filterPlot}
             onChange={(e) => setFilterPlot(e.target.value === "all" ? "all" : Number(e.target.value))}
             className="h-14 w-full rounded-2xl border border-slate-200 bg-white pl-12 pr-4 text-sm font-bold focus:border-emerald-600 focus:ring-4 focus:ring-emerald-600/10 transition-all outline-none appearance-none"
           >
             <option value="all">All Operational Sectors</option>
             {plots.map((p) => (
               <option key={p.id} value={p.id}>{p.code} — {p.name}</option>
             ))}
           </select>
        </div>
      </div>

      <div className="bg-white rounded-[2.5rem] shadow-2xl shadow-slate-200/50 border border-slate-200/60 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/30 text-left">
                <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-slate-400">{activeView === "workers" ? "Personnel" : "Supervisor"} Identity</th>
                <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-slate-400">Contact Protocol</th>
                <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-slate-400">Sector Jurisdiction</th>
                <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-slate-400 text-center">Authorization</th>
                <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-slate-400 text-right">Registry Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {filtered.map((u) => (
                <tr key={u.id} className="group hover:bg-slate-50 transition-all duration-200">
                  <td className="px-8 py-6">
                    <div className="flex items-center gap-4">
                       <div className="size-12 rounded-[1.25rem] bg-slate-100 flex items-center justify-center text-slate-500 border border-slate-200 overflow-hidden shadow-inner">
                          {u.profile_picture ? (
                            <img src={u.profile_picture} alt="" className="w-full h-full object-cover" />
                          ) : (
                            <span className="text-xl font-black italic">{u.full_name.charAt(0)}</span>
                          )}
                       </div>
                       <div>
                          <p className="font-black text-slate-900 leading-tight uppercase italic">{u.full_name}</p>
                          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1.5 mt-1">
                             {u.role === 'supervisor' ? <ShieldCheck className="size-3 text-emerald-600" /> : <Users className="size-3" />}
                             {u.nationality} · {u.role === 'supervisor' ? 'Lead Mandor' : 'Worker'}
                          </p>
                       </div>
                    </div>
                  </td>
                  <td className="px-8 py-6">
                    <div className="space-y-1.5">
                       <div className="flex items-center gap-2">
                          <Mail className="size-3.5 text-slate-300" />
                          <span className="font-bold text-slate-600 text-xs">{u.email}</span>
                       </div>
                       {u.id_passport && (
                          <div className="flex items-center gap-2">
                             <CreditCard className="size-3.5 text-slate-300" />
                             <span className="font-mono text-[10px] text-slate-400 font-bold uppercase tracking-tighter">{u.id_passport}</span>
                          </div>
                       )}
                    </div>
                  </td>
                  <td className="px-8 py-6">
                    <div className="flex flex-wrap gap-1.5">
                      {u.assigned_plot_ids?.length > 0 ? u.assigned_plot_ids.map((pid: number) => {
                        const p = plots.find((x) => x.id === pid);
                        return (
                          <span key={pid} className={`rounded-xl border px-3 py-1 text-[10px] font-black uppercase tracking-tight shadow-sm ${u.role === 'supervisor' ? 'bg-slate-900 border-slate-800 text-white' : 'bg-emerald-50 border-emerald-100 text-emerald-700'}`}>
                            {p?.code}
                          </span>
                        );
                      }) : <span className="text-[10px] text-slate-300 font-bold uppercase tracking-widest italic">Unassigned</span>}
                    </div>
                  </td>
                  <td className="px-8 py-6 text-center">
                    <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-100">
                       <div className="size-1.5 rounded-full bg-emerald-500 animate-pulse" />
                       <span className="text-[10px] font-black uppercase tracking-widest">Active</span>
                    </div>
                  </td>
                  <td className="px-8 py-6 text-right">
                    <div className="flex justify-end gap-1 opacity-0 group-hover:opacity-100 transition-all">
                       <button
                          onClick={() => setEditing(u)}
                          className="p-2.5 rounded-2xl text-slate-400 hover:bg-emerald-50 hover:text-emerald-600 transition-all"
                          title="Modify Record"
                       >
                          <Edit3 className="size-5" />
                       </button>
                       <button
                          onClick={() => handleDeleteUser(u.id, u.full_name)}
                          className="p-2.5 rounded-2xl text-slate-400 hover:bg-red-50 hover:text-red-600 transition-all"
                          title="Purge Record"
                       >
                          <Trash2 className="size-5" />
                       </button>
                    </div>
                  </td>
                </tr>
              ))}
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-8 py-24 text-center text-xs text-slate-400 animate-pulse font-black tracking-[0.3em] uppercase italic">
                    Synchronizing Authorized Personnel Network...
                  </td>
                </tr>
              ) : filtered.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-8 py-24 text-center">
                     <Users className="size-12 text-slate-100 mx-auto mb-4" />
                     <p className="text-xs font-black text-slate-300 uppercase tracking-[0.3em]">No personnel matching criteria found</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {editing && (
        <UserEditModal
          plots={plots}
          initial={editing}
          onClose={() => setEditing(null)}
          onSave={handleUpdateUser}
        />
      )}
    </section>
  );
}

function UserEditModal({
  plots,
  initial,
  onClose,
  onSave,
}: {
  plots: { id: number; code: string; name: string }[];
  initial: any;
  onClose: () => void;
  onSave: (data: any) => void;
}) {
  const [name, setName] = useState(initial.full_name ?? "");
  const [email, setEmail] = useState(initial.email ?? "");
  const [idp, setIdp] = useState(initial.id_passport ?? "");
  const [nat, setNat] = useState(initial.nationality ?? "Malaysia");
  const [role, setRole] = useState(initial.role);
  const [plotIds, setPlotIds] = useState<number[]>(initial.assigned_plot_ids ?? []);
  const [profilePic, setProfilePic] = useState(initial.profile_picture ?? "");
  const [error, setError] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      try {
        const compressed = await compressImage(file);
        setProfilePic(compressed);
      } catch (err) {
        toast.error("Failed to process image.");
      }
    }
  };

  function submit(e: import("react").FormEvent) {
    e.preventDefault();
    if (!name.trim() || !email.trim()) return setError("Name and Email are required.");
    onSave({ 
      full_name: name.trim(), 
      email: email.trim(), 
      id_passport: idp.trim() || null, 
      nationality: nat, 
      role, 
      assigned_plot_ids: plotIds,
      profile_picture: profilePic || null
    });
  }

  return (
    <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 grid place-items-center bg-slate-900/60 backdrop-blur-sm p-4 animate-in fade-in zoom-in-95 duration-200">
      <form onSubmit={submit} className="w-full max-w-xl space-y-8 rounded-[2.5rem] bg-white p-10 shadow-2xl border border-white/20 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-40 h-40 bg-slate-50 rounded-bl-[6rem] -mr-16 -mt-16 pointer-events-none" />
        
        <button type="button" onClick={onClose} className="absolute right-8 top-8 text-slate-400 hover:text-slate-600 transition-colors z-10">
          <X className="size-6" />
        </button>

        <div className="relative z-10 flex items-center justify-between gap-4">
           <div>
              <h3 className="text-2xl font-black text-slate-900 tracking-tight leading-none uppercase italic">Modify Registry</h3>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mt-3">Update identity parameters and operational access.</p>
           </div>
           
           <div className="relative w-16 h-16 shrink-0">
             <div className="w-full h-full rounded-2xl bg-slate-100 p-0.5 shadow-sm border border-slate-200 overflow-hidden">
               {profilePic ? (
                 <img src={profilePic} alt="" className="w-full h-full object-cover rounded-xl" />
               ) : (
                 <div className="w-full h-full rounded-xl bg-slate-100 flex items-center justify-center text-xl font-black text-slate-400 italic shadow-inner">
                   {name.charAt(0).toUpperCase()}
                 </div>
               )}
             </div>
             <button 
               type="button"
               onClick={() => fileInputRef.current?.click()}
               className="absolute -bottom-1 -right-1 size-6 rounded-lg bg-emerald-600 text-white flex items-center justify-center shadow hover:bg-emerald-700 transition-all border-2 border-white"
               title="Upload Photo"
             >
               <Camera className="size-3" />
             </button>
             <input 
               type="file" 
               ref={fileInputRef} 
               onChange={handleFileChange} 
               accept="image/*" 
               className="hidden" 
             />
           </div>
        </div>
        
        {error && <p className="rounded-[1.5rem] bg-red-50 px-5 py-4 text-sm font-bold text-red-700 border border-red-100 flex items-center gap-3 animate-shake">⚠ {error}</p>}
        
        <div className="space-y-6 relative z-10">
           <div className="grid gap-6 sm:grid-cols-2">
              <label className="block space-y-2">
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Identity Name</span>
                <input value={name} onChange={(e) => setName(e.target.value)} className="h-14 w-full rounded-2xl border border-slate-200 bg-slate-50/50 px-5 text-sm font-bold focus:ring-4 focus:ring-emerald-600/10 focus:border-emerald-600 outline-none transition-all" />
              </label>
              <label className="block space-y-2">
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Protocol Email</span>
                <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="h-14 w-full rounded-2xl border border-slate-200 bg-slate-50/50 px-5 text-sm font-bold focus:ring-4 focus:ring-emerald-600/10 focus:border-emerald-600 outline-none transition-all" />
              </label>
           </div>
           
           <div className="grid gap-6 sm:grid-cols-2">
              <label className="block space-y-2">
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Credential ID</span>
                <input value={idp} onChange={(e) => setIdp(e.target.value)} placeholder="Optional" className="h-14 w-full rounded-2xl border border-slate-200 bg-slate-50/50 px-5 font-mono text-xs font-bold uppercase focus:ring-4 focus:ring-emerald-600/10 focus:border-emerald-600 outline-none transition-all" />
              </label>
              <label className="block space-y-2">
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Nationality Origin</span>
                <select value={nat} onChange={(e) => setNat(e.target.value)} className="h-14 w-full rounded-2xl border border-slate-200 bg-white px-5 focus:ring-4 focus:ring-emerald-600/10 focus:border-emerald-600 outline-none transition-all text-sm font-black uppercase tracking-wider">
                  {NATIONALITIES.map((n) => <option key={n}>{n}</option>)}
                </select>
              </label>
           </div>

           <label className="block space-y-2">
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Operational Authority</span>
              <select value={role} onChange={(e) => setRole(e.target.value as any)} className="h-14 w-full rounded-2xl border border-slate-200 bg-white px-5 focus:ring-4 focus:ring-emerald-600/10 focus:border-emerald-600 outline-none transition-all text-sm font-black uppercase tracking-widest text-emerald-700">
                <option value="worker">Worker Rank</option>
                <option value="supervisor">Supervisor Rank</option>
              </select>
           </label>
        </div>

        <fieldset className="space-y-4 relative z-10">
          <legend className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] ml-1">Sector Jurisdiction Mapping</legend>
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
                    className="size-4 rounded-md border-slate-300 text-emerald-600 focus:ring-emerald-600 hidden"
                  />
                  <div className={`size-5 rounded-lg border-2 flex items-center justify-center transition-all ${checked ? 'border-emerald-400 bg-emerald-500' : 'border-slate-200 bg-white'}`}>
                     {checked && <CheckCircle className="size-3 text-white" />}
                  </div>
                  <span className="text-[10px] font-black uppercase tracking-widest">{p.code}</span>
                </label>
              );
            })}
          </div>
        </fieldset>

        <div className="flex justify-end gap-4 pt-8 border-t border-slate-100 relative z-10">
          <button type="button" onClick={onClose} className="px-8 py-3 text-xs font-black text-slate-400 hover:text-slate-900 transition-colors uppercase tracking-widest">Cancel</button>
          <button type="submit" className="h-14 px-10 rounded-2xl bg-slate-900 text-xs font-black uppercase tracking-[0.2em] text-white hover:bg-emerald-600 transition-all shadow-xl shadow-slate-900/10">
            Commit Identity Sync
          </button>
        </div>
      </form>
    </div>
  );
}
