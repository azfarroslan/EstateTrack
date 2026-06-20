import { useMemo, useState, useEffect } from "react";
import { useEstate, formatDateTime, type Task } from "@/lib/estate-store";
import { useCurrentUser } from "@/lib/auth-store";
import { useNavigate } from "@tanstack/react-router";
import { 
  getTasks, 
  getWorkerTasks, 
  addTask as addTaskDb, 
  updateTask as updateTaskDb,
  confirmTask as confirmTaskDb, 
  delegateTask as delegateTaskDb, 
  submitTask as submitTaskDb, 
  deleteTask as deleteTaskDb,
  getIncidents, 
  addIncident as addIncidentDb,
  acknowledgeIncident as acknowledgeIncidentDb,
  deleteIncident as deleteIncidentDb
} from "@/lib/api/tasks.functions";
import { getAllUsers } from "@/lib/api/users.functions";
import { 
  CheckSquare, 
  Clock, 
  AlertTriangle, 
  User, 
  Calendar, 
  Plus, 
  MapPin, 
  ListChecks, 
  History, 
  Flag, 
  Users,
  Bug,
  CloudRain,
  Wrench,
  HelpCircle,
  ShieldAlert,
  ArrowRightCircle,
  Trash2,
  Download,
  X,
  Edit2,
  HardHat,
  CloudSun,
  CheckCircle2,
  ClipboardList,
  FileText,
  ClipboardCheck,
  Upload,
  Image as ImageIcon,
  Eye
} from "lucide-react";
import { toast } from "sonner";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import html2canvas from "html2canvas";
import { format } from "date-fns";

const safeDateFormat = (dateStr: string | null | undefined, formatStr: string) => {
  if (!dateStr) return "N/A";
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return "Invalid Date";
    return format(d, formatStr);
  } catch (e) {
    return "Error Date";
  }
};

function ImageLightbox({ src, onClose }: { src: string | null; onClose: () => void }) {
  if (!src) return null;

  return (
    <div 
      role="dialog" 
      aria-modal="true" 
      onClick={onClose}
      className="fixed inset-0 z-[100] grid place-items-center bg-slate-900/80 backdrop-blur-md p-4 animate-in fade-in duration-200 cursor-zoom-out"
    >
      <div 
        onClick={(e) => e.stopPropagation()} 
        className="relative max-w-4xl w-full max-h-[85vh] rounded-3xl overflow-hidden bg-white shadow-2xl border border-white/20 p-2 animate-in zoom-in-95 duration-200 flex flex-col items-center justify-center cursor-default"
      >
        <button 
          onClick={onClose} 
          className="absolute right-6 top-6 size-10 rounded-full bg-slate-900/60 hover:bg-slate-900/80 text-white flex items-center justify-center transition-colors z-10 backdrop-blur-sm"
        >
          <X className="size-5" />
        </button>
        <img src={src} alt="Proof Full Resolution" className="max-w-full max-h-[80vh] object-contain rounded-2xl" />
      </div>
    </div>
  );
}

export function TasksAdmin() {
  const [tasks, setTasks] = useState<any[]>([]);
  const [supervisors, setSupervisors] = useState<any[]>([]);
  const plots = useEstate((s) => s.plots);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [editingTask, setEditingTask] = useState<any>(null);
  const [actingId, setActingId] = useState<number | null>(null);
  const [previewImage, setPreviewImage] = useState<string | null>(null);

  useEffect(() => {
    fetchTasks();
    fetchSupervisors();
  }, []);

  async function fetchSupervisors() {
    console.log("TasksAdmin: Loading supervisors...");
    try {
      const res = await getAllUsers();
      if (res.ok && res.users) {
        setSupervisors(res.users.filter((u: any) => u.role === "supervisor"));
      }
    } catch (err) {
      console.error(err);
    }
  }

  async function fetchTasks() {
    console.log("TasksAdmin: Loading tasks...");
    setLoading(true);
    try {
      const res = await getTasks();
      if (res.ok && res.tasks) {
        console.log("TasksAdmin: Tasks loaded", res.tasks.length);
        setTasks(res.tasks);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  async function handleAddTask(data: any) {
    try {
      const res = await addTaskDb({ data });
      if (res.ok) {
        toast.success("Task assigned successfully.");
        fetchTasks();
        setCreating(false);
      }
    } catch (err) {
      toast.error("Failed to create task.");
    }
  }

  async function handleUpdateTask(data: any) {
    if (!editingTask) return;
    try {
      const res = await updateTaskDb({ data: { ...data, id: editingTask.id } });
      if (res.ok) {
        toast.success("Task parameters updated.");
        fetchTasks();
        setEditingTask(null);
      } else {
        toast.error(res.error || "Failed to update task.");
      }
    } catch (err) {
      toast.error("Network error while updating task.");
    }
  }

  async function handleDeleteTask(id: number) {
    if (!window.confirm("Are you sure you want to permanently delete this task? This will also remove all worker assignments associated with it.")) return;
    
    setActingId(id);
    try {
      const res = await deleteTaskDb({ data: { id } });
      if (res.ok) {
        toast.success("Task record purged.");
        fetchTasks();
      } else {
        toast.error(res.error || "Failed to delete task.");
      }
    } catch (err) {
      toast.error("Network error while deleting task.");
    } finally {
      setActingId(null);
    }
  }

  const pending = tasks.filter((t) => t.status === "Pending");
  const delegated = tasks.filter((t) => t.status === "Delegated");
  const submitted = tasks.filter((t) => t.status === "Submitted");
  const completed = tasks.filter((t) => t.status === "Completed");

  return (
    <section className="space-y-12 animate-in fade-in duration-700">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-1">
          <h2 className="text-3xl font-black tracking-tight text-slate-900 uppercase italic">Operational Logistics</h2>
          <p className="text-slate-500 text-xs font-bold uppercase tracking-widest opacity-60">High-level task coordination & workforce management.</p>
        </div>
        <button 
          onClick={() => setCreating(true)} 
          className="group relative h-12 px-8 overflow-hidden rounded-2xl bg-slate-900 text-xs font-black uppercase tracking-[0.2em] text-white shadow-xl shadow-slate-900/20 hover:bg-emerald-600 transition-all active:scale-[0.98] flex items-center gap-2"
        >
          <Plus className="size-4" />
          Assign New Objective
        </button>
      </header>

      <div className="grid gap-4 md:grid-cols-4 mb-8">
         <MetricBox label="Backlog" value={pending.length} color="text-amber-500" bg="bg-amber-50" />
         <MetricBox label="In Progress" value={delegated.length} color="text-blue-500" bg="bg-blue-50" />
         <MetricBox label="Awaiting Review" value={submitted.length} color="text-emerald-600" bg="bg-emerald-50" />
         <MetricBox label="Archived" value={completed.length} color="text-slate-400" bg="bg-slate-50" />
      </div>

      <div className="space-y-16">
        <TaskGroupSection 
          title="Directives Awaiting Delegation" 
          tasks={pending} 
          icon={Clock} 
          colorClass="text-amber-500" 
          loading={loading}
          onDelete={handleDeleteTask}
          onEdit={setEditingTask}
          actingId={actingId}
          onPreviewImage={setPreviewImage}
          supervisors={supervisors}
        />
        
        <TaskGroupSection 
          title="Ongoing Field Operations" 
          tasks={delegated} 
          icon={Users} 
          colorClass="text-blue-500" 
          loading={loading}
          onDelete={handleDeleteTask}
          onEdit={setEditingTask}
          actingId={actingId}
          onPreviewImage={setPreviewImage}
          supervisors={supervisors}
        />

        <TaskGroupSection 
          title="Objectives Ready for Audit" 
          tasks={submitted} 
          icon={ShieldAlert} 
          colorClass="text-emerald-600" 
          loading={loading}
          onDelete={handleDeleteTask}
          onEdit={setEditingTask}
          actingId={actingId}
          onPreviewImage={setPreviewImage}
          supervisors={supervisors}
        />

        <TaskGroupSection 
          title="Historical Performance Archive" 
          tasks={completed} 
          icon={CheckSquare} 
          colorClass="text-slate-400" 
          loading={loading}
          onDelete={handleDeleteTask}
          onEdit={setEditingTask}
          actingId={actingId}
          onPreviewImage={setPreviewImage}
          supervisors={supervisors}
        />
      </div>

      {(creating || editingTask) && (
        <TaskModal
          task={editingTask}
          plots={plots}
          supervisors={supervisors}
          onClose={() => { setCreating(false); setEditingTask(null); }}
          onSave={editingTask ? handleUpdateTask : handleAddTask}
        />
      )}
      <ImageLightbox src={previewImage} onClose={() => setPreviewImage(null)} />
    </section>
  );
}

function MetricBox({ label, value, color, bg }: any) {
  return (
    <div className={`p-6 rounded-[2rem] border border-slate-100 ${bg} flex flex-col justify-center shadow-xl shadow-slate-200/20`}>
      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">{label}</p>
      <p className={`text-3xl font-black ${color} tracking-tighter`}>{value}</p>
    </div>
  )
}

function TaskGroupSection({ title, tasks, icon: Icon, colorClass, loading, onDelete, onEdit, actingId, onPreviewImage, supervisors }: any) {
  if (!loading && tasks.length === 0) return null;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className={`size-10 rounded-2xl ${colorClass.replace('text-', 'bg-').replace('500', '50').replace('600', '50')} flex items-center justify-center`}>
          <Icon className={`size-5 ${colorClass}`} />
        </div>
        <h3 className="text-xs font-black text-slate-900 uppercase tracking-[0.2em]">{title}</h3>
        <div className="flex-1 h-px bg-slate-100" />
      </div>
      
      <div className="bg-white rounded-[2.5rem] shadow-2xl shadow-slate-200/50 border border-slate-200/60 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/30 text-left">
                <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-slate-400">Objective Parameters</th>
                <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-slate-400">Sector</th>
                <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-slate-400">Designated Lead</th>
                <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-slate-400">Deadline</th>
                <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-slate-400 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {tasks.map((t: any) => {
                const overdue = t.status === "Pending" && new Date(t.due_date) < new Date();
                const supervisor = supervisors?.find((s: any) => s.full_name === t.assigned_to);
                const profilePic = supervisor?.profile_picture;
                return (
                  <tr key={t.id} className="group hover:bg-slate-50/50 transition-colors">
                    <td className="px-8 py-6">
                      <div className="flex flex-col">
                        <p className="font-black text-slate-800 text-base leading-tight uppercase italic">{t.title}</p>
                        <span className="text-[10px] font-bold text-emerald-600 uppercase tracking-[0.2em] mt-1">{t.type}</span>
                        {/* Task completed proof image */}
                        {t.proof_image && (
                          <div className="mt-3 relative w-32 rounded-xl overflow-hidden border border-slate-200 aspect-video cursor-pointer group/img shrink-0" onClick={() => onPreviewImage?.(t.proof_image)}>
                            <img src={t.proof_image} alt="Task proof" className="w-full h-full object-cover" />
                            <div className="absolute inset-0 bg-slate-900/0 group-hover/img:bg-slate-900/20 flex items-center justify-center transition-all opacity-0 group-hover/img:opacity-100">
                               <Eye className="size-4 text-white" />
                            </div>
                          </div>
                        )}
                        {/* Submitted proof images from individual workers */}
                        {!t.proof_image && t.workers?.some((w: any) => w.proof_image) && (
                          <div className="mt-3 flex flex-wrap gap-2">
                            {t.workers.filter((w: any) => w.proof_image).map((w: any) => (
                              <div 
                                key={w.id} 
                                className="relative w-16 rounded-lg overflow-hidden border border-slate-200 aspect-video cursor-pointer group/wimg shrink-0" 
                                title={`${w.full_name}'s proof`}
                                onClick={() => onPreviewImage?.(w.proof_image)}
                              >
                                <img src={w.proof_image} alt={`${w.full_name} proof`} className="w-full h-full object-cover" />
                                <div className="absolute inset-0 bg-slate-900/0 group-hover/wimg:bg-slate-900/20 flex items-center justify-center transition-all opacity-0 group-hover/wimg:opacity-100">
                                   <Eye className="size-3 text-white" />
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="px-8 py-6">
                       <div className="flex items-center gap-2.5">
                          <div className="size-8 rounded-xl bg-slate-100 flex items-center justify-center text-slate-400"><MapPin className="size-4" /></div>
                          <span className="font-black text-slate-700 uppercase tracking-tighter">{t.plot_code}</span>
                       </div>
                    </td>
                     <td className="px-8 py-6">
                       <div className="flex items-center gap-2.5">
                          {profilePic ? (
                            <img src={profilePic} alt={t.assigned_to} className="size-8 rounded-xl object-cover border border-slate-200/60 shadow-sm shrink-0" />
                          ) : (
                            <div className="size-8 rounded-xl bg-slate-100 flex items-center justify-center text-xs font-black text-slate-400 uppercase italic shadow-inner border border-slate-200 shrink-0">
                              {t.assigned_to?.charAt(0).toUpperCase() || "S"}
                            </div>
                          )}
                          <span className="font-bold text-slate-600 leading-none">{t.assigned_to}</span>
                       </div>
                    </td>
                    <td className="px-8 py-6">
                       <div className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border ${overdue ? 'bg-red-50 border-red-100 text-red-600' : 'bg-slate-50 border-slate-100 text-slate-500'}`}>
                          <Calendar className="size-3.5" />
                          <span className="text-[10px] font-black uppercase tracking-widest">{safeDateFormat(t.due_date, 'dd MMM yyyy')}</span>
                       </div>
                    </td>
                    <td className="px-8 py-6 text-right">
                       <div className="flex items-center justify-end gap-1">
                         {t.status === "Pending" && (
                           <button 
                            onClick={() => onEdit(t)}
                            className="p-2.5 rounded-2xl text-slate-400 hover:bg-emerald-50 hover:text-emerald-600 transition-all opacity-0 group-hover:opacity-100 focus:opacity-100"
                            title="Edit directive"
                           >
                             <Edit2 className="size-5" />
                           </button>
                         )}
                         <button 
                          onClick={() => onDelete(t.id)}
                          disabled={actingId === t.id}
                          className="p-2.5 rounded-2xl text-slate-400 hover:bg-red-50 hover:text-red-600 transition-all opacity-0 group-hover:opacity-100 focus:opacity-100 disabled:opacity-50"
                          title="Purge assignment"
                         >
                           <Trash2 className="size-5" />
                         </button>
                       </div>
                    </td>
                  </tr>
                );
              })}
              {loading && <tr><td colSpan={5} className="px-8 py-20 text-center text-xs text-slate-400 animate-pulse font-black tracking-[0.3em] uppercase italic">Synchronizing Operational Network...</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function TaskModal({
  task, plots, supervisors, onClose, onSave,
}: {
  task?: any;
  plots: { id: number; code: string; name: string }[];
  supervisors: any[];
  onClose: () => void;
  onSave: (t: Omit<Task, "id" | "status" | "completed_at">) => void;
}) {
  const [title, setTitle] = useState(task?.title || "");
  const [type, setType] = useState<Task["type"]>(task?.type || "Weeding");
  const [plotId, setPlotId] = useState(task?.plot_id || plots[0]?.id || 1);
  const [assignee, setAssignee] = useState(task?.assigned_to || supervisors[0]?.full_name || "");
  const [due, setDue] = useState(task?.due_date ? new Date(task.due_date).toISOString().slice(0, 10) : new Date().toISOString().slice(0, 10));

  return (
    <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 grid place-items-center bg-slate-900/60 backdrop-blur-sm p-4 animate-in fade-in zoom-in-95 duration-200">
      <form
        onSubmit={(e) => { e.preventDefault(); if (title.trim()) onSave({ title: title.trim(), type, plot_id: plotId, assigned_to: assignee || "Unassigned", due_date: new Date(due).toISOString() }); }}
        className="w-full max-w-xl space-y-8 rounded-[2.5rem] bg-white p-10 shadow-2xl border border-white/20 relative overflow-hidden"
      >
        <div className="absolute top-0 right-0 w-40 h-40 bg-slate-50 rounded-bl-[6rem] -mr-16 -mt-16 pointer-events-none" />
        
        <button type="button" onClick={onClose} className="absolute right-8 top-8 text-slate-400 hover:text-slate-600 transition-colors z-10">
          <X className="size-6" />
        </button>

        <div className="relative z-10">
           <h3 className="text-2xl font-black text-slate-900 tracking-tight leading-none uppercase italic">{task ? 'Modify Objective' : 'Task Allocation'}</h3>
           <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mt-3">Specify operational details for the field team.</p>
        </div>

        <div className="space-y-6 relative z-10">
          <label className="block space-y-2">
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Task Description</span>
            <input value={title} onChange={(e) => setTitle(e.target.value)} required placeholder="e.g. Fertilizing Block C Northwest" className="h-14 w-full rounded-2xl border border-slate-200 bg-slate-50/50 px-5 text-sm font-bold focus:ring-4 focus:ring-emerald-600/10 focus:border-emerald-600 outline-none transition-all" />
          </label>
          <div className="grid gap-6 sm:grid-cols-2">
            <label className="block space-y-2">
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Operation Type</span>
              <select value={type} onChange={(e) => setType(e.target.value as Task["type"])} className="h-14 w-full rounded-2xl border border-slate-200 bg-white px-5 text-sm font-black uppercase tracking-widest text-emerald-700 focus:ring-4 focus:ring-emerald-600/10 outline-none transition-all appearance-none">
                <option>Weeding</option><option>Fertilizing</option><option>Pruning</option><option>Spraying</option><option>Harvesting</option>
              </select>
            </label>
            <label className="block space-y-2">
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Target Sector</span>
              <select value={plotId} onChange={(e) => setPlotId(Number(e.target.value))} className="h-14 w-full rounded-2xl border border-slate-200 bg-white px-5 text-sm font-black uppercase tracking-widest focus:ring-4 focus:ring-emerald-600/10 outline-none transition-all appearance-none">
                {plots.map((p) => <option key={p.id} value={p.id}>{p.code} — {p.name}</option>)}
              </select>
            </label>
          </div>
          <div className="grid gap-6 sm:grid-cols-2">
            <label className="block space-y-2">
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Personnel in Charge</span>
              <select value={assignee} onChange={(e) => setAssignee(e.target.value)} className="h-14 w-full rounded-2xl border border-slate-200 bg-white px-5 text-sm font-black uppercase tracking-widest focus:ring-4 focus:ring-emerald-600/10 outline-none transition-all appearance-none">
                {supervisors.length > 0 ? (
                  supervisors.map((s) => (
                    <option key={s.id} value={s.full_name}>{s.full_name}</option>
                  ))
                ) : (
                  <option value="">No supervisors available</option>
                )}
              </select>
            </label>
            <label className="block space-y-2">
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Deadline Date</span>
              <input type="date" value={due} onChange={(e) => setDue(e.target.value)} className="h-14 w-full rounded-2xl border border-slate-200 bg-slate-50/50 px-5 text-sm font-bold focus:ring-4 focus:ring-emerald-600/10 outline-none transition-all" />
            </label>
          </div>
        </div>

        <div className="flex justify-end gap-4 pt-8 border-t border-slate-100 relative z-10">
          <button type="button" onClick={onClose} className="px-8 py-3 text-xs font-black text-slate-400 hover:text-slate-900 transition-colors uppercase tracking-widest">Cancel</button>
          <button type="submit" className="h-14 px-10 rounded-2xl bg-slate-900 text-xs font-black uppercase tracking-[0.2em] text-white hover:bg-emerald-600 transition-all shadow-xl shadow-slate-900/10">
            {task ? 'Commit Updates' : 'Confirm Assignment'}
          </button>
        </div>
      </form>
    </div>
  );
}

export function TasksSupervisor() {
  const user = useCurrentUser();
  const plotId = useEstate((s) => s.activeSupervisorPlotId);
  const [tasks, setTasks] = useState<any[]>([]);
  const [workers, setWorkers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  const [delegatingTask, setDelegatingTask] = useState<any>(null);
  const [previewImage, setPreviewImage] = useState<string | null>(null);

  useEffect(() => {
    fetchTasks();
    fetchWorkers();
  }, [plotId, user]);

  async function fetchWorkers() {
    try {
      const res = await getAllUsers();
      if (res.ok && res.users) {
        setWorkers(res.users.filter((u: any) => u.role === "worker"));
      }
    } catch (err) {
      console.error(err);
    }
  }

  async function fetchTasks() {
    setLoading(true);
    try {
      const res = await getTasks();
      if (res.ok && res.tasks) {
        // Filter for tasks in this plot OR specifically assigned to this supervisor
        setTasks(res.tasks.filter((t: any) => t.plot_id === plotId && t.assigned_to === user?.full_name));
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  async function handleDelegate(id: number, workerIds: number[]) {
    try {
      const res = await delegateTaskDb({ data: { id, user_ids: workerIds } });
      if (res.ok) {
        toast.success("Workforce deployed. Task synchronized.");
        fetchTasks();
        setDelegatingTask(null);
      } else {
        toast.error(res.error || "Failed to delegate task");
      }
    } catch (err) {
      toast.error("Failed to delegate task.");
    }
  }

  async function handleConfirm(id: number) {
    try {
      const res = await confirmTaskDb({ data: { id } });
      if (res.ok) {
        toast.success("Operation finalized and archived.");
        fetchTasks();
      }
    } catch (err) {
      toast.error("Failed to confirm task.");
    }
  }

  const pending = tasks.filter((t) => t.status === "Pending");
  const delegated = tasks.filter((t) => t.status === "Delegated");
  const submitted = tasks.filter((t) => t.status === "Submitted");
  const done = tasks.filter((t) => t.status === "Completed");

  return (
    <section className="space-y-12 animate-in fade-in duration-700">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <div className="size-16 rounded-[1.5rem] bg-white p-1 shadow-md border border-slate-200/60 overflow-hidden shrink-0 flex items-center justify-center">
            {user?.profile_picture ? (
              <img src={user.profile_picture} alt={user.full_name} className="w-full h-full object-cover rounded-[1.2rem]" />
            ) : (
              <div className="w-full h-full rounded-[1.2rem] bg-emerald-100 flex items-center justify-center font-black text-emerald-700 italic text-xl">
                {user?.full_name?.charAt(0).toUpperCase() || "S"}
              </div>
            )}
          </div>
          <div className="space-y-1">
            <h2 className="text-3xl font-black tracking-tight text-slate-900 uppercase italic leading-none">Operational Queue</h2>
            <p className="text-slate-500 text-xs font-bold uppercase tracking-widest opacity-60">Field directives and mission coordination core.</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
           <div className="px-5 py-2.5 rounded-2xl bg-emerald-600 text-white shadow-xl shadow-emerald-600/20 flex items-center gap-3">
              <ListChecks className="size-4" />
              <span className="text-[10px] font-black uppercase tracking-widest">Sector Active</span>
           </div>
        </div>
      </header>

      <div className="space-y-16">
        
        {/* PENDING TASKS -> NEED DELEGATION */}
        <div className="space-y-6">
           <div className="flex items-center gap-3">
              <div className="size-10 rounded-2xl bg-amber-50 flex items-center justify-center text-amber-600">
                <Clock className="size-5" />
              </div>
              <h3 className="text-xs font-black text-slate-900 uppercase tracking-[0.2em]">New Management Directives ({pending.length})</h3>
              <div className="flex-1 h-px bg-slate-100" />
           </div>
           <div className="grid gap-6 md:grid-cols-2">
              {pending.map((t) => {
                const overdue = new Date(t.due_date) < new Date();
                return (
                  <article key={t.id} className={`bg-white rounded-[2.5rem] p-8 border border-slate-100 shadow-xl shadow-slate-200/50 relative overflow-hidden group border-l-[12px] ${overdue ? "border-l-red-500" : "border-l-amber-500"}`}>
                    <div className="flex justify-between items-start mb-6">
                       <span className="inline-flex rounded-xl bg-slate-50 px-3 py-1 text-[10px] font-black uppercase tracking-widest text-slate-400 border border-slate-100 italic">{t.type}</span>
                       {overdue && <div className="size-3 rounded-full bg-red-500 animate-ping" />}
                    </div>
                    <h4 className="text-xl font-black text-slate-900 leading-tight uppercase italic mb-2 tracking-tight">{t.title}</h4>
                    <p className="text-[10px] font-black text-slate-400 mb-8 flex items-center gap-1.5 uppercase tracking-widest">
                       <Calendar className="size-3.5 text-slate-300" /> Deadline: {safeDateFormat(t.due_date, 'PPP')}
                    </p>
                    <button
                      onClick={() => setDelegatingTask(t)}
                      className="group relative h-14 w-full overflow-hidden rounded-2xl bg-slate-900 text-[10px] font-black uppercase tracking-[0.2em] text-white shadow-xl shadow-slate-900/10 hover:bg-amber-600 transition-all active:scale-[0.98] flex items-center justify-center gap-2"
                    >
                      <Users className="size-4 group-hover:scale-110 transition-transform" />
                      Deploy Field Workforce
                    </button>
                  </article>
                );
              })}
           </div>
        </div>

        {/* SUBMITTED TASKS -> NEED CONFIRMATION */}
        {submitted.length > 0 && (
          <div className="space-y-6">
             <div className="flex items-center gap-3">
                <div className="size-10 rounded-2xl bg-emerald-50 flex items-center justify-center text-emerald-600">
                  <ShieldAlert className="size-5" />
                </div>
                <h3 className="text-xs font-black text-slate-900 uppercase tracking-[0.2em]">Ready for Final Verification ({submitted.length})</h3>
                <div className="flex-1 h-px bg-slate-100" />
             </div>
             <div className="grid gap-6 md:grid-cols-2">
                {submitted.map((t) => (
                    <article key={t.id} className="bg-white rounded-[2.5rem] p-8 border border-slate-100 shadow-xl shadow-slate-200/50 border-l-[12px] border-l-emerald-500">
                      <div className="flex justify-between items-start mb-6">
                         <span className="inline-flex rounded-xl bg-emerald-50 px-3 py-1 text-[10px] font-black uppercase tracking-widest text-emerald-700 border border-emerald-100 italic">Workforce Submitted</span>
                      </div>
                      <h4 className="text-xl font-black text-slate-900 leading-tight uppercase italic mb-4 tracking-tight">{t.title}</h4>
                      
                      <div className="space-y-4 mb-8">
                         <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] ml-1">Submitted Proof of Work:</p>
                         <div className="grid gap-3">
                           {t.workers?.map((w: any) => (
                             <div key={w.id} className="p-3 rounded-2xl bg-slate-50 border border-slate-100 flex flex-col gap-2">
                               <div className="flex items-center justify-between">
                                 <span className="text-[11px] font-black text-slate-700 uppercase italic">{w.full_name}</span>
                                 <span className="px-2 py-0.5 rounded-lg bg-emerald-50 text-emerald-600 text-[8px] font-black uppercase tracking-widest">Submitted</span>
                               </div>
                               {w.proof_image ? (
                                 <div className="relative rounded-xl overflow-hidden border border-slate-200 bg-white aspect-video cursor-pointer w-full max-w-sm group/svimg" onClick={() => setPreviewImage(w.proof_image)}>
                                   <img src={w.proof_image} alt={`${w.full_name} Proof`} className="w-full h-full object-cover" />
                                   <div className="absolute inset-0 bg-slate-900/0 group-hover/svimg:bg-slate-900/20 flex items-center justify-center transition-all opacity-0 group-hover/svimg:opacity-100">
                                      <Eye className="size-5 text-white" />
                                   </div>
                                 </div>
                               ) : (
                                 <div className="py-3 text-center bg-white rounded-xl border border-dashed border-slate-200">
                                   <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">No proof image uploaded</p>
                                 </div>
                               )}
                             </div>
                           ))}
                         </div>
                      </div>

                      <button
                        onClick={() => {
                          if (t.type === 'Harvesting') {
                            const context = { 
                              id: t.id, 
                              title: t.title,
                              worker_ids: t.worker_ids,
                              worker_names: t.worker_names
                            };
                            sessionStorage.setItem('pendingHarvestTask', JSON.stringify(context));
                            toast.info("Mission context synchronized. Loading yield registry.");
                            navigate({ to: "/supervisor/harvest" });
                          } else {
                            handleConfirm(t.id);
                          }
                        }}
                        className="group relative h-14 w-full overflow-hidden rounded-2xl bg-emerald-600 text-[10px] font-black uppercase tracking-[0.2em] text-white shadow-xl shadow-emerald-600/10 hover:bg-emerald-700 transition-all active:scale-[0.98] flex items-center justify-center gap-2"
                      >
                        <CheckSquare className="size-4 group-hover:scale-110 transition-transform" />
                        {t.type === 'Harvesting' ? 'Log Final Yield' : 'Authorize Completion'}
                      </button>
                    </article>
                ))}
             </div>
          </div>
        )}

        {/* DELEGATED TASKS -> IN PROGRESS */}
        {delegated.length > 0 && (
          <div className="space-y-6">
             <div className="flex items-center gap-3">
                <div className="size-10 rounded-2xl bg-blue-50 flex items-center justify-center text-blue-600">
                  <Users className="size-5" />
                </div>
                <h3 className="text-xs font-black text-slate-900 uppercase tracking-[0.2em]">Ongoing Workforce Missions ({delegated.length})</h3>
                <div className="flex-1 h-px bg-slate-100" />
             </div>
             <div className="grid gap-6 md:grid-cols-2">
                {delegated.map((t) => (
                    <article key={t.id} className="bg-white rounded-[2.5rem] p-8 border border-slate-100 shadow-xl shadow-slate-200/50">
                      <div className="flex justify-between items-start mb-6">
                         <span className="inline-flex rounded-xl bg-slate-50 px-3 py-1 text-[10px] font-black uppercase tracking-widest text-slate-400 border border-slate-100 italic">{t.type}</span>
                         <span className="text-[9px] font-black text-blue-600 uppercase tracking-widest animate-pulse flex items-center gap-1.5"><div className="size-1.5 rounded-full bg-blue-500" /> In Progress</span>
                      </div>
                      <h4 className="text-xl font-black text-slate-900 leading-tight uppercase italic mb-6 tracking-tight">{t.title}</h4>
                      
                      <div className="space-y-4 pt-6 border-t border-slate-50">
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Mission Personnel Status:</p>
                        <div className="space-y-2">
                          {t.workers?.map((w: any) => (
                            <div key={w.id} className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100 group/person hover:border-emerald-200 transition-all">
                               <span className="text-[11px] font-black text-slate-700 uppercase italic">{w.full_name}</span>
                               {w.status === 'Submitted' ? (
                                 <div className="px-2 py-0.5 rounded-lg bg-emerald-50 text-emerald-600 text-[8px] font-black uppercase tracking-widest flex items-center gap-1">
                                    <CheckSquare className="size-2.5" /> Resolved
                                 </div>
                               ) : (
                                 <div className="px-2 py-0.5 rounded-lg bg-amber-50 text-amber-600 text-[8px] font-black uppercase tracking-widest flex items-center gap-1">
                                    <Clock className="size-2.5" /> Working
                                 </div>
                               )}
                            </div>
                          ))}
                        </div>
                      </div>
                    </article>
                ))}
             </div>
          </div>
        )}

        {loading && (
          <div className="py-32 text-center">
             <div className="size-16 border-4 border-slate-100 border-t-emerald-600 rounded-full animate-spin mx-auto mb-6" />
             <p className="text-xs font-black text-slate-300 uppercase tracking-[0.3em]">Synchronizing Operational Directives...</p>
          </div>
        )}

        {!loading && pending.length === 0 && submitted.length === 0 && delegated.length === 0 && (
           <div className="py-32 text-center bg-white rounded-[3rem] border border-dashed border-slate-200 shadow-inner">
              <ListChecks className="size-16 text-slate-100 mx-auto mb-6" />
              <p className="text-xs font-black text-slate-300 uppercase tracking-[0.3em]">Sectory Registry Nominal · No pending work</p>
           </div>
        )}

        {done.length > 0 && (
          <div className="space-y-6 opacity-60 grayscale hover:opacity-100 hover:grayscale-0 transition-all">
            <div className="flex items-center gap-3">
               <div className="size-10 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-400">
                  <History className="size-5" />
               </div>
               <h3 className="text-xs font-black text-slate-900 uppercase tracking-[0.2em]">Operational Archive</h3>
               <div className="flex-1 h-px bg-slate-100" />
            </div>
            <div className="bg-white rounded-[2.5rem] shadow-xl shadow-slate-200/50 border border-slate-200/60 overflow-hidden">
               <ul className="divide-y divide-slate-50">
                {done.map((t) => (
                  <li key={t.id} className="flex items-center justify-between px-10 py-6 transition-all duration-200 hover:bg-slate-50">
                    <div className="flex items-center gap-5">
                       <div className="size-11 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center shadow-inner border border-emerald-100">
                          <CheckSquare className="size-5" />
                       </div>
                       <div>
                         <p className="font-black text-slate-800 uppercase italic tracking-tight mb-1">{t.title}</p>
                         <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none">{t.plot_code} · Verified Mission</p>
                         {t.proof_image && (
                           <div className="mt-2.5 relative w-24 rounded-lg overflow-hidden border border-slate-200 bg-slate-50 aspect-video cursor-pointer group/doneimg shrink-0" onClick={() => setPreviewImage(t.proof_image)}>
                             <img src={t.proof_image} alt="Completed Proof" className="w-full h-full object-cover" />
                             <div className="absolute inset-0 bg-slate-900/0 group-hover/doneimg:bg-slate-900/20 flex items-center justify-center transition-all opacity-0 group-hover/doneimg:opacity-100">
                                <Eye className="size-3.5 text-white" />
                             </div>
                           </div>
                         )}
                       </div>
                    </div>
                    <div className="text-right">
                       <p className="text-xs font-black text-slate-700 uppercase tracking-tighter">{t.completed_at && safeDateFormat(t.completed_at, 'dd MMM yyyy')}</p>
                       <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mt-1">Archived Record</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </div>

      {delegatingTask && (
        <DelegateModal
          task={delegatingTask}
          workers={workers.filter((w) => w.assigned_plot_ids?.includes(plotId))}
          onClose={() => setDelegatingTask(null)}
          onSave={(workerIds) => handleDelegate(delegatingTask.id, workerIds)}
        />
      )}
      <ImageLightbox src={previewImage} onClose={() => setPreviewImage(null)} />
    </section>
  );
}

function DelegateModal({
  task, workers, onClose, onSave,
}: {
  task: any;
  workers: any[];
  onClose: () => void;
  onSave: (workerIds: number[]) => void;
}) {
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [error, setError] = useState("");

  if (!task) return null;

  const safeWorkers = Array.isArray(workers) ? workers : [];

  function submit(e: import("react").FormEvent) {
    e.preventDefault();
    if (selectedIds.length === 0) return setError("Please select at least one worker for this assignment.");
    onSave(selectedIds);
  }

  return (
    <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 grid place-items-center bg-slate-900/60 backdrop-blur-sm p-4 animate-in fade-in zoom-in-95 duration-200">
      <form onSubmit={submit} className="w-full max-w-xl space-y-8 rounded-[2.5rem] bg-white p-10 shadow-2xl border border-white/20 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-40 h-40 bg-amber-50 rounded-bl-[6rem] -mr-16 -mt-16 pointer-events-none" />
        
        <button type="button" onClick={onClose} className="absolute right-8 top-8 text-slate-400 hover:text-slate-600 transition-colors z-10">
          <X className="size-6" />
        </button>

        <div className="relative z-10">
           <h3 className="text-2xl font-black text-slate-900 tracking-tight leading-none uppercase italic">Workforce Delegation</h3>
           <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mt-3">{task.title}</p>
        </div>

        {error && <p className="rounded-[1.5rem] bg-red-50 px-5 py-4 text-sm font-bold text-red-700 border border-red-100 flex items-center gap-3 animate-shake relative z-10">⚠ {error}</p>}

        <fieldset className="space-y-4 relative z-10">
          <legend className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] ml-1">Qualified Field Personnel</legend>
          <div className="grid grid-cols-2 gap-4 max-h-72 overflow-y-auto pr-2 custom-scrollbar">
            {safeWorkers.length === 0 ? (
              <div className="col-span-2 py-10 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                 <HardHat className="size-8 text-slate-200 mx-auto mb-2" />
                 <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">No active personnel assigned to this sector</p>
              </div>
            ) : (
              safeWorkers.map((w) => {
                const checked = selectedIds.includes(w.id);
                return (
                  <label key={w.id} className={`flex cursor-pointer items-center gap-4 rounded-2xl border p-5 transition-all duration-300 ${checked ? "border-slate-900 bg-slate-900 text-white shadow-xl shadow-slate-900/20" : "border-slate-100 bg-slate-50/50 hover:border-slate-200"}`}>
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(e) =>
                        setSelectedIds((cur) =>
                          e.target.checked ? [...cur, w.id] : cur.filter((x) => x !== w.id),
                        )
                      }
                      className="hidden"
                    />
                    <div className={`size-6 rounded-lg border-2 flex items-center justify-center transition-all ${checked ? 'border-emerald-400 bg-emerald-500' : 'border-slate-200 bg-white'}`}>
                       {checked && <CheckCircle2 className="size-4 text-white" />}
                    </div>
                    <div className="flex flex-col">
                       <span className="text-[11px] font-black uppercase italic tracking-tight">{w.full_name || "Unknown"}</span>
                       <span className="text-[8px] font-bold opacity-40 uppercase tracking-widest">Worker ID #{w.id}</span>
                    </div>
                  </label>
                );
              })
            )}
          </div>
        </fieldset>

        <div className="flex justify-end gap-4 pt-8 border-t border-slate-100 relative z-10">
          <button type="button" onClick={onClose} className="px-8 py-3 text-xs font-black text-slate-400 hover:text-slate-900 transition-colors uppercase tracking-widest">Cancel</button>
          <button type="submit" className="h-14 px-10 rounded-2xl bg-slate-900 text-xs font-black uppercase tracking-[0.2em] text-white hover:bg-emerald-600 transition-all shadow-xl shadow-slate-900/10">
            Confirm Deployment
          </button>
        </div>
      </form>
    </div>
  );
}

export function TasksWorker() {
  const user = useCurrentUser();
  const [tasks, setTasks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [proofImages, setProofImages] = useState<Record<number, string>>({});
  const [previewImage, setPreviewImage] = useState<string | null>(null);

  const handleFileChange = (taskId: number, file: File | null) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => {
      setProofImages(prev => ({
        ...prev,
        [taskId]: reader.result as string
      }));
    };
    reader.readAsDataURL(file);
  };

  useEffect(() => {
    fetchTasks();
  }, [user]);

  async function fetchTasks() {
    if (!user) return;
    setLoading(true);
    try {
      const res = await getWorkerTasks({ data: { userId: user.id } });
      if (res.ok && res.tasks) {
        setTasks(res.tasks);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(taskId: number) {
    if (!user) return;
    const proofImage = proofImages[taskId];
    if (!proofImage) {
      toast.error("Please upload a proof image as visual confirmation.");
      return;
    }
    try {
      const res = await submitTaskDb({ data: { taskId, userId: user.id, proofImage } });
      if (res.ok) {
        toast.success("Assignment submitted to Supervisor with proof.");
        setProofImages(prev => {
          const next = { ...prev };
          delete next[taskId];
          return next;
        });
        fetchTasks();
      } else {
        toast.error(res.error || "Failed to submit task.");
      }
    } catch (err) {
      toast.error("Failed to submit task.");
    }
  }

  const assigned = tasks.filter((t) => t.worker_task_status === "Assigned" && t.status !== "Completed");
  const submitted = tasks.filter((t) => t.worker_task_status === "Submitted" && t.status !== "Completed");
  const done = tasks.filter((t) => t.status === "Completed");

  return (
    <section className="space-y-12 animate-in fade-in duration-700">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-1">
          <h2 className="text-3xl font-black tracking-tight text-slate-900 uppercase italic leading-none">Mission Hub</h2>
          <p className="text-slate-500 text-xs font-bold uppercase tracking-widest opacity-60">Active work queue and assignment verification.</p>
        </div>
        <div className="flex items-center gap-3">
           <div className="px-5 py-2.5 rounded-2xl bg-amber-600 text-white shadow-xl shadow-amber-600/20 flex items-center gap-3">
              <HardHat className="size-4" />
              <span className="text-[10px] font-black uppercase tracking-widest">Active Personnel</span>
           </div>
        </div>
      </header>

      <div className="space-y-16">
        
        {/* ASSIGNED TASKS -> NEED ACTION */}
        <div className="space-y-6">
           <div className="flex items-center gap-3">
              <div className="size-10 rounded-2xl bg-emerald-50 flex items-center justify-center text-emerald-600">
                <Clock className="size-5" />
              </div>
              <h3 className="text-xs font-black text-slate-900 uppercase tracking-[0.2em]">Pending Field Missions ({assigned.length})</h3>
              <div className="flex-1 h-px bg-slate-100" />
           </div>
           <div className="grid gap-6 md:grid-cols-2">
              {assigned.map((t) => {
                const overdue = new Date(t.due_date) < new Date();
                return (
                  <article key={t.id} className={`bg-white rounded-[2.5rem] p-8 border border-slate-100 shadow-xl shadow-slate-200/50 relative overflow-hidden group border-l-[12px] ${overdue ? "border-l-red-500" : "border-l-emerald-500"}`}>
                    <div className="flex justify-between items-start mb-6">
                       <span className="inline-flex rounded-xl bg-slate-50 px-3 py-1 text-[10px] font-black uppercase tracking-widest text-slate-400 border border-slate-100 italic">{t.type}</span>
                       {overdue && <div className="size-3 rounded-full bg-red-500 animate-ping" />}
                    </div>
                    <h4 className="text-xl font-black text-slate-900 leading-tight uppercase italic mb-2 tracking-tight">{t.title}</h4>
                    
                    <div className="flex flex-col gap-2 mb-6">
                       <div className="flex items-center gap-2.5 text-[10px] font-black text-emerald-600 uppercase tracking-widest">
                          <MapPin className="size-3.5" /> {t.plot_code} · {t.plot_name}
                       </div>
                       <div className="flex items-center gap-2.5 text-[10px] font-black text-slate-400 uppercase tracking-widest">
                          <Calendar className="size-3.5 text-slate-300" /> Deadline: {safeDateFormat(t.due_date, 'PPP')}
                       </div>
                    </div>

                    {/* Proof Image Upload */}
                    <div className="space-y-3 mb-6">
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Upload Task Proof Image</p>
                      {proofImages[t.id] ? (
                        <div className="relative rounded-2xl overflow-hidden border border-slate-200 bg-slate-50 aspect-video flex items-center justify-center">
                          <img src={proofImages[t.id]} alt="Task Proof Preview" className="w-full h-full object-cover" />
                          <button
                            type="button"
                            onClick={() => setProofImages(prev => {
                              const next = { ...prev };
                              delete next[t.id];
                              return next;
                            })}
                            className="absolute top-3 right-3 p-2 rounded-full bg-slate-900/60 hover:bg-slate-900/80 text-white backdrop-blur-sm transition-colors"
                          >
                            <X className="size-4" />
                          </button>
                        </div>
                      ) : (
                        <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-200 hover:border-emerald-500 rounded-2xl p-6 bg-slate-50/50 hover:bg-emerald-50/10 cursor-pointer transition-all">
                          <Upload className="size-6 text-slate-400 mb-2" />
                          <span className="text-[10px] font-black text-slate-600 uppercase tracking-widest">Upload or Capture Image</span>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={(e) => handleFileChange(t.id, e.target.files?.[0] || null)}
                            className="hidden"
                          />
                        </label>
                      )}
                    </div>

                    <button
                      onClick={() => handleSubmit(t.id)}
                      className="group relative h-14 w-full overflow-hidden rounded-2xl bg-slate-900 text-[10px] font-black uppercase tracking-[0.2em] text-white shadow-xl shadow-slate-900/10 hover:bg-emerald-600 transition-all active:scale-[0.98] flex items-center justify-center gap-2"
                    >
                      <CheckSquare className="size-4 group-hover:scale-110 transition-transform" />
                      Verify Mission Success
                    </button>
                  </article>
                );
              })}
           </div>
           {loading && (
              <div className="py-32 text-center">
                 <div className="size-16 border-4 border-slate-100 border-t-amber-500 rounded-full animate-spin mx-auto mb-6" />
                 <p className="text-xs font-black text-slate-300 uppercase tracking-[0.3em]">Synchronizing Work Hub...</p>
              </div>
           )}
           {!loading && assigned.length === 0 && (
             <div className="py-32 text-center bg-white rounded-[3rem] border border-dashed border-slate-200 shadow-inner">
                <ListChecks className="size-16 text-slate-100 mx-auto mb-6" />
                <p className="text-xs font-black text-slate-300 uppercase tracking-[0.3em]">Operational Backlog Nominal · Queue Clear</p>
             </div>
           )}
        </div>

        {/* SUBMITTED TASKS -> WAITING SV REVIEW */}
        {submitted.length > 0 && (
          <div className="space-y-6">
             <div className="flex items-center gap-3">
                <div className="size-10 rounded-2xl bg-amber-50 flex items-center justify-center text-amber-600">
                  <AlertTriangle className="size-5" />
                </div>
                <h3 className="text-xs font-black text-slate-900 uppercase tracking-[0.2em]">Awaiting Technical Audit ({submitted.length})</h3>
                <div className="flex-1 h-px bg-slate-100" />
             </div>
             <div className="grid gap-6 md:grid-cols-2">
                {submitted.map((t) => (
                    <article key={t.id} className="bg-white rounded-[2.5rem] p-8 border border-slate-100 shadow-xl shadow-slate-200/50 border-l-[12px] border-l-amber-500 opacity-80">
                      <div className="flex justify-between items-start mb-6">
                         <span className="inline-flex rounded-xl bg-slate-50 px-3 py-1 text-[10px] font-black uppercase tracking-widest text-slate-400 border border-slate-100 italic">{t.type}</span>
                         <span className="text-[9px] font-black text-amber-600 uppercase tracking-widest flex items-center gap-1.5 animate-pulse">
                            <div className="size-1.5 rounded-full bg-amber-500" /> 
                            Mission Verification
                         </span>
                      </div>
                      <h4 className="text-xl font-black text-slate-900 leading-tight uppercase italic mb-4 tracking-tight">{t.title}</h4>
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">Supervisor: <span className="text-slate-900">{t.assigned_to}</span></p>
                      {t.worker_proof_image && (
                         <div className="relative rounded-2xl overflow-hidden border border-slate-200 bg-slate-50 aspect-video cursor-pointer w-full max-w-sm group/worksub" onClick={() => setPreviewImage(t.worker_proof_image)}>
                           <img src={t.worker_proof_image} alt="Submitted Proof" className="w-full h-full object-cover" />
                           <div className="absolute inset-0 bg-slate-900/0 group-hover/worksub:bg-slate-900/20 flex items-center justify-center transition-all opacity-0 group-hover/worksub:opacity-100">
                              <Eye className="size-5 text-white" />
                           </div>
                         </div>
                      )}
                    </article>
                ))}
             </div>
          </div>
        )}

        {done.length > 0 && (
          <div className="space-y-6 opacity-60 grayscale hover:opacity-100 hover:grayscale-0 transition-all">
            <div className="flex items-center gap-3">
               <div className="size-10 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-400">
                  <History className="size-5" />
               </div>
               <h3 className="text-xs font-black text-slate-900 uppercase tracking-[0.2em]">Mission Accomplishment Archive</h3>
               <div className="flex-1 h-px bg-slate-100" />
            </div>
            <div className="bg-white rounded-[2.5rem] shadow-xl shadow-slate-200/50 border border-slate-200/60 overflow-hidden">
               <ul className="divide-y divide-slate-50">
                {done.map((t) => (
                  <li key={t.id} className="flex items-center justify-between px-10 py-6 transition-all duration-200 hover:bg-slate-50">
                    <div className="flex items-center gap-5">
                       <div className="size-11 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center shadow-inner border border-emerald-100">
                          <CheckSquare className="size-5" />
                       </div>
                       <div>
                         <p className="font-black text-slate-800 uppercase italic tracking-tight mb-1">{t.title}</p>
                         <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none">{t.plot_code} · Archived Success</p>
                         {t.worker_proof_image && (
                           <div className="mt-2.5 relative w-24 rounded-lg overflow-hidden border border-slate-200 bg-slate-50 aspect-video cursor-pointer group/workdone shrink-0" onClick={() => setPreviewImage(t.worker_proof_image)}>
                             <img src={t.worker_proof_image} alt="Completed Proof" className="w-full h-full object-cover" />
                             <div className="absolute inset-0 bg-slate-900/0 group-hover/workdone:bg-slate-900/20 flex items-center justify-center transition-all opacity-0 group-hover/workdone:opacity-100">
                                <Eye className="size-3.5 text-white" />
                             </div>
                           </div>
                         )}
                       </div>
                    </div>
                    <div className="text-right">
                       <p className="text-xs font-black text-slate-700 uppercase tracking-tighter">{t.completed_at && safeDateFormat(t.completed_at, 'dd MMM yyyy')}</p>
                       <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mt-1">Verified Audit</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </div>
      <ImageLightbox src={previewImage} onClose={() => setPreviewImage(null)} />
    </section>
  );
}

export function IncidentQuickFlag() {
  const plotId = useEstate((s) => s.activeSupervisorPlotId);
  const user = useCurrentUser();
  const [incidents, setIncidents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchIncidents();
  }, [plotId]);

  async function fetchIncidents() {
    setLoading(true);
    try {
      const res = await getIncidents();
      if (res.ok && res.incidents) {
        setIncidents(res.incidents.filter((i: any) => i.plot_id === plotId));
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  const [type, setType] = useState<"Pest Outbreak" | "Weather Damage" | "Broken Tools" | "Other">("Pest Outbreak");
  const [notes, setNotes] = useState("");
  const [flash, setFlash] = useState("");

  async function submit(e: import("react").FormEvent) {
    e.preventDefault();
    if (!notes.trim() || !user) return;
    
    try {
      const res = await addIncidentDb({
        data: {
          plot_id: plotId,
          type,
          notes: notes.trim(),
          reported_by: user.full_name
        }
      });
      if (res.ok) {
        setNotes("");
        toast.success("Incident broadcasted to management.");
        setFlash("Incident broadcasted to management.");
        fetchIncidents();
        setTimeout(() => setFlash(""), 3000);
      }
    } catch (err) {
      toast.error("Failed to report incident.");
    }
  }

  return (
    <section className="space-y-12 animate-in fade-in duration-700">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <div className="size-16 rounded-[1.5rem] bg-white p-1 shadow-md border border-slate-200/60 overflow-hidden shrink-0 flex items-center justify-center">
            {user?.profile_picture ? (
              <img src={user.profile_picture} alt={user.full_name} className="w-full h-full object-cover rounded-[1.2rem]" />
            ) : (
              <div className="w-full h-full rounded-[1.2rem] bg-red-100 flex items-center justify-center font-black text-red-700 italic text-xl">
                {user?.full_name?.charAt(0).toUpperCase() || "S"}
              </div>
            )}
          </div>
          <div className="space-y-1">
            <h2 className="text-3xl font-black tracking-tight text-slate-900 uppercase italic leading-none">Issue Protocol</h2>
            <p className="text-slate-500 text-xs font-bold uppercase tracking-widest opacity-60">Report field anomalies or urgent blockers immediately.</p>
          </div>
        </div>
      </header>

      <div className="grid gap-8 lg:grid-cols-5">
        <div className="lg:col-span-3">
          <form onSubmit={submit} className="bg-white rounded-[2.5rem] shadow-2xl shadow-slate-200/50 border border-slate-200/60 overflow-hidden">
            <div className="bg-red-600 px-8 py-5 flex items-center justify-between">
              <div className="flex items-center gap-3">
                 <AlertTriangle className="size-5 text-white" />
                 <span className="text-[10px] font-black text-white uppercase tracking-[0.2em]">Urgent Report Protocol</span>
              </div>
              <div className="size-2 rounded-full bg-white animate-pulse" />
            </div>
            <div className="p-10 space-y-8">
              {flash && <p className="rounded-2xl bg-emerald-50 px-5 py-4 text-sm text-emerald-700 border border-emerald-100 font-black uppercase tracking-tight animate-in slide-in-from-top-2">🚩 {flash}</p>}
              
              <div className="space-y-6">
                <label className="block space-y-2">
                   <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Anomaly Type</span>
                   <div className="grid grid-cols-2 gap-3">
                      {(["Pest Outbreak", "Weather Damage", "Broken Tools", "Other"] as const).map((t) => (
                        <button
                          type="button"
                          key={t}
                          onClick={() => setType(t)}
                          className={`h-12 rounded-2xl border text-[10px] font-black uppercase tracking-widest transition-all ${type === t ? "bg-red-600 text-white border-red-600 shadow-xl shadow-red-600/20" : "bg-slate-50 text-slate-400 border-slate-100 hover:border-red-200 hover:text-red-500"}`}
                        >
                          {t}
                        </button>
                      ))}
                    </div>
                </label>
                
                <label className="block space-y-2">
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Field Observations</span>
                  <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={5} className="w-full rounded-[1.5rem] border border-slate-200 bg-slate-50/50 p-6 text-sm font-bold focus:ring-4 focus:ring-red-600/10 focus:border-red-600 outline-none transition-all" placeholder="Detail the situation and requirements..." />
                </label>
              </div>

              <button type="submit" className="h-16 w-full rounded-[1.5rem] bg-red-600 text-sm font-black uppercase tracking-[0.3em] text-white hover:bg-red-700 shadow-2xl shadow-red-600/30 transition-all active:scale-[0.98] flex items-center justify-center gap-3">
                <Flag className="size-5" />
                Transmit Flag
              </button>
            </div>
          </form>
        </div>

        <div className="lg:col-span-2 space-y-6">
           <div className="flex items-center gap-3">
              <div className="size-10 rounded-2xl bg-slate-900 flex items-center justify-center text-white">
                <History className="size-5" />
              </div>
              <h3 className="text-xs font-black text-slate-900 uppercase tracking-[0.2em]">Latest Sector Alerts</h3>
              <div className="flex-1 h-px bg-slate-100" />
           </div>
           
           <div className="space-y-4 max-h-[500px] overflow-y-auto pr-2 custom-scrollbar">
              {incidents.map((i) => (
                <div key={i.id} className="bg-white rounded-[2rem] p-6 border border-slate-100 shadow-xl shadow-slate-200/50 relative overflow-hidden group">
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-[9px] font-black text-red-600 uppercase bg-red-50 px-3 py-1 rounded-lg border border-red-100">{i.type}</span>
                    <span className="text-[9px] font-black text-slate-300 uppercase tracking-widest">{safeDateFormat(i.reported_at, 'hh:mm aa')}</span>
                  </div>
                  <p className="text-sm text-slate-700 font-bold leading-relaxed">{i.notes}</p>
                </div>
              ))}
              {loading && <div className="text-xs text-slate-400 text-center py-20 animate-pulse font-black tracking-[0.3em] uppercase italic">Fetching Reports...</div>}
              {!loading && incidents.length === 0 && (
                <div className="py-20 text-center bg-slate-50 rounded-[2rem] border border-dashed border-slate-200">
                   <ShieldAlert className="size-10 text-slate-200 mx-auto mb-3" />
                   <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Sector conditions nominal</p>
                </div>
              )}
           </div>
        </div>
      </div>
    </section>
  );
}

export function IncidentsAdmin() {
  const [incidents, setIncidents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [actingId, setActingId] = useState<number | null>(null);
  const [showReport, setShowReport] = useState(false);
  const [users, setUsers] = useState<any[]>([]);

  const load = async () => {
    setLoading(true);
    try {
      const [incRes, userRes] = await Promise.all([getIncidents(), getAllUsers()]);
      if (incRes.ok) setIncidents(incRes.incidents || []);
      if (userRes.ok && userRes.users) setUsers(userRes.users);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const handleAcknowledge = async (id: number) => {
    setActingId(id);
    try {
      const res = await acknowledgeIncidentDb({ data: { id } });
      if (res.ok) {
        toast.success("Incident marked as acknowledged.");
        load();
      } else {
        toast.error(res.error || "Failed to acknowledge incident.");
      }
    } catch (err) {
      toast.error("Network error while updating incident.");
    } finally {
      setActingId(null);
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm("Are you sure you want to permanently delete this incident record?")) return;
    
    setActingId(id);
    try {
      const res = await deleteIncidentDb({ data: { id } });
      if (res.ok) {
        toast.success("Incident record deleted.");
        load();
      } else {
        toast.error(res.error || "Failed to delete incident.");
      }
    } catch (err) {
      toast.error("Network error while deleting incident.");
    } finally {
      setActingId(null);
    }
  };

  return (
    <section className="space-y-12 animate-in fade-in duration-700">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-1">
          <h2 className="text-3xl font-black tracking-tight text-slate-900 uppercase italic leading-none">Critical Monitoring</h2>
          <p className="text-slate-500 text-xs font-bold uppercase tracking-widest opacity-60">System-wide safety alerts and operational blockers.</p>
        </div>
        <button 
          onClick={() => setShowReport(true)}
          disabled={incidents.length === 0}
          className="group relative h-12 px-8 overflow-hidden rounded-2xl bg-slate-900 text-[10px] font-black uppercase tracking-[0.2em] text-white shadow-xl shadow-slate-900/10 hover:bg-red-600 transition-all active:scale-[0.98] flex items-center gap-2"
        >
          <Download className="size-4" />
          Safety Audit Report
        </button>
      </header>
      <div className="grid gap-6 md:grid-cols-2">
        {incidents.map((i) => {
          const reporter = users.find((u: any) => u.full_name === i.reported_by);
          const profilePic = reporter?.profile_picture;
          return (
            <article key={i.id} className={`bg-white rounded-[2.5rem] p-8 shadow-2xl shadow-slate-200/50 border border-slate-100 flex flex-col justify-between transition-all group border-l-[12px] ${i.status === 'Acknowledged' ? 'border-l-emerald-500 opacity-80 grayscale-[0.5]' : 'border-l-red-500'}`}>
              <div>
                <div className="flex items-center justify-between mb-6">
                  <div className="flex items-center gap-2">
                     <span className={`text-[9px] font-black uppercase tracking-widest px-3 py-1 rounded-lg border shadow-sm ${i.status === 'Acknowledged' ? 'bg-emerald-50 text-emerald-700 border-emerald-100' : 'bg-red-50 text-red-600 border-red-100 animate-pulse'}`}>
                      {i.status === 'Acknowledged' ? 'Resolved' : i.type}
                     </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-[10px] font-black text-slate-300 uppercase tracking-widest">{safeDateFormat(i.reported_at, 'dd MMM yyyy, p')}</span>
                    <button 
                      onClick={() => handleDelete(i.id)}
                      disabled={actingId === i.id}
                      className="p-2 rounded-xl text-slate-200 hover:bg-red-50 hover:text-red-500 transition-all opacity-0 group-hover:opacity-100 focus:opacity-100 disabled:opacity-50"
                    >
                      <Trash2 className="size-5" />
                    </button>
                  </div>
                </div>
                <p className="text-xs font-black text-emerald-600 uppercase tracking-[0.2em] mb-3 flex items-center gap-2"><MapPin className="size-3.5" /> {i.plot_code || i.plot_name}</p>
                <h4 className="text-lg font-black text-slate-800 leading-relaxed uppercase italic mb-4">"{i.notes}"</h4>
              </div>
              <div className="mt-8 pt-6 border-t border-slate-50 flex items-center justify-between">
                 <div className="flex items-center gap-3">
                    {profilePic ? (
                      <img src={profilePic} alt={i.reported_by} className="size-10 rounded-2xl object-cover border border-slate-200 shadow-md shrink-0" />
                    ) : (
                      <div className="size-10 rounded-2xl bg-slate-100 flex items-center justify-center text-[11px] font-black text-slate-400 uppercase italic shadow-inner border border-slate-200 shrink-0">
                        {i.reported_by?.charAt(0).toUpperCase()}
                      </div>
                    )}
                    <div>
                       <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Logged by Personnel</p>
                       <p className="text-xs font-black text-slate-700 uppercase italic">{i.reported_by}</p>
                    </div>
                 </div>
                 {i.status !== 'Acknowledged' && (
                   <button 
                    onClick={() => handleAcknowledge(i.id)}
                    disabled={actingId === i.id}
                    className="h-10 px-5 rounded-xl bg-slate-900 text-[10px] font-black text-white uppercase tracking-[0.2em] hover:bg-emerald-600 transition-all active:scale-95 shadow-xl shadow-slate-900/10 flex items-center gap-2"
                   >
                     {actingId === i.id ? "Authorizing..." : (
                       <>
                          <CheckSquare className="size-3.5" />
                          Acknowledge
                       </>
                     )}
                   </button>
                 )}
              </div>
            </article>
          );
        })}
        {loading && <div className="col-span-full py-32 text-center text-xs text-slate-400 animate-pulse font-black tracking-[0.3em] uppercase italic">Authorizing Safety Audit Sync...</div>}
        {!loading && incidents.length === 0 && (
           <div className="col-span-full py-32 text-center bg-white rounded-[3rem] border border-dashed border-slate-200 shadow-inner">
              <ShieldAlert className="size-16 text-slate-100 mx-auto mb-6" />
              <p className="text-xs font-black text-slate-300 uppercase tracking-[0.3em]">Operational landscape clear · No critical flags</p>
           </div>
        )}
      </div>

      {showReport && (
        <IncidentReport
          data={incidents}
          onClose={() => setShowReport(false)}
        />
      )}
    </section>
  );
}

export function IncidentReport({ data, onClose }: any) {
  const [exporting, setExporting] = useState(false);
  const [exported, setExported] = useState(false);

  const handleExport = async () => {
    const input = document.getElementById('incident-report-content');
    if (!input) return;

    setExporting(true);
    try {
      await new Promise(r => setTimeout(r, 400));
      const canvas = await html2canvas(input, {
        scale: 3,
        useCORS: true,
        backgroundColor: '#ffffff',
        onclone: (clonedDoc) => {
          const styleTags = clonedDoc.getElementsByTagName('style');
          for (let i = styleTags.length - 1; i >= 0; i--) styleTags[i].remove();
          const linkTags = clonedDoc.getElementsByTagName('link');
          for (let i = linkTags.length - 1; i >= 0; i--) {
            if (linkTags[i].rel === 'stylesheet') linkTags[i].remove();
          }
        }
      });
      
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const imgProps = pdf.getImageProperties(imgData);
      const contentWidth = pdfWidth - 20;
      const contentHeight = (imgProps.height * contentWidth) / imgProps.width;
      
      pdf.addImage(imgData, 'PNG', 10, 10, contentWidth, contentHeight);
      pdf.save(`EstateTrack-Incidents-Report-${format(new Date(), 'yyyyMMdd')}.pdf`);
      
      setExported(true);
      setTimeout(() => setExported(false), 3000);
    } catch (error) {
      console.error(error);
      toast.error("Export failed.");
    } finally {
      setExporting(false);
    }
  };

  const pendingCount = data.filter((i: any) => i.status !== 'Acknowledged').length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl shadow-2xl max-w-5xl w-full overflow-hidden animate-in zoom-in-95 duration-300 my-auto">
        <div className="flex items-center justify-between px-8 py-4 border-b border-slate-100 bg-slate-50/50">
          <div className="flex items-center gap-2">
            <div className="size-8 rounded-lg bg-red-600 flex items-center justify-center text-white">
              <ShieldAlert className="size-4" />
            </div>
            <h3 className="font-bold text-slate-800 uppercase tracking-tight">Incident Report Preview</h3>
          </div>
          <div className="flex items-center gap-3">
            <button 
              onClick={handleExport}
              disabled={exporting}
              className={`flex items-center gap-2 px-6 py-2.5 rounded-xl text-xs font-bold uppercase tracking-widest transition-all ${exported ? 'bg-emerald-100 text-emerald-700' : 'bg-red-600 text-white hover:bg-red-700'}`}
            >
              {exporting ? 'Generating...' : exported ? 'Report Saved' : 'Export PDF'}
            </button>
            <button onClick={onClose} className="p-2 hover:bg-slate-200 rounded-full transition-colors text-slate-400">
              <X className="size-5" />
            </button>
          </div>
        </div>

        <div 
          id="incident-report-content" 
          style={{ 
            padding: '60px', 
            backgroundColor: '#ffffff', 
            color: '#0f172a', 
            fontFamily: 'sans-serif',
            width: '100%',
            boxSizing: 'border-box'
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '60px' }}>
            <div>
              <h1 style={{ fontSize: '32px', fontWeight: '900', color: '#dc2626', margin: 0, letterSpacing: '-0.02em' }}>ESTATETRACK</h1>
              <p style={{ fontSize: '14px', fontWeight: '700', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.3em', margin: '4px 0 24px 0' }}>Security & Safety Core</p>
              <div style={{ fontSize: '14px', color: '#64748b', fontWeight: '500', lineHeight: '1.5' }}>
                <p style={{ margin: 0 }}>Incident Management Office</p>
                <p style={{ margin: 0 }}>Operational Audit</p>
              </div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <h2 style={{ fontSize: '12px', fontWeight: '900', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.2em', margin: 0 }}>Report Status</h2>
              <p style={{ fontSize: '24px', fontWeight: '900', color: '#dc2626', margin: '4px 0 0 0', textTransform: 'uppercase' }}>Critical Alerts</p>
              <p style={{ fontSize: '14px', fontWeight: '600', color: '#64748b', margin: '8px 0 0 0' }}>Generated: {format(new Date(), 'PPP p')}</p>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '20px', marginBottom: '60px' }}>
            <div style={{ backgroundColor: '#fef2f2', padding: '24px', borderRadius: '24px', border: '1px solid #fee2e2' }}>
              <p style={{ fontSize: '11px', fontWeight: '800', color: '#dc2626', textTransform: 'uppercase', letterSpacing: '0.1em', margin: 0 }}>Total Logs</p>
              <p style={{ fontSize: '28px', fontWeight: '900', color: '#991b1b', margin: '8px 0 0 0' }}>{data.length}</p>
            </div>
            <div style={{ backgroundColor: '#fffbeb', padding: '24px', borderRadius: '24px', border: '1px solid #fef3c7' }}>
              <p style={{ fontSize: '11px', fontWeight: '800', color: '#b45309', textTransform: 'uppercase', letterSpacing: '0.1em', margin: 0 }}>Unresolved</p>
              <p style={{ fontSize: '28px', fontWeight: '900', color: '#92400e', margin: '8px 0 0 0' }}>{pendingCount}</p>
            </div>
            <div style={{ backgroundColor: '#f0fdf4', padding: '24px', borderRadius: '24px', border: '1px solid #dcfce7' }}>
              <p style={{ fontSize: '11px', fontWeight: '800', color: '#059669', textTransform: 'uppercase', letterSpacing: '0.1em', margin: 0 }}>Resolution Rate</p>
              <p style={{ fontSize: '28px', fontWeight: '900', color: '#065f46', margin: '8px 0 0 0' }}>{Math.round(((data.length - pendingCount) / Math.max(1, data.length)) * 100)}%</p>
            </div>
          </div>

          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead>
              <tr style={{ backgroundColor: '#0f172a' }}>
                <th style={{ padding: '16px 24px', fontSize: '11px', fontWeight: '800', color: '#ffffff', textTransform: 'uppercase', letterSpacing: '0.1em', borderRadius: '12px 0 0 0' }}>Incident Details</th>
                <th style={{ padding: '16px 24px', fontSize: '11px', fontWeight: '800', color: '#ffffff', textTransform: 'uppercase', letterSpacing: '0.1em' }}>Plot</th>
                <th style={{ padding: '16px 24px', fontSize: '11px', fontWeight: '800', color: '#ffffff', textTransform: 'uppercase', letterSpacing: '0.1em' }}>Status</th>
                <th style={{ padding: '16px 24px', fontSize: '11px', fontWeight: '800', color: '#ffffff', textTransform: 'uppercase', letterSpacing: '0.1em', textAlign: 'right', borderRadius: '0 12px 0 0' }}>Reporter</th>
              </tr>
            </thead>
            <tbody>
              {data.map((i: any, index: number) => (
                <tr key={i.id} style={{ borderBottom: '1px solid #f1f5f9', backgroundColor: index % 2 === 0 ? '#ffffff' : '#fcfdfe' }}>
                  <td style={{ padding: '20px 24px' }}>
                    <p style={{ fontSize: '14px', fontWeight: '800', color: '#1e293b', margin: 0 }}>{i.type}</p>
                    <p style={{ fontSize: '12px', color: '#64748b', margin: '4px 0 8px 0', lineHeight: '1.4' }}>{i.notes}</p>
                    <p style={{ fontSize: '10px', color: '#94a3b8', fontWeight: '600' }}>{safeDateFormat(i.reported_at, 'dd MMM yyyy, hh:mm aa')}</p>
                  </td>
                  <td style={{ padding: '20px 24px' }}>
                    <span style={{ fontSize: '12px', fontWeight: '800', color: '#b45309', backgroundColor: '#fffbeb', padding: '4px 8px', borderRadius: '6px' }}>{i.plot_code || i.plot_name}</span>
                  </td>
                  <td style={{ padding: '20px 24px' }}>
                    <span style={{ fontSize: '10px', fontWeight: '900', textTransform: 'uppercase', padding: '4px 8px', borderRadius: '6px', backgroundColor: i.status === 'Acknowledged' ? '#ecfdf5' : '#fef2f2', color: i.status === 'Acknowledged' ? '#059669' : '#dc2626' }}>
                      {i.status}
                    </span>
                  </td>
                  <td style={{ padding: '20px 24px', textAlign: 'right', fontSize: '12px', fontWeight: '700', color: '#475569' }}>
                    {i.reported_by}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div style={{ marginTop: '80px', paddingTop: '40px', borderTop: '2px solid #f1f5f9', textAlign: 'center' }}>
            <p style={{ fontSize: '12px', fontWeight: '800', color: '#cbd5e1', textTransform: 'uppercase', letterSpacing: '0.4em', margin: 0 }}>EstateTrack Operational Audit</p>
            <p style={{ fontSize: '11px', color: '#94a3b8', marginTop: '8px' }}>Critical incident records are monitored in real-time. This is a system-generated audit report.</p>
          </div>
        </div>
      </div>
    </div>
  );
}

export function ActivityReport() {
  const plots = useEstate((s) => s.plots);
  const [tasks, setTasks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showReport, setShowReport] = useState(false);

  useEffect(() => {
    async function load() {
      const res = await getTasks();
      if (res.ok && res.tasks) setTasks(res.tasks);
      setLoading(false);
    }
    load();
  }, []);

  const rows = useMemo(() =>
    plots.map((p) => {
      const t = tasks.filter((x) => x.plot_id === p.id);
      const completed = t.filter((x) => x.status === "Completed").length;
      const overdue = t.filter((x) => x.status === "Pending" && new Date(x.due_date) < new Date()).length;
      const pending = t.filter((x) => x.status === "Pending" && new Date(x.due_date) >= new Date()).length;
      const total = Math.max(1, t.length);
      return { p, completed, overdue, pending, total, count: t.length };
    }),
    [tasks, plots],
  );

  const allCompleted = tasks.filter((t) => t.status === "Completed").length;
  const allOverdue = tasks.filter((t) => t.status === "Pending" && new Date(t.due_date) < new Date()).length;

  return (
    <section className="space-y-12 animate-in fade-in duration-700">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-1">
          <h2 className="text-3xl font-black tracking-tight text-slate-900 uppercase italic leading-none">Efficiency Audit</h2>
          <p className="text-slate-500 text-xs font-bold uppercase tracking-widest opacity-60">Summary of operational KPIs and completion metrics.</p>
        </div>
        <button 
          onClick={() => setShowReport(true)}
          className="h-12 px-6 rounded-2xl bg-slate-900 text-white text-[10px] font-black uppercase tracking-[0.2em] shadow-xl shadow-slate-900/10 hover:bg-emerald-600 transition-all flex items-center gap-2"
        >
          <FileText className="size-4" /> Audit Report
        </button>
      </header>

      <div className="grid gap-4 md:grid-cols-3">
        <div className="p-8 rounded-[2.5rem] border border-slate-100 bg-white shadow-xl shadow-slate-200/50 flex flex-col justify-center">
           <p className="text-[10px] uppercase font-black tracking-[0.2em] text-emerald-600 mb-2 flex items-center gap-2"><CheckSquare className="size-4" /> Operations Finalized</p>
           <p className="text-4xl font-black text-slate-900 tracking-tighter">{allCompleted.toString()}</p>
        </div>
        <div className="p-8 rounded-[2.5rem] border border-slate-100 bg-white shadow-xl shadow-slate-200/50 flex flex-col justify-center">
           <p className="text-[10px] uppercase font-black tracking-[0.2em] text-red-600 mb-2 flex items-center gap-2"><AlertTriangle className="size-4" /> Flags Delayed</p>
           <p className="text-4xl font-black text-slate-900 tracking-tighter">{allOverdue.toString()}</p>
        </div>
        <div className="p-8 rounded-[2.5rem] border border-slate-100 bg-slate-900 text-white shadow-xl shadow-slate-900/20 flex flex-col justify-center">
           <p className="text-[10px] uppercase font-black tracking-[0.2em] text-slate-400 mb-2 flex items-center gap-2"><ListChecks className="size-4" /> Total Directive Load</p>
           <p className="text-4xl font-black tracking-tighter">{tasks.length.toString()}</p>
        </div>
      </div>

      <div className="bg-white rounded-[3rem] p-12 border border-slate-100 shadow-2xl shadow-slate-200/50 space-y-12">
        <h3 className="text-xs font-black text-slate-900 uppercase tracking-[0.3em] text-center italic">Performance per Sector (Completion Payload)</h3>
        <div className="grid gap-16">
           {rows.map(({ p, completed, overdue, pending, total, count }) => (
             <div key={p.id} className="group">
               <div className="mb-6 flex items-end justify-between">
                 <div className="space-y-1">
                    <p className="text-[10px] font-black text-emerald-600 uppercase tracking-tighter leading-none">{p.code}</p>
                    <p className="text-xl font-black text-slate-800 leading-none uppercase italic">{p.name}</p>
                 </div>
                 <div className="text-right">
                    <span className="text-3xl font-black text-slate-900 leading-none tracking-tighter">{Math.round((completed / total) * 100)}%</span>
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none mt-2">{completed} / {count} Missions Verified</p>
                 </div>
               </div>
               <div className="h-4 w-full overflow-hidden rounded-full bg-slate-50 border border-slate-100 p-0.5 shadow-inner flex">
                 <div className="h-full bg-gradient-to-r from-emerald-400 to-emerald-600 shadow-[0_0_15px_rgba(16,185,129,0.4)] transition-all duration-1000 shrink-0" style={{ width: `${(completed / total) * 100}%` }} />
                 <div className="h-full bg-amber-400 shadow-[0_0_15px_rgba(251,191,36,0.4)] transition-all duration-1000 shrink-0" style={{ width: `${(pending / total) * 100}%` }} />
                 <div className="h-full bg-red-500 shadow-[0_0_15px_rgba(239,68,68,0.4)] transition-all duration-1000 shrink-0" style={{ width: `${(overdue / total) * 100}%` }} />
               </div>
               <div className="mt-6 flex flex-wrap gap-8 text-[10px] font-black text-slate-400 uppercase tracking-widest">
                 <span className="flex items-center gap-2"><div className="size-2 rounded-full bg-emerald-500" /> {completed} Resolved Missions</span>
                 <span className="flex items-center gap-2"><div className="size-2 rounded-full bg-amber-400" /> {pending} Ongoing Tasks</span>
                 <span className="flex items-center gap-2"><div className="size-2 rounded-full bg-red-500" /> {overdue} Critical Delays</span>
               </div>
             </div>
           ))}
        </div>
        {loading && <p className="text-center text-xs text-slate-400 animate-pulse font-black tracking-[0.3em] uppercase italic py-16">Aggregating Field Performance Metrics...</p>}
      </div>

      {showReport && (
        <EfficiencyAuditReport
          data={rows}
          tasks={tasks}
          onClose={() => setShowReport(false)}
        />
      )}
    </section>
  );
}

export function EfficiencyAuditReport({ data, tasks, onClose }: any) {
  const [exporting, setExporting] = useState(false);
  const [exported, setExported] = useState(false);

  const handleExport = async () => {
    const input = document.getElementById('efficiency-audit-content');
    if (!input) return;

    setExporting(true);
    try {
      await new Promise(r => setTimeout(r, 400));
      const canvas = await html2canvas(input, {
        scale: 3,
        useCORS: true,
        backgroundColor: '#ffffff',
        onclone: (clonedDoc) => {
          const styleTags = clonedDoc.getElementsByTagName('style');
          for (let i = styleTags.length - 1; i >= 0; i--) styleTags[i].remove();
          const linkTags = clonedDoc.getElementsByTagName('link');
          for (let i = linkTags.length - 1; i >= 0; i--) {
            if (linkTags[i].rel === 'stylesheet') linkTags[i].remove();
          }
        }
      });
      
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const imgProps = pdf.getImageProperties(imgData);
      const contentWidth = pdfWidth - 20;
      const contentHeight = (imgProps.height * contentWidth) / imgProps.width;
      
      pdf.addImage(imgData, 'PNG', 10, 10, contentWidth, contentHeight);
      pdf.save(`EstateTrack-Efficiency-Report-${format(new Date(), 'yyyyMMdd')}.pdf`);
      
      setExported(true);
      setTimeout(() => setExported(false), 3000);
    } catch (error) {
      console.error(error);
      toast.error("Export failed.");
    } finally {
      setExporting(false);
    }
  };

  const allCompleted = tasks.filter((t: any) => t.status === "Completed").length;
  const allOverdue = tasks.filter((t: any) => t.status === "Pending" && new Date(t.due_date) < new Date()).length;
  const allPending = tasks.filter((t: any) => t.status === "Pending" && new Date(t.due_date) >= new Date()).length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl shadow-2xl max-w-5xl w-full overflow-hidden animate-in zoom-in-95 duration-300 my-auto">
        <div className="flex items-center justify-between px-8 py-4 border-b border-slate-100 bg-slate-50/50">
          <div className="flex items-center gap-2">
            <div className="size-8 rounded-lg bg-blue-600 flex items-center justify-center text-white">
              <ClipboardCheck className="size-4" />
            </div>
            <h3 className="font-bold text-slate-800 uppercase tracking-tight">Efficiency Audit Preview</h3>
          </div>
          <div className="flex items-center gap-3">
            <button 
              onClick={handleExport}
              disabled={exporting}
              className={`flex items-center gap-2 px-6 py-2.5 rounded-xl text-xs font-bold uppercase tracking-widest transition-all ${exported ? 'bg-emerald-100 text-emerald-700' : 'bg-blue-600 text-white hover:bg-blue-700'}`}
            >
              {exporting ? 'Generating...' : exported ? 'Audit Saved' : 'Export PDF Audit'}
            </button>
            <button onClick={onClose} className="p-2 hover:bg-slate-200 rounded-full transition-colors text-slate-400">
              <X className="size-5" />
            </button>
          </div>
        </div>

        <div id="efficiency-audit-content" style={{ padding: '60px', backgroundColor: '#ffffff', color: '#0f172a', fontFamily: 'sans-serif', width: '100%', boxSizing: 'border-box' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '60px' }}>
            <div>
              <h1 style={{ fontSize: '32px', fontWeight: '900', color: '#2563eb', margin: 0, letterSpacing: '-0.02em' }}>ESTATETRACK</h1>
              <p style={{ fontSize: '14px', fontWeight: '700', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.3em', margin: '4px 0 24px 0' }}>Field Efficiency Core</p>
              <div style={{ fontSize: '14px', color: '#64748b', fontWeight: '500', lineHeight: '1.5' }}>
                <p style={{ margin: 0 }}>Estate Management Office</p>
                <p style={{ margin: 0 }}>Performance Compliance Audit</p>
              </div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <h2 style={{ fontSize: '12px', fontWeight: '900', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.2em', margin: 0 }}>Audit Type</h2>
              <p style={{ fontSize: '24px', fontWeight: '900', color: '#2563eb', margin: '4px 0 0 0', textTransform: 'uppercase' }}>Directive Efficiency</p>
              <p style={{ fontSize: '14px', fontWeight: '600', color: '#64748b', margin: '8px 0 0 0' }}>Generated: {format(new Date(), 'PPP p')}</p>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '20px', marginBottom: '60px' }}>
            <div style={{ backgroundColor: '#f0fdf4', padding: '24px', borderRadius: '24px', border: '1px solid #dcfce7' }}>
              <p style={{ fontSize: '11px', fontWeight: '800', color: '#059669', textTransform: 'uppercase', letterSpacing: '0.1em', margin: 0 }}>Resolved Missions</p>
              <p style={{ fontSize: '28px', fontWeight: '900', color: '#064e3b', margin: '8px 0 0 0' }}>{allCompleted}</p>
            </div>
            <div style={{ backgroundColor: '#fef2f2', padding: '24px', borderRadius: '24px', border: '1px solid #fee2e2' }}>
              <p style={{ fontSize: '11px', fontWeight: '800', color: '#dc2626', textTransform: 'uppercase', letterSpacing: '0.1em', margin: 0 }}>Critical Delays</p>
              <p style={{ fontSize: '28px', fontWeight: '900', color: '#991b1b', margin: '8px 0 0 0' }}>{allOverdue}</p>
            </div>
            <div style={{ backgroundColor: '#f8fafc', padding: '24px', borderRadius: '24px', border: '1px solid #f1f5f9' }}>
              <p style={{ fontSize: '11px', fontWeight: '800', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.1em', margin: 0 }}>Directive Load</p>
              <p style={{ fontSize: '28px', fontWeight: '900', color: '#0f172a', margin: '8px 0 0 0' }}>{tasks.length}</p>
            </div>
          </div>

          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead>
              <tr style={{ backgroundColor: '#0f172a' }}>
                <th style={{ padding: '16px 24px', fontSize: '11px', fontWeight: '800', color: '#ffffff', textTransform: 'uppercase', letterSpacing: '0.1em', borderRadius: '12px 0 0 0' }}>Sector / Plot</th>
                <th style={{ padding: '16px 24px', fontSize: '11px', fontWeight: '800', color: '#ffffff', textTransform: 'uppercase', letterSpacing: '0.1em', textAlign: 'right' }}>Directives</th>
                <th style={{ padding: '16px 24px', fontSize: '11px', fontWeight: '800', color: '#ffffff', textTransform: 'uppercase', letterSpacing: '0.1em', textAlign: 'right' }}>Status Breakdown</th>
                <th style={{ padding: '16px 24px', fontSize: '11px', fontWeight: '800', color: '#ffffff', textTransform: 'uppercase', letterSpacing: '0.1em', textAlign: 'right', borderRadius: '0 12px 0 0' }}>Efficiency Score</th>
              </tr>
            </thead>
            <tbody>
              {data.map((row: any, index: number) => (
                <tr key={row.p.id} style={{ borderBottom: '1px solid #f1f5f9', backgroundColor: index % 2 === 0 ? '#ffffff' : '#fcfdfe' }}>
                  <td style={{ padding: '20px 24px' }}>
                    <p style={{ fontSize: '14px', fontWeight: '900', color: '#1e293b', margin: 0 }}>{row.p.name}</p>
                    <p style={{ fontSize: '10px', color: '#64748b', fontWeight: '800', textTransform: 'uppercase', letterSpacing: '0.05em', marginTop: '4px' }}>{row.p.code}</p>
                  </td>
                  <td style={{ padding: '20px 24px', textAlign: 'right', fontSize: '14px', fontWeight: '700', color: '#64748b' }}>
                    {row.count} Total
                  </td>
                  <td style={{ padding: '20px 24px', textAlign: 'right' }}>
                    <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end', fontSize: '10px', fontWeight: '800', textTransform: 'uppercase' }}>
                      <span style={{ color: '#059669' }}>{row.completed} Res</span>
                      <span style={{ color: '#b45309' }}>{row.pending} Ong</span>
                      <span style={{ color: '#dc2626' }}>{row.overdue} Del</span>
                    </div>
                  </td>
                  <td style={{ padding: '20px 24px', textAlign: 'right' }}>
                    <p style={{ fontSize: '18px', fontWeight: '900', color: row.completed / row.total > 0.7 ? '#059669' : '#1e293b', margin: 0 }}>
                      {Math.round((row.completed / row.total) * 100)}%
                    </p>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div style={{ marginTop: '80px', paddingTop: '40px', borderTop: '2px solid #f1f5f9', textAlign: 'center' }}>
            <p style={{ fontSize: '12px', fontWeight: '800', color: '#cbd5e1', textTransform: 'uppercase', letterSpacing: '0.4em', margin: 0 }}>EstateTrack Operational Audit</p>
            <p style={{ fontSize: '11px', color: '#94a3b8', marginTop: '8px' }}>This report evaluates directive completion efficiency across plantation sectors. System generated record.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
