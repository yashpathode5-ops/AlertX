import React, { useState } from "react";

interface Props {
  onLogin: (email: string, password: string) => void;
  error?: string;
  loading?: boolean;
}

export default function LoginPage({ onLogin, error, loading }: Props) {
  const [email,    setEmail]    = useState("");
  const [password, setPassword] = useState("");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    onLogin(email, password);
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4">
      <div className="w-full max-w-sm">

        {/* Branding */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-red-600 mb-4 shadow-lg">
            <span className="text-3xl" aria-hidden>🚨</span>
          </div>
          <h1 className="text-3xl font-bold text-slate-900">AlertX</h1>
          <p className="text-sm text-slate-500 mt-1">Campus Emergency Hub</p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 space-y-4"
        >
          <div>
            <label htmlFor="email" className="block text-sm font-medium text-slate-700 mb-1">
              Email address
            </label>
            <input
              id="email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@campus.edu"
              className="w-full px-3 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent"
            />
          </div>

          <div>
            <label htmlFor="password" className="block text-sm font-medium text-slate-700 mb-1">
              Password
            </label>
            <input
              id="password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-3 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent"
            />
          </div>

          {error && (
            <p role="alert" className="text-sm text-red-600 bg-red-50 px-3 py-2 rounded-lg border border-red-200">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white font-semibold rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 text-sm"
          >
            {loading ? "Signing in…" : "Sign in"}
          </button>
        </form>

        <div className="mt-5 bg-white rounded-xl border border-slate-200 p-4">
          <p className="text-xs font-semibold text-slate-500 mb-2">Demo credentials</p>
          <div className="space-y-1 text-xs text-slate-600">
            <p><span className="font-medium">Admin:</span> priya.sharma@campus.edu / admin1pass</p>
            <p><span className="font-medium">Student (Lab):</span> asha@campus.edu / student123</p>
            <p><span className="font-medium">Student (Library):</span> amit@campus.edu / student123</p>
            <p><span className="font-medium">Student (Hostel):</span> dev@campus.edu / student123</p>
            <p><span className="font-medium">Faculty (Lab / CS):</span> ananya.iyer@campus.edu / faculty123</p>
            <p><span className="font-medium">Faculty (Library / Physics):</span> suresh.nair@campus.edu / faculty123</p>
            <p><span className="font-medium">Responder (Fire):</span> ramesh.r@campus.edu / responder123</p>
            <p><span className="font-medium">Responder (Medical):</span> leela.s@campus.edu / responder123</p>
          </div>
          <p className="text-xs text-slate-400 mt-2">
            Routed to the correct dashboard automatically.
          </p>
        </div>

      </div>
    </div>
  );
}
