"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Building2, Check, Factory, Mail, MapPin, Phone, ShieldCheck } from "lucide-react";

const plantOptions = [
  { value: "ETP", label: "ETP", description: "Effluent Treatment Plant" },
  { value: "WTP", label: "WTP", description: "Water Treatment Plant" },
  { value: "STP", label: "STP", description: "Sewage Treatment Plant" },
] as const;

export default function IndustryRegistrationForm() {
  const router = useRouter();
  const [form, setForm] = useState({ name: "", contactMobile: "", companyEmail: "", clientCode: "", plantTypes: ["ETP"] });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  function update(field: keyof typeof form, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  function togglePlant(type: string) {
    setForm((current) => ({
      ...current,
      plantTypes: current.plantTypes.includes(type)
        ? current.plantTypes.filter((item) => item !== type)
        : [...current.plantTypes, type],
    }));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/industries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to register industry.");
      router.push("/");
      router.refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to register industry.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#F3F7F8] px-4 py-8 md:px-8">
      <div className="mx-auto max-w-4xl">
        <button onClick={() => router.push("/")} className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-slate-500 hover:text-[#102A43]"><ArrowLeft size={17} /> Back to dashboard</button>
        <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl">
          <div className="bg-[#102A43] px-7 py-8 text-white sm:px-10">
            <div className="flex items-start gap-4"><div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-500/20 text-teal-200"><Building2 size={25} /></div><div><p className="text-sm font-semibold text-teal-200">Super Admin workspace</p><h1 className="mt-1 text-2xl font-bold">Register an industry</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-slate-300">Create the industry profile and its initial plant categories. Operator accounts and meter configuration can be added after registration.</p></div></div>
          </div>
          <form onSubmit={submit} className="space-y-8 p-7 sm:p-10">
            <section><div className="mb-4 flex items-center gap-2 text-sm font-bold text-[#102A43]"><Factory size={18} className="text-teal-700" /> Industry details</div><div className="grid gap-5 md:grid-cols-2">
              <label className="block text-sm font-semibold text-slate-700 md:col-span-2">Industry name<input required maxLength={150} value={form.name} onChange={(event) => update("name", event.target.value)} placeholder="e.g. Acme Manufacturing Pvt. Ltd." className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-3 text-sm outline-none focus:border-teal-500" /></label>
              <label className="block text-sm font-semibold text-slate-700">Company email<div className="relative mt-2"><Mail size={16} className="absolute left-3 top-3.5 text-slate-400" /><input required type="email" maxLength={254} value={form.companyEmail} onChange={(event) => update("companyEmail", event.target.value)} placeholder="operations@company.com" className="w-full rounded-xl border border-slate-200 py-3 pl-10 pr-3 text-sm outline-none focus:border-teal-500" /></div></label>
              <label className="block text-sm font-semibold text-slate-700">Contact mobile<div className="relative mt-2"><Phone size={16} className="absolute left-3 top-3.5 text-slate-400" /><input required type="tel" maxLength={20} value={form.contactMobile} onChange={(event) => update("contactMobile", event.target.value)} placeholder="+91 98765 43210" className="w-full rounded-xl border border-slate-200 py-3 pl-10 pr-3 text-sm outline-none focus:border-teal-500" /></div></label>
              <label className="block text-sm font-semibold text-slate-700 md:col-span-2">Client code<p className="mt-1 text-xs font-normal text-slate-500">A unique identifier used in reports and operational records.</p><div className="relative mt-2"><MapPin size={16} className="absolute left-3 top-3.5 text-slate-400" /><input required minLength={3} maxLength={32} value={form.clientCode} onChange={(event) => update("clientCode", event.target.value.toUpperCase())} placeholder="ACME-001" className="w-full rounded-xl border border-slate-200 py-3 pl-10 pr-3 text-sm uppercase outline-none focus:border-teal-500" /></div></label>
            </div></section>
            <section><div className="mb-4 flex items-center gap-2 text-sm font-bold text-[#102A43]"><Factory size={18} className="text-teal-700" /> Initial plant categories</div><div className="grid gap-3 md:grid-cols-3">{plantOptions.map((plant) => { const selected = form.plantTypes.includes(plant.value); return <button type="button" key={plant.value} onClick={() => togglePlant(plant.value)} className={`rounded-2xl border p-4 text-left transition ${selected ? "border-teal-500 bg-teal-50 ring-1 ring-teal-500" : "border-slate-200 hover:border-slate-300"}`}><div className="flex items-center justify-between"><span className="font-bold text-[#102A43]">{plant.label}</span><span className={`flex h-6 w-6 items-center justify-center rounded-full ${selected ? "bg-teal-600 text-white" : "bg-slate-100 text-slate-400"}`}>{selected ? <Check size={15} /> : null}</span></div><p className="mt-2 text-xs text-slate-500">{plant.description}</p></button>; })}</div></section>
            {error && <p role="alert" className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>}
            <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-6 sm:flex-row sm:justify-end"><button type="button" onClick={() => router.push("/")} className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50">Cancel</button><button disabled={busy || form.plantTypes.length === 0} className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"><ShieldCheck size={17} />{busy ? "Registering…" : "Register industry"}</button></div>
          </form>
        </div>
      </div>
    </main>
  );
}
