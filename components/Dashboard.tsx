"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Activity, Bell, Building2, Camera, ChevronDown, CircleHelp, Download,
  Droplets, Gauge, LayoutDashboard, LogOut, MapPin, Menu, Plus, Search,
  Settings, ShieldCheck, Users, Waves, Zap, X, CheckCircle2, Clock3,
  FileText, ArrowUpRight, MoreHorizontal
} from "lucide-react";

type Plant = "ETP" | "WTP" | "STP";
type Reading = { id: string; meter: string; plant: Plant; date: string; time: string; start: number; end: number; operator: string; status: string };
type DashboardData = { totalPlants: number; totalIndustries: number; readingsToday: number; activeOperators: number; pendingAlerts: number; plantCounts: Record<Plant, number>; recentReadings: Reading[] };

const nav = [
  { label: "Overview", icon: LayoutDashboard },
  { label: "Readings", icon: Gauge },
  { label: "Industries", icon: Building2 },
  { label: "Plants", icon: Building2 },
  { label: "Operators", icon: Users },
  { label: "Reports", icon: FileText },
  { label: "Alerts", icon: Bell }
];

export default function Dashboard({ userName, data }: { userName: string; data: DashboardData }) {
  const router = useRouter();
  const displayName = userName === userName.toUpperCase()
    ? userName.toLowerCase().replace(/\b[a-z]/g, letter => letter.toUpperCase())
    : userName;
  const [active, setActive] = useState("Overview");
  const [plant, setPlant] = useState<Plant>("ETP");
  const [showForm, setShowForm] = useState(false);
  const [mobileNav, setMobileNav] = useState(false);
  const [query, setQuery] = useState("");
  const [readings, setReadings] = useState<Reading[]>(data.recentReadings);
  const [form, setForm] = useState({ meter: "Electricity", start: "", end: "" });
  const [notice, setNotice] = useState("");
  const consumption = useMemo(() => {
    const a = Number(form.start), b = Number(form.end);
    return form.start !== "" && form.end !== "" && b >= a ? b - a : null;
  }, [form.start, form.end]);

  const filtered = readings.filter(r => r.plant === plant && `${r.meter} ${r.operator}`.toLowerCase().includes(query.toLowerCase()));

  function saveReading(e: React.FormEvent) {
    e.preventDefault();
    if (form.start === "" || form.end === "" || Number(form.end) < Number(form.start)) {
      setNotice("Final reading must be greater than or equal to the initial reading.");
      return;
    }
    const now = new Date();
    const item: Reading = {
      id: `demo-${Date.now()}`, meter: form.meter, plant, date: now.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }),
      time: now.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }),
      start: Number(form.start), end: Number(form.end), operator: "Demo Operator", status: "Verified"
    };
    setReadings(prev => [item, ...prev]);
    setShowForm(false);
    setForm({ meter: "Electricity", start: "", end: "" });
    setNotice("Reading saved in this demo session.");
    setTimeout(() => setNotice(""), 3500);
  }

  return (
    <div className="min-h-screen bg-canvas">
      <aside className={`fixed inset-y-0 left-0 z-40 flex w-[258px] flex-col bg-ink text-white transition-transform lg:translate-x-0 ${mobileNav ? "translate-x-0" : "-translate-x-full"}`}>
        <div className="flex h-[82px] items-center justify-between border-b border-white/10 px-6">
          <div><div className="text-[22px] font-black tracking-[.16em]">TOTALIZER</div><div className="mt-1 text-[9px] tracking-[.2em] text-slate-300">PLANT MONITORING SYSTEM</div></div>
          <button className="lg:hidden" onClick={() => setMobileNav(false)} aria-label="Close menu"><X size={20}/></button>
        </div>
        <div className="px-4 pt-7">
          <p className="px-3 pb-3 text-[10px] font-bold uppercase tracking-[.18em] text-slate-400">Workspace</p>
          {nav.map(item => <button key={item.label} onClick={() => { if (item.label === "Industries") { router.push("/industries/new"); return; } if (item.label === "Plants") { router.push("/plants"); return; } if (item.label === "Readings") { router.push("/readings/new"); return; } if (item.label === "Operators") { router.push("/users"); return; } if (item.label === "Reports") { router.push("/verification"); return; } setActive(item.label); setMobileNav(false); }} className={`mb-1 flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm transition ${active === item.label ? "bg-teal text-white shadow-lg" : "text-slate-300 hover:bg-white/10 hover:text-white"}`}><item.icon size={18}/>{item.label}{item.label === "Alerts" && data.pendingAlerts > 0 && <span className="ml-auto rounded-full bg-rose-500 px-2 py-0.5 text-[10px]">{data.pendingAlerts}</span>}</button>)}
        </div>
        <div className="mt-auto p-4">
          <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
            <div className="mb-2 flex items-center gap-2 text-xs font-semibold"><ShieldCheck size={16} className="text-emerald-300"/> Local PostgreSQL workspace</div>
            <p className="text-[11px] leading-5 text-slate-300">Authenticated data is loaded from the local PostgreSQL database.</p>
          </div>
          <button className="mt-4 flex w-full items-center gap-3 px-3 py-2 text-sm text-slate-300 hover:text-white"><Settings size={17}/> Settings</button>
          <button onClick={async()=>{await fetch("/api/auth/logout",{method:"POST"});window.location.href="/login";}} className="flex w-full items-center gap-3 px-3 py-2 text-sm text-slate-300 hover:text-white"><LogOut size={17}/> Sign out</button>
        </div>
      </aside>

      {mobileNav && <button aria-label="Close navigation overlay" onClick={() => setMobileNav(false)} className="fixed inset-0 z-30 bg-slate-950/40 lg:hidden"/>}
      <main className="min-h-screen lg:ml-[258px]">
        <header className="sticky top-0 z-20 flex h-[76px] items-center justify-between border-b border-slate-200 bg-white/90 px-4 backdrop-blur md:px-8">
          <div className="flex items-center gap-3">
            <button className="lg:hidden" onClick={() => setMobileNav(true)} aria-label="Open navigation"><Menu size={22}/></button>
            <div><div className="text-sm font-semibold text-ink">{active}</div><div className="mt-0.5 text-[11px] text-slate-500">Monday, 28 December 2026</div></div>
          </div>
          <div className="flex items-center gap-3">
            <button className="relative rounded-xl border border-slate-200 p-2.5 text-slate-600 hover:bg-slate-50" aria-label="Notifications"><Bell size={18}/>{data.pendingAlerts > 0 && <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-rose-500"/>}</button>
            <div className="hidden items-center gap-2 border-l border-slate-200 pl-4 sm:flex"><div className="flex h-9 w-9 items-center justify-center rounded-full bg-teal/10 text-xs font-bold text-teal">{displayName.split(/\s+/).map(part => part[0]).slice(0, 2).join("").toUpperCase()}</div><div><div className="text-xs font-semibold">{displayName}</div><div className="text-[10px] text-slate-500">Super Admin</div></div><ChevronDown size={14} className="text-slate-400"/></div>
          </div>
        </header>

        <div className="mx-auto max-w-[1500px] p-4 md:p-8">
          <div className="mb-7 flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div><div className="mb-2 inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-semibold text-emerald-700"><span className="h-1.5 w-1.5 rounded-full bg-emerald-500"/> SYSTEM ONLINE · LIVE DATABASE</div><h1 className="text-2xl font-bold tracking-tight text-ink md:text-[28px]">Good morning, {displayName} <span>👋</span></h1><p className="mt-1 text-sm text-slate-500">Here’s what’s happening across your plants today.</p></div>
            <button onClick={() => router.push("/readings/new")} className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700"><Plus size={17}/> Add reading</button>
          </div>

          {notice && <div className="mb-5 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800"><CheckCircle2 size={17}/>{notice}</div>}

          <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Stat title="Total plants" value={String(data.totalPlants)} detail={`${data.totalIndustries} registered industries`} icon={Building2} tint="blue"/>
            <Stat title="Readings today" value={String(data.readingsToday)} detail="From live database records" icon={Gauge} tint="teal"/>
            <Stat title="Active operators" value={String(data.activeOperators)} detail="Currently active accounts" icon={Users} tint="green"/>
            <Stat title="Enabled alerts" value={String(data.pendingAlerts)} detail="Configured alert rules" icon={Bell} tint="orange"/>
          </div>

          <div className="mb-6 grid gap-6 xl:grid-cols-[1.55fr_1fr]">
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-soft md:p-6">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-bold text-ink">Plant consumption</h2><p className="mt-1 text-xs text-slate-500">Illustrative weekly water usage · KL</p></div><select className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-600 outline-none"><option>This week</option><option>This month</option></select></div>
              <div className="flex h-[205px] items-end gap-3 border-b border-l border-slate-100 px-3 pb-2 pt-5">
                {[42,62,51,76,58,88,69].map((h,i)=><div key={i} className="flex h-full flex-1 flex-col justify-end gap-2"><div className="rounded-t-md bg-teal/80 transition hover:bg-teal" style={{height:`${h}%`}}/><span className="text-center text-[10px] text-slate-400">{["M","T","W","T","F","S","S"][i]}</span></div>)}
              </div>
              <div className="mt-4 flex items-center gap-5 text-[11px] text-slate-500"><span className="flex items-center gap-2"><i className="h-2 w-2 rounded-sm bg-teal"/> Water processed</span><span className="text-slate-400">Sample visualization — connect live readings for actual analytics.</span></div>
            </section>
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-soft md:p-6">
              <div className="mb-5 flex items-center justify-between"><div><h2 className="font-bold text-ink">Plant distribution</h2><p className="mt-1 text-xs text-slate-500">Registered plant categories</p></div><MoreHorizontal size={19} className="text-slate-400"/></div>
              <div className="space-y-5">
                <PlantBar label="ETP" count={String(data.plantCounts.ETP)} percent={data.totalPlants ? Math.round(data.plantCounts.ETP / data.totalPlants * 100) : 0} color="bg-teal"/>
                <PlantBar label="WTP" count={String(data.plantCounts.WTP)} percent={data.totalPlants ? Math.round(data.plantCounts.WTP / data.totalPlants * 100) : 0} color="bg-sky-500"/>
                <PlantBar label="STP" count={String(data.plantCounts.STP)} percent={data.totalPlants ? Math.round(data.plantCounts.STP / data.totalPlants * 100) : 0} color="bg-emerald-500"/>
              </div>
              <div className="mt-7 rounded-xl bg-mint p-4"><div className="flex items-center gap-2 text-xs font-semibold text-emerald-800"><Activity size={15}/> Monitoring coverage</div><p className="mt-1 text-[11px] leading-5 text-emerald-700">{data.totalPlants} enabled plants configured across {data.totalIndustries} industries.</p></div>
            </section>
          </div>

          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-soft">
            <div className="flex flex-col gap-4 border-b border-slate-100 p-5 md:flex-row md:items-center md:justify-between md:p-6">
              <div><h2 className="font-bold text-ink">Recent readings</h2><p className="mt-1 text-xs text-slate-500">Latest meter entries from your plants</p></div>
              <div className="flex flex-wrap gap-2">
                <div className="relative"><Search size={15} className="absolute left-3 top-2.5 text-slate-400"/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search readings..." className="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-xs outline-none focus:border-teal sm:w-48"/></div>
                <select value={plant} onChange={e=>setPlant(e.target.value as Plant)} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs outline-none"><option>ETP</option><option>WTP</option><option>STP</option></select>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-left text-xs">
                <thead className="bg-slate-50 text-[10px] uppercase tracking-wider text-slate-500"><tr><th className="px-6 py-3 font-semibold">Meter / Point</th><th className="px-4 py-3 font-semibold">Plant</th><th className="px-4 py-3 font-semibold">Date & time</th><th className="px-4 py-3 font-semibold">Consumption</th><th className="px-4 py-3 font-semibold">Operator</th><th className="px-4 py-3 font-semibold">Status</th><th className="px-4 py-3"/></tr></thead>
                <tbody className="divide-y divide-slate-100">
                  {filtered.map(r=><tr key={r.id} className="hover:bg-slate-50/70"><td className="px-6 py-4 font-semibold text-ink">{r.meter}<div className="mt-1 font-normal text-slate-400">#{r.id}</div></td><td className="px-4 py-4"><span className="rounded-md bg-slate-100 px-2 py-1 font-semibold text-slate-600">{r.plant}</span></td><td className="px-4 py-4 text-slate-600">{r.date}<div className="mt-1 text-[10px] text-slate-400">{r.time}</div></td><td className="px-4 py-4 font-bold text-ink">{(r.end-r.start).toLocaleString()} <span className="font-normal text-slate-400">units</span></td><td className="px-4 py-4 text-slate-600">{r.operator}</td><td className="px-4 py-4"><span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-semibold ${r.status==="Verified"?"bg-emerald-50 text-emerald-700":"bg-amber-50 text-amber-700"}`}><span className="h-1.5 w-1.5 rounded-full bg-current"/>{r.status}</span></td><td className="px-4 py-4 text-slate-400"><MoreHorizontal size={17}/></td></tr>)}
                  {filtered.length===0 && <tr><td colSpan={7} className="px-6 py-10 text-center text-slate-400">No readings found for {plant}.</td></tr>}
                </tbody>
              </table>
            </div>
            <div className="flex items-center justify-between border-t border-slate-100 px-6 py-4 text-[11px] text-slate-400"><span>Showing {filtered.length} entries</span><button onClick={()=>setActive("Readings")} className="font-semibold text-teal hover:underline">View all readings <ArrowUpRight size={12} className="inline"/></button></div>
          npm.cmd run dev          </section>

          <div className="mt-6 grid gap-4 md:grid-cols-2">
            <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4"><Clock3 size={18} className="mt-0.5 text-amber-700"/><div><p className="text-xs font-bold text-amber-900">2 readings are overdue</p><p className="mt-1 text-[11px] leading-5 text-amber-800">Demo alert: configure plant schedules and recipients in the next setup step.</p></div></div>
            <div className="flex items-start gap-3 rounded-2xl border border-sky-200 bg-sky-50 p-4"><MapPin size={18} className="mt-0.5 text-sky-700"/><div><p className="text-xs font-bold text-sky-900">Location verification</p><p className="mt-1 text-[11px] leading-5 text-sky-800">GPS capture will be required before a real operator reading can be submitted.</p></div></div>
          </div>
          <footer className="py-8 text-center text-[10px] text-slate-400">© 2026 Totalizer · Industrial Plant Monitoring · Demo build v0.1</footer>
        </div>
      </main>

      {showForm && <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4">
        <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl">
          <div className="mb-5 flex items-center justify-between"><div><h3 className="text-lg font-bold text-ink">Add meter reading</h3><p className="mt-1 text-xs text-slate-500">{plant} · Demo entry</p></div><button onClick={()=>setShowForm(false)} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100" aria-label="Close"><X size={19}/></button></div>
          <form onSubmit={saveReading} className="space-y-4">
            <label className="block text-xs font-semibold text-slate-600">Meter / reading point<select value={form.meter} onChange={e=>setForm({...form,meter:e.target.value})} className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm outline-none focus:border-teal"><option>Electricity</option><option>Inlet</option><option>Outlet</option><option>Product Water</option><option>Reject Water</option><option>Commercial Borewell 1</option><option>Commercial Borewell 2</option><option>Domestic Borewell</option><option>Sewage Inlet</option></select></label>
            <div className="grid grid-cols-2 gap-3"><label className="block text-xs font-semibold text-slate-600">Initial reading<input type="number" min="0" step="any" required value={form.start} onChange={e=>setForm({...form,start:e.target.value})} placeholder="e.g. 1200" className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-3 text-sm outline-none focus:border-teal"/></label><label className="block text-xs font-semibold text-slate-600">Final reading<input type="number" min="0" step="any" required value={form.end} onChange={e=>setForm({...form,end:e.target.value})} placeholder="e.g. 1250" className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-3 text-sm outline-none focus:border-teal"/></label></div>
            <div className="rounded-xl bg-mint p-4"><div className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">Calculated consumption</div><div className="mt-1 text-2xl font-bold text-emerald-800">{consumption===null?"—":consumption.toLocaleString()} <span className="text-xs font-medium">units</span></div></div>
            <div className="rounded-xl border border-dashed border-slate-200 p-3 text-[11px] leading-5 text-slate-500"><MapPin size={14} className="mr-1 inline"/> Demo mode does not submit GPS data. Production mode will block submission without location permission.</div>
            <div className="flex gap-3 pt-1"><button type="button" onClick={()=>setShowForm(false)} className="flex-1 rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-600">Cancel</button><button type="submit" className="flex-1 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white hover:bg-emerald-700">Save reading</button></div>
          </form>
        </div>
      </div>}
    </div>
  );
}

function Stat({title,value,detail,icon:Icon,tint}:{title:string;value:string;detail:string;icon:any;tint:string}) {
  const colors:Record<string,string>={blue:"bg-sky-50 text-sky-700",teal:"bg-teal/10 text-teal",green:"bg-emerald-50 text-emerald-700",orange:"bg-orange-50 text-orange-700"};
  return <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-soft"><div className="flex items-center justify-between"><span className="text-xs font-medium text-slate-500">{title}</span><span className={`rounded-xl p-2.5 ${colors[tint]}`}><Icon size={18}/></span></div><div className="mt-4 text-[27px] font-bold tracking-tight text-ink">{value}</div><div className="mt-1 text-[11px] text-slate-400">{detail}</div></div>;
}
function PlantBar({label,count,percent,color}:{label:string;count:string;percent:number;color:string}) {
  return <div><div className="mb-2 flex justify-between text-xs"><span className="font-semibold text-slate-700">{label}</span><span className="text-slate-500">{count} plants <b className="ml-1 text-ink">{percent}%</b></span></div><div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className={`h-full rounded-full ${color}`} style={{width:`${percent}%`}}/></div></div>;
}
