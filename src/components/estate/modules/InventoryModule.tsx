import { useState, useEffect } from "react";
import { useEstate } from "@/lib/estate-store";
import { useCurrentUser } from "@/lib/auth-store";
import { 
  getInventory, 
  addInventoryItem, 
  requestInventory, 
  getInventoryRequests, 
  respondToRequest,
  updateInventoryItem,
  deleteInventoryItem,
  initiateReturn
} from "@/lib/api/inventory.functions";
import { getTasks } from "@/lib/api/tasks.functions";
import { 
  Package, 
  AlertCircle, 
  Plus, 
  Minus, 
  Info, 
  Boxes, 
  RefreshCw, 
  Send, 
  CheckCircle, 
  XCircle, 
  Clock, 
  History,
  Edit2,
  Trash2,
  Undo2,
  MessageSquare,
  X,
  AlertTriangle,
  ChevronRight,
  Target,
  Search,
  Filter,
  CheckCircle2,
  User
} from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Link } from "@tanstack/react-router";

export function InventoryModule() {
  const user = useCurrentUser();
  const [inventory, setInventory] = useState<any[]>([]);
  const [requests, setRequests] = useState<any[]>([]);
  const [tasks, setTasks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [requestingItem, setRequestingItem] = useState<any>(null);
  const [returningItem, setReturningItem] = useState<any>(null);
  const [addingItem, setAddingItem] = useState(false);
  const [editingItem, setEditingItem] = useState<any>(null);
  const [search, setSearch] = useState("");
  const [filterPlot, setFilterPlot] = useState<number | "all">("all");

  const isAdmin = user?.role === 'admin';

  useEffect(() => {
    loadData();
  }, [user]);

  async function loadData() {
    setLoading(true);
    try {
      const [invRes, reqRes, taskRes] = await Promise.all([
        getInventory(),
        getInventoryRequests(),
        getTasks()
      ]);
      if (invRes.ok) setInventory(invRes.inventory || []);
      if (reqRes.ok) setRequests(reqRes.requests || []);
      if (taskRes.ok) setTasks(taskRes.tasks || []);
    } catch (err) {
      setError("Database error. Is XAMPP running?");
    } finally {
      setLoading(false);
    }
  }

  async function handleAddInventory(data: any) {
    try {
      const res = await addInventoryItem({ data });
      if (res.ok) {
        toast.success("Inventory registry updated.");
        loadData();
        setAddingItem(false);
      }
    } catch (err) {
      toast.error("Failed to add item.");
    }
  }

  async function handleUpdateInventory(data: any) {
    try {
      const res = await updateInventoryItem({ data });
      if (res.ok) {
        toast.success("Item parameters modified.");
        loadData();
        setEditingItem(null);
      } else {
        toast.error(res.error);
      }
    } catch (err) {
      toast.error("Failed to update item.");
    }
  }

  async function handleDeleteInventory(id: number) {
    if (!confirm("Are you sure you want to delete this item? This will also delete its request history.")) return;
    try {
      const res = await deleteInventoryItem({ data: { id } });
      if (res.ok) {
        toast.success("Item purged from registry.");
        loadData();
      } else {
        toast.error(res.error);
      }
    } catch (err) {
      toast.error("Failed to delete item.");
    }
  }

  async function handleRequest(data: any) {
    if (!user) return;
    try {
      const res = await requestInventory({ data: { ...data, requested_by_id: user.id } });
      if (res.ok) {
        toast.success("Logistics request submitted for approval.");
        loadData();
        setRequestingItem(null);
      }
    } catch (err) {
      toast.error("Failed to submit request.");
    }
  }

  async function handleReturn(data: { request_id: number; quantity: number; comment: string }) {
    try {
      const res = await initiateReturn({ data });
      if (res.ok) {
        toast.success("Asset return protocol initiated.");
        loadData();
        setReturningItem(null);
      }
    } catch (err) {
      toast.error("Failed to initiate return.");
    }
  }

  async function handleRespond(id: number, status: 'Approved' | 'Denied' | 'Returned') {
    try {
      const res = await respondToRequest({ data: { id, status } });
      if (res.ok) {
        toast.success(`Request marked as ${status.toLowerCase()}.`);
        loadData();
      } else {
        toast.error(res.error);
      }
    } catch (err) {
      toast.error("Error responding to request.");
    }
  }

  const lowCount = inventory.filter((i) => Number(i.quantity) < Number(i.min_threshold)).length;
  const pendingRequests = requests.filter(r => r.status === 'Pending' || r.status === 'Returning');

  const filteredInventory = inventory.filter(item => {
    if (!search) return true;
    return item.name.toLowerCase().includes(search.toLowerCase()) || 
           item.category.toLowerCase().includes(search.toLowerCase());
  });

  return (
    <section className="space-y-12 animate-in fade-in duration-700">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-1">
          <h2 className="text-3xl font-black tracking-tight text-slate-900 uppercase italic leading-none">Asset Inventory</h2>
          <p className="text-slate-500 text-xs font-bold uppercase tracking-widest opacity-60">Supply chain logistics and field equipment tracking.</p>
        </div>
        <div className="flex items-center gap-3">
           <button onClick={loadData} className="h-12 w-12 rounded-2xl border border-slate-200 bg-white text-slate-500 hover:text-emerald-600 hover:border-emerald-200 transition-all active:rotate-180 flex items-center justify-center shadow-sm">
              <RefreshCw className="size-5" />
           </button>
           {isAdmin && (
             <button onClick={() => setAddingItem(true)} className="group relative h-12 px-8 overflow-hidden rounded-2xl bg-slate-900 text-xs font-black uppercase tracking-[0.2em] text-white shadow-xl shadow-slate-900/20 hover:bg-emerald-600 transition-all active:scale-[0.98] flex items-center gap-2">
               <Plus className="size-4" /> Add Asset
             </button>
           )}
        </div>
      </header>

      {error && (
        <div className="rounded-[1.5rem] bg-red-50 p-5 text-sm font-bold text-red-700 border border-red-100 flex gap-3 items-center animate-shake">
          <AlertTriangle className="size-5" /> {error}
        </div>
      )}

      {/* INVENTORY METRICS */}
      <div className="grid gap-4 md:grid-cols-4">
         <div className="p-8 rounded-[2.5rem] border border-slate-100 bg-white shadow-xl shadow-slate-200/50 flex flex-col justify-center">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Total SKU Items</p>
            <p className="text-4xl font-black text-slate-900 tracking-tighter">{inventory.length}</p>
         </div>
         <div className={`p-8 rounded-[2.5rem] border border-slate-100 shadow-xl shadow-slate-200/50 flex flex-col justify-center ${lowCount > 0 ? 'bg-red-50' : 'bg-white'}`}>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1 text-red-400">Critical Stock</p>
            <p className={`text-4xl font-black tracking-tighter ${lowCount > 0 ? 'text-red-600' : 'text-slate-900'}`}>{lowCount}</p>
         </div>
         <div className="p-8 rounded-[2.5rem] border border-slate-100 bg-white shadow-xl shadow-slate-200/50 flex flex-col justify-center">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Pending Requests</p>
            <p className="text-4xl font-black text-slate-900 tracking-tighter">{pendingRequests.length}</p>
         </div>
         <div className="p-8 rounded-[2.5rem] border border-slate-100 bg-emerald-600 text-white shadow-xl shadow-emerald-600/20 flex flex-col justify-center">
            <p className="text-[10px] font-black text-emerald-200 uppercase tracking-widest mb-1">Inventory Health</p>
            <p className="text-4xl font-black tracking-tighter">{Math.round(((inventory.length - lowCount) / Math.max(1, inventory.length)) * 100)}%</p>
         </div>
      </div>

      {isAdmin && pendingRequests.length > 0 && (
        <div className="space-y-6">
           <div className="flex items-center gap-3">
              <div className="size-10 rounded-2xl bg-amber-50 flex items-center justify-center text-amber-600">
                <Clock className="size-5" />
              </div>
              <h3 className="text-xs font-black text-slate-900 uppercase tracking-[0.2em]">Operational Queue ({pendingRequests.length})</h3>
              <div className="flex-1 h-px bg-slate-100" />
           </div>
           <div className="grid gap-6 md:grid-cols-2">
              {pendingRequests.map((r) => {
                const isReturn = r.status === 'Returning';
                return (
                  <article key={r.id} className={`bg-white rounded-[2.5rem] p-10 border border-slate-100 shadow-xl shadow-slate-200/50 relative overflow-hidden group border-l-[12px] ${isReturn ? 'border-l-sky-500' : 'border-l-amber-500'}`}>
                    <div className="flex justify-between items-start mb-8">
                       <div>
                          <div className="flex items-center gap-2 mb-3">
                             {isReturn && <span className="inline-flex rounded-full bg-sky-100 px-4 py-1.5 text-[10px] font-black uppercase text-sky-700 border border-sky-200">Return Protocol</span>}
                             {!isReturn && <span className="inline-flex rounded-full bg-amber-100 px-4 py-1.5 text-[10px] font-black uppercase text-amber-700 border border-amber-200">Request Protocol</span>}
                          </div>
                          <p className="text-2xl font-black text-slate-900 uppercase italic tracking-tight">{r.item_name}</p>
                          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-2 flex items-center gap-2"><User className="size-3" /> Initiated by {r.requester_name}</p>
                       </div>
                       <div className="text-right">
                          <span className={`text-5xl font-black block tracking-tighter leading-none ${isReturn ? 'text-sky-700' : 'text-slate-900'}`}>{isReturn ? '+' : ''}{isReturn ? Math.round(r.return_quantity) : Math.round(r.quantity)}</span>
                          {isReturn && <p className="text-[10px] font-black text-slate-300 uppercase tracking-tighter italic mt-2">From {Math.round(r.quantity)} deployment</p>}
                       </div>
                    </div>
                    
                    {r.return_comment && (
                       <div className="mb-8 p-6 rounded-[1.5rem] bg-sky-50 border border-sky-100">
                          <p className="text-[10px] font-black text-sky-700 uppercase tracking-widest flex items-center gap-2 mb-2.5"><MessageSquare className="size-3.5" /> Deployment Notes</p>
                          <p className="text-base font-bold text-slate-700 italic leading-relaxed">"{r.return_comment}"</p>
                       </div>
                    )}

                    <div className="mb-10 p-4 rounded-2xl bg-slate-50 border border-slate-100 flex items-center gap-4">
                       <div className="size-10 rounded-xl bg-white flex items-center justify-center text-slate-400 shadow-sm border border-slate-100"><Package className="size-5" /></div>
                       <div>
                          <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-0.5">Linked Mission</p>
                          <p className="text-sm font-black text-slate-700 uppercase italic tracking-tight">{r.task_title || "General Operations"}</p>
                       </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <button 
                        onClick={() => handleRespond(r.id, isReturn ? 'Returned' : 'Approved')} 
                        className={`h-14 rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] text-white transition-all shadow-xl ${isReturn ? 'bg-sky-600 hover:bg-sky-700 shadow-sky-600/20' : 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-600/20'}`}
                      >
                        {isReturn ? 'Authorize Return' : 'Approve Request'}
                      </button>
                      <button 
                        onClick={() => handleRespond(r.id, isReturn ? 'Approved' : 'Denied')} 
                        className="h-14 rounded-2xl bg-slate-900 text-[10px] font-black uppercase tracking-[0.2em] text-white hover:bg-red-600 transition-all shadow-xl shadow-slate-900/10"
                      >
                        {isReturn ? 'Abort Return' : 'Deny Request'}
                      </button>
                    </div>
                  </article>
                );
              })}
           </div>
        </div>
      )}

      {!isAdmin && (
        <div className="space-y-6">
           <div className="flex items-center gap-3">
              <div className="size-10 rounded-2xl bg-emerald-50 flex items-center justify-center text-emerald-600">
                <Send className="size-5" />
              </div>
              <h3 className="text-xs font-black text-slate-900 uppercase tracking-[0.2em]">Deployment Log & Returns</h3>
              <div className="flex-1 h-px bg-slate-100" />
           </div>
           <div className="bg-white rounded-[2.5rem] shadow-2xl shadow-slate-200/50 border border-slate-200/60 overflow-hidden">
              <ul className="divide-y divide-slate-50">
                {requests.filter(r => r.requested_by_id === user?.id).slice(0, 8).map((r) => (
                  <li key={r.id} className="flex items-center justify-between px-10 py-6 transition-all duration-200 hover:bg-slate-50 group">
                    <div className="flex items-center gap-6">
                       <div className={`size-14 rounded-2xl flex items-center justify-center shadow-inner border ${r.status === 'Approved' ? 'bg-emerald-50 text-emerald-600 border-emerald-100' : r.status === 'Denied' ? 'bg-red-50 text-red-600 border-red-100' : r.status === 'Returned' ? 'bg-slate-100 text-slate-500 border-slate-200' : 'bg-amber-50 text-amber-600 border-amber-100'}`}>
                          {r.status === 'Approved' ? <CheckCircle className="size-7" /> : r.status === 'Denied' ? <XCircle className="size-7" /> : r.status === 'Returned' ? <History className="size-7" /> : <Clock className="size-7" />}
                       </div>
                       <div>
                          <p className="font-black text-slate-900 text-lg uppercase italic tracking-tight leading-none mb-1.5">{r.item_name} <span className="text-xs text-slate-300 ml-2">[{Math.round(r.quantity)} UNITS]</span></p>
                          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{r.task_title || "Routine Support"}</p>
                       </div>
                    </div>
                    <div className="flex items-center gap-8">
                       <span className={`text-[10px] font-black uppercase tracking-[0.2em] px-5 py-2 rounded-xl border shadow-sm ${r.status === 'Approved' ? 'bg-emerald-50 text-emerald-700 border-emerald-100' : r.status === 'Denied' ? 'bg-red-50 text-red-600 border-red-100' : r.status === 'Returned' ? 'bg-slate-100 text-slate-500 border-slate-200' : 'bg-amber-50 text-amber-700 border-amber-100'}`}>
                        {r.status === 'Returning' ? 'Syncing Return...' : r.status}
                       </span>
                       {r.status === 'Approved' && (
                         <button 
                            onClick={() => setReturningItem(r)}
                            className="group flex items-center gap-3 text-[10px] font-black text-sky-600 hover:text-sky-700 uppercase tracking-[0.2em] transition-all"
                          >
                           <Undo2 className="size-5 group-hover:-translate-x-1 transition-transform" /> Return Assets
                         </button>
                       )}
                    </div>
                  </li>
                ))}
                {requests.filter(r => r.requested_by_id === user?.id).length === 0 && (
                   <li className="py-24 text-center">
                      <Boxes className="size-16 text-slate-100 mx-auto mb-6" />
                      <p className="text-xs font-black text-slate-300 uppercase tracking-[0.3em]">No deployment activity recorded</p>
                   </li>
                )}
              </ul>
           </div>
        </div>
      )}

      <div className="space-y-8">
         <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="flex items-center gap-3">
               <div className="size-10 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-400">
                  <Boxes className="size-5" />
               </div>
               <h3 className="text-xs font-black text-slate-900 uppercase tracking-[0.2em]">Asset Registry Archive</h3>
               <div className="flex-1 h-px bg-slate-100" />
            </div>
            <div className="relative group w-full md:w-80">
               <Search className="absolute left-4 top-1/2 -translate-y-1/2 size-4 text-slate-300 group-focus-within:text-emerald-600 transition-colors" />
               <input 
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search assets by name..." 
                  className="h-11 w-full rounded-[1.25rem] border border-slate-200 bg-white pl-11 pr-4 text-xs font-bold focus:ring-4 focus:ring-emerald-600/5 focus:border-emerald-600 outline-none transition-all"
               />
            </div>
         </div>

         <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
            {filteredInventory.map((item) => {
               const qty = Number(item.quantity);
               const min = Number(item.min_threshold);
               const low = qty < min;
               const pct = Math.min(100, Math.round((qty / (min * 2)) * 100));
               
               return (
                  <article key={item.id} className={`bg-white rounded-[2.5rem] shadow-xl shadow-slate-200/50 border border-slate-100 overflow-hidden group transition-all duration-300 hover:border-emerald-200 relative ${low ? 'ring-2 ring-red-500/20' : ''}`}>
                     {low && <div className="absolute top-0 right-0 p-6"><div className="size-3 rounded-full bg-red-500 animate-ping" /></div>}
                     
                     <div className="p-10 space-y-8">
                        <div className="flex items-start justify-between">
                           <div className="space-y-2">
                              <span className="inline-flex rounded-xl bg-slate-50 px-3 py-1 text-[9px] font-black uppercase tracking-widest text-slate-500 border border-slate-100">{item.category}</span>
                              <h3 className="text-2xl font-black text-slate-900 tracking-tight leading-none italic uppercase">{item.name}</h3>
                           </div>
                           <div className={`size-16 rounded-[1.5rem] flex items-center justify-center shadow-xl transition-all duration-500 group-hover:rotate-6 ${low ? 'bg-red-500 text-white shadow-red-500/20' : 'bg-emerald-600 text-white shadow-emerald-600/20'}`}>
                              <Boxes className="size-8" />
                           </div>
                        </div>

                        <div className="flex items-baseline gap-3">
                           <span className={`text-6xl font-black tracking-tighter leading-none ${low ? 'text-red-600' : 'text-slate-900'}`}>{qty.toLocaleString()}</span>
                           <span className="text-[10px] font-black text-slate-300 uppercase tracking-widest leading-none">Units In Stock</span>
                        </div>

                        <div className="space-y-4">
                           <div className="flex justify-between items-end">
                              <span className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Safety Payload Status</span>
                              <span className={`text-[10px] font-black uppercase px-3 py-1 rounded-lg border ${low ? 'bg-red-50 text-red-600 border-red-100' : 'bg-emerald-50 text-emerald-600 border-emerald-100'}`}>{low ? 'Critical Depletion' : 'Healthy Reserves'}</span>
                           </div>
                           <div className="h-4 w-full overflow-hidden rounded-full bg-slate-50 border border-slate-100 p-0.5 shadow-inner">
                              <div
                                 className={`h-full rounded-full transition-all duration-1000 ease-out ${low ? "bg-red-500 shadow-[0_0_15px_rgba(239,68,68,0.4)]" : "bg-emerald-500 shadow-[0_0_15px_rgba(16,185,129,0.3)]"}`}
                                 style={{ width: `${pct}%` }}
                              />
                           </div>
                           <div className="flex items-center justify-between text-[9px] font-black text-slate-400 uppercase tracking-widest italic">
                              <span className="flex items-center gap-1.5"><Info className="size-3.5 text-slate-300" /> Minimum Audit Stock: {min}</span>
                              <span className="font-bold">{pct}% Optimal</span>
                           </div>
                        </div>

                        {!isAdmin && (
                           <button
                              onClick={() => setRequestingItem(item)}
                              className="h-14 w-full rounded-[1.5rem] bg-slate-900 text-white text-[10px] font-black uppercase tracking-[0.3em] shadow-2xl shadow-slate-900/20 hover:bg-emerald-600 transition-all flex items-center justify-center gap-3 active:scale-[0.98] mt-4"
                           >
                              <Send className="size-5" />
                              Dispatch Supply Request
                           </button>
                        )}
                        
                        {isAdmin && (
                           <div className="grid grid-cols-2 gap-4 mt-8 pt-8 border-t border-slate-50">
                              <button
                                 onClick={() => setEditingItem(item)}
                                 className="h-12 rounded-2xl bg-slate-50 text-[10px] font-black text-slate-400 hover:bg-slate-900 hover:text-white transition-all flex items-center justify-center gap-2 uppercase tracking-widest"
                              >
                                 <Edit2 className="size-4" /> Modify
                              </button>
                              <button
                                 onClick={() => handleDeleteInventory(item.id)}
                                 className="h-12 rounded-2xl bg-red-50 text-[10px] font-black text-red-600 hover:bg-red-600 hover:text-white transition-all border border-red-100 flex items-center justify-center gap-2 uppercase tracking-widest"
                              >
                                 <Trash2 className="size-4" /> Purge
                              </button>
                           </div>
                        )}
                     </div>
                  </article>
               );
            })}
         </div>
      </div>

      {requestingItem && (
        <RequestModal
          item={requestingItem}
          tasks={tasks.filter(t => t.plot_id === user?.assigned_plot_ids?.[0] && t.status !== 'Completed')}
          onClose={() => setRequestingItem(null)}
          onSave={handleRequest}
        />
      )}

      {returningItem && (
        <ReturnModal
          request={returningItem}
          onClose={() => setReturningItem(null)}
          onSave={handleReturn}
        />
      )}

      {addingItem && isAdmin && (
        <InventoryItemModal
          onClose={() => setAddingItem(false)}
          onSave={handleAddInventory}
        />
      )}

      {editingItem && isAdmin && (
        <InventoryItemModal
          initial={editingItem}
          onClose={() => setEditingItem(null)}
          onSave={handleUpdateInventory}
        />
      )}
    </section>
  );
}

function RequestModal({ item, tasks, onClose, onSave }: { item: any; tasks: any[]; onClose: () => void; onSave: (data: any) => void }) {
  const [qty, setQty] = useState("");
  const [taskId, setTaskId] = useState("");

  return (
    <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 grid place-items-center bg-slate-900/60 backdrop-blur-sm p-4 animate-in fade-in zoom-in-95 duration-200">
      <form
        onSubmit={(e) => { e.preventDefault(); onSave({ inventory_id: item.id, quantity: parseInt(qty), task_id: taskId ? Number(taskId) : null }); }}
        className="w-full max-w-xl space-y-8 rounded-[2.5rem] bg-white p-10 shadow-2xl border border-white/20 relative overflow-hidden"
      >
        <div className="absolute top-0 right-0 w-40 h-40 bg-emerald-50 rounded-bl-[6rem] -mr-16 -mt-16 pointer-events-none" />
        
        <button type="button" onClick={onClose} className="absolute right-8 top-8 text-slate-400 hover:text-slate-600 transition-colors z-10">
          <X className="size-6" />
        </button>

        <div className="relative z-10">
           <h3 className="text-2xl font-black text-slate-900 tracking-tight leading-none uppercase italic text-emerald-600">Request Supplies</h3>
           <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mt-3">Item: <span className="text-slate-900">{item.name}</span> · Available: {item.quantity}</p>
        </div>

        <div className="space-y-6 relative z-10">
          <label className="block space-y-2">
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Required Quantity</span>
            <input type="number" step="1" value={qty} onChange={(e) => setQty(e.target.value)} required className="h-16 w-full rounded-2xl border border-slate-200 bg-slate-50/50 px-6 text-xl font-black tracking-tighter focus:ring-4 focus:ring-emerald-600/10 focus:border-emerald-600 outline-none transition-all" placeholder="0" />
          </label>
          
          <label className="block space-y-2">
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Operational Context (Task)</span>
            <select value={taskId} onChange={(e) => setTaskId(e.target.value)} className="h-14 w-full rounded-2xl border border-slate-200 bg-white px-5 text-sm font-black uppercase tracking-widest text-slate-700 focus:ring-4 focus:ring-emerald-600/10 focus:border-emerald-600 outline-none transition-all appearance-none">
              <option value="">— Select related field task —</option>
              {tasks.map((t) => <option key={t.id} value={t.id}>{t.title} ({t.plot_code})</option>)}
            </select>
          </label>
        </div>

        <div className="flex justify-end gap-4 pt-8 border-t border-slate-100 relative z-10">
          <button type="button" onClick={onClose} className="px-8 py-3 text-xs font-black text-slate-400 hover:text-slate-900 transition-colors uppercase tracking-widest">Cancel</button>
          <button type="submit" className="h-16 px-10 rounded-2xl bg-slate-900 text-xs font-black uppercase tracking-[0.2em] text-white hover:bg-emerald-600 transition-all shadow-xl shadow-slate-900/10 flex items-center gap-3">
             <Send className="size-5" /> Dispatch Request
          </button>
        </div>
      </form>
    </div>
  );
}

function ReturnModal({ request, onClose, onSave }: { request: any; onClose: () => void; onSave: (data: any) => void }) {
  const [qty, setQty] = useState(request.quantity.toString());
  const [comment, setComment] = useState("");

  function submit(e: import("react").FormEvent) {
    e.preventDefault();
    const q = parseInt(qty);
    if (isNaN(q) || q <= 0) return alert("Please enter a valid quantity.");
    if (q > request.quantity) return alert(`You cannot return more than you took (${request.quantity}).`);
    onSave({ request_id: request.id, quantity: q, comment });
  }

  return (
    <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 grid place-items-center bg-slate-900/60 backdrop-blur-sm p-4 animate-in fade-in zoom-in-95 duration-200">
      <form
        onSubmit={submit}
        className="w-full max-w-xl space-y-8 rounded-[2.5rem] bg-white p-10 shadow-2xl border border-white/20 relative overflow-hidden"
      >
        <div className="absolute top-0 right-0 w-40 h-40 bg-sky-50 rounded-bl-[6rem] -mr-16 -mt-16 pointer-events-none" />
        
        <button type="button" onClick={onClose} className="absolute right-8 top-8 text-slate-400 hover:text-slate-600 transition-colors z-10">
          <X className="size-6" />
        </button>

        <div className="relative z-10">
           <h3 className="text-2xl font-black text-slate-900 tracking-tight leading-none uppercase italic text-sky-600">Asset Return Protocol</h3>
           <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mt-3">Item: <span className="text-slate-900">{request.item_name}</span> · Deployment: {request.quantity}</p>
        </div>

        <div className="space-y-6 relative z-10">
          <label className="block space-y-2">
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Payload Volume to Return</span>
            <input type="number" step="1" value={qty} onChange={(e) => setQty(e.target.value)} required className="h-16 w-full rounded-2xl border border-slate-200 bg-slate-50/50 px-6 text-xl font-black tracking-tighter focus:ring-4 focus:ring-sky-600/10 focus:border-sky-600 outline-none transition-all" />
            <p className="text-[9px] text-slate-400 font-black uppercase tracking-widest ml-1 mt-2">Whole units only</p>
          </label>

          <label className="block space-y-2">
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Deployment Context / Condition</span>
            <textarea value={comment} onChange={(e) => setComment(e.target.value)} required rows={4} className="w-full rounded-[1.5rem] border border-slate-200 bg-slate-50/50 p-6 text-sm font-bold focus:ring-4 focus:ring-sky-600/10 focus:border-sky-600 outline-none transition-all" placeholder="Detail any asset degradation or mission feedback..." />
          </label>
        </div>

        <div className="flex justify-end gap-4 pt-8 border-t border-slate-100 relative z-10">
          <button type="button" onClick={onClose} className="px-8 py-3 text-xs font-black text-slate-400 hover:text-slate-900 transition-colors uppercase tracking-widest">Cancel</button>
          <button type="submit" className="h-16 px-10 rounded-2xl bg-sky-600 text-white text-[10px] font-black uppercase tracking-[0.2em] hover:bg-sky-700 transition-all shadow-xl shadow-sky-600/10 flex items-center gap-3">
             <Undo2 className="size-5" /> Initiate Return Sync
          </button>
        </div>
      </form>
    </div>
  );
}

function InventoryItemModal({ initial, onClose, onSave }: { initial?: any; onClose: () => void; onSave: (data: any) => void }) {
  const [form, setForm] = useState({ 
    id: initial?.id,
    name: initial?.name ?? "", 
    category: initial?.category ?? "Fertilizer", 
    quantity: initial?.quantity ?? "", 
    min_threshold: initial?.min_threshold ?? "" 
  });

  return (
    <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 grid place-items-center bg-slate-900/60 backdrop-blur-sm p-4 animate-in fade-in zoom-in-95 duration-200">
      <form
        onSubmit={(e) => { e.preventDefault(); onSave({ ...form, quantity: parseInt(form.quantity.toString()), min_threshold: parseInt(form.min_threshold.toString()) }); }}
        className="w-full max-w-xl space-y-8 rounded-[2.5rem] bg-white p-10 shadow-2xl border border-white/20 relative overflow-hidden"
      >
        <div className="absolute top-0 right-0 w-40 h-40 bg-emerald-50 rounded-bl-[6rem] -mr-16 -mt-16 pointer-events-none" />
        
        <button type="button" onClick={onClose} className="absolute right-8 top-8 text-slate-400 hover:text-slate-600 transition-colors z-10">
          <X className="size-6" />
        </button>

        <div className="relative z-10">
           <h3 className="text-2xl font-black text-slate-900 tracking-tight leading-none uppercase italic">{initial ? "Modify Registry Item" : "New Asset Provisioning"}</h3>
           <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mt-3">Register equipment or consumables into system core.</p>
        </div>
        
        <div className="space-y-6 relative z-10">
          <label className="block space-y-2">
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Asset Nomenclature</span>
            <input value={form.name} onChange={(e) => setForm({...form, name: e.target.value})} required className="h-14 w-full rounded-2xl border border-slate-200 bg-slate-50/50 px-5 text-sm font-bold focus:ring-4 focus:ring-emerald-600/10 focus:border-emerald-600 outline-none transition-all" placeholder="e.g. NPK 15-15-15" />
          </label>
          
          <label className="block space-y-2">
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Logistics Category</span>
            <select value={form.category} onChange={(e) => setForm({...form, category: e.target.value})} className="h-14 w-full rounded-2xl border border-slate-200 bg-white px-5 text-sm font-black uppercase tracking-widest text-emerald-700 focus:ring-4 focus:ring-emerald-600/10 outline-none transition-all appearance-none">
              <option>Fertilizer</option><option>Pesticide</option><option>Hardware Tool</option>
            </select>
          </label>

          <div className="grid grid-cols-2 gap-6">
             <label className="block space-y-2">
               <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Initial Payload</span>
               <input type="number" step="1" value={form.quantity} onChange={(e) => setForm({...form, quantity: e.target.value})} required className="h-14 w-full rounded-2xl border border-slate-200 bg-slate-50/50 px-5 text-lg font-black tracking-tighter focus:ring-4 focus:ring-emerald-600/10 focus:border-emerald-600 outline-none transition-all" />
             </label>
             <label className="block space-y-2">
               <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Safety Threshold</span>
               <input type="number" step="1" value={form.min_threshold} onChange={(e) => setForm({...form, min_threshold: e.target.value})} required className="h-14 w-full rounded-2xl border border-slate-200 bg-slate-50/50 px-5 text-lg font-black tracking-tighter focus:ring-4 focus:ring-emerald-600/10 focus:border-emerald-600 outline-none transition-all" />
             </label>
          </div>
        </div>

        <div className="flex justify-end gap-4 pt-8 border-t border-slate-100 relative z-10">
          <button type="button" onClick={onClose} className="px-8 py-3 text-xs font-black text-slate-400 hover:text-slate-900 transition-colors uppercase tracking-widest">Cancel</button>
          <button type="submit" className="h-14 px-10 rounded-2xl bg-slate-900 text-[10px] font-black uppercase tracking-[0.2em] text-white hover:bg-emerald-600 transition-all shadow-xl shadow-slate-900/10">
            {initial ? "Update Registry Sync" : "Authorize Provisioning"}
          </button>
        </div>
      </form>
    </div>
  );
}
