import React, { useState } from "react";

interface Props {
  onLogin: (email: string, password: string) => void;
  error?: string;
  loading?: boolean;
}

export default function LoginPage({ onLogin, error, loading }: Props) {
  const [email, setEmail]       = useState("");
  const [password, setPassword] = useState("");
  function handleSubmit(e: React.FormEvent) { e.preventDefault(); onLogin(email, password); }
  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-900 px-4">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-blue-600 mb-4 shadow-lg">
            <span className="text-3xl" aria-hidden>🚒</span>
          </div>
          <h1 className="text-3xl font-bold text-white">AlertX</h1>
          <p className="text-sm text-slate-400 mt-1">Responder Portal</p>
        </div>
        <form onSubmit={handleSubmit} className="bg-slate-800 rounded-2xl border border-slate-700 p-6 space-y-4">
          <div>
            <label htmlFor="email" className="block text-sm font-medium text-slate-300 mb-1">Email address</label>
            <input id="email" type="email" required autoComplete="email"
              value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@campus.edu"
              className="w-full px-3 py-2.5 rounded-lg border border-slate-600 bg-slate-900 text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label htmlFor="password" className="block text-sm font-medium text-slate-300 mb-1">Password</label>
            <input id="password" type="password" required autoComplete="current-password"
              value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••"
              className="w-full px-3 py-2.5 rounded-lg border border-slate-600 bg-slate-900 text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          {error && <p role="alert" className="text-sm text-red-400 bg-red-900/30 px-3 py-2 rounded-lg border border-red-700">{error}</p>}
          <button type="submit" disabled={loading}
            className="w-full py-3 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-semibold rounded-lg text-sm transition-colors"
          >{loading ? "Signing in..." : "Sign in"}</button>
        </form>
        <div className="mt-5 bg-slate-800 rounded-xl border border-slate-700 p-4">
          <p className="text-xs font-semibold text-slate-400 mb-2">Demo responder credentials</p>
          <div className="space-y-1 text-xs text-slate-400">
            <p><span className="font-medium text-slate-300">Fire team:</span> ramesh.r@campus.edu / responder123</p>
            <p><span className="font-medium text-slate-300">Medical team:</span> leela.s@campus.edu / responder123</p>
            <p><span className="font-medium text-slate-300">Security team:</span> kabir.d@campus.edu / responder123</p>
            <p><span className="font-medium text-slate-300">Admin team:</span> preethi.n@campus.edu / responder123</p>
          </div>
          <p className="text-xs text-slate-500 mt-2">Responder accounts only.</p>
        </div>
      </div>
    </div>
  );
}
