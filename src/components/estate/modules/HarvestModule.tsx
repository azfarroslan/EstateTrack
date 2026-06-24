"use client";

import { useMemo, useState, useEffect } from "react";
import { useEstate, formatMYR } from "@/lib/estate-store";
import { getHarvestLogs, addHarvestLog as addHarvestLogDb } from "@/lib/api/harvest.functions";
import { getAllUsers } from "@/lib/api/users.functions";
import { confirmTask as confirmTaskDb } from "@/lib/api/tasks.functions";
import { getMarketPrice } from "@/lib/api/payroll.functions";
import { useCurrentUser } from "@/lib/auth-store";
import { Link } from "@tanstack/react-router";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Cell
} from "recharts";
import { 
  Sprout, 
  Scale, 
  Search, 
  X,
  CheckCircle2,
  Download,
  MapPin,
  Map as MapIcon,
  Target,
  Info,
  ClipboardList,
  Users,
  BarChart3,
  History,
  User,
  FileText,
  TrendingUp,
  RefreshCw
} from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";
import html2canvas from "html2canvas";
import jsPDF from "jspdf";

// --- HELPERS ---

export const safeDateFormat = (dateStr: string | null | undefined, formatStr: string) => {
  if (!dateStr) return "---";
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return "---";
    return format(d, formatStr);
  } catch (e) {
    return "---";
  }
};

// --- SUPERVISOR MODULE ---

export function HarvestSupervisor() {
  const [isClient, setIsClient] = useState(false);
  useEffect(() => { setIsClient(true); }, []);

  if (!isClient) return (
    <div className="py-32 text-center">
      <div className="size-10 border-4 border-emerald-600/20 border-t-emerald-600 rounded-full animate-spin mx-auto mb-4" />
      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Loading Field Module...</p>
    </div>
  );

  return <HarvestSupervisorContent />;
}

function HarvestSupervisorContent() {
  const user = useCurrentUser();
  const activePlotId = useEstate((s) => s.activeSupervisorPlotId);
  const plots = useEstate((s) => s.plots) || [];
  const activePlot = plots.find(p => p.id === activePlotId);

  const [recent, setRecent] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [weight, setWeight] = useState("");
  const [bunches, setBunches] = useState("");
  const [flash, setFlash] = useState("");
  const [error, setError] = useState("");
  const [pendingTask, setPendingTask] = useState<any>(null);

  useEffect(() => {
    try {
      const stored = sessionStorage.getItem('pendingHarvestTask');
      if (stored) setPendingTask(JSON.parse(stored));
    } catch (e) { console.error(e); }
  }, []);

  useEffect(() => {
    async function load() {
      if (!activePlotId) { setLoading(false); return; }
      setLoading(true);
      try {
        const hRes = await getHarvestLogs();
        if (hRes.ok && hRes.harvests) {
          const todayStr = format(new Date(), 'yyyy-MM-dd');
          const filtered = hRes.harvests.filter((h: any) => {
            if (!h.logged_at || !h.plot_id) return false;
            return Number(h.plot_id) === Number(activePlotId) && format(new Date(h.logged_at), 'yyyy-MM-dd') === todayStr;
          });
          setRecent(filtered);
        }
      } catch (err) { console.error(err); } finally { setLoading(false); }
    }
    load();
  }, [activePlotId]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!weight || !bunches || !activePlotId) return;

    setLoading(true);
    try {
      const res = await addHarvestLogDb({
        data: {
          plot_id: activePlotId,
          worker_id: null,
          weight_kg: Number(weight),
          bunch_count: Number(bunches),
          supervisor: user?.full_name || "Unknown",
          task_id: pendingTask?.id ?? null
        }
      });
      if (res.ok) {
        if (pendingTask?.id) {
          await confirmTaskDb({ data: { id: pendingTask.id } });
          sessionStorage.removeItem('pendingHarvestTask');
          setPendingTask(null);
        }
        setFlash("Yield data successfully committed to registry.");
        setWeight(""); setBunches("");
        const hRes = await getHarvestLogs();
        if (hRes.ok) {
          const todayStr = format(new Date(), 'yyyy-MM-dd');
          setRecent(hRes.harvests.filter((h: any) => Number(h.plot_id) === Number(activePlotId) && format(new Date(h.logged_at), 'yyyy-MM-dd') === todayStr));
        }
        setTimeout(() => setFlash(""), 3000);
      } else { setError(res.error || "Failed to save yield log."); }
    } catch (err) { setError("Database error. Check XAMPP."); } finally { setLoading(false); }
  }

  const todayPlotTons = (recent || []).reduce((a, b) => a + Number(b.weight_kg || 0), 0) / 1000;
  const todayPlotBunches = (recent || []).reduce((a, b) => a + Number(b.bunch_count || 0), 0);

  if (!activePlotId) return (
    <div className="py-32 text-center bg-white rounded-[3rem] border border-dashed border-slate-200 shadow-inner">
       <MapPin className="size-16 text-slate-100 mx-auto mb-6" />
       <p className="text-xs font-black text-slate-300 uppercase tracking-[0.2em]">Operational Deadzone · No active sector</p>
    </div>
  );

  return (
    <section className="space-y-12 animate-in fade-in duration-700">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-1">
          <h2 className="text-3xl font-black tracking-tight text-slate-900 uppercase italic leading-none">Yield Logistics</h2>
          <p className="text-slate-500 text-sm font-bold uppercase tracking-widest opacity-60">Field collection logging for <span className="text-emerald-600 font-black italic">{activePlot?.code || '---'} — {activePlot?.name || 'Sector Registry'}</span></p>
        </div>
        {pendingTask && (
          <div className="px-6 py-3 rounded-2xl bg-amber-50 border border-amber-100 flex items-center gap-3 animate-pulse shadow-xl shadow-amber-600/5">
             <Target className="size-4 text-amber-600" />
             <div className="flex flex-col">
                <span className="text-[9px] font-black text-amber-500 uppercase tracking-widest leading-none mb-1">Active Mission</span>
                <span className="text-xs font-black text-amber-700 uppercase tracking-tight">{pendingTask.title}</span>
             </div>
          </div>
        )}
      </header>

      <div className="grid gap-4 md:grid-cols-2">
         <div className="bg-white rounded-[2.5rem] p-8 border border-slate-100 shadow-xl shadow-slate-200/50 flex items-center gap-6">
            <div className="size-16 rounded-[1.5rem] bg-emerald-600 flex items-center justify-center shadow-xl shadow-emerald-600/20 text-white shrink-0">
              <Scale className="size-8" />
            </div>
            <div>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none mb-2">Today's Payload</p>
              <p className="text-3xl font-black text-slate-900 tracking-tighter">{todayPlotTons.toFixed(2)} <span className="text-lg font-bold text-slate-300 uppercase tracking-normal">Tons</span></p>
            </div>
         </div>
         <div className="bg-white rounded-[2.5rem] p-8 border border-slate-100 shadow-xl shadow-slate-200/50 flex items-center gap-6">
            <div className="size-16 rounded-[1.5rem] bg-amber-500 flex items-center justify-center shadow-xl shadow-amber-500/20 text-white shrink-0">
              <Sprout className="size-8" />
            </div>
            <div>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none mb-2">Fruit Bunches</p>
              <p className="text-3xl font-black text-slate-900 tracking-tighter">{todayPlotBunches.toLocaleString()} <span className="text-lg font-bold text-slate-300 uppercase tracking-normal">Qty</span></p>
            </div>
         </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-5">
        <div className="lg:col-span-3">
          <form onSubmit={submit} className="bg-white rounded-[2.5rem] shadow-2xl shadow-slate-200/50 border border-slate-200/60 overflow-hidden group">
            <div className="bg-emerald-600 px-8 py-5 flex items-center justify-between">
              <div className="flex items-center gap-3">
                 <ClipboardList className="size-5 text-white" />
                 <span className="text-[10px] font-black text-white uppercase tracking-[0.2em]">Field Collection Protocol</span>
              </div>
              <div className="size-2 rounded-full bg-white animate-pulse" />
            </div>
            <div className="p-10 space-y-8">
              {flash && <p className="rounded-2xl bg-emerald-50 px-5 py-4 text-sm text-emerald-700 border border-emerald-100 font-black uppercase tracking-tight">⚡ {flash}</p>}
              {error && <p className="rounded-2xl bg-red-50 px-5 py-4 text-sm text-red-700 border border-red-100 font-black uppercase tracking-tight">⚠ {error}</p>}
              <div className="space-y-6">
                <div className="grid gap-6 sm:grid-cols-2">
                  <label className="block space-y-2">
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Verified Weight</span>
                    <div className="relative group">
                      <Scale className="absolute left-4 top-1/2 -translate-y-1/2 size-5 text-slate-300 group-focus-within:text-emerald-600 transition-colors" />
                      <input inputMode="decimal" required value={weight} onChange={(e) => setWeight(e.target.value)} className="h-14 w-full rounded-2xl border border-slate-200 bg-slate-50/50 pl-12 pr-12 text-lg font-black tracking-tighter focus:bg-white focus:ring-4 focus:ring-emerald-600/10 focus:border-emerald-600 outline-none transition-all placeholder:text-slate-300" placeholder="0.00" />
                      <span className="absolute right-4 top-1/2 -translate-y-1/2 text-[10px] font-black text-slate-300 uppercase">KG</span>
                    </div>
                  </label>
                  <label className="block space-y-2">
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Fruit Bunch Count</span>
                    <div className="relative group">
                      <Target className="absolute left-4 top-1/2 -translate-y-1/2 size-5 text-slate-300 group-focus-within:text-emerald-600 transition-colors" />
                      <input inputMode="numeric" required value={bunches} onChange={(e) => setBunches(e.target.value)} className="h-14 w-full rounded-2xl border border-slate-200 bg-slate-50/50 pl-12 pr-12 text-lg font-black tracking-tighter focus:bg-white focus:ring-4 focus:ring-emerald-600/10 focus:border-emerald-600 outline-none transition-all placeholder:text-slate-300" placeholder="0" />
                      <span className="absolute right-4 top-1/2 -translate-y-1/2 text-[10px] font-black text-slate-300 uppercase">QTY</span>
                    </div>
                  </label>
                </div>
              </div>
              <div className="pt-4 border-t border-slate-50">
                 <button type="submit" disabled={loading || !pendingTask} className={`group relative h-16 w-full overflow-hidden rounded-[1.5rem] text-[10px] font-black uppercase tracking-[0.3em] transition-all active:scale-[0.98] flex items-center justify-center gap-3 ${!pendingTask ? 'bg-slate-100 text-slate-300 cursor-not-allowed border border-slate-200' : 'bg-slate-900 text-white shadow-2xl shadow-slate-900/20 hover:bg-emerald-600'}`}>
                  {loading ? (<div className="size-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />) : (<><CheckCircle2 className="size-5" /><span>{pendingTask ? 'Commit Yield to Audit' : 'Awaiting Harvest Directive'}</span></>)}
                </button>
                {!pendingTask && (
                   <div className="mt-6 flex items-start gap-3 bg-amber-50 p-5 rounded-2xl border border-amber-100 animate-in slide-in-from-top-2">
                      <Info className="size-5 text-amber-600 shrink-0 mt-0.5" />
                      <p className="text-xs font-bold text-amber-700 leading-relaxed uppercase tracking-wide">Safety Protocol: You must initiate a harvest directive from your <Link to="/supervisor/tasks" className="underline decoration-amber-600/30 underline-offset-4 hover:text-amber-900">Task Hub</Link> before logging data.</p>
                   </div>
                )}
              </div>
            </div>
          </form>
        </div>

        <div className="lg:col-span-2 space-y-6">
           <div className="flex items-center gap-3">
              <div className="size-10 rounded-2xl bg-slate-900 flex items-center justify-center text-white"><History className="size-5" /></div>
              <h3 className="text-xs font-black text-slate-900 uppercase tracking-[0.2em]">Live Session Logs</h3>
              <div className="flex-1 h-px bg-slate-100" />
           </div>
           <div className="bg-white rounded-[2.5rem] shadow-xl shadow-slate-200/50 border border-slate-200/60 overflow-hidden">
              <div className="divide-y divide-slate-50 max-h-[600px] overflow-y-auto custom-scrollbar">
                {(recent || []).map((h) => {
                  return (
                    <div key={h.id} className="flex items-center justify-between px-8 py-6 transition-all hover:bg-slate-50 group">
                      <div className="flex items-center gap-4">
                         <div className="size-11 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center shadow-inner border border-emerald-100 group-hover:scale-105 transition-transform font-black italic text-sm uppercase">Y</div>
                         <div>
                            <p className="font-black text-slate-800 uppercase italic tracking-tight leading-none mb-1.5">{h.worker_name ?? "Plot Yield"}</p>
                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{safeDateFormat(h.logged_at, 'hh:mm aa')}</p>
                         </div>
                      </div>
                      <div className="text-right">
                        <p className="text-xl font-black text-emerald-700 tracking-tighter leading-none mb-1.5">{h.weight_kg} <span className="text-[10px] opacity-30">KG</span></p>
                        <div className="flex items-center justify-end gap-1.5"><div className="size-1 rounded-full bg-emerald-400 animate-pulse" /><span className="text-[9px] font-black text-slate-300 uppercase tracking-[0.2em]">Verified</span></div>
                      </div>
                    </div>
                  );
                })}
                {loading && (<div className="py-20 text-center animate-pulse"><div className="size-8 border-2 border-emerald-600/20 border-t-emerald-600 rounded-full animate-spin mx-auto mb-4" /><p className="text-[10px] font-black text-slate-300 uppercase tracking-[0.2em]">Synchronizing Registry...</p></div>)}
                {!loading && (recent || []).length === 0 && (<div className="py-24 text-center"><Sprout className="size-12 text-slate-100 mx-auto mb-4" /><p className="text-[10px] font-black text-slate-300 uppercase tracking-[0.3em]">No collection records today</p></div>)}
              </div>
           </div>
        </div>
      </div>
    </section>
  );
}

// --- ADMIN MODULE ---

export function HarvestAdmin() {
  const [isClient, setIsClient] = useState(false);
  useEffect(() => { setIsClient(true); }, []);
  if (!isClient) return <div className="py-20 text-center animate-pulse text-xs font-black text-slate-400 uppercase tracking-[0.3em]">Igniting Analytics...</div>;

  return <HarvestAdminContent />;
}

function HarvestAdminContent() {
  const [harvests, setHarvests] = useState<any[]>([]);
  const [liveRate, setLiveRate] = useState<number>(0.42);
  const plots = useEstate((s) => s.plots) || [];
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [showReport, setShowReport] = useState(false);

  useEffect(() => {
    async function load() {
      try {
        const [hRes, rateRes] = await Promise.all([getHarvestLogs(), getMarketPrice()]);
        if (hRes.ok) setHarvests(hRes.harvests || []);
        if (rateRes.ok) setLiveRate(rateRes.rate || 0.42);
      } catch (err) { console.error(err); } finally { setLoading(false); }
    }
    load();
  }, []);

  const totalKg = harvests?.reduce((a, h) => a + Number(h.weight_kg || 0), 0) || 0;
  const totalBunches = harvests?.reduce((a, h) => a + Number(h.bunch_count || 0), 0) || 0;

  const yieldByPlot = useMemo(() => plots.map((p) => ({
      plot: p.code,
      kg: (harvests || []).filter((h) => h.plot_id === p.id).reduce((a, h) => a + Number(h.weight_kg || 0), 0),
    })), [harvests, plots]);

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return (harvests || []).filter((h) => {
      if (!q) return true;
      const p = (plots || []).find((x) => x.id === h.plot_id);
      return (h.worker_name || "").toLowerCase().includes(q) || (p?.code || "").toLowerCase().includes(q) || (p?.name || "").toLowerCase().includes(q);
    });
  }, [harvests, plots, search]);

  return (
    <section className="space-y-12 animate-in fade-in duration-700">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-1">
          <h2 className="text-3xl font-black tracking-tight text-slate-900 uppercase italic">Yield Analytics</h2>
          <p className="text-slate-500 text-xs font-bold uppercase tracking-widest opacity-60">Real-time production monitoring and harvest data audit.</p>
        </div>
        <div className="flex flex-col md:flex-row items-center gap-4 w-full md:w-auto">
          <div className="relative group w-full md:w-80">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 size-5 text-slate-300 group-focus-within:text-emerald-600 transition-colors" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search records by name or sector..." className="h-12 w-full rounded-2xl border border-slate-200 bg-white pl-12 pr-4 text-sm font-bold focus:border-emerald-600 focus:ring-4 focus:ring-emerald-600/10 transition-all outline-none" />
          </div>
          <button 
            onClick={() => setShowReport(true)}
            className="h-12 px-6 rounded-2xl bg-emerald-600 text-white text-[10px] font-black uppercase tracking-[0.2em] shadow-xl shadow-emerald-600/20 hover:bg-emerald-700 transition-all flex items-center gap-2 whitespace-nowrap"
          >
            <FileText className="size-4" /> Audit Report
          </button>
        </div>
      </header>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="bg-white rounded-[2.5rem] p-8 border border-slate-100 shadow-xl shadow-slate-200/50 flex items-center gap-6">
          <div className="size-16 rounded-[1.5rem] bg-emerald-600 flex items-center justify-center shadow-xl shadow-emerald-600/20 text-white shrink-0"><Scale className="size-8" /></div>
          <div><p className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none mb-2">Net Tonnage</p><p className="text-3xl font-black text-slate-900 tracking-tighter">{(totalKg / 1000).toFixed(2)} <span className="text-lg font-bold text-slate-300 uppercase tracking-normal">Tons</span></p></div>
        </div>
        <div className="bg-white rounded-[2.5rem] p-8 border border-slate-100 shadow-xl shadow-slate-200/50 flex items-center gap-6">
          <div className="size-16 rounded-[1.5rem] bg-amber-500 flex items-center justify-center shadow-xl shadow-amber-500/20 text-white shrink-0"><Sprout className="size-8" /></div>
          <div><p className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none mb-2">Fruit Bunches</p><p className="text-3xl font-black text-slate-900 tracking-tighter">{totalBunches.toLocaleString()} <span className="text-lg font-bold text-slate-300 uppercase tracking-normal">Qty</span></p></div>
        </div>
        <div className="bg-slate-900 rounded-[2.5rem] p-8 shadow-xl shadow-slate-900/20 flex items-center gap-6">
          <div className="size-16 rounded-[1.5rem] bg-white/10 flex items-center justify-center text-white shrink-0"><TrendingUp className="size-8" /></div>
          <div><p className="text-[10px] font-black text-emerald-400 uppercase tracking-widest leading-none mb-2">Est. Market Value</p><p className="text-3xl font-black text-white tracking-tighter">{formatMYR(totalKg * liveRate)}</p></div>
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-2">
        <div className="bg-white rounded-[2.5rem] p-10 border border-slate-100 shadow-xl shadow-slate-200/50">
          <div className="flex items-center justify-between mb-10">
             <div><h3 className="text-xs font-black text-slate-900 uppercase tracking-[0.2em]">Sector Productivity</h3><p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">Yield distribution per mapped plot.</p></div>
             <div className="size-10 rounded-2xl bg-slate-50 flex items-center justify-center text-slate-400"><BarChart3 className="size-5" /></div>
          </div>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={yieldByPlot}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="plot" axisLine={false} tickLine={false} tick={{ fill: "#94a3b8", fontSize: 10, fontWeight: 800 }} dy={10} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: "#94a3b8", fontSize: 10, fontWeight: 700 }} />
                <Tooltip cursor={{ fill: "#f8fafc", radius: 8 }} contentStyle={{ borderRadius: '24px', border: '1px solid #f1f5f9', boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.1)', padding: '16px', fontWeight: 'bold' }} />
                <Bar dataKey="kg" radius={[12, 12, 12, 12]} barSize={32}>
                  {yieldByPlot.map((entry, index) => (<Cell key={`cell-${index}`} fill={index % 2 === 0 ? "#059669" : "#10b981"} />))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="bg-white rounded-[2.5rem] shadow-xl shadow-slate-200/50 border border-slate-200/60 overflow-hidden flex flex-col">
          <div className="p-10 pb-0 flex items-center justify-between mb-8"><div className="flex items-center gap-3"><div className="size-10 rounded-2xl bg-slate-900 flex items-center justify-center text-white"><History className="size-5" /></div><div><h3 className="text-xs font-black text-slate-900 uppercase tracking-[0.2em]">Operational Registry</h3><p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">{(filtered || []).length} Validated collection logs.</p></div></div></div>
          <div className="overflow-x-auto flex-1 px-4 pb-4 custom-scrollbar">
            <table className="w-full text-sm">
              <thead className="text-left text-[10px] uppercase tracking-[0.2em] text-slate-400 font-black border-b border-slate-100"><tr><th className="px-6 py-5">Event Timeline</th><th className="px-6 py-5">Field Logistics</th><th className="px-6 py-5 text-right">Yield Volume</th></tr></thead>
              <tbody className="divide-y divide-slate-50">
                {(filtered || []).map((h) => {
                  const p = (plots || []).find((x) => x.id === h.plot_id);
                  return (
                    <tr key={h.id} className="group hover:bg-slate-50 transition-all duration-200">
                      <td className="px-6 py-6"><p className="text-slate-900 font-black tracking-tight">{safeDateFormat(h.logged_at, 'dd MMM yyyy')}</p><p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1">{safeDateFormat(h.logged_at, 'hh:mm aa')}</p></td>
                      <td className="px-6 py-6"><p className="text-slate-700 font-black uppercase italic text-xs leading-none">{h.worker_name || "General Plot Yield"}</p><div className="flex items-center gap-1.5 mt-2"><div className="size-1.5 rounded-full bg-emerald-500" /><span className="text-[10px] font-black text-emerald-600 uppercase tracking-tighter">{p?.code || h.plot_code}</span></div></td>
                      <td className="px-6 py-6 text-right"><div className="inline-block"><p className="text-lg font-black text-slate-900 leading-none">{h.weight_kg} <span className="text-[10px] text-slate-300 font-bold">KG</span></p><p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-1.5">{h.bunch_count} Bunches</p></div></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {showReport && (
        <HarvestAuditReport 
          harvests={harvests} 
          plots={plots} 
          liveRate={liveRate}
          onClose={() => setShowReport(false)} 
        />
      )}
    </section>
  );
}

// --- AUDIT REPORT MODAL ---

export function HarvestAuditReport({ harvests, plots, liveRate, onClose }: any) {
  const [exporting, setExporting] = useState(false);
  const [exported, setExported] = useState(false);

  const totalKg = harvests?.reduce((a: any, h: any) => a + Number(h.weight_kg || 0), 0) || 0;
  const totalBunches = harvests?.reduce((a: any, h: any) => a + Number(h.bunch_count || 0), 0) || 0;
  const totalValue = totalKg * (liveRate || 0.42);

  const handleExport = async () => {
    const input = document.getElementById('harvest-audit-content');
    if (!input) return;
    setExporting(true);
    try {
      await new Promise(r => setTimeout(r, 400));
      const canvas = await html2canvas(input, {
        scale: 2,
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
      const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const imgProps = pdf.getImageProperties(imgData);
      const contentWidth = pdfWidth - 20;
      const contentHeight = (imgProps.height * contentWidth) / imgProps.width;
      pdf.addImage(imgData, 'PNG', 10, 10, contentWidth, contentHeight);
      pdf.save(`EstateTrack-Harvest-Audit-${format(new Date(), 'yyyyMMdd')}.pdf`);
      setExported(true);
      setTimeout(() => setExported(false), 3000);
    } catch (err) { console.error(err); toast.error("Export failed."); } finally { setExporting(false); }
  };

  const yieldByPlot = plots.map((p: any) => {
    const pLogs = harvests.filter((h: any) => h.plot_id === p.id);
    const kg = pLogs.reduce((a: any, h: any) => a + Number(h.weight_kg || 0), 0);
    const bunches = pLogs.reduce((a: any, h: any) => a + Number(h.bunch_count || 0), 0);
    return { ...p, kg, bunches, count: pLogs.length };
  }).sort((a: any, b: any) => b.kg - a.kg);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl shadow-2xl max-w-5xl w-full overflow-hidden animate-in zoom-in-95 duration-300 my-auto">
        <div className="flex items-center justify-between px-8 py-4 border-b border-slate-100 bg-slate-50/50">
          <div className="flex items-center gap-2">
            <div className="size-8 rounded-lg bg-emerald-600 flex items-center justify-center text-white">
              <Sprout className="size-4" />
            </div>
            <h3 className="font-bold text-slate-800 uppercase tracking-tight">Yield Audit Preview</h3>
          </div>
          <div className="flex items-center gap-3">
            <button 
              onClick={handleExport}
              disabled={exporting}
              className={`flex items-center gap-2 px-6 py-2.5 rounded-xl text-xs font-bold uppercase tracking-widest transition-all ${exported ? 'bg-emerald-100 text-emerald-700' : 'bg-emerald-600 text-white hover:bg-emerald-700'}`}
            >
              {exporting ? 'Generating...' : exported ? 'Audit Saved' : 'Export PDF Audit'}
            </button>
            <button onClick={onClose} className="p-2 hover:bg-slate-200 rounded-full transition-colors text-slate-400">
              <X className="size-5" />
            </button>
          </div>
        </div>

        <div id="harvest-audit-content" style={{ padding: '60px', backgroundColor: '#ffffff', color: '#0f172a', fontFamily: 'sans-serif', width: '100%', boxSizing: 'border-box' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '60px' }}>
            <div>
              <h1 style={{ fontSize: '32px', fontWeight: '900', color: '#059669', margin: 0, letterSpacing: '-0.02em' }}>ESTATETRACK</h1>
              <p style={{ fontSize: '14px', fontWeight: '700', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.3em', margin: '4px 0 24px 0' }}>Production Analytics Core</p>
              <div style={{ fontSize: '14px', color: '#64748b', fontWeight: '500', lineHeight: '1.5' }}>
                <p style={{ margin: 0 }}>Estate Management Office</p>
                <p style={{ margin: 0 }}>Harvest Compliance & Audit</p>
              </div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <h2 style={{ fontSize: '12px', fontWeight: '900', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.2em', margin: 0 }}>Registry Status</h2>
              <p style={{ fontSize: '24px', fontWeight: '900', color: '#059669', margin: '4px 0 0 0', textTransform: 'uppercase' }}>Consolidated Yield</p>
              <p style={{ fontSize: '14px', fontWeight: '600', color: '#64748b', margin: '8px 0 0 0' }}>Audit Period: Cumulative</p>
              <p style={{ fontSize: '12px', fontWeight: '500', color: '#94a3b8', marginTop: '4px' }}>Generated: {format(new Date(), 'PPP p')}</p>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '20px', marginBottom: '60px' }}>
            <div style={{ flex: 1, backgroundColor: '#f0fdf4', padding: '24px', borderRadius: '24px', border: '1px solid #dcfce7' }}>
              <p style={{ fontSize: '11px', fontWeight: '800', color: '#059669', textTransform: 'uppercase', letterSpacing: '0.1em', margin: 0 }}>Total Tonnage</p>
              <p style={{ fontSize: '28px', fontWeight: '900', color: '#064e3b', margin: '8px 0 0 0' }}>{(totalKg / 1000).toFixed(2)} Tons</p>
            </div>
            <div style={{ flex: 1, backgroundColor: '#fffbeb', padding: '24px', borderRadius: '24px', border: '1px solid #fef3c7' }}>
              <p style={{ fontSize: '11px', fontWeight: '800', color: '#b45309', textTransform: 'uppercase', letterSpacing: '0.1em', margin: 0 }}>Fruit Bunches</p>
              <p style={{ fontSize: '28px', fontWeight: '900', color: '#78350f', margin: '8px 0 0 0' }}>{totalBunches.toLocaleString()}</p>
            </div>
            <div style={{ flex: 1, backgroundColor: '#f8fafc', padding: '24px', borderRadius: '24px', border: '1px solid #f1f5f9' }}>
              <p style={{ fontSize: '11px', fontWeight: '800', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.1em', margin: 0 }}>Market Value (EST)</p>
              <p style={{ fontSize: '28px', fontWeight: '900', color: '#0f172a', margin: '8px 0 0 0' }}>{formatMYR(totalValue)}</p>
            </div>
          </div>

          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead>
              <tr style={{ backgroundColor: '#0f172a' }}>
                <th style={{ padding: '16px 24px', fontSize: '11px', fontWeight: '800', color: '#ffffff', textTransform: 'uppercase', letterSpacing: '0.1em', borderRadius: '12px 0 0 0' }}>Sector / Plot Details</th>
                <th style={{ padding: '16px 24px', fontSize: '11px', fontWeight: '800', color: '#ffffff', textTransform: 'uppercase', letterSpacing: '0.1em', textAlign: 'right' }}>Logs</th>
                <th style={{ padding: '16px 24px', fontSize: '11px', fontWeight: '800', color: '#ffffff', textTransform: 'uppercase', letterSpacing: '0.1em', textAlign: 'right' }}>Total KG</th>
                <th style={{ padding: '16px 24px', fontSize: '11px', fontWeight: '800', color: '#ffffff', textTransform: 'uppercase', letterSpacing: '0.1em', textAlign: 'right', borderRadius: '0 12px 0 0' }}>Market Value</th>
              </tr>
            </thead>
            <tbody>
              {yieldByPlot.map((p: any, index: number) => (
                <tr key={p.id} style={{ borderBottom: '1px solid #f1f5f9', backgroundColor: index % 2 === 0 ? '#ffffff' : '#fcfdfe' }}>
                  <td style={{ padding: '20px 24px' }}>
                    <p style={{ fontSize: '14px', fontWeight: '900', color: '#1e293b', margin: 0 }}>{p.name}</p>
                    <p style={{ fontSize: '10px', color: '#059669', fontWeight: '800', textTransform: 'uppercase', letterSpacing: '0.05em', marginTop: '4px' }}>{p.code}</p>
                  </td>
                  <td style={{ padding: '20px 24px', textAlign: 'right', fontSize: '14px', fontWeight: '700', color: '#64748b' }}>
                    {p.count} Logs
                  </td>
                  <td style={{ padding: '20px 24px', textAlign: 'right' }}>
                    <p style={{ fontSize: '16px', fontWeight: '900', color: '#0f172a', margin: 0 }}>{p.kg.toLocaleString()}</p>
                    <p style={{ fontSize: '10px', color: '#94a3b8', fontWeight: '700', textTransform: 'uppercase', marginTop: '4px' }}>{p.bunches} Bunches</p>
                  </td>
                  <td style={{ padding: '20px 24px', textAlign: 'right', fontSize: '16px', fontWeight: '900', color: '#059669' }}>
                    {formatMYR(p.kg * (liveRate || 0.42))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div style={{ marginTop: '80px', paddingTop: '40px', borderTop: '2px solid #f1f5f9', textAlign: 'center' }}>
            <p style={{ fontSize: '12px', fontWeight: '800', color: '#cbd5e1', textTransform: 'uppercase', letterSpacing: '0.4em', margin: 0 }}>EstateTrack Operational Audit</p>
            <p style={{ fontSize: '11px', color: '#94a3b8', marginTop: '8px' }}>Yield data is synchronized from field supervisor logs. This is an official production audit document.</p>
          </div>
        </div>
      </div>
    </div>
  );
}

// --- RECEIPT MODAL ---

export function HarvestReceiptModal({ harvest, worker, plot, liveRate, onClose }: any) {
  const [exporting, setExporting] = useState(false);
  const [exported, setExported] = useState(false);
  const rate = liveRate || 0.42;
  const amount = Number(harvest?.weight_kg || 0) * rate;
  const receiptNo = `ESTR-2026-${(harvest?.id || 0).toString().padStart(4, '0')}`;
  const handleExport = async () => {
    const input = document.getElementById('receipt-content');
    if (!input) return alert('Receipt content not found.');
    setExporting(true);
    try {
      await new Promise(r => setTimeout(r, 300));
      const canvas = await html2canvas(input, {
        scale: 3, useCORS: true, logging: false, backgroundColor: '#ffffff',
        onclone: (clonedDoc) => {
          const styleTags = clonedDoc.getElementsByTagName('style');
          for (let i = styleTags.length - 1; i >= 0; i--) styleTags[i].remove();
          const linkTags = clonedDoc.getElementsByTagName('link');
          for (let i = linkTags.length - 1; i >= 0; i--) if (linkTags[i].rel === 'stylesheet') linkTags[i].remove();
          const el = clonedDoc.getElementById('receipt-content');
          if (el) { el.style.display = 'block'; el.style.visibility = 'visible'; el.style.position = 'relative'; el.style.margin = '0'; }
        }
      });
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const imgProps = pdf.getImageProperties(imgData);
      const contentWidth = pdfWidth - 20;
      const contentHeight = (imgProps.height * contentWidth) / imgProps.width;
      pdf.addImage(imgData, 'PNG', 10, 10, contentWidth, contentHeight);
      pdf.save(`Harvest-Voucher-${receiptNo}.pdf`);
      setExported(true); setTimeout(() => setExported(false), 3000);
    } catch (error: any) { console.error(error); alert(`Export Failed: ${error.message}`); } finally { setExporting(false); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl shadow-2xl max-w-4xl w-full overflow-hidden animate-in zoom-in-95 duration-300 my-auto">
        <div className="flex items-center justify-between px-8 py-4 border-b border-slate-100 bg-slate-50/50">
          <div className="flex items-center gap-2"><div className="size-8 rounded-lg bg-emerald-600 flex items-center justify-center text-white"><FileText className="size-4" /></div><h3 className="font-bold text-slate-800">Field Yield Voucher</h3></div>
          <div className="flex items-center gap-3">
            <button onClick={handleExport} disabled={exporting} className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-widest transition-all ${exported ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-900 text-white hover:bg-slate-800'}`}>
              {exporting ? (<div className="size-3 border-2 border-white/30 border-t-white rounded-full animate-spin" />) : exported ? (<CheckCircle2 className="size-3" />) : (<Download className="size-3" />)}
              {exported ? 'Voucher Saved' : exporting ? 'Generating PDF...' : 'Export Field Voucher'}
            </button>
            <button onClick={onClose} className="p-2 hover:bg-slate-200 rounded-full transition-colors text-slate-400"><X className="size-5" /></button>
          </div>
        </div>
        <div id="receipt-content" style={{ padding: '48px', backgroundColor: '#ffffff', color: '#1e293b', fontFamily: 'sans-serif', width: '100%', boxSizing: 'border-box' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '60px' }}>
            <div>
              <h1 style={{ fontSize: '28px', fontWeight: '900', color: '#059669', letterSpacing: '-0.025em', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '8px' }}>ESTATETRACK <span style={{ color: '#cbd5e1', fontWeight: '300' }}>|</span> <span style={{ color: '#1e293b', fontWeight: '700', textTransform: 'uppercase', fontSize: '16px', letterSpacing: '0.2em' }}>Management</span></h1>
              <div style={{ fontSize: '16px', color: '#64748b', lineHeight: '1.6', fontWeight: '500' }}><p style={{ margin: 0 }}>EstateTrack Management Office</p></div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <h2 style={{ fontSize: '40px', fontWeight: '900', color: '#0f172a', textTransform: 'uppercase', letterSpacing: '-0.025em', marginBottom: '12px', margin: 0 }}>COLLECTION RECEIPT</h2>
              <div style={{ display: 'inline-grid', gridTemplateColumns: 'auto auto', gap: '8px 24px', fontSize: '16px', textAlign: 'left', border: '1px solid #f1f5f9', padding: '24px', borderRadius: '20px', backgroundColor: '#f8fafc' }}>
                <span style={{ color: '#94a3b8', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Voucher #:</span><span style={{ fontFamily: 'monospace', fontWeight: '700', color: '#334155' }}>{receiptNo}</span>
                <span style={{ color: '#94a3b8', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Date:</span><span style={{ fontWeight: '700', color: '#334155' }}>{safeDateFormat(harvest.logged_at, 'dd MMM yyyy')}</span>
                <span style={{ color: '#94a3b8', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Time:</span><span style={{ fontWeight: '700', color: '#334155' }}>{safeDateFormat(harvest.logged_at, 'hh:mm aa')}</span>
                <span style={{ color: '#94a3b8', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Plot:</span><span style={{ fontWeight: '900', color: '#059669' }}>{plot?.code || harvest.plot_code || 'N/A'}</span>
              </div>
            </div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '60px', marginBottom: '60px', padding: '40px 0', borderTop: '2px solid #f1f5f9', borderBottom: '2px solid #f1f5f9' }}>
            <div><h4 style={{ fontSize: '14px', fontWeight: '900', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.2em', marginBottom: '16px', margin: 0 }}>Logged By (Supervisor)</h4><div style={{ marginTop: '8px' }}><p style={{ fontSize: '20px', fontWeight: '900', color: '#1e293b', margin: 0 }}>{harvest.supervisor}</p><p style={{ fontSize: '14px', fontWeight: '700', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em', margin: '8px 0 0 0' }}>Authorized Mandor</p></div></div>
            <div><h4 style={{ fontSize: '14px', fontWeight: '900', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.2em', marginBottom: '16px', margin: 0 }}>Worker Details</h4><div style={{ marginTop: '8px' }}><p style={{ fontSize: '20px', fontWeight: '900', color: '#1e293b', margin: 0 }}>{worker?.full_name || harvest.worker_name || 'General Plot Yield'}</p>{worker && (<div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px 24px', marginTop: '12px' }}><p style={{ fontSize: '14px', fontWeight: '700', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em', fontFamily: 'monospace', margin: 0 }}>ID: {worker.id_passport}</p><p style={{ fontSize: '14px', fontWeight: '700', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em', margin: 0 }}>Nat: {worker.nationality}</p></div>)}</div></div>
          </div>
          <div style={{ marginBottom: '60px' }}>
            <table style={{ width: '100%', textAlign: 'left', borderCollapse: 'collapse' }}>
              <thead><tr style={{ borderBottom: '3px solid #0f172a' }}><th style={{ padding: '20px 0', fontSize: '14px', fontWeight: '900', textTransform: 'uppercase', letterSpacing: '0.2em', color: '#0f172a' }}>Description</th><th style={{ padding: '20px 0', fontSize: '14px', fontWeight: '900', textTransform: 'uppercase', letterSpacing: '0.2em', color: '#0f172a', textAlign: 'right' }}>Quantity</th><th style={{ padding: '20px 0', fontSize: '14px', fontWeight: '900', textTransform: 'uppercase', letterSpacing: '0.2em', color: '#0f172a', textAlign: 'right' }}>Rate</th><th style={{ padding: '20px 0', fontSize: '14px', fontWeight: '900', textTransform: 'uppercase', letterSpacing: '0.2em', color: '#0f172a', textAlign: 'right' }}>Amount</th></tr></thead>
              <tbody><tr style={{ borderBottom: '1px solid #f1f5f9' }}><td style={{ padding: '32px 0' }}><p style={{ fontSize: '20px', fontWeight: '900', color: '#1e293b', margin: 0 }}>Fresh Fruit Bunches (FFB)</p><p style={{ fontSize: '14px', fontWeight: '700', color: '#94a3b8', textTransform: 'uppercase', margin: '6px 0 0 0' }}>Standard Production Grade A</p></td><td style={{ padding: '32px 0', textAlign: 'right' }}><p style={{ fontSize: '20px', fontWeight: '900', color: '#1e293b', margin: 0 }}>{Number(harvest?.weight_kg || 0).toFixed(2)} KG</p><p style={{ fontSize: '14px', fontWeight: '700', color: '#94a3b8', textTransform: 'uppercase', margin: '6px 0 0 0' }}>{harvest?.bunch_count || 0} Bunches</p></td><td style={{ padding: '32px 0', textAlign: 'right', fontFamily: 'monospace', fontSize: '18px', fontWeight: '700', color: '#475569' }}>{formatMYR(rate)}/KG</td><td style={{ padding: '32px 0', textAlign: 'right', fontSize: '22px', fontWeight: '900', color: '#0f172a' }}>{formatMYR(amount)}</td></tr></tbody>
            </table>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}><div style={{ width: '100%', maxWidth: '350px' }}><div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '16px', fontWeight: '700', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}><span>Subtotal</span><span>{formatMYR(amount)}</span></div><div style={{ paddingTop: '20px', marginTop: '20px', borderTop: '3px solid #0f172a', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}><div><p style={{ fontSize: '14px', fontWeight: '900', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '8px', margin: 0 }}>Total Yield Value</p><p style={{ fontSize: '36px', fontWeight: '900', color: '#0f172a', lineHeight: '1', margin: 0 }}>MYR {amount.toFixed(2)}</p></div></div></div></div>
          <div style={{ marginTop: '100px', paddingTop: '40px', borderTop: '2px solid #f1f5f9', textAlign: 'center' }}><p style={{ fontSize: '14px', fontWeight: '900', color: '#cbd5e1', textTransform: 'uppercase', letterSpacing: '0.4em', margin: 0 }}>EstateTrack Digital Plantation Core</p><p style={{ fontSize: '12px', color: '#94a3b8', marginTop: '12px', fontStyle: 'italic', margin: '12px 0 0 0' }}>This is a digitally generated yield voucher. No signature required.</p></div>
        </div>
      </div>
    </div>
  );
}
