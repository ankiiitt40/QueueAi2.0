import React from 'react';
import { AlertTriangle, RefreshCcw } from 'lucide-react';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, errorInfo) {
    console.error('[Production Boundary] UI Crash Captured:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#f9f8f6] p-10 text-center">
          <div className="max-w-md w-full kin-card p-12 space-y-8">
            <div className="w-16 h-16 rounded-[24px] bg-red-50 text-red-500 flex items-center justify-center mx-auto">
              <AlertTriangle size={32} />
            </div>
            <div className="space-y-2">
              <h2 className="serif text-3xl font-medium text-[#2c1810]">Neural Link Interrupted</h2>
              <p className="text-secondary text-sm font-medium leading-relaxed">
                A component in your command center has crashed. We've captured the diagnostics and are ready to restore uplink.
              </p>
            </div>
            <button 
              onClick={() => window.location.reload()}
              className="btn-dark w-full py-4 flex items-center justify-center gap-3 text-[10px] font-black uppercase tracking-[0.2em]"
            >
              <RefreshCcw size={16} /> Re-Establish Uplink
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
