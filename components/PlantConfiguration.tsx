"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, CheckCircle2, ChevronDown, Factory, Gauge, Plus, RefreshCw, ShieldCheck, X } from "lucide-react";
import { useRouter } from "next/navigation";

type Meter = { id: string; key: string; name: string; unit: string; sortOrder: number; isEnabled: boolean };
type Plant = { id: string; name: string; type: "ETP" | "WTP" | "STP"; isEnabled: boolean; meters: Meter[] };
type Industry = { id: string; name: string; clientCode: string; plants: Plant[] };

const types = ["ETP", "WTP", "STP"] as const;

export default function PlantConfiguration() {
  const router = useRouter();
  const [industries, setIndustries] = useState<Industry[]>([]);
  const [expanded, setExpanded] = useState<string>("");
  const [showPlant, setShowPlant] = useState(false);
  const [meterPlant, setMeterPlant] = useState<Plant | null>(null);
  const [plantForm, setPlantForm] = useState({ industryId: "", type: "ETP", name: "" });
  const [meterForm, setMeterForm] = useState({ key: "", name: "", unit: "KL", sortOrder: "0" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function load() {
    const response = await fetch("/api/plants", { cache: "no-store" });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Unable to load plants.");
    setIndustries(data.industries);
  }

  useEffect(() => { load().catch((reason) => setError(reason instanceof Error ? reason.message : "Unable to load plants.")); }, []);

  const plantCount = useMemo(() => industries.reduce((sum, industry) => sum + industry.plants.length, 0), [industries]);

  function openPlantForm() {
    setError("");
    setPlantForm({ industryId: industries[0]?.id ?? "", type: "ETP", name: "" });
    setShowPlant(true);
  }

  function openMeterForm(plant: Plant) {
    setError("");
    setMeterPlant(plant);
    setMeterForm({ key: "", name: "", unit: "KL", sortOrder: String(plant.meters.length) });
  }

  async function submit(url: string, body: object, success: string, close: () => void) {
    setBusy(true); setError("");
    try {
      const response = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to save changes.");
      close(); setNotice(success); await load(); setTimeout(() => setNotice(""), 3500);
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Unable to save changes."); }
    finally { setBusy(false); }
  }

  return <main className="min-h-screen bg-[#F3F7F8] px-4 py-8 md:px-8"><div className="mx-auto max-w-6xl">
    <button onClick={() => router.push("/")} className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-slate-500 hover:text-[#102A43]">← Back to dashboard</button>
    <div className="mb-7 flex flex-col justify-between gap-4 md:flex-row md:items-end"><div><p className="text-sm font-semibold text-teal-700">Super Admin workspace</p><h1 className="mt-1 text-3xl font-bold text-[#102A43]">Plants & meters</h1><p className="mt-2 text-sm text-slate-500">Configure the operational plant categories and meter points used for readings.</p></div><div className="flex gap-2"><button onClick={() => load().catch((reason) => setError(reason instanceof Error ? reason.message : "Unable to refresh."))} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50"><RefreshCw size={16} /> Refresh</button><button onClick={openPlantForm} disabled={!industries.length} className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"><Plus size={17} /> Add plant</button></div></div>
    {notice && <div className="mb-5 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800"><CheckCircle2 size={17} />{notice}</div>}
    {error && <div className="mb-5 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>}
    <div className="mb-5 flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="rounded-xl bg-teal-50 p-3 text-teal-700"><Factory size={20} /></div><div><p className="text-sm font-bold text-[#102A43]">{industries.length} active industries · {plantCount} plants</p><p className="mt-1 text-xs text-slate-500">Each meter key must be unique within its plant.</p></div></div>
    {industries.length === 0 ? <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center"><Factory className="mx-auto text-slate-300" size={38}/><h2 className="mt-4 font-bold text-[#102A43]">No industries registered yet</h2><p className="mt-2 text-sm text-slate-500">Register an industry before configuring plants and meters.</p><button onClick={() => router.push("/industries/new")} className="mt-5 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white">Register industry</button></div> : <div className="space-y-4">{industries.map((industry) => <section key={industry.id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"><button onClick={() => setExpanded(expanded === industry.id ? "" : industry.id)} className="flex w-full items-center justify-between p-5 text-left"><div><div className="flex items-center gap-2 font-bold text-[#102A43]"><ShieldCheck size={17} className="text-teal-700" />{industry.name}</div><p className="mt-1 text-xs text-slate-500">Client code: {industry.clientCode} · {industry.plants.length} plants</p></div><ChevronDown size={18} className={`text-slate-400 transition ${expanded === industry.id ? "rotate-180" : ""}`} /></button>{expanded === industry.id && <div className="border-t border-slate-100 p-5"><div className="grid gap-4 md:grid-cols-2">{industry.plants.map((plant) => <div key={plant.id} className="rounded-2xl border border-slate-200 p-4"><div className="flex items-start justify-between"><div><span className="rounded-md bg-teal-50 px-2 py-1 text-[10px] font-bold text-teal-700">{plant.type}</span><h3 className="mt-3 font-bold text-[#102A43]">{plant.name}</h3></div><button onClick={() => openMeterForm(plant)} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"><Plus size={14}/> Meter</button></div><div className="mt-4 space-y-2">{plant.meters.length ? plant.meters.map((meter) => <div key={meter.id} className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-xs"><span className="flex items-center gap-2 text-slate-700"><Gauge size={14} className="text-slate-400"/>{meter.name}<code className="text-[10px] text-slate-400">{meter.key}</code></span><span className="font-semibold text-slate-500">{meter.unit}</span></div>) : <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-700">No meters configured yet.</p>}</div></div>)}</div></div>}</section>)}</div>}
    {showPlant && <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#102A43]/50 p-4"><form onSubmit={(event) => { event.preventDefault(); submit("/api/plants", plantForm, "Plant created successfully.", () => setShowPlant(false)); }} className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl"><div className="mb-5 flex items-center justify-between"><div><h2 className="text-lg font-bold text-[#102A43]">Add plant</h2><p className="mt-1 text-xs text-slate-500">Create one plant category under an industry.</p></div><button type="button" onClick={() => setShowPlant(false)}><X size={19} className="text-slate-400"/></button></div><div className="space-y-4"><label className="block text-xs font-semibold text-slate-600">Industry<select required value={plantForm.industryId} onChange={(event) => setPlantForm({...plantForm, industryId: event.target.value})} className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm">{industries.map((industry) => <option key={industry.id} value={industry.id}>{industry.name} ({industry.clientCode})</option>)}</select></label><label className="block text-xs font-semibold text-slate-600">Plant type<select value={plantForm.type} onChange={(event) => setPlantForm({...plantForm, type: event.target.value})} className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm">{types.map((type) => <option key={type}>{type}</option>)}</select></label><label className="block text-xs font-semibold text-slate-600">Plant name<input required maxLength={120} value={plantForm.name} onChange={(event) => setPlantForm({...plantForm, name: event.target.value})} placeholder="e.g. Main ETP Plant" className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-3 text-sm"/></label></div><ModalActions busy={busy} label="Create plant" onCancel={() => setShowPlant(false)}/></form></div>}
    {meterPlant && <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#102A43]/50 p-4"><form onSubmit={(event) => { event.preventDefault(); submit("/api/meters", {...meterForm, plantId: meterPlant.id}, "Meter created successfully.", () => setMeterPlant(null)); }} className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl"><div className="mb-5 flex items-center justify-between"><div><h2 className="text-lg font-bold text-[#102A43]">Add meter point</h2><p className="mt-1 text-xs text-slate-500">{meterPlant.name} · {meterPlant.type}</p></div><button type="button" onClick={() => setMeterPlant(null)}><X size={19} className="text-slate-400"/></button></div><div className="grid gap-4 sm:grid-cols-2"><label className="block text-xs font-semibold text-slate-600">Meter key<input required minLength={2} maxLength={40} value={meterForm.key} onChange={(event) => setMeterForm({...meterForm, key: event.target.value.toLowerCase()})} placeholder="inlet_flow" className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-3 text-sm"/></label><label className="block text-xs font-semibold text-slate-600">Display name<input required maxLength={120} value={meterForm.name} onChange={(event) => setMeterForm({...meterForm, name: event.target.value})} placeholder="Inlet flow" className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-3 text-sm"/></label><label className="block text-xs font-semibold text-slate-600">Unit<input required maxLength={12} value={meterForm.unit} onChange={(event) => setMeterForm({...meterForm, unit: event.target.value.toUpperCase()})} placeholder="KL" className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-3 text-sm"/></label><label className="block text-xs font-semibold text-slate-600">Sort order<input required type="number" min="0" max="999" value={meterForm.sortOrder} onChange={(event) => setMeterForm({...meterForm, sortOrder: event.target.value})} className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-3 text-sm"/></label></div><ModalActions busy={busy} label="Create meter" onCancel={() => setMeterPlant(null)}/></form></div>}
  </div></main>;
}

function ModalActions({ busy, label, onCancel }: { busy: boolean; label: string; onCancel: () => void }) {
  return <div className="mt-6 flex gap-3 border-t border-slate-100 pt-5"><button type="button" onClick={onCancel} className="flex-1 rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-600">Cancel</button><button disabled={busy} className="flex-1 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white disabled:opacity-60">{busy ? "Saving…" : label}</button></div>;
}
