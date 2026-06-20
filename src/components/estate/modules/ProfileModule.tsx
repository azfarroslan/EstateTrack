import { useState, useEffect, useRef } from "react";
import { useCurrentUser, useAuth } from "@/lib/auth-store";
import { User, Mail, Shield, Key, CheckCircle2, Camera, UploadCloud, Lock, MapPin } from "lucide-react";
import { updateMyProfile as updateMyProfileDb } from "@/lib/api/users.functions";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { compressImage } from "@/lib/utils";

export function ProfileModule() {
  const user = useCurrentUser();
  const refreshUser = useAuth((s) => s.refreshUser);
  
  const [fullName, setFullName] = useState(user?.full_name || "");
  const [email, setEmail] = useState(user?.email || "");
  const [profilePic, setProfilePic] = useState(user?.profile_picture || "");
  const [loading, setLoading] = useState(false);
  const [flash, setFlash] = useState("");
  const [error, setError] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (user) {
      setFullName(user.full_name);
      setEmail(user.email);
      setProfilePic(user.profile_picture || "");
    }
  }, [user]);

  if (!user) return null;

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
      const res = await updateMyProfileDb({
        data: {
          id: user.id,
          full_name: fullName,
          email,
          profile_picture: profilePic || null,
        }
      });

      if (res.ok) {
        setFlash("Profile parameters updated.");
        await refreshUser();
        setTimeout(() => setFlash(""), 3000);
      } else {
        setError(res.error || "Update failed.");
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
        <h2 className="text-2xl font-black tracking-tight text-slate-900 uppercase italic text-emerald-600">Admin Core Registry</h2>
        <p className="text-slate-500 text-xs font-bold uppercase tracking-widest opacity-60">System authority management & credential audit.</p>
      </header>

      <div className="grid gap-8 md:grid-cols-3">
        <div className="md:col-span-1 space-y-6">
          <Card className="rounded-[2.5rem] border-slate-200/60 shadow-2xl shadow-slate-200/50 overflow-hidden relative group">
            <div className="h-32 bg-slate-900 w-full relative overflow-hidden">
               <div className="absolute inset-0 opacity-10" style={{ backgroundImage: 'radial-gradient(circle at 2px 2px, white 1px, transparent 0)', backgroundSize: '24px 24px' }} />
            </div>
            <CardContent className="p-6 text-center -mt-16 relative z-10">
              <div className="relative mx-auto mb-6 w-32 h-32">
                <div className="w-full h-full rounded-[3rem] bg-white p-2 shadow-2xl">
                  {profilePic ? (
                    <img src={profilePic} alt={user.full_name} className="w-full h-full object-cover rounded-[2.5rem]" />
                  ) : (
                    <div className="w-full h-full rounded-[2.5rem] bg-slate-100 flex items-center justify-center text-4xl font-black text-slate-400 italic shadow-inner">
                      {user.full_name.charAt(0).toUpperCase()}
                    </div>
                  )}
                </div>
                <button 
                  onClick={() => fileInputRef.current?.click()}
                  className="absolute bottom-1 right-1 size-10 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shadow-lg hover:bg-emerald-700 transition-all border-4 border-white"
                >
                  <Camera className="size-5" />
                </button>
                <input 
                  type="file" 
                  ref={fileInputRef} 
                  onChange={handleFileChange} 
                  accept="image/*" 
                  className="hidden" 
                />
              </div>

              <h3 className="text-2xl font-black text-slate-900 tracking-tighter leading-none">{user.full_name}</h3>
              <p className="text-[10px] font-black text-emerald-600 uppercase tracking-[0.3em] mt-3 bg-emerald-50 py-1.5 rounded-full inline-block px-4 border border-emerald-100">System Administrator</p>
              
              <div className="mt-8 grid grid-cols-2 gap-3 text-[10px] font-black uppercase tracking-widest">
                <div className="bg-slate-50 p-4 rounded-3xl border border-slate-100">
                  <p className="text-slate-400 mb-1">Status</p>
                  <p className="text-slate-900">Active</p>
                </div>
                <div className="bg-slate-50 p-4 rounded-3xl border border-slate-100">
                  <p className="text-slate-400 mb-1">Tier</p>
                  <p className="text-slate-900">Level 0</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="md:col-span-2">
          <form onSubmit={handleUpdate} className="bg-white rounded-[2.5rem] shadow-2xl shadow-slate-200/50 border border-slate-200/60 overflow-hidden">
            <div className="px-10 py-10 border-b border-slate-100 bg-slate-50/30 flex items-center justify-between">
              <div>
                <h3 className="text-xl font-black text-slate-900 tracking-tight leading-none uppercase">Identity Parameters</h3>
                <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mt-2">Manage your operational display data.</p>
              </div>
              <div className="size-12 rounded-3xl bg-slate-900 flex items-center justify-center text-white shadow-xl shadow-slate-900/20">
                <Shield className="size-6" />
              </div>
            </div>
            
            <div className="p-10 space-y-8">
              {error && (
                <div className="rounded-[2rem] bg-red-50 p-5 text-sm font-bold text-red-700 border border-red-100 flex items-center gap-4 animate-shake">
                  <Lock className="size-5 shrink-0" />
                  <p>{error}</p>
                </div>
              )}
              {flash && (
                <div className="rounded-[2rem] bg-emerald-50 p-5 text-sm font-bold text-emerald-700 border border-emerald-100 flex items-center gap-4 animate-in slide-in-from-top-2">
                  <CheckCircle2 className="size-5 shrink-0" />
                  <p>{flash}</p>
                </div>
              )}

              <div className="space-y-6">
                <label className="block space-y-2">
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] ml-2">Authorized Full Name</span>
                  <div className="relative group">
                    <User className="absolute left-5 top-1/2 -translate-y-1/2 size-5 text-slate-300 group-focus-within:text-emerald-600 transition-colors" />
                    <input
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="h-16 w-full rounded-[1.5rem] border border-slate-200 bg-slate-50/50 pl-14 pr-6 text-base font-bold focus:border-emerald-600 focus:bg-white focus:ring-4 focus:ring-emerald-600/10 transition-all outline-none"
                    />
                  </div>
                </label>

                <label className="block space-y-2">
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] ml-2">Operational Email Path</span>
                  <div className="relative group">
                    <Mail className="absolute left-5 top-1/2 -translate-y-1/2 size-5 text-slate-300 group-focus-within:text-emerald-600 transition-colors" />
                    <input
                      required
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="h-16 w-full rounded-[1.5rem] border border-slate-200 bg-slate-50/50 pl-14 pr-6 text-base font-bold focus:border-emerald-600 focus:bg-white focus:ring-4 focus:ring-emerald-600/10 transition-all outline-none"
                    />
                  </div>
                </label>

                <div className="pt-10 mt-6 border-t border-slate-100">
                  <div className="flex items-center justify-between mb-8">
                     <div className="flex items-center gap-3">
                        <Key className="size-5 text-slate-400" />
                        <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Global Secret Keys Managed by Security</p>
                     </div>
                  </div>
                  
                  <button 
                    type="submit" 
                    disabled={loading}
                    className="group relative h-16 w-full overflow-hidden rounded-[1.5rem] bg-slate-900 text-sm font-black uppercase tracking-[0.3em] text-white shadow-2xl shadow-slate-900/20 hover:bg-emerald-600 transition-all active:scale-[0.98] disabled:opacity-50"
                  >
                    <div className="flex items-center justify-center gap-3 relative z-10">
                      {loading ? "Authorizing Data Sync..." : (
                        <>
                          <UploadCloud className="size-6" />
                          <span>Commit Authority Updates</span>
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

