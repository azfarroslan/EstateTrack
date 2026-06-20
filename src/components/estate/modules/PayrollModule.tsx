import { useMemo, useState, useEffect } from "react";
import { useEstate, formatMYR, formatDateTime } from "@/lib/estate-store";
import { getPayrollData, getMarketPrice, syncMarketPrice, markReceiptDownloaded } from "@/lib/api/payroll.functions";
import { getAllUsers } from "@/lib/api/users.functions";
import { HarvestReceiptModal } from "./HarvestModule";
import { Wallet, BarChart3, TrendingUp, Calendar, ArrowUpRight, ClipboardList, Download, FileText, RefreshCw, CheckCircle2, History, X, AlertTriangle } from "lucide-react";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { toast } from "sonner";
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

export function PayrollModule() {
  const { plots } = useEstate();
  
  const [payrollRows, setPayrollRows] = useState<any[]>([]);
  const [workers, setWorkers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [marketRate, setMarketRate] = useState(0.42);
  const [error, setError] = useState("");
  const [selectedReceipt, setSelectedReceipt] = useState<any | null>(null);
  const [activeTab, setActiveTab] = useState<'pending' | 'processed'>('pending');

  useEffect(() => {
    fetchInitialData();
  }, []);

  async function fetchInitialData() {
    console.log("PayrollModule: Loading data...");
    setLoading(true);
    try {
      // 1. Fetch the stored market rate first
      const rateRes = await getMarketPrice();
      let currentRate = 0.42;
      if (rateRes.ok) {
        currentRate = rateRes.rate;
        setMarketRate(currentRate);
      }

      // 2. Fetch payroll and users
      const [pRes, uRes] = await Promise.all([
        getPayrollData({ data: { ratePerKg: currentRate } }),
        getAllUsers()
      ]);
      
      if (pRes.ok && pRes.payroll) {
        console.log("PayrollModule: Rows loaded", pRes.payroll.length);
        setPayrollRows(pRes.payroll);
      }
      if (uRes.ok && uRes.users) setWorkers(uRes.users);
      
      if (!pRes.ok) setError(pRes.error || "Failed to calculate payroll");
    } catch (err) {
      console.error("PayrollModule Load Error:", err);
      setError("Database error. Is XAMPP running?");
    } finally {
      setLoading(false);
    }
  }

  const handleSyncMarket = async () => {
    setSyncing(true);
    try {
      const res = await syncMarketPrice();
      if (res.ok) {
        toast.success(`Synced with MPOB: RM ${res.rawTonne} / Tonne`);
        setMarketRate(res.rate);
        // Refetch payroll with new rate
        const pRes = await getPayrollData({ data: { ratePerKg: res.rate } });
        if (pRes.ok) setPayrollRows(pRes.payroll);
      } else {
        toast.error(res.error || "Sync failed");
      }
    } catch (err) {
      toast.error("Network error during MPOB sync");
    } finally {
      setSyncing(false);
    }
  };

  const handleMarkProcessed = async (logId: number) => {
    try {
      const res = await markReceiptDownloaded({ data: { log_id: logId } });
      if (res.ok) {
        toast.success("Record marked as processed.");
        // Local update to avoid full refetch
        setPayrollRows(cur => cur.map(r => r.log_id === logId ? { ...r, is_downloaded: true } : r));
      }
    } catch (err) {
      toast.error("Failed to update status.");
    }
  };

  const [showReport, setShowReport] = useState(false);

  const pendingRows = useMemo(() => (payrollRows || []).filter(r => !r.is_downloaded), [payrollRows]);
  const processedRows = useMemo(() => (payrollRows || []).filter(r => r.is_downloaded), [payrollRows]);
  const displayRows = useMemo(() => activeTab === 'pending' ? pendingRows : processedRows, [activeTab, pendingRows, processedRows]);

  const totalPayout = useMemo(() => (displayRows || []).reduce((a, r) => a + Number(r.gross_pay || 0), 0), [displayRows]);
  const totalKg = useMemo(() => (displayRows || []).reduce((a, r) => a + Number(r.weight_kg || 0), 0), [displayRows]);

  return (
    <section className="space-y-12 animate-in fade-in duration-700">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-1">
          <h2 className="text-3xl font-black tracking-tight text-slate-900 uppercase italic">Yield Valuation</h2>
          <p className="text-slate-500 text-xs font-bold uppercase tracking-widest opacity-60">Financial settlement and production value audit core.</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button 
            onClick={handleSyncMarket}
            disabled={syncing}
            className="flex items-center gap-2 rounded-2xl bg-white border border-slate-200 px-5 h-12 text-slate-700 text-[10px] font-black uppercase tracking-widest shadow-sm hover:bg-slate-50 transition-all active:scale-95 disabled:opacity-50"
          >
            <RefreshCw className={`size-3.5 ${syncing ? 'animate-spin' : ''}`} />
            {syncing ? 'Syncing...' : 'MPOB Sync'}
          </button>
          <button 
            onClick={() => setShowReport(true)}
            disabled={(displayRows || []).length === 0}
            className="flex items-center gap-2 rounded-2xl bg-slate-900 px-6 h-12 text-white text-[10px] font-black uppercase tracking-widest shadow-xl shadow-slate-900/10 hover:bg-emerald-600 transition-all active:scale-95 disabled:opacity-50"
          >
            <Download className="size-3.5" />
            Audit Report
          </button>
          <div className="flex items-center gap-3 rounded-2xl bg-emerald-600 px-5 h-12 text-white shadow-xl shadow-emerald-600/20 border border-emerald-500/50">
             <TrendingUp className="size-4 opacity-70" />
             <span className="text-[10px] font-black uppercase tracking-widest leading-none">Price: {formatMYR(marketRate)} / KG</span>
          </div>
        </div>
      </header>

      {error && (
        <div className="rounded-[1.5rem] bg-red-50 p-5 text-sm font-bold text-red-700 border border-red-100 flex gap-3 items-center animate-shake">
          <AlertTriangle className="size-5" /> {error}
        </div>
      )}

      {/* FINANCIAL METRICS */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="bg-white rounded-[2.5rem] p-8 border border-slate-100 shadow-xl shadow-slate-200/50 flex items-center gap-6">
          <div className="size-16 rounded-[1.5rem] bg-emerald-600 flex items-center justify-center shadow-xl shadow-emerald-600/20 text-white shrink-0">
            <Wallet className="size-8" />
          </div>
          <div>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none mb-2">Total Valuation</p>
            <p className="text-3xl font-black text-emerald-700 tracking-tighter">{formatMYR(totalPayout)}</p>
          </div>
        </div>
        <div className="bg-white rounded-[2.5rem] p-8 border border-slate-100 shadow-xl shadow-slate-200/50 flex items-center gap-6">
          <div className="size-16 rounded-[1.5rem] bg-slate-900 flex items-center justify-center shadow-xl shadow-slate-900/20 text-white shrink-0">
            <BarChart3 className="size-8" />
          </div>
          <div>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none mb-2">Net Tonnage</p>
            <p className="text-3xl font-black text-slate-900 tracking-tighter">{(totalKg / 1000).toFixed(2)} <span className="text-lg font-bold text-slate-300 uppercase tracking-normal">Tons</span></p>
          </div>
        </div>
        <div className="bg-slate-50 rounded-[2.5rem] p-8 border border-slate-100 flex items-center gap-6">
          <div className="size-16 rounded-[1.5rem] bg-slate-200 flex items-center justify-center text-slate-400 shrink-0">
            <Calendar className="size-8" />
          </div>
          <div>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none mb-2">Cycle Yield</p>
            <p className="text-3xl font-black text-slate-700 tracking-tighter">{totalKg.toLocaleString()} <span className="text-lg font-bold text-slate-300 uppercase tracking-normal">KG</span></p>
          </div>
        </div>
      </div>

      <div className="space-y-6">
        {/* Tab Selection */}
        <div className="flex p-1.5 bg-slate-100 rounded-[1.25rem] w-fit shadow-inner">
          <button 
            onClick={() => setActiveTab('pending')}
            className={`flex items-center gap-2 px-8 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${activeTab === 'pending' ? 'bg-white text-emerald-700 shadow-xl shadow-emerald-600/5 ring-1 ring-slate-200' : 'text-slate-500 hover:text-slate-800'}`}
          >
            <ClipboardList className="size-3.5" />
            Pending Action ({pendingRows.length})
          </button>
          <button 
            onClick={() => setActiveTab('processed')}
            className={`flex items-center gap-2 px-8 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${activeTab === 'processed' ? 'bg-white text-emerald-700 shadow-xl shadow-emerald-600/5 ring-1 ring-slate-200' : 'text-slate-500 hover:text-slate-800'}`}
          >
            <History className="size-3.5" />
            Registry Archive ({processedRows.length})
          </button>
        </div>

        <div className="bg-white rounded-[2.5rem] shadow-2xl shadow-slate-200/50 border border-slate-200/60 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/30 text-left">
                  <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-slate-400">Yield Event Context</th>
                  <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-slate-400">Timeline & Logistics</th>
                  <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-slate-400 text-right">Net Payload</th>
                  <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-slate-400 text-right">Settlement Value</th>
                  <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-slate-400 text-right">Audit Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {displayRows.map((r) => (
                  <tr key={r.log_id} className="group hover:bg-slate-50 transition-all duration-200">
                    <td className="px-8 py-6">
                      <div className="flex items-center gap-4">
                         <div className="size-11 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center shadow-sm border border-emerald-100 group-hover:scale-110 transition-transform">
                            <ClipboardList className="size-5" />
                         </div>
                         <div>
                            <p className="font-black text-slate-800 leading-tight uppercase italic">{r.task_name}</p>
                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">SV: {r.supervisor}</p>
                         </div>
                      </div>
                    </td>
                    <td className="px-8 py-6">
                      <p className="text-slate-700 font-black tracking-tight text-xs uppercase">{safeDateFormat(r.logged_at, 'dd MMM yyyy')}</p>
                      <div className="flex items-center gap-1.5 mt-1.5">
                         <div className="size-1.5 rounded-full bg-emerald-500" />
                         <span className="text-[10px] font-black text-emerald-600 uppercase tracking-tighter">{r.plot_code}</span>
                      </div>
                    </td>
                    <td className="px-8 py-6 text-right">
                      <div className="inline-block">
                        <p className="font-black text-slate-900 text-base leading-none">{r.weight_kg.toLocaleString()} <span className="text-[10px] text-slate-300">KG</span></p>
                        <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mt-1.5">Verified Weight</p>
                      </div>
                    </td>
                    <td className="px-8 py-6 text-right">
                      <div className="inline-flex items-center gap-2 bg-emerald-50 px-4 py-2 rounded-2xl border border-emerald-100 shadow-sm shadow-emerald-600/5 group-hover:shadow-emerald-600/10 transition-all">
                         <p className="text-lg font-black text-emerald-700 leading-none">{formatMYR(r.gross_pay)}</p>
                         <ArrowUpRight className="size-3.5 text-emerald-400" />
                      </div>
                    </td>
                    <td className="px-8 py-6 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button 
                          onClick={() => setSelectedReceipt({
                            id: r.log_id,
                            logged_at: r.logged_at,
                            weight_kg: r.weight_kg,
                            bunch_count: r.bunch_count,
                            supervisor: r.supervisor,
                            worker_id: r.worker_id,
                            plot_id: r.plot_id,
                            plot_code: r.plot_code
                          })}
                          className="h-10 px-5 rounded-xl bg-slate-100 text-[10px] font-black text-slate-600 uppercase tracking-widest hover:bg-slate-900 hover:text-white transition-all shadow-sm flex items-center gap-2"
                        >
                          <FileText className="size-3.5" />
                          View Slip
                        </button>
                        
                        {activeTab === 'pending' && (
                          <button 
                            onClick={() => handleMarkProcessed(r.log_id)}
                            className="h-10 px-5 rounded-xl bg-emerald-50 text-[10px] font-black text-emerald-700 uppercase tracking-widest hover:bg-emerald-600 hover:text-white transition-all shadow-sm border border-emerald-100 flex items-center gap-2"
                          >
                            <CheckCircle2 className="size-3.5" />
                            Finalize
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                {loading ? (
                  <tr>
                    <td colSpan={5} className="px-8 py-24 text-center text-xs text-slate-400 animate-pulse font-black tracking-[0.3em] uppercase italic">
                      Authorizing Financial Settlement Network...
                    </td>
                  </tr>
                ) : displayRows.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-8 py-24 text-center">
                       <Wallet className="size-12 text-slate-100 mx-auto mb-4" />
                       <p className="text-xs font-black text-slate-300 uppercase tracking-[0.3em]">{activeTab === 'pending' ? 'Operational settlements clear' : 'No records found in archive'}</p>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {selectedReceipt && (
        <HarvestReceiptModal 
          harvest={selectedReceipt} 
          worker={workers.find(w => w.id === selectedReceipt.worker_id)}
          plot={plots.find(p => p.id === selectedReceipt.plot_id)}
          liveRate={marketRate}
          onClose={() => setSelectedReceipt(null)}
        />
      )}

      {showReport && (
        <PayrollReportModal
          data={displayRows}
          type={activeTab}
          totalKg={totalKg}
          totalPayout={totalPayout}
          onClose={() => setShowReport(false)}
        />
      )}
    </section>
  );
}

export function PayrollReportModal({ data, type, totalKg, totalPayout, onClose }: any) {
  const [exporting, setExporting] = useState(false);
  const [exported, setExported] = useState(false);

  const handleExport = async () => {
    const input = document.getElementById('report-content');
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
      pdf.save(`EstateTrack-${type}-Report-${format(new Date(), 'yyyyMMdd')}.pdf`);
      
      setExported(true);
      setTimeout(() => setExported(false), 3000);
    } catch (error) {
      console.error(error);
      toast.error("Export failed.");
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl shadow-2xl max-w-5xl w-full overflow-hidden animate-in zoom-in-95 duration-300 my-auto">
        <div className="flex items-center justify-between px-8 py-4 border-b border-slate-100 bg-slate-50/50">
          <div className="flex items-center gap-2">
            <div className="size-8 rounded-lg bg-slate-900 flex items-center justify-center text-white">
              <ClipboardList className="size-4" />
            </div>
            <h3 className="font-bold text-slate-800 uppercase tracking-tight">Production Report Preview</h3>
          </div>
          <div className="flex items-center gap-3">
            <button 
              onClick={handleExport}
              disabled={exporting}
              className={`flex items-center gap-2 px-6 py-2.5 rounded-xl text-xs font-bold uppercase tracking-widest transition-all ${exported ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-900 text-white hover:bg-slate-800'}`}
            >
              {exporting ? 'Generating...' : exported ? 'Report Saved' : 'Export PDF'}
            </button>
            <button onClick={onClose} className="p-2 hover:bg-slate-200 rounded-full transition-colors text-slate-400">
              <X className="size-5" />
            </button>
          </div>
        </div>

        <div 
          id="report-content" 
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
              <h1 style={{ fontSize: '32px', fontWeight: '900', color: '#059669', margin: 0, letterSpacing: '-0.02em' }}>ESTATETRACK</h1>
              <p style={{ fontSize: '14px', fontWeight: '700', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.3em', margin: '4px 0 24px 0' }}>Plantation Core</p>
              <div style={{ fontSize: '14px', color: '#64748b', fontWeight: '500', lineHeight: '1.5' }}>
                <p style={{ margin: 0 }}>Management Office</p>
                <p style={{ margin: 0 }}>Digital Production Audit</p>
              </div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <h2 style={{ fontSize: '12px', fontWeight: '900', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.2em', margin: 0 }}>Report Type</h2>
              <p style={{ fontSize: '24px', fontWeight: '900', color: '#0f172a', margin: '4px 0 0 0', textTransform: 'uppercase' }}>{type} Production</p>
              <p style={{ fontSize: '14px', fontWeight: '600', color: '#64748b', margin: '8px 0 0 0' }}>Generated: {format(new Date(), 'PPP p')}</p>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '20px', marginBottom: '60px' }}>
            <div style={{ backgroundColor: '#f8fafc', padding: '24px', borderRadius: '24px', border: '1px solid #f1f5f9' }}>
              <p style={{ fontSize: '11px', fontWeight: '800', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.1em', margin: 0 }}>Total Events</p>
              <p style={{ fontSize: '28px', fontWeight: '900', color: '#0f172a', margin: '8px 0 0 0' }}>{data.length}</p>
            </div>
            <div style={{ backgroundColor: '#f8fafc', padding: '24px', borderRadius: '24px', border: '1px solid #f1f5f9' }}>
              <p style={{ fontSize: '11px', fontWeight: '800', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.1em', margin: 0 }}>Net Tonnage</p>
              <p style={{ fontSize: '28px', fontWeight: '900', color: '#0f172a', margin: '8px 0 0 0' }}>{(totalKg/1000).toFixed(2)} <span style={{ fontSize: '14px', color: '#94a3b8' }}>Tons</span></p>
            </div>
            <div style={{ backgroundColor: '#f0fdf4', padding: '24px', borderRadius: '24px', border: '1px solid #dcfce7' }}>
              <p style={{ fontSize: '11px', fontWeight: '800', color: '#059669', textTransform: 'uppercase', letterSpacing: '0.1em', margin: 0 }}>Est. Valuation</p>
              <p style={{ fontSize: '28px', fontWeight: '900', color: '#065f46', margin: '8px 0 0 0' }}>{formatMYR(totalPayout)}</p>
            </div>
          </div>

          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead>
              <tr style={{ backgroundColor: '#0f172a' }}>
                <th style={{ padding: '16px 24px', fontSize: '11px', fontWeight: '800', color: '#ffffff', textTransform: 'uppercase', letterSpacing: '0.1em', borderRadius: '12px 0 0 0' }}>Event Details</th>
                <th style={{ padding: '16px 24px', fontSize: '11px', fontWeight: '800', color: '#ffffff', textTransform: 'uppercase', letterSpacing: '0.1em' }}>Plot</th>
                <th style={{ padding: '16px 24px', fontSize: '11px', fontWeight: '800', color: '#ffffff', textTransform: 'uppercase', letterSpacing: '0.1em', textAlign: 'right' }}>Weight</th>
                <th style={{ padding: '16px 24px', fontSize: '11px', fontWeight: '800', color: '#ffffff', textTransform: 'uppercase', letterSpacing: '0.1em', textAlign: 'right', borderRadius: '0 12px 0 0' }}>Valuation</th>
              </tr>
            </thead>
            <tbody>
              {data.map((r: any, i: number) => (
                <tr key={r.log_id} style={{ borderBottom: '1px solid #f1f5f9', backgroundColor: i % 2 === 0 ? '#ffffff' : '#fcfdfe' }}>
                  <td style={{ padding: '20px 24px' }}>
                    <p style={{ fontSize: '14px', fontWeight: '800', color: '#1e293b', margin: 0 }}>{r.task_name}</p>
                    <p style={{ fontSize: '12px', color: '#64748b', margin: '4px 0 0 0' }}>{format(new Date(r.logged_at), 'dd MMM yyyy, hh:mm aa')}</p>
                  </td>
                  <td style={{ padding: '20px 24px' }}>
                    <span style={{ fontSize: '12px', fontWeight: '800', color: '#059669', backgroundColor: '#ecfdf5', padding: '4px 8px', borderRadius: '6px' }}>{r.plot_code}</span>
                  </td>
                  <td style={{ padding: '20px 24px', textAlign: 'right', fontSize: '14px', fontWeight: '800', color: '#1e293b' }}>
                    {r.weight_kg.toLocaleString()} KG
                  </td>
                  <td style={{ padding: '20px 24px', textAlign: 'right', fontSize: '14px', fontWeight: '900', color: '#0f172a' }}>
                    {formatMYR(r.gross_pay)}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <td colSpan={2} style={{ padding: '32px 24px', fontSize: '14px', fontWeight: '900', color: '#0f172a', textTransform: 'uppercase' }}>Cumulative Totals</td>
                <td style={{ padding: '32px 24px', textAlign: 'right', fontSize: '18px', fontWeight: '900', color: '#0f172a' }}>{totalKg.toLocaleString()} KG</td>
                <td style={{ padding: '32px 24px', textAlign: 'right', fontSize: '20px', fontWeight: '900', color: '#059669' }}>{formatMYR(totalPayout)}</td>
              </tr>
            </tfoot>
          </table>

          <div style={{ marginTop: '80px', paddingTop: '40px', borderTop: '2px solid #f1f5f9', textAlign: 'center' }}>
            <p style={{ fontSize: '12px', fontWeight: '800', color: '#cbd5e1', textTransform: 'uppercase', letterSpacing: '0.4em', margin: 0 }}>EstateTrack Digital Production Archive</p>
            <p style={{ fontSize: '11px', color: '#94a3b8', marginTop: '8px' }}>This report is an official record of plantation yields. Verified by Digital Core.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
