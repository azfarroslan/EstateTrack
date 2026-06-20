import { useEffect, useState } from "react";
import { getSupervisorDashboardStats } from "@/lib/api/dashboard.functions";
import { useEstate } from "@/lib/estate-store";
import { useCurrentUser } from "@/lib/auth-store";
import { 
  Sprout, 
  Target, 
  Users, 
  RefreshCw, 
  AlertTriangle, 
  History,
  CloudSun,
  MapPin,
  ArrowRight,
  HardHat,
  ShieldAlert
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "@tanstack/react-router";
import { format } from "date-fns";

export function SupervisorDashboardModule() {
  const user = useCurrentUser();
  const { plots, activeSupervisorPlotId: activePlotId } = useEstate();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = async () => {
    if (!activePlotId) return;
    setLoading(true);
    setError(null);
    try {
      const res = await getSupervisorDashboardStats({ 
        data: {
          plotId: Number(activePlotId),
          userId: user?.id ? Number(user.id) : undefined
        }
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
  }, [activePlotId]);

  if (!activePlotId) {
    return (
      <div className="flex h-[60vh] flex-col items-center justify-center text-center p-8 bg-white rounded-[3rem] border border-dashed border-slate-200 shadow-inner">
        <MapPin className="size-16 text-slate-100 mb-6" />
        <h3 className="text-xl font-black text-slate-400 uppercase tracking-[0.2em]">Operational Deadzone</h3>
        <p className="text-sm text-slate-400 mt-2 max-w-xs font-bold uppercase tracking-widest leading-relaxed">No sectors are currently assigned to your supervisor credentials.</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex h-[60vh] flex-col items-center justify-center text-center p-8">
        <div className="mb-6 rounded-[2rem] bg-red-50 p-8">
          <AlertTriangle className="size-16 text-red-600" />
        </div>
        <h3 className="text-2xl font-black text-slate-800 uppercase tracking-tight italic">Protocol Error</h3>
        <p className="text-sm text-slate-500 max-w-md mt-3 font-bold uppercase tracking-widest">{error}</p>
        <button 
          onClick={fetchData} 
          className="mt-10 h-14 px-10 bg-slate-900 text-white rounded-2xl font-black uppercase tracking-[0.2em] shadow-xl shadow-slate-900/10 hover:bg-emerald-600 transition-all active:scale-95"
        >
          Retry Data Sync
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
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-32 w-full rounded-2xl" />
          ))}
        </div>
        <div className="grid gap-6 md:grid-cols-3">
           <Skeleton className="h-96 w-full rounded-2xl" />
           <Skeleton className="h-96 w-full col-span-2 rounded-2xl" />
        </div>
      </div>
    );
  }

  const stats = data?.stats;
  const plot = plots.find(p => p.id === activePlotId);

  return (
    <div className="space-y-12 animate-in fade-in duration-700">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <div className="px-3 py-1 bg-emerald-600 text-white text-[10px] font-black uppercase rounded-lg tracking-[0.2em] shadow-lg shadow-emerald-600/10">
              Sector Lead
            </div>
            <h2 className="text-3xl font-black text-slate-900 uppercase italic tracking-tight leading-none">Field Command</h2>
          </div>
          <p className="text-slate-500 text-sm font-bold uppercase tracking-widest opacity-60">Operations overview for <span className="text-emerald-600 italic font-black">{plot?.code} — {plot?.name}</span></p>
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
             className="h-14 w-14 rounded-2xl border border-slate-200 bg-white text-slate-500 hover:text-emerald-600 hover:border-emerald-200 transition-all active:rotate-180 flex items-center justify-center shadow-sm"
           >
             <RefreshCw className={`size-5 ${loading ? 'animate-spin' : ''}`} />
           </button>
        </div>
      </header>

      {/* FIELD METRICS */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <DashboardStat 
          title="Daily Output" 
          value={`${stats?.todayHarvest || 0} KG`} 
          icon={Sprout} 
          color="text-emerald-600" 
          bg="bg-emerald-50"
          to="/supervisor/harvest"
        />
        <DashboardStat 
          title="Active Missions" 
          value={stats?.activeTasks || 0} 
          icon={Target} 
          color="text-blue-600" 
          bg="bg-blue-50"
          to="/supervisor/tasks"
        />
        <DashboardStat 
          title="Field Strength" 
          value={data?.workers?.length || 0} 
          icon={Users} 
          color="text-amber-600" 
          bg="bg-amber-50"
          to="/supervisor/tasks"
        />
        <div className="bg-white rounded-[2.5rem] p-8 border border-slate-100 shadow-xl shadow-slate-200/50">
           <div className="flex justify-between items-end mb-4">
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Objective Progress</p>
              <p className="text-xl font-black text-emerald-600 leading-none">{stats?.taskProgress || 0}%</p>
           </div>
           <div className="h-3 w-full bg-slate-50 rounded-full border border-slate-100 overflow-hidden shadow-inner p-0.5">
              <div 
                className="h-full bg-emerald-500 rounded-full shadow-[0_0_15px_rgba(16,185,129,0.3)] transition-all duration-1000 ease-out" 
                style={{ width: `${stats?.taskProgress || 0}%` }}
              />
           </div>
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-3">
        {/* WORKER REGISTRY SECTION */}
        <div className="lg:col-span-1 space-y-6">
           <div className="flex items-center gap-3">
              <div className="size-10 rounded-2xl bg-emerald-50 flex items-center justify-center text-emerald-600">
                <Users className="size-5" />
              </div>
              <h3 className="text-xs font-black text-slate-900 uppercase tracking-[0.2em]">Field Operations Network</h3>
              <div className="flex-1 h-px bg-slate-100" />
           </div>
           
           <div className="space-y-4 max-h-[600px] overflow-y-auto pr-2 custom-scrollbar">
              {data?.workers?.map((w: any) => (
                 <div key={w.id} className="bg-white rounded-[2rem] p-6 border border-slate-100 shadow-xl shadow-slate-200/50 hover:border-emerald-200 transition-all group cursor-default">
                    <div className="flex items-center gap-4">
                       <div className="size-14 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-500 border border-slate-200 overflow-hidden shadow-inner group-hover:scale-105 transition-transform font-black italic text-xl">
                          {w.profile_picture ? <img src={w.profile_picture} alt="" className="w-full h-full object-cover" /> : w.full_name.charAt(0)}
                       </div>
                       <div className="flex-1">
                          <p className="font-black text-slate-900 uppercase italic tracking-tight leading-none mb-1.5">{w.full_name}</p>
                          <div className="flex items-center gap-2">
                             <div className="size-1.5 rounded-full bg-emerald-500" />
                             <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Active · ID #{w.id}</p>
                          </div>
                       </div>
                       <div className="size-10 rounded-xl bg-slate-50 flex items-center justify-center text-slate-300 group-hover:text-emerald-500 transition-colors">
                          <ArrowRight className="size-5" />
                       </div>
                    </div>
                 </div>
              ))}
              {(!data?.workers || data.workers.length === 0) && (
                 <div className="py-20 text-center bg-white rounded-[2.5rem] border border-dashed border-slate-200 shadow-inner">
                    <HardHat className="size-12 text-slate-100 mx-auto mb-4" />
                    <p className="text-xs font-black text-slate-300 uppercase tracking-[0.2em]">No personnel deployed in this sector</p>
                 </div>
              )}
           </div>
        </div>

        {/* LOGS SECTION */}
        <div className="lg:col-span-2 space-y-8">
           <div className="flex items-center gap-3">
              <div className="size-10 rounded-2xl bg-slate-900 flex items-center justify-center text-white">
                <History className="size-5" />
              </div>
              <h3 className="text-xs font-black text-slate-900 uppercase tracking-[0.2em]">Live Mission Logs</h3>
              <div className="flex-1 h-px bg-slate-100" />
           </div>

           <div className="grid gap-6">
              {/* Recent Harvests */}
              <div className="bg-white rounded-[2.5rem] shadow-2xl shadow-slate-200/50 border border-slate-200/60 overflow-hidden">
                 <div className="px-8 py-5 border-b border-slate-100 bg-slate-50/30 flex items-center justify-between">
                    <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em]">Verified Yield History</h4>
                    <span className="text-[10px] font-black text-emerald-600 uppercase bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-100">Live Feeds</span>
                 </div>
                 <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                       <tbody className="divide-y divide-slate-50">
                          {data?.recentHarvests?.map((h: any) => (
                             <tr key={h.id} className="group hover:bg-slate-50 transition-all duration-200">
                                <td className="px-8 py-6">
                                   <p className="font-black text-slate-800 uppercase italic tracking-tight">{h.worker_name}</p>
                                   <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1">{format(new Date(h.logged_at), 'hh:mm aa')}</p>
                                </td>
                                <td className="px-8 py-6 text-right">
                                   <div className="inline-block">
                                      <p className="text-lg font-black text-slate-900 leading-none">{h.weight_kg} <span className="text-[10px] text-slate-300 font-bold">KG</span></p>
                                      <p className="text-[10px] font-black text-emerald-600 uppercase tracking-widest mt-1.5">{h.bunch_count} Bunches</p>
                                   </div>
                                </td>
                             </tr>
                          ))}
                          {(!data?.recentHarvests || data.recentHarvests.length === 0) && (
                             <tr><td className="px-8 py-20 text-center text-xs text-slate-300 font-black uppercase tracking-[0.3em]">Operational silence detected</td></tr>
                          )}
                       </tbody>
                    </table>
                 </div>
              </div>

              {/* Recent Incidents */}
              <div className="bg-white rounded-[2.5rem] shadow-2xl shadow-slate-200/50 border border-slate-200/60 overflow-hidden">
                 <div className="px-8 py-5 border-b border-slate-100 bg-slate-50/30 flex items-center justify-between">
                    <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em]">System Health Alerts</h4>
                    <span className="text-[10px] font-black text-red-600 uppercase bg-red-50 px-2.5 py-1 rounded-lg border border-red-100">Critical Monitoring</span>
                 </div>
                 <div className="p-2">
                    {data?.recentIncidents?.map((i: any) => (
                       <div key={i.id} className="flex items-center justify-between p-6 rounded-[1.5rem] hover:bg-red-50/30 transition-all">
                          <div className="flex items-center gap-4">
                             <div className="size-10 rounded-xl bg-red-50 text-red-600 flex items-center justify-center border border-red-100">
                                <AlertTriangle className="size-5" />
                             </div>
                             <div>
                                <p className="font-black text-slate-800 uppercase italic tracking-tight">{i.type}</p>
                                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1 truncate max-w-[200px]">{i.notes}</p>
                             </div>
                          </div>
                          <div className="text-right">
                             <span className={`text-[10px] font-black uppercase tracking-widest px-3 py-1 rounded-lg border shadow-sm ${i.status === 'Acknowledged' ? 'bg-emerald-50 text-emerald-700 border-emerald-100' : 'bg-red-50 text-red-700 border-red-100 animate-pulse'}`}>
                                {i.status}
                             </span>
                          </div>
                       </div>
                    ))}
                    {(!data?.recentIncidents || data.recentIncidents.length === 0) && (
                       <div className="px-8 py-20 text-center text-xs text-slate-300 font-black uppercase tracking-[0.3em]">Environmental conditions optimal</div>
                    )}
                 </div>
              </div>
           </div>
        </div>
      </div>
    </div>
  );
}

function DashboardStat({ title, value, icon: Icon, color, bg, to }: any) {
  return (
    <Link to={to} className="block transition-transform hover:scale-[1.02] active:scale-[0.98]">
      <Card className="rounded-[2.5rem] border-slate-100 shadow-xl shadow-slate-200/50 overflow-hidden h-full">
        <CardContent className="p-8">
          <div className="flex items-center gap-6">
            <div className={`size-16 rounded-[1.5rem] ${bg} flex items-center justify-center ${color} shadow-lg`}>
              <Icon className="size-8" />
            </div>
            <div>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none mb-2">{title}</p>
              <p className={`text-3xl font-black ${color} tracking-tighter leading-none`}>{value}</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
