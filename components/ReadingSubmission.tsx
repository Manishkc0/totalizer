"use client";

import { ChangeEvent, FormEvent, useEffect, useMemo, useState } from "react";
import { Camera, CheckCircle2, Crosshair, FileImage, Gauge, MapPin, ShieldCheck } from "lucide-react";
import { useRouter } from "next/navigation";

type Meter = { id: string; name: string; key: string; unit: string };
type Plant = { id: string; name: string; type: "ETP" | "WTP" | "STP"; meters: Meter[] };
type Industry = { id: string; name: string; clientCode: string; plants: Plant[] };

function localDateTime() {
  const date = new Date();
  const offset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
}

export default function ReadingSubmission() {
  const router = useRouter();
  const [industries, setIndustries] = useState<Industry[]>([]);
  const [industryId, setIndustryId] = useState("");
  const [plantId, setPlantId] = useState("");
  const [meterId, setMeterId] = useState("");
  const [capturedAt, setCapturedAt] = useState(localDateTime);
  const [initialValue, setInitialValue] = useState("");
  const [finalValue, setFinalValue] = useState("");
  const [latitude, setLatitude] = useState("");
  const [longitude, setLongitude] = useState("");
  const [photo, setPhoto] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => { fetch("/api/readings/options", { cache: "no-store" }).then(async (response) => { const data = await response.json(); if (!response.ok) throw new Error(data.error || "Unable to load plant options."); setIndustries(data.industries); if (data.industries[0]) { setIndustryId(data.industries[0].id); setPlantId(data.industries[0].plants[0]?.id ?? ""); setMeterId(data.industries[0].plants[0]?.meters[0]?.id ?? ""); } }).catch((reason) => setError(reason instanceof Error ? reason.message : "Unable to load plant options.")); }, []);

  const selectedIndustry = industries.find((industry) => industry.id === industryId);
  const selectedPlant = selectedIndustry?.plants.find((plant) => plant.id === plantId);
  const selectedMeter = selectedPlant?.meters.find((meter) => meter.id === meterId);
  const consumption = useMemo(() => { const start = Number(initialValue); const end = Number(finalValue); return initialValue !== "" && finalValue !== "" && Number.isFinite(start) && end >= start ? end - start : null; }, [initialValue, finalValue]);

  function changeIndustry(event: ChangeEvent<HTMLSelectElement>) { const next = industries.find((industry) => industry.id === event.target.value); setIndustryId(event.target.value); setPlantId(next?.plants[0]?.id ?? ""); setMeterId(next?.plants[0]?.meters[0]?.id ?? ""); }
  function changePlant(event: ChangeEvent<HTMLSelectElement>) { const next = selectedIndustry?.plants.find((plant) => plant.id === event.target.value); setPlantId(event.target.value); setMeterId(next?.meters[0]?.id ?? ""); }
  function captureLocation() { setLocating(true); setError(""); navigator.geolocation?.getCurrentPosition((position) => { setLatitude(position.coords.latitude.toFixed(7)); setLongitude(position.coords.longitude.toFixed(7)); setLocating(false); }, () => { setError("Location permission is required to submit a reading."); setLocating(false); }, { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }); }
  async function submit(event: FormEvent<HTMLFormElement>) { event.preventDefault(); setBusy(true); setError(""); const form = new FormData(); form.append("industryId", industryId); form.append("plantId", plantId); form.append("meterId", meterId); form.append("capturedAt", capturedAt); form.append("initialValue", initialValue); form.append("finalValue", finalValue); form.append("latitude", latitude); form.append("longitude", longitude); if (photo) form.append("photo", photo); try { const response = await fetch("/api/readings", { method: "POST", body: form }); const data = await response.json(); if (!response.ok) throw new Error(data.error || "Unable to submit reading."); setNotice("Reading submitted for verification."); setTimeout(() => router.push("/"), 900); } catch (reason) { setError(reason instanceof Error ? reason.message : "Unable to submit reading."); } finally { setBusy(false); } }

  return <main className="min-h-screen bg-[#F3F7F8] px-4 py-8 md:px-8"><div className="mx-auto max-w-3xl"><button onClick={() => router.push("/")} className="mb-6 text-sm font-semibold text-slate-500 hover:text-[#102A43]">← Back to dashboard</button><div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl"><div className="bg-[#102A43] px-7 py-8 text-white sm:px-10"><div className="flex items-start gap-4"><div className="rounded-2xl bg-teal-500/20 p-3 text-teal-200"><Gauge size={24}/></div><div><p className="text-sm font-semibold text-teal-200">Production reading workflow</p><h1 className="mt-1 text-2xl font-bold">Submit meter reading</h1><p className="mt-2 text-sm leading-6 text-slate-300">Capture the meter values, current location, and supporting photo for verification.</p></div></div></div><form onSubmit={submit} className="space-y-7 p-7 sm:p-10">
    <section className="grid gap-4 sm:grid-cols-2"><label className="block text-xs font-semibold text-slate-600 sm:col-span-2">Industry<select required value={industryId} onChange={changeIndustry} className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm">{industries.map((industry) => <option key={industry.id} value={industry.id}>{industry.name} ({industry.clientCode})</option>)}</select></label><label className="block text-xs font-semibold text-slate-600">Plant<select required value={plantId} onChange={changePlant} className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm">{selectedIndustry?.plants.map((plant) => <option key={plant.id} value={plant.id}>{plant.type} · {plant.name}</option>)}</select></label><label className="block text-xs font-semibold text-slate-600">Meter point<select required value={meterId} onChange={(event) => setMeterId(event.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm">{selectedPlant?.meters.map((meter) => <option key={meter.id} value={meter.id}>{meter.name} ({meter.unit})</option>)}</select></label><label className="block text-xs font-semibold text-slate-600 sm:col-span-2">Captured at<input required type="datetime-local" value={capturedAt} onChange={(event) => setCapturedAt(event.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-3 text-sm"/></label></section>
    <section><div className="mb-3 flex items-center gap-2 text-sm font-bold text-[#102A43]"><Gauge size={17} className="text-teal-700"/> Meter values {selectedMeter && <span className="text-xs font-normal text-slate-400">({selectedMeter.unit})</span>}</div><div className="grid gap-4 sm:grid-cols-2"><label className="block text-xs font-semibold text-slate-600">Initial value<input required type="number" min="0" step="0.001" value={initialValue} onChange={(event) => setInitialValue(event.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-3 text-sm"/></label><label className="block text-xs font-semibold text-slate-600">Final value<input required type="number" min="0" step="0.001" value={finalValue} onChange={(event) => setFinalValue(event.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-3 text-sm"/></label></div><div className="mt-4 rounded-xl bg-emerald-50 p-4"><p className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">Calculated consumption</p><p className="mt-1 text-2xl font-bold text-emerald-800">{consumption === null ? "—" : consumption.toLocaleString()} <span className="text-xs font-medium">{selectedMeter?.unit ?? "units"}</span></p></div></section>
    <section><div className="mb-3 flex items-center justify-between"><div className="flex items-center gap-2 text-sm font-bold text-[#102A43]"><MapPin size={17} className="text-teal-700"/> GPS location</div><button type="button" onClick={captureLocation} disabled={locating} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-60"><Crosshair size={14}/>{locating ? "Locating…" : "Capture location"}</button></div><div className="grid gap-4 sm:grid-cols-2"><label className="block text-xs font-semibold text-slate-600">Latitude<input required type="number" step="any" min="-90" max="90" value={latitude} onChange={(event) => setLatitude(event.target.value)} placeholder="e.g. 28.6139" className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-3 text-sm"/></label><label className="block text-xs font-semibold text-slate-600">Longitude<input required type="number" step="any" min="-180" max="180" value={longitude} onChange={(event) => setLongitude(event.target.value)} placeholder="e.g. 77.2090" className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-3 text-sm"/></label></div></section>
    <section><div className="mb-3 flex items-center gap-2 text-sm font-bold text-[#102A43]"><Camera size={17} className="text-teal-700"/> Meter photo</div><label className="flex cursor-pointer items-center gap-3 rounded-xl border border-dashed border-slate-300 p-4 hover:border-teal-500"><FileImage size={22} className="text-slate-400"/><span className="text-sm text-slate-600">{photo ? photo.name : "Choose JPG, PNG, or WEBP photo (max 8 MB)"}</span><input required type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => setPhoto(event.target.files?.[0] ?? null)} className="sr-only"/></label></section>
    {error && <p role="alert" className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>}{notice && <p className="flex items-center gap-2 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700"><CheckCircle2 size={17}/>{notice}</p>}<div className="flex items-start gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs leading-5 text-slate-500"><ShieldCheck size={16} className="mt-0.5 shrink-0 text-teal-700"/>This reading will be stored as submitted and can be verified or corrected through the audit workflow.</div><button disabled={busy || !industries.length} className="w-full rounded-xl bg-emerald-600 px-4 py-3.5 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-60">{busy ? "Submitting reading…" : "Submit reading"}</button>
  </form></div></div></main>;
}
