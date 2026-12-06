import React from 'react';
import {
  AlertCircle,
  Clock,
  ChevronRight,
  ShieldAlert,
  CheckCircle2,
} from 'lucide-react';
import { getItemUrgency } from '../utils/cardHelper';
import { WOOD_MEDIA } from '../utils/woodTextures';

export default function UrgentAlertRibbon({
  items = [],
  onSelectUrgentFilter,
  isCurrentFilterUrgent = false,
}) {
  const urgentItems = items.filter((it) => getItemUrgency(it).isUrgent);
  const expiredItems = urgentItems.filter((it) => getItemUrgency(it).hasExpired);
  const warningItems = urgentItems.filter((it) => !getItemUrgency(it).hasExpired);

  if (urgentItems.length === 0) {
    return null;
  }

  return (
    <section
      aria-label="Peringatan masa aktif brankas"
      className="w-full rounded-2xl border border-[#8C5A1E] shadow-sm overflow-hidden relative"
      style={{
        backgroundImage: `linear-gradient(115deg, rgba(31, 20, 13, 0.94) 0%, rgba(38, 24, 15, 0.90) 60%, rgba(71, 45, 28, 0.88) 100%), url(${WOOD_MEDIA.grainWalnut})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }}
    >
      {/* Top Brass Hairline Inlay */}
      <div
        className="h-[2px] w-full pointer-events-none"
        style={{
          background: 'linear-gradient(90deg, transparent 0%, #E2B574 50%, transparent 100%)',
        }}
      />

      <div className="px-4 sm:px-6 py-4 flex flex-col md:flex-row md:items-center justify-between gap-3.5">
        {/* Left: Status Emblem & Details */}
        <div className="flex items-start sm:items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-[#8C5A1E] border border-[#E2B574]/70 flex items-center justify-center text-[#FAF4EA] shrink-0">
            <ShieldAlert className="w-5 h-5 stroke-[2.2]" />
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="font-display text-sm sm:text-base font-bold text-[#FAF4EA] tracking-tight">
                Peringatan Masa Aktif Brankas
              </h2>
              {expiredItems.length > 0 && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#FDF2F2] text-[#9B2226] border border-[#E4A5A8]">
                  <AlertCircle className="w-3 h-3" />
                  <span className="font-mono">{expiredItems.length}</span> Kedaluwarsa
                </span>
              )}
              {warningItems.length > 0 && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#FEF6E6] text-[#8A4B08] border border-[#E2B574]">
                  <Clock className="w-3 h-3" />
                  <span className="font-mono">{warningItems.length}</span> Tempo &le; 7 Hari
                </span>
              )}
            </div>

            <p className="text-xs text-[#F3DEC0] mt-1 leading-relaxed">
              {expiredItems.length > 0
                ? `${expiredItems.length} kompartemen telah melewati batas aktif dan memerlukan perpanjangan.`
                : `${urgentItems.length} kompartemen akan berakhir masa aktifnya dalam 7 hari ke depan.`}
            </p>
          </div>
        </div>

        {/* Right: Filter Toggle Action */}
        <div className="flex items-center self-stretch md:self-auto shrink-0">
          <button
            type="button"
            onClick={onSelectUrgentFilter}
            aria-pressed={isCurrentFilterUrgent}
            className={`w-full md:w-auto min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold border transition-colors duration-100 cursor-pointer touch-manipulation focus-visible:outline-[#E2B574] ${
              isCurrentFilterUrgent
                ? 'bg-[#E2B574] text-[#1F140D] border-[#F3DEC0] hover:bg-[#F3DEC0]'
                : 'bg-[#8C5A1E] text-white border-[#E2B574]/60 hover:bg-[#7A4E1D]'
            }`}
          >
            {isCurrentFilterUrgent ? (
              <>
                <CheckCircle2 className="w-4 h-4 text-[#1F140D]" />
                <span>Filter Urgent Aktif</span>
              </>
            ) : (
              <>
                <span>Tampilkan Item Urgent</span>
                <ChevronRight className="w-4 h-4" />
              </>
            )}
          </button>
        </div>
      </div>
    </section>
  );
}
