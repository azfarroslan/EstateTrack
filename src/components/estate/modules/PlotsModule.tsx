import { useState, useEffect, useMemo } from "react";
import { useEstate } from "@/lib/estate-store";
import { 
  getPlots, 
  addPlot as addPlotDb, 
  updatePlot as updatePlotDb, 
  deletePlot as deletePlotDb 
} from "@/lib/api/plots.functions";
import { Map as MapIcon2, Plus, MapPin, Maximize, Edit2, Trash2, Globe, X, Layers } from "lucide-react";
import { toast } from "sonner";
import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
import L from "leaflet";

// Fix Leaflet marker icons
import markerIcon2x from "leaflet/dist/images/marker-icon-2x.png";
import markerIcon from "leaflet/dist/images/marker-icon.png";
import markerShadow from "leaflet/dist/images/marker-shadow.png";

const DefaultIcon = L.icon({
  iconUrl: markerIcon,
  iconRetinaUrl: markerIcon2x,
  shadowUrl: markerShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

L.Marker.prototype.options.icon = DefaultIcon;

export function EstateMasterMap({ plots }: { plots: any[] }) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const geoPlots = useMemo(() => 
    plots.filter(p => p.latitude && p.longitude && !isNaN(parseFloat(p.latitude)) && !isNaN(parseFloat(p.longitude))),
    [plots]
  );

  const center = useMemo(() => {
    if (geoPlots.length === 0) return [4.2105, 101.9758]; // Center of Malaysia
    const lat = geoPlots.reduce((a, b) => a + parseFloat(b.latitude), 0) / geoPlots.length;
    const lng = geoPlots.reduce((a, b) => a + parseFloat(b.longitude), 0) / geoPlots.length;
    return [lat, lng];
  }, [geoPlots]);

  if (!mounted) return (
    <div className="h-96 w-full rounded-3xl bg-slate-100 animate-pulse flex items-center justify-center">
       <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Initializing Estate Map...</p>
    </div>
  );

  if (geoPlots.length === 0) return (
    <div className="h-96 w-full rounded-3xl border-2 border-dashed border-slate-200 bg-slate-50/50 flex flex-col items-center justify-center space-y-4">
       <Layers className="size-12 text-slate-200" />
       <div className="text-center">
          <p className="text-sm font-bold text-slate-900">No Geospatial Data Available</p>
          <p className="text-xs text-slate-500">Configure GPS coordinates for your plots to see them on the master map.</p>
       </div>
    </div>
  );

  return (
    <div className="relative h-[500px] w-full rounded-3xl overflow-hidden border border-white/20 shadow-2xl shadow-emerald-900/5 group">
      <div className="absolute top-4 right-4 z-[1000] bg-white/90 backdrop-blur-md px-3 py-1.5 rounded-full shadow-sm border border-emerald-100">
         <p className="text-[10px] font-black text-emerald-700 uppercase tracking-widest flex items-center gap-2">
            <Globe className="size-3" />
            {geoPlots.length} Sectors Mapped
         </p>
      </div>
      
      <MapContainer 
        center={center as any} 
        zoom={14} 
        style={{ height: '100%', width: '100%' }}
        scrollWheelZoom={false}
      >
        <TileLayer
          attribution='&copy; Esri &mdash; Source: Esri, i-cubed, USDA, USGS, AEX, GeoEye, Getmapping, Aerogrid, IGN, IGP, UPR-EGP, and the GIS User Community'
          url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
        />
        {geoPlots.map((p) => (
          <Marker key={p.id} position={[parseFloat(p.latitude), parseFloat(p.longitude)]}>
            <Popup className="custom-popup">
              <div className="p-1">
                <p className="text-[10px] font-black text-emerald-600 uppercase mb-0.5">{p.code}</p>
                <p className="text-sm font-bold text-slate-900 mb-2">{p.name}</p>
                <div className="flex items-center gap-2 text-[10px] font-bold text-slate-500 uppercase">
                   <Maximize className="size-3" />
                   {p.hectares} Hectares
                </div>
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
}

export function PlotsModule() {
  const plots = useEstate((s) => s.plots);
  const setPlots = useEstate((s) => s.setPlots);
  const [loading, setLoading] = useState(false);
  const [modalMode, setModalMode] = useState<'create' | 'edit' | null>(null);
  const [editingPlot, setEditingPlot] = useState<any>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchPlots();
  }, []);

  async function fetchPlots() {
    setLoading(true);
    try {
      const res = await getPlots();
      if (res.ok && res.plots) {
        setPlots(res.plots);
      } else {
        setError("Failed to fetch plots from database.");
      }
    } catch (err) {
      console.error(err);
      setError("Database error. Is XAMPP running?");
    } finally {
      setLoading(false);
    }
  }

  async function handleAddPlot(data: any) {
    try {
      const res = await addPlotDb({ data });
      if (res.ok) {
        toast.success("New sector registered.");
        fetchPlots();
        setModalMode(null);
      } else {
        toast.error(res.error || "Failed to add plot");
      }
    } catch (err) {
      toast.error("Database error.");
    }
  }

  async function handleUpdatePlot(data: any) {
    try {
      const res = await updatePlotDb({ data: { ...data, id: editingPlot.id } });
      if (res.ok) {
        toast.success("Sector details updated.");
        fetchPlots();
        setModalMode(null);
        setEditingPlot(null);
      } else {
        toast.error(res.error || "Failed to update plot");
      }
    } catch (err) {
      toast.error("Database error.");
    }
  }

  async function handleDeletePlot(id: number) {
    if (!window.confirm("Are you sure you want to delete this sector? All associated data will be affected.")) return;
    
    try {
      const res = await deletePlotDb({ data: { id } });
      if (res.ok) {
        toast.success("Sector deleted.");
        fetchPlots();
      } else {
        toast.error(res.error || "Failed to delete plot");
      }
    } catch (err) {
      toast.error("Database error.");
    }
  }

  const totalHectares = plots.reduce((a, b) => a + Number(b.hectares), 0);

  return (
    <section className="space-y-12 animate-in fade-in duration-700">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-1">
          <h2 className="text-3xl font-black tracking-tight text-slate-900 uppercase italic">Geospatial Registry</h2>
          <p className="text-slate-500 text-xs font-bold uppercase tracking-widest opacity-60">System-wide sector allocation and land management.</p>
        </div>
        <button
          onClick={() => setModalMode('create')}
          className="group relative h-12 px-8 overflow-hidden rounded-2xl bg-slate-900 text-xs font-black uppercase tracking-[0.2em] text-white shadow-xl shadow-slate-900/20 hover:bg-emerald-600 transition-all active:scale-[0.98] flex items-center gap-2"
        >
          <Plus className="size-4" />
          Register New Plot
        </button>
      </header>

      {error && (
        <div className="rounded-[1.5rem] bg-red-50 p-5 text-sm font-bold text-red-700 border border-red-100 flex gap-3 items-center animate-shake">
          <AlertTriangle className="size-5" /> {error}
        </div>
      )}

      {/* ESTATE MASTER MAP */}
      <div className="space-y-4">
         <div className="flex items-center gap-2">
            <MapIcon2 className="size-4 text-emerald-600" />
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-widest">Geospatial Overview</h3>
         </div>
         <EstateMasterMap plots={plots} />
      </div>

      <div className="space-y-6">
        <div className="flex items-center gap-2">
            <Layers className="size-4 text-slate-400" />
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-widest">Sector Registry ({plots.length})</h3>
        </div>
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {plots.map((p) => (
            <article key={p.id} className="glass-card group p-6 hover:border-emerald-200 transition-all">
              <div className="flex items-start justify-between mb-4">
                <div className="size-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center shadow-sm">
                  <MapPin className="size-6" />
                </div>
                <div className="flex items-center gap-2">
                  <button 
                    onClick={() => {
                      setEditingPlot(p);
                      setModalMode('edit');
                    }}
                    className="p-2 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-emerald-600 transition-colors"
                  >
                    <Edit2 className="size-4" />
                  </button>
                  <button 
                    onClick={() => handleDeletePlot(p.id)}
                    className="p-2 rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-600 transition-colors"
                  >
                    <Trash2 className="size-4" />
                  </button>
                </div>
              </div>
              
              <h3 className="text-xl font-bold text-slate-900 mb-1">{p.code}</h3>
              <p className="text-sm font-medium text-slate-500 mb-4">{p.name}</p>
              
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-slate-700 bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-100">
                  <Maximize className="size-3 text-emerald-600" />
                  <span className="text-xs font-bold">{p.hectares} HA</span>
                </div>
                {p.latitude && p.longitude && (
                  <a 
                    href={`https://www.google.com/maps?q=${p.latitude},${p.longitude}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1.5 text-[10px] font-black text-emerald-600 uppercase tracking-widest hover:underline"
                  >
                    <Globe className="size-3" />
                    View Map
                  </a>
                )}
              </div>
            </article>
          ))}
          {plots.length === 0 && !loading && (
            <div className="col-span-full py-20 text-center glass-card border-dashed">
               <MapIcon2 className="size-12 text-slate-200 mx-auto mb-4" />
               <p className="text-sm text-slate-400 font-medium tracking-tight">No plots configured yet.</p>
            </div>
          )}
        </div>
      </div>

      {modalMode && (
        <PlotModal
          mode={modalMode}
          initialData={editingPlot}
          onClose={() => {
            setModalMode(null);
            setEditingPlot(null);
          }}
          onSave={modalMode === 'create' ? handleAddPlot : handleUpdatePlot}
        />
      )}
    </section>
  );
}

function PlotModal({ 
  mode, 
  initialData, 
  onClose, 
  onSave 
}: { 
  mode: 'create' | 'edit';
  initialData?: any;
  onClose: () => void; 
  onSave: (p: any) => void; 
}) {
  const [code, setCode] = useState(initialData?.code || "");
  const [name, setName] = useState(initialData?.name || "");
  const [hectares, setHectares] = useState(initialData?.hectares?.toString() || "");
  const [lat, setLat] = useState(initialData?.latitude?.toString() || "");
  const [lng, setLng] = useState(initialData?.longitude?.toString() || "");
  const [capturing, setCapturing] = useState(false);
  const [error, setError] = useState("");

  const isValidCoord = useMemo(() => {
    const l1 = parseFloat(lat);
    const l2 = parseFloat(lng);
    return !isNaN(l1) && !isNaN(l2) && l1 !== 0 && l2 !== 0;
  }, [lat, lng]);

  function captureGPS() {
    if (!navigator.geolocation) return setError("GPS not supported.");
    setCapturing(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLat(pos.coords.latitude.toString());
        setLng(pos.coords.longitude.toString());
        setCapturing(false);
        toast.success("Current location captured.");
      },
      () => {
        setError("Could not acquire location.");
        setCapturing(false);
      },
      { enableHighAccuracy: true }
    );
  }

  function submit(e: import("react").FormEvent) {
    e.preventDefault();
    const h = parseFloat(hectares);
    const l1 = lat.trim() ? parseFloat(lat) : null;
    const l2 = lng.trim() ? parseFloat(lng) : null;

    if (!code.trim() || !name.trim()) return setError("Plot code and name are required.");
    if (isNaN(h) || h <= 0) return setError("Hectares must be a positive number.");
    
    onSave({ 
      code: code.trim().toUpperCase(), 
      name: name.trim(), 
      hectares: h,
      latitude: l1,
      longitude: l2
    });
  }

  return (
    <div role="dialog" aria-modal="true" className="fixed inset-0 z-[9999] grid place-items-center bg-slate-900/60 backdrop-blur-sm p-4 animate-in fade-in zoom-in-95 duration-200">
      <form onSubmit={submit} className="w-full max-w-xl space-y-6 rounded-3xl bg-white p-8 shadow-2xl border border-white/20 relative">
        <button type="button" onClick={onClose} className="absolute right-6 top-6 text-slate-400 hover:text-slate-600 transition-colors">
          <X className="size-5" />
        </button>
        
        <div>
           <h3 className="text-xl font-bold text-slate-900">{mode === 'create' ? 'Register New Plot' : 'Edit Plot Details'}</h3>
           <p className="text-sm text-slate-500 mt-1">Manage sector parameters and exact geospatial location.</p>
        </div>
        
        {error && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700 border border-red-100 font-medium">⚠ {error}</p>}
        
        <div className="grid gap-6 sm:grid-cols-2">
           <div className="space-y-4">
             <label className="block space-y-1.5">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-widest">Plot Code</span>
                <input value={code} onChange={(e) => setCode(e.target.value)} placeholder="e.g. LDG-D1" className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/50 px-4 focus:ring-4 focus:ring-emerald-600/10 focus:border-emerald-600 outline-none transition-all uppercase font-semibold" />
             </label>
             <label className="block space-y-1.5">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-widest">Plot Name</span>
                <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Ladang Sawit Utara" className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/50 px-4 focus:ring-4 focus:ring-emerald-600/10 focus:border-emerald-600 outline-none transition-all font-semibold" />
             </label>
             <label className="block space-y-1.5">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-widest">Size (Hectares)</span>
                <input inputMode="decimal" type="number" step="0.01" value={hectares} onChange={(e) => setHectares(e.target.value)} placeholder="0.00" className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/50 px-4 focus:ring-4 focus:ring-emerald-600/10 focus:border-emerald-600 outline-none transition-all font-semibold" />
             </label>
           </div>

           <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-widest">GPS Coordinates</span>
                <button 
                  type="button" 
                  onClick={captureGPS}
                  disabled={capturing}
                  className="text-[10px] font-black text-emerald-600 hover:text-emerald-700 uppercase tracking-widest flex items-center gap-1"
                >
                  <MapPin className={`size-3 ${capturing ? 'animate-bounce' : ''}`} />
                  {capturing ? 'Locating...' : 'Locate Me'}
                </button>
              </div>
              
              <div className="grid grid-cols-2 gap-3">
                 <input 
                  value={lat} 
                  onChange={(e) => setLat(e.target.value)} 
                  placeholder="Latitude" 
                  className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3 text-xs focus:ring-4 focus:ring-emerald-600/10 outline-none font-mono" 
                 />
                 <input 
                  value={lng} 
                  onChange={(e) => setLng(e.target.value)} 
                  placeholder="Longitude" 
                  className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3 text-xs focus:ring-4 focus:ring-emerald-600/10 outline-none font-mono" 
                 />
              </div>
              
              <div className="flex justify-center">
                 <a 
                  href="https://www.google.com/maps" 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="text-[9px] font-bold text-slate-400 uppercase tracking-widest hover:text-emerald-600 flex items-center gap-1"
                 >
                   <Globe className="size-2.5" />
                   Open Google Maps to find coordinates
                 </a>
              </div>

              <div className="relative aspect-video rounded-2xl bg-slate-100 border border-slate-200 overflow-hidden flex items-center justify-center">
                 {isValidCoord ? (
                   <iframe 
                    key={`${lat}-${lng}`}
                    src={`https://maps.google.com/maps?q=${lat},${lng}&t=k&z=17&ie=UTF8&iwloc=&output=embed`}
                    width="100%" 
                    height="100%" 
                    style={{ border: 0 }} 
                    allowFullScreen 
                    loading="lazy"
                   ></iframe>
                 ) : (
                   <div className="text-center p-6 space-y-2">
                      <Globe className="size-8 text-slate-300 mx-auto" />
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Enter coordinates to preview satellite view</p>
                   </div>
                 )}
              </div>
           </div>
        </div>

        <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
          <button type="button" onClick={onClose} className="px-6 py-2.5 text-sm font-bold text-slate-500 hover:text-slate-800 transition-colors uppercase tracking-widest">Cancel</button>
          <button type="submit" className="btn-primary min-w-[140px]">
            {mode === 'create' ? 'Register Sector' : 'Save Changes'}
          </button>
        </div>
      </form>
    </div>
  );
}
