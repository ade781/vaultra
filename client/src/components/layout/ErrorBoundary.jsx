import React from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error) {
    if (typeof console !== 'undefined') {
      console.error('ErrorBoundary caught render error:', error);
    }
  }

  handleReset = () => {
    this.setState({ hasError: false });
  };

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      if (this.props.compact) {
        return (
          <div className="p-3 rounded-xl bg-[#FDF2F2] dark:bg-[#3B1517] border border-[#E4A5A8] dark:border-[#8C3B3F] text-xs text-[#9B2226] dark:text-[#F8B4B4] flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{this.props.message || 'Komponen gagal dirender.'}</span>
          </div>
        );
      }

      return (
        <div className="min-h-[60vh] flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-2xl bg-[#FFFDF9] dark:bg-[#21150E] border border-[#DDD0BE] dark:border-[#432D1F] p-6 text-center space-y-4 shadow-sm">
            <div className="w-11 h-11 mx-auto rounded-xl bg-[#FDF2F2] dark:bg-[#3B1517] border border-[#E4A5A8] dark:border-[#8C3B3F] flex items-center justify-center text-[#9B2226] dark:text-[#F8B4B4]">
              <AlertCircle className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <h2 className="font-display text-lg font-bold text-[#1F140D] dark:text-[#F5EDE0]">
                Terjadi kendala tampilan
              </h2>
              <p className="text-xs sm:text-sm text-[#5A4332] dark:text-[#D6C3AE]">
                Muat ulang bagian ini untuk melanjutkan tanpa kehilangan data tersimpan.
              </p>
            </div>
            <button
              type="button"
              onClick={this.handleReset}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-[#26180F] text-[#FAF4EA] dark:bg-[#E2B574] dark:text-[#160E09] text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Coba Muat Ulang</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
