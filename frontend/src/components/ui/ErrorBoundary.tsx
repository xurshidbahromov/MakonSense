import React from 'react';
import { AlertTriangle, RotateCcw, Home } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || 'Kutilmagan texnik xatolik yuz berdi.',
    };
  }

  handleReload = () => {
    window.location.reload();
  };

  handleGoHome = () => {
    window.history.pushState({}, '', '/');
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen w-full bg-[#ECEEEB] dark:bg-[#0A0B0C] text-[#111312] dark:text-[#F4F4F5] flex items-center justify-center p-6 font-sans">
          <div className="max-w-md w-full rounded-[24px] bg-[#F6F7F6] dark:bg-[#111315] border border-black/[0.08] dark:border-white/[0.09] p-7 text-center space-y-5 shadow-xl">
            <div className="w-12 h-12 rounded-2xl bg-rose-500/[0.12] border border-rose-500/25 flex items-center justify-center text-rose-500 mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div className="space-y-1.5">
              <h1 className="text-lg font-bold tracking-tight">
                Sahifani yuklashda xatolik yuz berdi
              </h1>
              <p className="text-xs sm:text-sm text-[#5C635F] dark:text-[#9CA3AF] leading-relaxed">
                Xarita yoki WebGL qatlami vaqtincha to‘xtadi. Sahifani qayta yuklang — saqlangan
                manzillaringiz xavfsiz saqlangan.
              </p>
              {this.state.errorMessage && (
                <p className="text-[10.5px] font-mono text-[#6B726E] dark:text-[#71717A] bg-black/[0.04] dark:bg-white/[0.04] rounded-xl px-3 py-2 break-words mt-2">
                  {this.state.errorMessage}
                </p>
              )}
            </div>
            <div className="flex items-center justify-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={this.handleReload}
                className="h-10 px-5 rounded-full bg-[#111312] dark:bg-[#F4F4F5] text-white dark:text-[#0A0B0C] text-xs font-semibold inline-flex items-center gap-1.5 hover:opacity-90 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Qayta yuklash</span>
              </button>
              <button
                type="button"
                onClick={this.handleGoHome}
                className="h-10 px-4 rounded-full bg-black/[0.05] dark:bg-white/[0.07] text-xs font-semibold inline-flex items-center gap-1.5 hover:opacity-90 cursor-pointer"
              >
                <Home className="w-3.5 h-3.5" />
                <span>Bosh sahifa</span>
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
