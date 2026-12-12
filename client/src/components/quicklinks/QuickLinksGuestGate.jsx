import React from 'react';
import { Lock, LogIn } from 'lucide-react';
import PageHeader from '../layout/PageHeader';
import WoodcraftLoader from '../ui/WoodcraftLoader';

export default function QuickLinksGuestGate({ isSessionRestoring, onNavigateLogin }) {
  if (isSessionRestoring) {
    return (
      <div className="space-y-5">
        <PageHeader
          title="Catatan Link"
          description="Tempel tautan web, nomor resi, atau potongan teks singkat dalam satu kolom."
        />
        <WoodcraftLoader size="md" label="Memuat catatan link..." className="py-10" />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Catatan Link"
        description="Tempel tautan web, nomor resi, atau potongan teks singkat dalam satu kolom."
      />

      <section className="rounded-2xl bg-[#FFFDF9] dark:bg-[#201B18] border border-[#DFD5C6] dark:border-[#332B25] shadow-[0_2px_10px_-3px_rgba(31,20,13,0.06)] dark:shadow-[inset_0_1px_0_rgba(242,212,166,0.12),0_14px_30px_-10px_rgba(0,0,0,0.75)] p-6 sm:p-10 text-center space-y-4">
        <div className="w-12 h-12 mx-auto rounded-2xl bg-[#F3ECE2] dark:bg-[#14110F] border border-[#DFD5C6] dark:border-[#332B25] flex items-center justify-center text-[#9B5B22] dark:text-[#E2B574]">
          <Lock className="w-5 h-5" />
        </div>
        <div className="max-w-md mx-auto space-y-1.5">
          <h2 className="font-display text-lg sm:text-xl font-bold text-[#1E1713] dark:text-[#F4F1EC]">
            Catatan Pribadi Dilindungi Akun
          </h2>
          <p className="text-xs sm:text-sm text-[#5B4D42] dark:text-[#C4B9AE] leading-relaxed">
            Masuk ke akun Vaultra untuk menyimpan, menyunting, dan mengakses catatan link pribadi
            Anda secara aman.
          </p>
        </div>
        {onNavigateLogin && (
          <button
            type="button"
            onClick={onNavigateLogin}
            className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#9B5B22] hover:bg-[#844B1A] text-[#FFFFFF] border border-[#844B1A]/60 dark:bg-[#E2B574] dark:hover:bg-[#ECC68E] dark:text-[#14110F] dark:border-[#F2D5A3]/70 text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors duration-100 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B5B22] dark:focus-visible:ring-[#E2B574]"
          >
            <LogIn className="w-4 h-4" />
            <span>Masuk ke Akun</span>
          </button>
        )}
      </section>
    </div>
  );
}
