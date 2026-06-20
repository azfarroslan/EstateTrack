import { useState, useEffect, useRef } from "react";
import { useAuth, useCurrentUser } from "@/lib/auth-store";
import { useEstate } from "@/lib/estate-store";
import { updateMyProfile } from "@/lib/api/users.functions";
import { User, Mail, Shield, MapPin, Key, CheckCircle2, Camera, UploadCloud, HardHat } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";
import { compressImage } from "@/lib/utils";

export function WorkerProfileModule() {
  const user = useCurrentUser();
  const refreshUser = useAuth((s) => s.refreshUser);
  const plots = useEstate((s) => s.plots);

  const [fullName, setFullName] = useState(user?.full_name || "");
  const [email, setEmail] = useState(user?.email || "");
  const [profilePic, setProfilePic] = useState(user?.profile_picture || "");
  const [loading, setLoading] = useState(false);
  const [flash, setFlash] = useState("");
  const [error, setError] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Sync state if user changes (e.g. after refresh)
  useEffect(() => {
    if (user) {
      setFullName(user.full_name);
      setEmail(user.email);
      setProfilePic(user.profile_picture || "");
    }
  }, [user]);

  if (!user) return null;

  const assignedPlots = plots.filter(p => user.assigned_plot_ids?.includes(p.id));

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

  async function handleUpdate(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setFlash("");
    setLoading(true);

    try {
      const res = await updateMyProfile({
        data: {
          id: user!.id,
          full_name: fullName,
          email,
          profile_picture: profilePic || null,
        }
      });

      if (res.ok) {
        setFlash("Profile updated successfully.");
        await refreshUser(); // Refresh global user state to reflect changes
        setTimeout(() => setFlash(""), 3000);
      } else {
        setError(res.error || "Failed to update profile.");
      }
    } catch (err) {
      setError("An unexpected error occurred.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-8 animate-in fade-in duration-700">
      <header className="space-y-1">
        <h2 className="text-2xl font-black tracking-tight text-slate-900 uppercase italic">Worker Core Identity</h2>
        <p className="text-slate-500 text-xs font-bold uppercase tracking-widest opacity-60">Personal identification & field assignment registry.</p>
      </header>

      <div className="grid gap-8 md:grid-cols-3">
        {/* Profile Card */}
        <div className="md:col-span-1 space-y-6">
          <Card className="rounded-[2rem] border-slate-200/60 shadow-xl shadow-slate-200/50 overflow-hidden relative group">
            <div className="h-24 bg-gradient-to-r from-amber-500 to-amber-700 w-full" />
            <CardContent className="p-6 text-center -mt-12 relative z-10">
              <div className="relative mx-auto mb-4 w-28 h-28">
                <div className="w-full h-full rounded-[2.5rem] bg-white p-1.5 shadow-xl">
                  {profilePic ? (
                    <img src={profilePic} alt={user.full_name} className="w-full h-full object-cover rounded-[2rem]" />
                  ) : (
                    <div className="w-full h-full rounded-[2rem] bg-amber-100 flex items-center justify-center text-3xl font-black text-amber-700 italic shadow-inner">
                      {user.full_name.charAt(0).toUpperCase()}
                    </div>
                  )}
                </div>
                <button 
                  onClick={() => fileInputRef.current?.click()}
                  className="absolute bottom-1 right-1 size-9 rounded-2xl bg-slate-900 text-white flex items-center justify-center shadow-lg hover:bg-amber-600 transition-all border-4 border-white"
                >
                  <Camera className="size-4" />
                </button>
                <input 
                  type="file" 
                  ref={fileInputRef} 
                  onChange={handleFileChange} 
                  accept="image/*" 
                  className="hidden" 
                />
              </div>

              <h3 className="text-xl font-black text-slate-900 tracking-tight leading-none">{user.full_name}</h3>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mt-2 italic">Worker</p>
              
              <div className="mt-8 space-y-2">
                <div className="flex items-center gap-3 bg-slate-50 p-3 rounded-2xl border border-slate-100 group/item hover:bg-amber-50 hover:border-amber-100 transition-all">
                  <div className="size-8 rounded-xl bg-white flex items-center justify-center shadow-sm text-amber-600">
                    <Shield className="size-4" />
                  </div>
                  <div className="text-left">
                    <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1">Status</p>
                    <p className="text-[10px] font-black text-amber-700 uppercase tracking-widest leading-none">Active Personnel</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 bg-slate-50 p-3 rounded-2xl border border-slate-100 group/item hover:bg-amber-50 hover:border-amber-100 transition-all">
                  <div className="size-8 rounded-xl bg-white flex items-center justify-center shadow-sm text-amber-600">
                    <MapPin className="size-4" />
                  </div>
                  <div className="text-left">
                    <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1">Assigned</p>
                    <p className="text-[10px] font-black text-amber-700 uppercase tracking-widest leading-none">{assignedPlots.length} Working Sectors</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Assigned Plots Summary */}
          <Card className="rounded-[2rem] border-slate-200/60 shadow-xl shadow-slate-200/50 overflow-hidden">
            <CardHeader className="bg-slate-50/50 pb-4 border-b border-slate-100">
              <CardTitle className="text-[11px] font-black text-slate-500 uppercase tracking-[0.2em] flex items-center gap-2">
                <HardHat className="size-4 text-amber-600" /> Plot Assignments
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <div className="divide-y divide-slate-100">
                {assignedPlots.length > 0 ? (
                  assignedPlots.map(p => (
                    <div key={p.id} className="p-4 flex items-center justify-between group hover:bg-slate-50 transition-all">
                      <div>
                        <p className="text-sm font-black text-slate-800 uppercase italic">{p.code}</p>
                        <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">{p.name}</p>
                      </div>
                      <div className="size-8 rounded-xl bg-amber-50 flex items-center justify-center text-amber-600 border border-amber-100">
                        <CheckCircle2 className="size-4" />
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="p-8 text-center">
                    <MapPin className="size-10 text-slate-100 mx-auto mb-3" />
                    <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">No Active Sectors</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Update Form */}
        <div className="md:col-span-2">
          <form onSubmit={handleUpdate} className="bg-white rounded-[2rem] shadow-xl shadow-slate-200/50 border border-slate-200/60 overflow-hidden">
            <div className="px-8 py-8 border-b border-slate-100 bg-slate-50/30">
              <div className="flex items-center gap-4">
                <div className="size-12 rounded-2xl bg-amber-600 flex items-center justify-center text-white shadow-lg shadow-amber-600/20">
                  <User className="size-6" />
                </div>
                <div>
                  <h3 className="text-xl font-black text-slate-900 tracking-tight leading-none">Personal Parameters</h3>
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mt-2">Manage your display profile information.</p>
                </div>
              </div>
            </div>
            
            <div className="p-8 space-y-8">
              {error && (
                <div className="rounded-[1.5rem] bg-red-50 p-4 text-sm font-bold text-red-700 border border-red-100 flex items-center gap-3 animate-shake">
                  <Shield className="size-5 shrink-0" />
                  <p>{error}</p>
                </div>
              )}
              {flash && (
                <div className="rounded-[1.5rem] bg-emerald-50 p-4 text-sm font-bold text-emerald-700 border border-emerald-100 flex items-center gap-3 animate-in slide-in-from-top-2">
                  <CheckCircle2 className="size-5 shrink-0" />
                  <p>{flash}</p>
                </div>
              )}

              <div className="grid gap-6">
                <label className="block space-y-2">
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Full Legal Name</span>
                  <div className="relative group">
                    <User className="absolute left-4 top-1/2 -translate-y-1/2 size-5 text-slate-300 group-focus-within:text-amber-600 transition-colors" />
                    <input
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="h-14 w-full rounded-2xl border border-slate-200 bg-slate-50/50 pl-12 pr-4 text-sm font-bold focus:border-amber-600 focus:bg-white focus:ring-4 focus:ring-amber-600/10 transition-all outline-none"
                    />
                  </div>
                </label>

                <label className="block space-y-2">
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Registered Email</span>
                  <div className="relative group">
                    <Mail className="absolute left-4 top-1/2 -translate-y-1/2 size-5 text-slate-300 group-focus-within:text-amber-600 transition-colors" />
                    <input
                      required
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="h-14 w-full rounded-2xl border border-slate-200 bg-slate-50/50 pl-12 pr-4 text-sm font-bold focus:border-amber-600 focus:bg-white focus:ring-4 focus:ring-amber-600/10 transition-all outline-none"
                    />
                  </div>
                </label>

                <div className="pt-8 mt-4 border-t border-slate-100">
                  <div className="flex items-start gap-3 bg-slate-50 p-4 rounded-2xl border border-slate-100 mb-8">
                    <Key className="size-5 text-slate-400 shrink-0 mt-0.5" />
                    <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest leading-relaxed">
                      Note: Credentials (password) can only be modified by the HR / Admin team for security compliance.
                    </p>
                  </div>
                  
                  <button 
                    type="submit" 
                    disabled={loading}
                    className="group relative h-14 w-full overflow-hidden rounded-2xl bg-slate-900 text-sm font-black uppercase tracking-[0.2em] text-white shadow-xl shadow-slate-900/20 hover:bg-slate-800 hover:shadow-slate-900/30 transition-all active:scale-[0.98] disabled:opacity-50"
                  >
                    <div className="flex items-center justify-center gap-2 relative z-10">
                      {loading ? "Syncing..." : (
                        <>
                          <UploadCloud className="size-5" />
                          <span>Update Profile</span>
                        </>
                      )}
                    </div>
                  </button>
                </div>
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
