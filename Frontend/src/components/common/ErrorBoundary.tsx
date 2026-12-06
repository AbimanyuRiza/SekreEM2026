import React from "react";
import { AlertTriangle, RotateCcw } from "lucide-react";

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends React.Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error("[ErrorBoundary] Uncaught UI error:", error, info.componentStack);
  }

  handleReload = (): void => {
    window.location.reload();
  };

  render(): React.ReactNode {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-background flex items-center justify-center p-4">
          <div className="card-pastel max-w-md w-full p-8 text-center space-y-5 animate-scale-in">
            <div className="w-16 h-16 rounded-3xl bg-pink-pastel/25 text-pink-pastel flex items-center justify-center mx-auto">
              <AlertTriangle size={32} />
            </div>
            <div className="space-y-1.5">
              <h1 className="text-xl font-bold text-foreground">
                Ups, terjadi kendala tak terduga
              </h1>
              <p className="text-sm text-muted-foreground">
                Halaman mengalami gangguan sementara. Klik tombol di bawah untuk
                memuat ulang aplikasi dengan aman.
              </p>
            </div>
            <button
              type="button"
              onClick={this.handleReload}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-gradient-to-r from-baby-blue to-pink-pastel text-white font-semibold shadow-button hover:opacity-95 transition-opacity"
            >
              <RotateCcw size={16} />
              Muat Ulang Halaman
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
