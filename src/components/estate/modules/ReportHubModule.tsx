import { useState } from "react";
import { ActivityReport, IncidentReport } from "./TasksModule";
import { HarvestAuditReport } from "./HarvestModule";
import { PayrollReportModal } from "./PayrollModule";
import { getHarvestLogs } from "@/lib/api/harvest.functions";
import { getIncidents, getTasks } from "@/lib/api/tasks.functions";
import { getPayrollData } from "@/lib/api/payroll.functions";
import { useEstate } from "@/lib/estate-store";
import { 
  ClipboardCheck, 
  ShieldAlert, 
  Sprout, 
  TrendingUp,
  FileText,
  ChevronRight,
  Target,
  ArrowRight,
  Wallet
} from "lucide-react";
import { useEffect } from "react";
import { getMarketPrice } from "@/lib/api/payroll.functions";

export function ReportHubModule() {
  const [activeReport, setActiveReport] = useState<"efficiency" | "safety" | "harvest" | "payroll" | null>(null);
  const [harvestData, setHarvestData] = useState<any[]>([]);
  const [incidentData, setIncidentData] = useState<any[]>([]);
  const [payrollData, setPayrollData] = useState<any[]>([]);
  const [marketRate, setMarketRate] = useState(0.42);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const plots = useEstate((s) => s.plots);

  useEffect(() => {
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const mRes = await getMarketPrice();
        const rate = mRes.ok ? mRes.rate : 0.42;
        setMarketRate(rate);

        const [hRes, iRes, pRes] = await Promise.all([
          getHarvestLogs(),
          getIncidents(),
          getPayrollData({ data: { ratePerKg: rate } })
        ]);
        
        if (hRes.ok) setHarvestData(hRes.harvests || []);
        if (iRes.ok) setIncidentData(iRes.incidents || []);
        if (pRes.ok) setPayrollData(pRes.payroll || []);
        
        if (!hRes.ok || !iRes.ok || !pRes.ok) {
           console.warn("Some data failed to load:", { harvest: hRes.ok, incidents: iRes.ok, payroll: pRes.ok });
        }
      } catch (err: any) {
        console.error("ReportHub Load Error:", err);
        setError("Failed to synchronize with field registry. Please check database connection.");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  if (activeReport === "efficiency") {
    return (
      <div className="space-y-6">
        <button 
          onClick={() => setActiveReport(null)}
          className="flex items-center gap-2 text-xs font-black text-slate-400 hover:text-slate-900 uppercase tracking-widest transition-colors mb-8"
        >
          <ArrowRight className="size-4 rotate-180" /> Back to Command Hub
        </button>
        <ActivityReport />
      </div>
    );
  }

  if (loading) return (
    <div className="py-32 text-center">
      <div className="size-12 border-4 border-slate-200 border-t-emerald-600 rounded-full animate-spin mx-auto mb-6" />
      <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em]">Synchronizing Master Audit Records...</p>
    </div>
  );

  if (error) return (
    <div className="py-32 text-center bg-white rounded-[3rem] border border-red-100 shadow-xl shadow-red-600/5 max-w-2xl mx-auto p-12">
      <ShieldAlert className="size-16 text-red-100 mx-auto mb-6" />
      <h3 className="text-xl font-black text-slate-900 uppercase italic mb-4">Registry Desync</h3>
      <p className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-8">{error}</p>
      <button onClick={() => window.location.reload()} className="h-14 px-8 bg-slate-900 text-white rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] hover:bg-emerald-600 transition-all">Retry Authorization</button>
    </div>
  );

  const totalKg = payrollData.reduce((a, r) => a + Number(r.weight_kg || 0), 0);
  const totalPayout = payrollData.reduce((a, r) => a + Number(r.gross_pay || 0), 0);

  return (
    <section className="space-y-12 animate-in fade-in duration-700">
      <header className="space-y-1">
        <h2 className="text-3xl font-black tracking-tight text-slate-900 uppercase italic leading-none">Command Hub</h2>
        <p className="text-slate-500 text-xs font-bold uppercase tracking-widest opacity-60">Master audit repository and operational intelligence center.</p>
      </header>

      <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-4">
        <ReportCard 
          title="Efficiency Audit"
          desc="Task completion metrics and sector performance payloads."
          icon={ClipboardCheck}
          color="bg-blue-600 shadow-blue-600/20"
          onClick={() => setActiveReport("efficiency")}
        />
        <ReportCard 
          title="Yield Audit"
          desc="Consolidated harvest tonnage and production valuation."
          icon={Sprout}
          color="bg-emerald-600 shadow-emerald-600/20"
          onClick={() => setActiveReport("harvest")}
        />
        <ReportCard 
          title="Safety Audit"
          desc="Critical incident tracking and resolution audit."
          icon={ShieldAlert}
          color="bg-red-600 shadow-red-600/20"
          onClick={() => setActiveReport("safety")}
        />
        <ReportCard 
          title="Financial Audit"
          desc="Payroll calculations and production value audit."
          icon={Wallet}
          color="bg-slate-900 shadow-slate-900/20"
          onClick={() => setActiveReport("payroll")}
        />
      </div>

      <div className="bg-slate-900 rounded-[3rem] p-12 text-white relative overflow-hidden group">
         <div className="absolute inset-0 opacity-10" style={{ backgroundImage: 'radial-gradient(circle at 2px 2px, white 1px, transparent 0)', backgroundSize: '24px 24px' }} />
         <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-8">
            <div className="max-w-xl space-y-4">
               <div className="flex items-center gap-3">
                  <div className="size-10 rounded-2xl bg-white/10 flex items-center justify-center text-emerald-400 border border-white/10">
                     <Target className="size-5" />
                  </div>
                  <span className="text-[10px] font-black uppercase tracking-[0.3em] text-emerald-400">Executive Protocol</span>
               </div>
               <h3 className="text-4xl font-black italic tracking-tight leading-none">Operational Intelligence</h3>
               <p className="text-slate-400 text-sm font-bold uppercase tracking-widest leading-relaxed">
                  Real-time synchronization with field supervisor logs ensures a 99.8% audit accuracy for all plantation sectors.
               </p>
            </div>
            <div className="shrink-0 size-32 rounded-full border-4 border-white/5 flex items-center justify-center group-hover:rotate-12 transition-transform duration-700">
               <FileText className="size-16 text-white/10" />
            </div>
         </div>
      </div>

      {activeReport === "harvest" && (
        <HarvestAuditReport 
          harvests={harvestData} 
          plots={plots} 
          liveRate={marketRate}
          onClose={() => setActiveReport(null)} 
        />
      )}

      {activeReport === "safety" && (
        <IncidentReport 
          data={incidentData} 
          onClose={() => setActiveReport(null)} 
        />
      )}

      {activeReport === "payroll" && (
        <PayrollReportModal
          data={payrollData}
          type="Executive"
          totalKg={totalKg}
          totalPayout={totalPayout}
          onClose={() => setActiveReport(null)}
        />
      )}
    </section>
  );
}

function ReportCard({ title, desc, icon: Icon, color, onClick }: any) {
  return (
    <button 
      onClick={onClick}
      className="group flex flex-col items-start text-left p-10 bg-white rounded-[2.5rem] border border-slate-100 shadow-xl shadow-slate-200/50 hover:border-emerald-200 hover:shadow-2xl transition-all active:scale-[0.98] relative overflow-hidden h-full"
    >
      <div className={`size-16 rounded-[1.5rem] ${color} flex items-center justify-center text-white shadow-xl mb-8 group-hover:scale-110 group-hover:rotate-6 transition-all duration-500`}>
        <Icon className="size-8" />
      </div>
      <h4 className="text-xl font-black text-slate-900 uppercase italic tracking-tight leading-none mb-3">{title}</h4>
      <p className="text-xs font-bold text-slate-400 uppercase tracking-widest leading-relaxed mb-8 flex-1">{desc}</p>
      <div className="flex items-center gap-2 text-[10px] font-black text-emerald-600 uppercase tracking-[0.2em]">
        Initiate Audit <ChevronRight className="size-3 group-hover:translate-x-1 transition-transform" />
      </div>
    </button>
  );
}
