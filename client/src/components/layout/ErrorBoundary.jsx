import React from 'react';
import { AlertCircle, RefreshCw, X } from 'lucide-react';
import { isChunkLoadError } from '../../utils/lazyWithRetry';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error) {
    if (typeof console !== 'undefined') {
      console.error('ErrorBoundary caught render error:', error);
    }
  }

  handleReloadPage = () => {
    if (typeof window !== 'undefined') {
      window.location.reload();
    }
  };

  handleReset = () => {
    if (isChunkLoadError(this.state.error)) {
      this.handleReloadPage();
      return;
    }
    this.setState({ hasError: false, error: null });
    if (typeof this.props.onReset === 'function') {
      this.props.onReset();
    }
  };

  handleCloseModal = () => {
    this.setState({ hasError: false, error: null });
    if (typeof this.props.onClose === 'function') {
      this.props.onClose();
    }
  };

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      const isChunkError = isChunkLoadError(this.state.error);

      if (this.props.compact) {
        return (
          <div className="p-3 rounded-xl bg-[#FDF2F2] dark:bg-[#3B1517] border border-[#E4A5A8] dark:border-[#8C3B3F] text-xs text-[#9B2226] dark:text-[#F8B4B4] flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>
              {isChunkError
                ? 'Versi aplikasi baru tersedia. Muat ulang halaman untuk memperbarui tampilan.'
                : this.props.message || 'Komponen gagal dirender.'}
            </span>
          </div>
        );
      }

      if (this.props.modal) {
        return (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1E1713]/55 dark:bg-[#0A0806]/78"
            onClick={this.handleCloseModal}
          >
            <div
              role="dialog"
              aria-modal="true"
              onClick={(e) => e.stopPropagation()}
              className="max-w-md w-full rounded-2xl bg-[#FFFDF9] dark:bg-[#21150E] border border-[#DDD0BE] dark:border-[#432D1F] p-6 text-center space-y-4 shadow-2xl"
            >
              <div className="w-11 h-11 mx-auto rounded-xl bg-[#FDF2F2] dark:bg-[#3B1517] border border-[#E4A5A8] dark:border-[#8C3B3F] flex items-center justify-center text-[#9B2226] dark:text-[#F8B4B4]">
                <AlertCircle className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h2 className="font-display text-lg font-bold text-[#1F140D] dark:text-[#F5EDE0]">
                  {isChunkError ? 'Versi aplikasi baru tersedia' : 'Terjadi kendala tampilan'}
                </h2>
                <p className="text-xs sm:text-sm text-[#5A4332] dark:text-[#D6C3AE]">
                  {isChunkError
                    ? 'Versi aplikasi baru tersedia. Muat ulang halaman untuk memperbarui tampilan tanpa kehilangan data tersimpan.'
                    : this.props.message ||
                      'Jendela ini mengalami kendala tampilan. Anda dapat menutupnya atau memuat ulang halaman.'}
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={this.handleCloseModal}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-[#FAF3E8] text-[#26180F] border border-[#DDD0BE] hover:bg-[#F1E4D1] dark:bg-[#2B1D14] dark:text-[#F5EDE0] dark:border-[#432D1F] dark:hover:bg-[#382519] text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors duration-100 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                  <span>Tutup</span>
                </button>
                <button
                  type="button"
                  onClick={this.handleReloadPage}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-[#26180F] text-[#FAF4EA] hover:bg-[#3A2517] dark:bg-[#E2B574] dark:text-[#160E09] dark:hover:bg-[#EBC48A] text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors duration-100 cursor-pointer"
                >
                  <RefreshCw className="w-4 h-4" />
                  <span>Muat Ulang Halaman</span>
                </button>
              </div>
            </div>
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
                {isChunkError ? 'Versi aplikasi baru tersedia' : 'Terjadi kendala tampilan'}
              </h2>
              <p className="text-xs sm:text-sm text-[#5A4332] dark:text-[#D6C3AE]">
                {isChunkError
                  ? 'Versi aplikasi baru tersedia. Muat ulang halaman untuk memperbarui tampilan tanpa kehilangan data tersimpan.'
                  : 'Muat ulang bagian ini untuk melanjutkan tanpa kehilangan data tersimpan.'}
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={this.handleReset}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-[#26180F] text-[#FAF4EA] dark:bg-[#E2B574] dark:text-[#160E09] text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors duration-100 cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" />
                <span>{isChunkError ? 'Muat Ulang Halaman' : 'Coba Muat Ulang'}</span>
              </button>
              {!isChunkError && (
                <button
                  type="button"
                  onClick={this.handleReloadPage}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-[#FAF3E8] text-[#26180F] border border-[#DDD0BE] dark:bg-[#2B1D14] dark:text-[#F5EDE0] dark:border-[#432D1F] text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors duration-100 cursor-pointer"
                >
                  <span>Muat Ulang Halaman</span>
                </button>
              )}
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
