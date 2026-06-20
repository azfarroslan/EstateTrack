import { useEffect, useState } from "react";
import { getDashboardStats } from "@/lib/api/dashboard.functions";
import { 
  Sprout, 
  Package, 
  UserCheck, 
  CheckSquare, 
  Map as MapIcon,
  TrendingUp,
  AlertTriangle,
  History,
  ChevronRight,
  Wallet,
  Users,
  Target,
  FileText,
  CloudSun,
  RefreshCw,
  ShieldAlert,
  MapPin
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { format } from "date-fns";
import { Link } from "@tanstack/react-router";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";

export function DashboardModule() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await getDashboardStats();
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
  }, []);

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
          className="mt-10 h-14 px-10 bg-slate-900 text-white rounded-2xl font-black uppercase tracking-[0.2em] shadow-xl shadow-slate-900/10 hover:bg-emerald-600 transition-all active:scale-95"
        >
          Re-establish Sync
        </button>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="space-y-12">
        <div className="flex items-center justify-between">
          <Skeleton className="h-10 w-64 rounded-xl" />
          <Skeleton className="h-14 w-48 rounded-2xl" />
        </div>
        <div className="grid gap-6 md:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-40 w-full rounded-[2.5rem]" />
          ))}
        </div>
        <div className="grid gap-8 lg:grid-cols-3">
           <Skeleton className="h-80 w-full lg:col-span-1 rounded-[2.5rem]" />
           <Skeleton className="h-80 w-full lg:col-span-2 rounded-[2.5rem]" />
        </div>
      </div>
    );
  }

  const stats = data?.stats;

  return (
    <div className="space-y-12 animate-in fade-in duration-700">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <span className="px-3 py-1 bg-slate-900 text-white text-[10px] font-black uppercase rounded-lg tracking-[0.2em] shadow-lg shadow-slate-900/10">
              Executive Command
            </span>
            <h2 className="text-3xl font-black text-slate-900 uppercase italic tracking-tight leading-none">Estate Intelligence</h2>
          </div>
          <p className="text-slate-500 text-sm font-bold uppercase tracking-widest opacity-60">System-wide operational oversight and performance audit.</p>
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
           {stats?.pendingApprovals > 0 && (
              <Link to="/approvals" className="group flex items-center gap-3 rounded-2xl bg-slate-900 px-6 h-14 text-white shadow-xl shadow-slate-900/10 hover:bg-emerald-600 transition-all active:scale-95">
                <UserCheck className="size-5 group-hover:scale-110 transition-transform" />
                <span className="text-[10px] font-black uppercase tracking-[0.2em]">{stats.pendingApprovals} Pending Clearance</span>
              </Link>
           )}
        </div>
      </header>

      {/* Enterprise KPI Cards */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        <StatCard 
          title="Consolidated Yield" 
          value={`${stats?.todayHarvest} KG`} 
          icon={Sprout} 
          color="text-emerald-600" 
          bg="bg-emerald-50"
          to="/harvest"
          trend={stats?.productivityTrend >= 0 ? `+${stats?.productivityTrend}% Payload` : `${stats?.productivityTrend}% Payload`}
          trendPositive={stats?.productivityTrend >= 0}
        />
        <StatCard 
          title="Directives Active" 
          value={stats?.activeTasks} 
          icon={CheckSquare} 
          color="text-blue-600" 
          bg="bg-blue-50"
          to="/tasks"
          trend="Field Logistics"
          trendPositive={true}
        />
        <StatCard 
          title="Item Pending Request" 
          value={stats?.pendingInventoryRequests} 
          icon={Package} 
          color="text-amber-600" 
          bg="bg-amber-50"
          to="/inventory"
          trend="Supply Audit"
          trendPositive={stats?.pendingInventoryRequests === 0}
        />
        <StatCard 
          title="Personnel Strength" 
          value={stats?.totalWorkers} 
          icon={Users} 
          color="text-indigo-600" 
          bg="bg-indigo-50"
          to="/workers"
          trend={`Operational`}
          trendPositive={true}
        />
      </div>

      {/* Quick Actions & Scale Summary */}
      <div className="grid gap-8 lg:grid-cols-3">
        <Card className="rounded-[2.5rem] border-slate-100 shadow-2xl shadow-slate-200/50 overflow-hidden bg-slate-900 lg:col-span-1 text-white relative group">
          <div className="absolute inset-0 opacity-10" style={{ backgroundImage: 'radial-gradient(circle at 2px 2px, white 1px, transparent 0)', backgroundSize: '24px 24px' }} />
          <CardContent className="p-10 flex flex-col justify-between h-full relative z-10">
            <div>
              <div className="h-16 w-16 rounded-[1.5rem] bg-white/10 flex items-center justify-center mb-8 border border-white/10 group-hover:scale-110 transition-transform duration-500">
                <MapIcon className="size-8 text-emerald-400" />
              </div>
              <h3 className="font-black text-2xl mb-3 uppercase italic tracking-tight leading-none">Plantation Scale</h3>
              <p className="text-slate-400 text-sm font-bold uppercase tracking-widest leading-relaxed mb-8">Currently managing <strong className="text-white">{stats?.totalPlots} Active Sectors</strong> and overseeing <strong className="text-white">{stats?.totalWorkers} Authorized Operatives</strong>.</p>
            </div>
            <div className="flex items-center gap-4 px-6 py-5 bg-emerald-500/10 border border-emerald-500/20 rounded-[2rem] shadow-inner">
              <TrendingUp className="size-6 text-emerald-400 shrink-0" />
              <div className="flex-1">
                <p className="text-[10px] text-emerald-400 font-black uppercase tracking-[0.2em] leading-none mb-1.5">Consolidated Trend</p>
                <p className="text-base font-black text-emerald-50 uppercase italic leading-none">
                  {stats?.productivityTrend >= 0 
                    ? `Yield Up ${stats?.productivityTrend}%`
                    : `Yield Down ${Math.abs(stats?.productivityTrend)}%`
                  }
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-[2.5rem] border-slate-100 shadow-2xl shadow-slate-200/50 overflow-hidden bg-white lg:col-span-2 border-slate-200/60">
          <CardHeader className="p-10 pb-4 border-b border-slate-50 bg-slate-50/30">
            <CardTitle className="text-xs font-black text-slate-500 uppercase tracking-[0.3em] flex items-center gap-3">
              <Target className="size-4 text-emerald-600" /> Command Protocol tools
            </CardTitle>
          </CardHeader>
          <CardContent className="p-10">
             <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                <QuickAction label="Authorize Payroll" icon={Wallet} to="/payroll" color="bg-emerald-600 shadow-emerald-600/20" />
                <QuickAction label="Delegate Tasks" icon={CheckSquare} to="/tasks" color="bg-blue-600 shadow-blue-600/20" />
                <QuickAction label="Production Audit" icon={TrendingUp} to="/harvest" color="bg-indigo-600 shadow-indigo-600/20" />
                <QuickAction label="Master Report" icon={FileText} to="/report" color="bg-slate-900 shadow-slate-900/20" />
             </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-8 md:grid-cols-2">
        {/* Recent Harvests */}
        <Card className="rounded-[2.5rem] border-slate-200/60 shadow-2xl shadow-slate-200/50 overflow-hidden bg-white">
          <CardHeader className="flex flex-row items-center justify-between p-8 pb-4 bg-slate-50/50 border-b border-slate-100">
            <CardTitle className="text-xs font-black text-slate-500 uppercase tracking-[0.3em] flex items-center gap-3">
              <History className="size-4 text-emerald-600" />
              Real-time Yield Stream
            </CardTitle>
            <Link to="/harvest" className="text-[9px] font-black text-emerald-600 hover:text-emerald-700 flex items-center gap-1.5 uppercase tracking-[0.2em] transition-colors">
              Explore Analytics <ChevronRight className="size-3" />
            </Link>
          </CardHeader>
          <CardContent className="p-0">
            <div className="divide-y divide-slate-50 max-h-[400px] overflow-y-auto custom-scrollbar">
              {data?.recentHarvests?.length > 0 ? (
                data.recentHarvests.map((h: any) => (
                  <div key={h.id} className="flex items-center justify-between px-10 py-6 hover:bg-slate-50 transition-all group">
                    <div className="flex items-center gap-5">
                       <div className="size-11 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center shadow-inner border border-emerald-100 group-hover:scale-110 transition-transform">
                          <Sprout className="size-5" />
                       </div>
                       <div>
                          <p className="font-black text-slate-800 uppercase italic tracking-tight leading-none mb-1.5">{h.plot_name}</p>
                          <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">{format(new Date(h.logged_at), 'dd MMM, hh:mm aa')}</p>
                       </div>
                    </div>
                    <div className="text-right">
                      <p className="text-lg font-black text-emerald-700 tracking-tighter leading-none mb-1.5">{h.weight_kg} KG</p>
                      <p className="text-[9px] font-black text-slate-300 uppercase tracking-[0.2em]">{h.worker_name || 'General'}</p>
                    </div>
                  </div>
                ))
              ) : (
                <div className="py-24 text-center">
                   <Sprout className="size-12 text-slate-100 mx-auto mb-4" />
                   <p className="text-xs font-black text-slate-300 uppercase tracking-[0.3em]">Operational silence detected</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Recent Incidents */}
        <Card className="rounded-[2.5rem] border-slate-200/60 shadow-2xl shadow-slate-200/50 overflow-hidden bg-white">
          <CardHeader className="flex flex-row items-center justify-between p-8 pb-4 bg-slate-50/50 border-b border-slate-100">
            <CardTitle className="text-xs font-black text-slate-500 uppercase tracking-[0.3em] flex items-center gap-3">
              <AlertTriangle className="size-4 text-amber-500" />
              Safety & Security Core
            </CardTitle>
            <Link to="/incidents" className="text-[9px] font-black text-amber-600 hover:text-amber-700 flex items-center gap-1.5 uppercase tracking-[0.2em] transition-colors">
              Manage Alerts <ChevronRight className="size-3" />
            </Link>
          </CardHeader>
          <CardContent className="p-0">
            <div className="divide-y divide-slate-50 max-h-[400px] overflow-y-auto custom-scrollbar">
              {data?.recentIncidents?.length > 0 ? (
                data.recentIncidents.map((i: any) => (
                  <div key={i.id} className="flex items-start gap-5 px-10 py-6 hover:bg-red-50/30 transition-all group">
                    <div className={`mt-1 size-3 shrink-0 rounded-full ${i.type === 'Broken Tools' ? 'bg-amber-400 shadow-[0_0_12px_rgba(251,191,36,0.6)]' : 'bg-red-500 shadow-[0_0_12px_rgba(239,68,68,0.6)]'} animate-pulse`} />
                    <div className="flex-1">
                      <div className="flex items-center justify-between mb-2">
                        <p className="font-black text-slate-800 uppercase italic tracking-tight leading-none">{i.type}</p>
                        <p className="text-[10px] text-slate-300 font-bold uppercase tracking-widest">{format(new Date(i.reported_at), 'MMM d')}</p>
                      </div>
                      <p className="text-sm font-bold text-slate-500 line-clamp-1 italic mb-2">"{i.notes}"</p>
                      <div className="flex items-center gap-2">
                         <MapPin className="size-3 text-slate-300" />
                         <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{i.plot_name}</span>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="py-24 text-center">
                   <ShieldAlert className="size-12 text-slate-100 mx-auto mb-4" />
                   <p className="text-xs font-black text-slate-300 uppercase tracking-[0.3em]">No active threat protocols</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function StatCard({ title, value, icon: Icon, color, bg, to, trend, trendPositive }: any) {
  return (
    <Link to={to} className="block transition-transform active:scale-95 h-full">
      <Card className="rounded-[2.5rem] border-slate-100 shadow-xl shadow-slate-200/50 hover:border-emerald-200 hover:shadow-2xl transition-all h-full group overflow-hidden border-slate-200/60 relative">
        <div className={`absolute top-0 right-0 w-32 h-32 ${bg} rounded-bl-[5rem] -mr-16 -mt-16 opacity-40 transition-all group-hover:scale-110 pointer-events-none`} />
        <CardContent className="p-8 flex flex-col justify-between h-full relative z-10">
          <div className="flex flex-col gap-6">
            <div className="flex items-start justify-between">
              <div className={`h-14 w-14 rounded-[1.25rem] ${bg} flex items-center justify-center shadow-lg transition-transform duration-500 group-hover:rotate-12`}>
                <Icon className={`size-7 ${color}`} />
              </div>
              {trend && (
                <span className={`text-[9px] font-black uppercase tracking-[0.2em] px-3 py-1 rounded-full border shadow-sm ${trendPositive ? 'bg-emerald-50 text-emerald-700 border-emerald-100' : 'bg-amber-50 text-amber-700 border-amber-100'}`}>
                  {trend}
                </span>
              )}
            </div>
            <div>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-2">{title}</p>
              <p className={`text-4xl font-black ${color} tracking-tighter leading-none`}>{value}</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}

function QuickAction({ label, icon: Icon, to, color }: any) {
  return (
    <Link to={to} className="group block">
      <div className="flex flex-col items-center justify-center gap-4 rounded-[2.5rem] p-8 transition-all active:scale-95 border border-slate-100 bg-slate-50/50 hover:bg-white hover:border-emerald-200 hover:shadow-xl hover:shadow-slate-200/50">
        <div className={`flex h-16 w-16 items-center justify-center rounded-2xl ${color} text-white shadow-xl transition-all duration-500 group-hover:scale-110 group-hover:rotate-6`}>
          <Icon className="size-8" />
        </div>
        <span className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-600 group-hover:text-emerald-700 text-center leading-tight">{label}</span>
      </div>
    </Link>
  );
}
