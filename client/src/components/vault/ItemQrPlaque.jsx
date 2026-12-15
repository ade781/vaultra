import React from 'react';
import { QrCode, ChevronDown, ChevronUp } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import ErrorBoundary from '../layout/ErrorBoundary';

function HardwoodPlaque({ url, size, woodTexture, className = '', title }) {
  return (
    <div
      className={`flex-col items-center p-3 rounded-2xl border border-[#C5B095] dark:border-[#463B33] shadow-sm ${className}`}
      style={{
        backgroundColor: '#5C3A21',
        backgroundImage: `linear-gradient(145deg, rgba(46, 30, 18, 0.28), rgba(24, 14, 8, 0.48)), url(${woodTexture})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }}
      title={title}
    >
      <div className="p-2 rounded-xl bg-[#FFFFFF] shadow-xs">
        <QRCodeSVG value={url} size={size} bgColor="#FFFFFF" fgColor="#1E1713" level="M" />
      </div>
      <span className="text-[11px] text-[#FAF3E8] drop-shadow-[0_1px_1px_rgba(0,0,0,0.6)] mt-1.5 font-semibold uppercase tracking-wider">
        Pindai QR
      </span>
    </div>
  );
}

export default function ItemQrPlaque({ url, woodTexture, showMobileQr, onToggleMobileQr }) {
  return (
    <ErrorBoundary compact message="QR tidak dapat dirender untuk URL ini.">
      <HardwoodPlaque
        url={url}
        size={104}
        woodTexture={woodTexture}
        className="hidden sm:flex shrink-0"
        title="Arahkan kamera ponsel Anda untuk memindai tautan"
      />

      <div className="sm:hidden w-full pt-1">
        <button
          type="button"
          onClick={onToggleMobileQr}
          className="w-full min-h-[44px] flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-[#F3ECE2] dark:bg-[#14110F] border border-[#DFD5C6] dark:border-[#332B25] text-xs font-semibold text-[#1E1713] dark:text-[#F4F1EC] hover:bg-[#EFE9DF] dark:hover:bg-[#29231F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B5B22] dark:focus-visible:ring-[#E2B574] transition-colors duration-100 cursor-pointer"
          aria-expanded={showMobileQr}
        >
          <span className="flex items-center gap-2">
            <QrCode className="w-4 h-4 text-[#9B5B22] dark:text-[#E2B574]" />
            <span>{showMobileQr ? 'Tutup QR Code Tautan' : 'Tampilkan QR Code Tautan'}</span>
          </span>
          {showMobileQr ? (
            <ChevronUp className="w-4 h-4 text-[#5B4D42] dark:text-[#C4B9AE]" />
          ) : (
            <ChevronDown className="w-4 h-4 text-[#5B4D42] dark:text-[#C4B9AE]" />
          )}
        </button>
        {showMobileQr && (
          <HardwoodPlaque
            url={url}
            size={120}
            woodTexture={woodTexture}
            className="mt-2.5 flex"
          />
        )}
      </div>
    </ErrorBoundary>
  );
}
