import type { ReactNode } from "react";
import { Sprout, ShieldCheck, Database, Leaf } from "lucide-react";

export function AuthShell({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  return (
    <div className="min-h-dvh bg-slate-50 flex items-center justify-center p-4 sm:p-6 lg:p-8 relative overflow-hidden">
      {/* Decorative background elements */}
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-emerald-100/40 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-emerald-200/30 rounded-full blur-[120px] pointer-events-none" />
      
      <div className="max-w-6xl w-full grid lg:grid-cols-2 bg-white rounded-[2.5rem] shadow-2xl overflow-hidden border border-white relative z-10">
        {/* Left side: Branding & Hero */}
        <div className="hidden lg:flex flex-col justify-between p-12 bg-gradient-to-br from-emerald-600 to-emerald-800 text-white relative">
          <div className="absolute inset-0 opacity-10 pointer-events-none" style={{ backgroundImage: 'radial-gradient(circle at 2px 2px, white 1px, transparent 0)', backgroundSize: '32px 32px' }} />
          
          <div className="relative z-10">
            <div className="flex items-center gap-3 mb-16">
              <div className="size-12 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center border border-white/20">
                <Leaf className="size-6 text-white" />
              </div>
              <div>
                <h2 className="text-2xl font-black tracking-tighter uppercase italic">EstateTrack</h2>
                <p className="text-[10px] font-bold uppercase tracking-[0.3em] opacity-60 leading-none">Management Core</p>
              </div>
            </div>

            <div className="space-y-8">
              <h1 className="text-5xl font-black leading-[1.1] tracking-tight">
                Precision Agriculture <br />
                <span className="text-emerald-200">Tracking Reimagined.</span>
              </h1>
              <p className="text-lg text-emerald-50/80 leading-relaxed max-w-md">
                Monitor yields, coordinate workforce tasks, and automate payroll with our enterprise-grade plantation management suite.
              </p>
            </div>
          </div>

          <div className="relative z-10 flex flex-wrap gap-6 pt-12 border-t border-white/10">
             <div className="flex items-center gap-3">
                <div className="size-10 rounded-xl bg-white/10 flex items-center justify-center"><ShieldCheck className="size-5" /></div>
                <div>
                   <p className="text-xs font-bold uppercase tracking-widest leading-none">Secure Access</p>
                   <p className="text-[10px] opacity-60 mt-1">Role-Based Guarding</p>
                </div>
             </div>
             <div className="flex items-center gap-3">
                <div className="size-10 rounded-xl bg-white/10 flex items-center justify-center"><Database className="size-5" /></div>
                <div>
                   <p className="text-xs font-bold uppercase tracking-widest leading-none">Live Storage</p>
                   <p className="text-[10px] opacity-60 mt-1">MySQL Enterprise</p>
                </div>
             </div>
          </div>
        </div>

        {/* Right side: Form */}
        <div className="p-8 sm:p-12 lg:p-16 flex flex-col justify-center bg-white">
          <div className="mb-10 lg:hidden flex items-center gap-3 justify-center">
             <div className="size-10 rounded-xl bg-emerald-600 flex items-center justify-center text-white">
                <Leaf className="size-5" />
             </div>
             <h2 className="text-xl font-black tracking-tighter uppercase italic text-slate-900">EstateTrack</h2>
          </div>

          <div className="max-w-md mx-auto w-full">
            <div className="mb-10">
              <h3 className="text-3xl font-black text-slate-900 tracking-tight">{title}</h3>
              {subtitle && <p className="text-slate-500 mt-2 font-medium">{subtitle}</p>}
            </div>

            <main>
              {children}
            </main>

            <footer className="mt-12 pt-8 border-t border-slate-100">
               <div className="flex items-center justify-between opacity-40 grayscale group hover:grayscale-0 hover:opacity-100 transition-all">
                  <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400">Powered by Digital Core</p>
                  <div className="flex gap-4">
                     <Sprout className="size-4 text-emerald-600" />
                  </div>
               </div>
            </footer>
          </div>
        </div>
      </div>
    </div>
  );
}