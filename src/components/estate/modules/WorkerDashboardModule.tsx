import { useEffect, useState } from "react";
import { getWorkerDashboardStats } from "@/lib/api/dashboard.functions";
import { useCurrentUser } from "@/lib/auth-store";
import { 
  Sprout, 
  CheckSquare, 
  History,
  ChevronRight,
  AlertTriangle,
  CloudSun,
  RefreshCw,
  MapPin
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "@tanstack/react-router";
import { format } from "date-fns";

export function WorkerDashboardModule() {
  const user = useCurrentUser();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = async () => {
    if (!user?.id) return;
    setLoading(true);
    setError(null);
    try {
      const res = await getWorkerDashboardStats({ 
        data: { userId: Number(user.id) }
      });
      if (res.ok) {
        setData(res);
      } else {
        setError(res.error || "Failed to load dashboard data.");
      }
    } catch (err: any) {
      console.error("Dashboard Fetch Error:", err);
      setError(`Connection Error: ${err?.message || "Unknown error"}.`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [user?.id]);

  if (error) {
    return (
      <div className="flex h-[60vh] flex-col items-center justify-center text-center p-8">
        <div className="mb-6 rounded-[2rem] bg-red-50 p-8">
          <AlertTriangle className="size-16 text-red-600" />
        </div>
        <h3 className="text-2xl font-black text-slate-800 uppercase tracking-tight italic">Registry Error</h3>
        <p className="text-sm text-slate-500 max-w-md mt-3 font-bold uppercase tracking-widest">{error}</p>
        <button 
          onClick={fetchData} 
          className="mt-10 h-14 px-10 bg-slate-900 text-white rounded-2xl font-black uppercase tracking-[0.2em] shadow-xl shadow-slate-900/10 hover:bg-amber-600 transition-all active:scale-95"
        >
          Re-establish Sync
        </button>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between mb-2">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-10 w-32" />
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          {[1, 2].map((i) => (
            <Skeleton key={i} className="h-32 w-full rounded-2xl" />
          ))}
        </div>
        <Skeleton className="h-24 w-full rounded-2xl" />
        <Skeleton className="h-[400px] w-full rounded-2xl" />
      </div>
    );
  }

  const stats = data?.stats;
  const totalPlannedTasks = Number(stats?.pendingTasks || 0) + Number(stats?.completedTasksToday || 0);
  const taskProgress = totalPlannedTasks > 0 ? Math.round((Number(stats?.completedTasksToday) / totalPlannedTasks) * 100) : 0;

  return (
    <div className="space-y-12 animate-in fade-in duration-700">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <div className="px-3 py-1 bg-amber-600 text-white text-[10px] font-black uppercase rounded-lg tracking-[0.2em] shadow-lg shadow-amber-600/10">
              Field Op
            </div>
            <h2 className="text-3xl font-black text-slate-900 uppercase italic tracking-tight leading-none">Personal Queue</h2>
          </div>
          <p className="text-slate-500 text-sm font-bold uppercase tracking-widest opacity-60">Identity: <span className="text-amber-600 italic font-black">{user?.full_name}</span></p>
        </div>
        <div className="flex items-center gap-4">
           <div className="flex items-center gap-3 rounded-2xl bg-white border border-slate-100 p-2 pr-5 shadow-xl shadow-slate-200/50 h-14">
              <div className="h-10 w-10 rounded-xl bg-amber-50 flex items-center justify-center text-amber-600 border border-amber-100">
                <CloudSun className="size-6" />
              </div>
              <div>
                <p className="text-[9px] font-black text-slate-400 uppercase tracking-[0.2em] leading-none mb-1">Atmosphere</p>
                <p className="text-sm font-black text-slate-700 leading-none">{stats?.weather || "Sunny, 32°C"}</p>
              </div>
           </div>
           <button
             onClick={fetchData}
             className="h-14 w-14 rounded-2xl border border-slate-200 bg-white text-slate-500 hover:text-amber-600 hover:border-amber-200 transition-all active:rotate-180 flex items-center justify-center shadow-sm"
           >
             <RefreshCw className={`size-5 ${loading ? 'animate-spin' : ''}`} />
           </button>
        </div>
      </header>

      {/* Metric Cards */}
      <div className="grid gap-4 md:grid-cols-2">
        <StatCard 
          title="Mission Backlog" 
          value={stats?.pendingTasks} 
          icon={CheckSquare} 
          color="text-amber-600" 
          bg="bg-amber-50"
          to="/worker/tasks"
        />
        <StatCard 
          title="Daily Success" 
          value={stats?.completedTasksToday} 
          icon={CheckSquare} 
          color="text-blue-600" 
          bg="bg-blue-50"
          to="/worker/tasks"
        />
      </div>

      {/* Task Progress */}
      <div className="bg-white rounded-[2.5rem] p-10 border border-slate-100 shadow-xl shadow-slate-200/50">
        <div className="flex justify-between items-end mb-6">
           <div>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] mb-1.5">Productivity Velocity</p>
              <h3 className="text-2xl font-black text-slate-900 uppercase italic tracking-tight">Daily Task Completion</h3>
           </div>
           <div className="text-right">
              <p className="text-4xl font-black text-amber-600 tracking-tighter leading-none">{taskProgress}%</p>
              <p className="text-[9px] font-black text-slate-300 uppercase tracking-widest mt-2">Optimal Rate: 85%</p>
           </div>
        </div>
        <div className="h-4 w-full bg-slate-50 rounded-full border border-slate-100 overflow-hidden shadow-inner p-0.5">
           <div 
             className="h-full bg-gradient-to-r from-amber-400 to-amber-600 rounded-full shadow-[0_0_15px_rgba(217,119,6,0.3)] transition-all duration-1000 ease-out" 
             style={{ width: `${taskProgress}%` }}
           />
        </div>
      </div>

      {/* Recent History */}
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <div className="size-10 rounded-2xl bg-slate-900 flex items-center justify-center text-white">
            <History className="size-5" />
          </div>
          <h3 className="text-xs font-black text-slate-900 uppercase tracking-[0.2em]">Verified Yield Archive</h3>
          <div className="flex-1 h-px bg-slate-100" />
        </div>

        <div className="bg-white rounded-[2.5rem] shadow-2xl shadow-slate-200/50 border border-slate-200/60 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/30 text-left text-[10px] font-black uppercase tracking-widest text-slate-400">
                  <th className="px-8 py-5">Event Context</th>
                  <th className="px-8 py-5">Sector</th>
                  <th className="px-8 py-5 text-right">Net Yield</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {data?.recentHarvests?.map((h: any) => (
                  <tr key={h.id} className="group hover:bg-slate-50 transition-all duration-200">
                    <td className="px-8 py-6">
                      <p className="font-black text-slate-800 text-base uppercase italic">{format(new Date(h.logged_at), 'dd MMM yyyy')}</p>
                      <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1">Logged: {format(new Date(h.logged_at), 'hh:mm aa')}</p>
                    </td>
                    <td className="px-8 py-6">
                       <div className="flex items-center gap-2.5">
                          <div className="size-8 rounded-xl bg-slate-100 flex items-center justify-center text-slate-400"><MapPin className="size-4" /></div>
                          <span className="font-black text-slate-700 uppercase tracking-tighter">{h.plot_name}</span>
                       </div>
                    </td>
                    <td className="px-8 py-6 text-right">
                       <div className="inline-flex items-center gap-3 bg-emerald-50 px-5 py-2.5 rounded-2xl border border-emerald-100 shadow-sm">
                          <p className="text-xl font-black text-emerald-700 leading-none">{h.weight_kg} <span className="text-[10px] opacity-60">KG</span></p>
                          <div className="h-6 w-px bg-emerald-200" />
                          <p className="text-[10px] font-black text-emerald-600 uppercase tracking-widest">{h.bunches} Bunches</p>
                       </div>
                    </td>
                  </tr>
                ))}
                {(!data?.recentHarvests || data.recentHarvests.length === 0) && (
                  <tr>
                    <td colSpan={3} className="px-8 py-24 text-center">
                       <History className="size-12 text-slate-100 mx-auto mb-4" />
                       <p className="text-xs font-black text-slate-300 uppercase tracking-[0.3em]">No verified collection logs recorded</p>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({ title, value, icon: Icon, color, bg, to }: any) {
  return (
    <Link to={to} className="block transition-transform hover:scale-[1.02] active:scale-[0.98]">
      <Card className="rounded-[2.5rem] border-slate-100 shadow-xl shadow-slate-200/50 overflow-hidden h-full">
        <CardContent className="p-8">
          <div className="flex items-center gap-6">
            <div className={`size-16 rounded-[1.5rem] ${bg} flex items-center justify-center ${color} shadow-lg`}>
              <Icon className="size-8" />
            </div>
            <div>
              <p className="text-[10px] font-black text-slate-500 uppercase tracking-wider mb-1">{title}</p>
              <p className={`text-3xl font-black ${color} leading-none tracking-tighter`}>{value}</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
