import React from "react";

interface State { error: Error | null }

export default class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  State
> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  handleReset = () => {
    // Clear any stale auth and reload fresh
    localStorage.removeItem("alertx_token");
    localStorage.removeItem("alertx_user");
    this.setState({ error: null });
    window.location.reload();
  };

  render() {
    if (this.state.error) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4">
          <div className="max-w-sm w-full bg-white rounded-2xl border border-red-200 shadow-sm p-6 text-center">
            <div className="text-4xl mb-4">⚠️</div>
            <h1 className="text-lg font-bold text-slate-900 mb-2">Something went wrong</h1>
            <p className="text-sm text-slate-500 mb-1">
              {this.state.error.message || "An unexpected error occurred."}
            </p>
            <p className="text-xs text-slate-400 mb-5">
              This usually means your session expired or the server restarted.
            </p>
            <button
              onClick={this.handleReset}
              className="w-full py-2.5 bg-red-600 hover:bg-red-700 text-white font-semibold rounded-lg text-sm transition-colors"
            >
              Clear session and reload
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
