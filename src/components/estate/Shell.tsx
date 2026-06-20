import { useEffect, useState, useMemo, type ReactNode } from "react";
import { useEstate } from "@/lib/estate-store";
import { useAuth, useCurrentUser } from "@/lib/auth-store";
import { getPlots } from "@/lib/api/plots.functions";
import { 
  Link, 
  Outlet, 
  useLocation,
  useNavigate
} from "@tanstack/react-router";
import { UnauthorizedPage } from "./auth/StatusPages";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar";
import { 
  Users, 
  Sprout, 
  Wallet, 
  Package, 
  CheckSquare, 
  AlertTriangle, 
  FileText, 
  UserCheck,
  LogOut,
  ChevronLeft,
  ChevronRight,
  MapPin,
  ClipboardList,
  User,
  Map,
  LayoutDashboard,
  ShieldCheck,
  HardHat,
  Leaf
} from "lucide-react";

const adminTabs = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard, path: "/dashboard" },
  { id: "plots", label: "Plots", icon: Map, path: "/plots" },
  { id: "workers", label: "Workers", icon: Users, path: "/workers" },
  { id: "harvest", label: "Harvest", icon: Sprout, path: "/harvest" },
  { id: "payroll", label: "Payroll", icon: Wallet, path: "/payroll" },
  { id: "inventory", label: "Inventory", icon: Package, path: "/inventory" },
  { id: "tasks", label: "Tasks", icon: CheckSquare, path: "/tasks" },
  { id: "incidents", label: "Incidents", icon: AlertTriangle, path: "/incidents" },
  { id: "report", label: "Daily Report", icon: FileText, path: "/report" },
  { id: "approvals", label: "Approvals", icon: UserCheck, path: "/approvals" },
] as const;

const supervisorTabs = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard, path: "/supervisor/dashboard" },
  { id: "log", label: "Log Harvest", icon: ClipboardList, path: "/supervisor/harvest" },
  { id: "tasks", label: "My Tasks", icon: CheckSquare, path: "/supervisor/tasks" },
  { id: "inventory", label: "Inventory", icon: Package, path: "/supervisor/inventory" },
  { id: "incident", label: "Flag Issue", icon: AlertTriangle, path: "/supervisor/incident" },
  { id: "profile", label: "My Profile", icon: User, path: "/supervisor/profile" },
] as const;

const workerTabs = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard, path: "/worker/dashboard" },
  { id: "tasks", label: "My Work Queue", icon: CheckSquare, path: "/worker/tasks" },
  { id: "profile", label: "My Profile", icon: User, path: "/worker/profile" },
] as const;

export function Shell({ children }: { children?: ReactNode }) {
  const user = useCurrentUser();
  const logout = useAuth((s) => s.logout);
  const plots = useEstate((s) => s.plots);
  const setPlots = useEstate((s) => s.setPlots);
  const activePlotId = useEstate((s) => s.activeSupervisorPlotId);
  const setActivePlot = useEstate((s) => s.setActivePlot);
  
  const location = useLocation();
  const navigate = useNavigate();

  const [forbidden, setForbidden] = useState(false);

  const role = user?.role || "pending";

  useEffect(() => {
    // Refresh user data on mount to ensure we have the latest (e.g. profile picture)
    const { refreshUser } = useAuth.getState();
    refreshUser();
  }, []);

  useEffect(() => {
    async function fetchPlots() {
      const res = await getPlots();
      if (res.ok && res.plots) {
        setPlots(res.plots);
        if (res.plots.length === 0 && role === "admin") {
          console.warn("No plots found in database. Please add your first plot.");
        }
      }
    }
    fetchPlots();
  }, [setPlots, role]);

  const visiblePlots = useMemo(() => {
    if (!user) return [];
    // If admin, show all plots. If supervisor, show only assigned.
    const filtered = role === "admin" 
      ? plots 
      : plots.filter((p) => user.assigned_plot_ids?.includes(p.id));
    return filtered;
  }, [user, role, plots]);

  useEffect(() => {
    // If no active plot is selected, or the current active plot is not in the visible list
    // (e.g. after a role change or re-assignment), default to the first available plot.
    if (user && (role === "supervisor" || role === "admin") && visiblePlots.length > 0) {
      if (activePlotId === 0 || !visiblePlots.some(p => p.id === activePlotId)) {
        setActivePlot(visiblePlots[0].id);
      }
    }
  }, [user, role, visiblePlots, activePlotId, setActivePlot]);

  const currentTitle = useMemo(() => {
    const allTabs = [...adminTabs, ...supervisorTabs, ...workerTabs];
    return allTabs.find(t => location.pathname.startsWith(t.path))?.label || "EstateTrack";
  }, [location.pathname]);

  if (!user) return null;
  if (forbidden) return <UnauthorizedPage onBack={() => setForbidden(false)} />;

  const handleLogout = () => {
    logout();
    navigate({ to: "/" });
  };

  const RoleIcon = role === "admin" ? ShieldCheck : role === "worker" ? HardHat : User;

  return (
    <SidebarProvider>
      <div className="flex min-h-dvh w-full bg-slate-50 text-slate-800">
        <Sidebar collapsible="icon" className="border-r border-slate-200 bg-white">
          <SidebarHeader className="p-6">
            <div className="flex items-center gap-3">
              <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-emerald-600 text-white shadow-lg shadow-emerald-600/20">
                <Leaf className="size-5" />
              </div>
              <div className="flex flex-col overflow-hidden group-data-[collapsible=icon]:hidden">
                <h1 className="text-sm font-black leading-tight uppercase italic tracking-tighter">EstateTrack</h1>
                <p className="truncate text-[9px] font-black uppercase tracking-[0.2em] text-slate-400">Digital Core</p>
              </div>
            </div>
          </SidebarHeader>

          <SidebarContent className="px-3">
            {role === "supervisor" && (
              <SidebarGroup>
                <SidebarGroupLabel className="group-data-[collapsible=icon]:hidden text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2">Active Sector</SidebarGroupLabel>
                <SidebarGroupContent>
                  <div className="px-2 pb-4 group-data-[collapsible=icon]:hidden">
                    <div className="relative">
                      <select
                        value={activePlotId}
                        onChange={(e) => setActivePlot(Number(e.target.value))}
                        className="h-10 w-full appearance-none rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-bold text-slate-700 focus:border-emerald-600 focus:ring-4 focus:ring-emerald-600/10 outline-none transition-all"
                      >
                        {visiblePlots.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.code} — {p.name}
                          </option>
                        ))}
                      </select>
                      <MapPin className="absolute right-3 top-1/2 -translate-y-1/2 size-3 text-slate-400 pointer-events-none" />
                    </div>
                  </div>
                </SidebarGroupContent>
              </SidebarGroup>
            )}

            <SidebarGroup>
              <SidebarGroupLabel className="group-data-[collapsible=icon]:hidden text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2">Operational Menu</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu className="space-y-1">
                  {(role === "admin" ? adminTabs : role === "worker" ? workerTabs : supervisorTabs).map((t) => {
                    const active = location.pathname === t.path;
                    return (
                      <SidebarMenuItem key={t.id}>
                        <SidebarMenuButton
                          asChild
                          isActive={active}
                          tooltip={t.label}
                          className={`h-11 rounded-xl transition-all duration-200 ${active ? "bg-emerald-600 text-white shadow-md shadow-emerald-600/20 hover:bg-emerald-700" : "text-slate-500 hover:bg-slate-50 hover:text-slate-900"}`}
                        >
                          <Link to={t.path} className="flex items-center gap-3 px-3">
                            <t.icon className={`size-4 ${active ? "text-white" : "text-slate-400 group-hover:text-emerald-600 transition-colors"}`} />
                            <span className="text-xs font-bold uppercase tracking-wide">{t.label}</span>
                          </Link>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    );
                  })}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          </SidebarContent>

          <SidebarFooter className="border-t border-slate-100 p-4">
            <div className="group-data-[collapsible=icon]:hidden mb-4">
              <div className="flex items-center gap-3 px-2 py-2">
                <div className="size-9 rounded-xl bg-slate-100 flex items-center justify-center text-slate-500 border border-slate-200 overflow-hidden">
                  {user.profile_picture ? (
                    <img src={user.profile_picture} alt={user.full_name} className="w-full h-full object-cover" />
                  ) : (
                    <RoleIcon className="size-4" />
                  )}
                </div>
                <div className="flex flex-1 flex-col overflow-hidden text-left">
                  <p className="truncate text-xs font-black text-slate-900 leading-none mb-1">{user.full_name}</p>
                  <div className="flex items-center gap-1.5">
                    <div className={`size-1.5 rounded-full ${role === 'admin' ? 'bg-blue-500' : role === 'supervisor' ? 'bg-emerald-500' : 'bg-amber-500'}`} />
                    <p className="truncate text-[9px] font-black text-slate-400 uppercase tracking-widest leading-none">
                      {role === "admin" ? "Systems Admin" : role === "worker" ? "Field Worker" : "Supervisor"}
                    </p>
                  </div>
                </div>
              </div>
            </div>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton 
                  onClick={handleLogout} 
                  tooltip="Logout" 
                  className="h-10 rounded-xl text-red-500 font-bold hover:bg-red-50 hover:text-red-700 transition-all"
                >
                  <LogOut className="size-4" />
                  <span className="text-xs uppercase tracking-widest">Sign Out</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarFooter>
        </Sidebar>

        <SidebarInset className="flex flex-col bg-slate-50">
          <header className="sticky top-0 z-20 flex h-20 items-center gap-4 border-b border-slate-200/60 bg-white/70 px-8 backdrop-blur-xl">
            <SidebarTrigger className="text-slate-400 hover:text-emerald-600 transition-colors" />
            <div className="h-6 w-px bg-slate-200 mx-2 hidden md:block" />
            <div className="flex-1">
              <div className="flex flex-col">
                <h2 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] leading-none mb-1.5">
                  Estate Management
                </h2>
                <p className="text-lg font-black text-slate-900 tracking-tight leading-none">
                  {currentTitle}
                </p>
              </div>
            </div>
            
            <div className="flex items-center gap-4">
              {role === "supervisor" && (
                <div className="hidden sm:flex items-center gap-2.5 rounded-2xl bg-emerald-600 px-4 py-2 text-[10px] font-black uppercase tracking-widest text-white shadow-lg shadow-emerald-600/20 border border-emerald-500/50 transition-transform hover:scale-105">
                  <MapPin className="size-3" />
                  <span>Sector: {visiblePlots.find(p => p.id === activePlotId)?.code || "Unassigned"}</span>
                </div>
              )}
              <div className="size-10 rounded-2xl bg-white border border-slate-200 flex items-center justify-center text-slate-400 shadow-sm hover:border-emerald-200 hover:text-emerald-600 transition-all cursor-pointer overflow-hidden group/avatar">
                {user.profile_picture ? (
                  <img src={user.profile_picture} alt={user.full_name} className="w-full h-full object-cover group-hover/avatar:scale-110 transition-transform" />
                ) : (
                  <User className="size-5" />
                )}
              </div>
            </div>
          </header>

          <main className="flex-1 overflow-y-auto">
             <div className="p-8 md:p-12 animate-in fade-in slide-in-from-bottom-4 duration-700 ease-out">
                <div className="mx-auto max-w-7xl">
                  {children || <Outlet />}
                </div>
             </div>
          </main>

          <footer className="px-8 py-6 border-t border-slate-200/60 bg-white/50 flex flex-wrap justify-center items-center gap-4">
            <p className="text-[10px] font-black text-slate-300 uppercase tracking-[0.3em]">
              EstateTrack Digital Production Core
            </p>
          </footer>
        </SidebarInset>
      </div>
    </SidebarProvider>
  );
}
