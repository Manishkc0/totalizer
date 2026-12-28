"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { KeyRound, ShieldCheck } from "lucide-react";

export default function SetupForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [setupKey, setSetupKey] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/auth/setup-admin", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name, email, password, setupKey }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Setup failed.");
      router.replace("/");
      router.refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Setup failed.");
    } finally {
      setBusy(false);
    }
  }

  return <main className="flex min-h-screen items-center justify-center bg-[#F3F7F8] px-4 py-10"><div className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-7 shadow-xl sm:p-10"><div className="mb-6 flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-50 text-teal-700"><ShieldCheck size={25}/></div><p className="text-sm font-semibold text-teal-700">One-time setup</p><h1 className="mt-2 text-2xl font-bold text-[#102A43]">Create Super Admin</h1><p className="mt-2 text-sm text-slate-500">Create the first Totalizer administrator. This page works only while no Super Admin exists.</p><form onSubmit={submit} className="mt-7 space-y-4"><label className="block text-sm font-semibold">Admin name<input required maxLength={100} value={name} onChange={(event) => setName(event.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-3" placeholder="Your name"/></label><label className="block text-sm font-semibold">Email address<input required type="email" value={email} onChange={(event) => setEmail(event.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-3" placeholder="admin@example.com"/></label><label className="block text-sm font-semibold">Password<input required type="password" minLength={12} value={password} onChange={(event) => setPassword(event.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-3" placeholder="At least 12 characters"/></label><label className="block text-sm font-semibold">One-time setup key<div className="relative mt-2"><KeyRound size={16} className="absolute left-3 top-3.5 text-slate-400"/><input required type="password" value={setupKey} onChange={(event) => setSetupKey(event.target.value)} className="w-full rounded-xl border border-slate-200 py-3 pl-10 pr-3" placeholder="ADMIN_SETUP_KEY from .env.local"/></div></label>{error && <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p>}<button disabled={busy} className="w-full rounded-xl bg-emerald-600 px-4 py-3.5 text-sm font-bold text-white disabled:opacity-60">{busy ? "Creating account…" : "Create Super Admin"}</button></form><p className="mt-5 text-xs text-slate-400">After setup, remove ADMIN_SETUP_KEY from .env.local and restart Next.js. Keep AUTH_SECRET private.</p></div></main>;
}
