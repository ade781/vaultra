import React, { useId } from 'react';
import { WOOD_TEXTURE_CSS_VARS } from '../../utils/cardRotation';

function normalizeStyleNum(styleNum) {
  const num = String(styleNum || '01').padStart(2, '0');
  return ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10'].includes(num) ? num : '01';
}

export default function WoodcraftCardFrame({ styleNum = '01', className = '', children }) {
  const safeId = useId().replace(/[^a-zA-Z0-9_-]/g, '_');
  const num = normalizeStyleNum(styleNum);
  const extraClass = className ? ` ${className}` : '';

  switch (num) {
    case '01': {
      const pullGradId = `vc01_pull_${safeId}`;
      const pullInnerId = `vc01_pull_in_${safeId}`;
      return (
        <article className={`vc-card-01${extraClass}`} style={WOOD_TEXTURE_CSS_VARS}>
          <div className="vc-c01-lip" aria-hidden="true" />
          <div className="vc-c01-face">
            <div className="vc-c01-header">
              <span className="vc-c01-plate">
                <span className="vc-c01-rivet" aria-hidden="true" />
                <span>LACI 01</span>
                <span className="vc-c01-rivet" aria-hidden="true" />
              </span>
            </div>
            <div className="vc-c01-body flex-1 flex flex-col justify-between">{children}</div>
            <div className="vc-c01-pull-row" aria-hidden="true">
              <span className="vc-c01-pull">
                <svg width="68" height="22" viewBox="0 0 68 22" fill="none">
                  <defs>
                    <linearGradient id={pullGradId} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="var(--c01-pull-hi)" />
                      <stop offset="52%" stopColor="var(--c01-pull-mid)" />
                      <stop offset="100%" stopColor="var(--c01-pull-lo)" />
                    </linearGradient>
                    <linearGradient id={pullInnerId} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#140c06" stopOpacity="0.72" />
                      <stop offset="100%" stopColor="#140c06" stopOpacity="0.16" />
                    </linearGradient>
                  </defs>
                  <path
                    d="M5 4H63C61.5 14.5 50.5 20 34 20C17.5 20 6.5 14.5 5 4Z"
                    fill={`url(#${pullGradId})`}
                    stroke="var(--c01-pull-stroke)"
                    strokeWidth="1.2"
                  />
                  <path
                    d="M13 6.5H55C53.2 13 45.2 16.5 34 16.5C22.8 16.5 14.8 13 13 6.5Z"
                    fill={`url(#${pullInnerId})`}
                  />
                  <circle cx="10.5" cy="7.5" r="1.6" fill="var(--c01-pull-hi)" stroke="var(--c01-pull-stroke)" strokeWidth="0.7" />
                  <circle cx="57.5" cy="7.5" r="1.6" fill="var(--c01-pull-hi)" stroke="var(--c01-pull-stroke)" strokeWidth="0.7" />
                </svg>
              </span>
            </div>
          </div>
        </article>
      );
    }

    case '02': {
      const kumikoPatId = `vc02_kumiko_${safeId}`;
      return (
        <article className={`vc-card-02${extraClass}`} style={WOOD_TEXTURE_CSS_VARS}>
          <div className="vc-c02-kumiko-band" aria-hidden="true">
            <div className="vc-c02-glow" />
            <svg className="vc-c02-lattice-svg" viewBox="0 0 360 38" preserveAspectRatio="xMidYMid slice">
              <defs>
                <pattern id={kumikoPatId} width="38" height="38" patternUnits="userSpaceOnUse">
                  <path d="M0 19H38 M19 0V38" stroke="var(--c02-strut)" strokeWidth="1.15" opacity="0.88" />
                  <path d="M0 0L38 38 M38 0L0 38" stroke="var(--c02-strut)" strokeWidth="1" opacity="0.78" />
                  <polygon points="19,4 34,19 19,34 4,19" fill="none" stroke="var(--c02-strut)" strokeWidth="1.2" />
                  <polygon points="19,11 27,19 19,27 11,19" fill="none" stroke="var(--c02-strut-soft)" strokeWidth="0.9" />
                  <circle cx="19" cy="19" r="1.5" fill="var(--c02-strut)" />
                </pattern>
              </defs>
              <rect width="360" height="38" fill={`url(#${kumikoPatId})`} />
            </svg>
          </div>
          <div className="vc-c02-washi flex-1 flex flex-col justify-between">{children}</div>
        </article>
      );
    }

    case '03': {
      const sheenLeftId = `vc03_sheen_l_${safeId}`;
      const sheenRightId = `vc03_sheen_r_${safeId}`;
      return (
        <article className={`vc-card-03${extraClass}`} style={WOOD_TEXTURE_CSS_VARS}>
          <span className="vc-c03-glint" aria-hidden="true" />
          <div className="vc-c03-rail vc-c03-rail-left" aria-hidden="true">
            <svg viewBox="0 0 22 220" preserveAspectRatio="none">
              <defs>
                <linearGradient id={sheenLeftId} x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#ffffff" stopOpacity="0.16" />
                  <stop offset="100%" stopColor="#000000" stopOpacity="0.18" />
                </linearGradient>
              </defs>
              <rect width="22" height="220" className="vc-c03-tail" />
              <polygon points="0,12 22,22 22,52 0,62" className="vc-c03-pin vc-c03-seam" />
              <polygon points="0,85 22,95 22,125 0,135" className="vc-c03-pin vc-c03-seam" />
              <polygon points="0,158 22,168 22,198 0,208" className="vc-c03-pin vc-c03-seam" />
              <rect width="22" height="220" fill={`url(#${sheenLeftId})`} />
            </svg>
          </div>
          <div className="vc-c03-body flex-1 flex flex-col justify-between">{children}</div>
          <div className="vc-c03-rail vc-c03-rail-right" aria-hidden="true">
            <svg viewBox="0 0 22 220" preserveAspectRatio="none">
              <defs>
                <linearGradient id={sheenRightId} x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#000000" stopOpacity="0.18" />
                  <stop offset="100%" stopColor="#ffffff" stopOpacity="0.16" />
                </linearGradient>
              </defs>
              <rect width="22" height="220" className="vc-c03-tail" />
              <polygon points="22,12 0,22 0,52 22,62" className="vc-c03-pin vc-c03-seam" />
              <polygon points="22,85 0,95 0,125 22,135" className="vc-c03-pin vc-c03-seam" />
              <polygon points="22,158 0,168 0,198 22,208" className="vc-c03-pin vc-c03-seam" />
              <rect width="22" height="220" fill={`url(#${sheenRightId})`} />
            </svg>
          </div>
        </article>
      );
    }

    case '04': {
      const rosetteRingId = `vc04_rosette_${safeId}`;
      return (
        <article className={`vc-card-04${extraClass}`} style={WOOD_TEXTURE_CSS_VARS}>
          <div className="vc-c04-purfling" aria-hidden="true" />
          <div className="vc-c04-board">
            <div className="vc-c04-rosette-wrap" aria-hidden="true">
              <svg className="vc-c04-rosette-svg" viewBox="0 0 80 80" fill="none">
                <defs>
                  <linearGradient id={rosetteRingId} x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="var(--c04-rosette-inner)" />
                    <stop offset="50%" stopColor="var(--c04-rosette-outer)" />
                    <stop offset="100%" stopColor="var(--c04-rosette-mid)" />
                  </linearGradient>
                </defs>
                <circle cx="40" cy="40" r="37" stroke={`url(#${rosetteRingId})`} strokeWidth="1.6" />
                <circle cx="40" cy="40" r="32" stroke="var(--c04-rosette-outer)" strokeWidth="3.2" strokeDasharray="4 3" />
                <circle cx="40" cy="40" r="26.5" stroke="var(--c04-rosette-inner)" strokeWidth="1.2" />
                <circle cx="40" cy="40" r="22" stroke="var(--c04-rosette-mid)" strokeWidth="2" strokeDasharray="2 4" />
                <circle cx="40" cy="40" r="17" fill="var(--c04-rosette-core)" stroke="var(--c04-rosette-outer)" strokeWidth="1.2" />
              </svg>
            </div>
            <div className="vc-c04-content flex-1 flex flex-col justify-between">{children}</div>
          </div>
          <div className="vc-c04-bridge" aria-hidden="true">
            <span className="vc-c04-saddle" />
            <div className="vc-c04-pins">
              <span className="vc-c04-pin" />
              <span className="vc-c04-pin" />
              <span className="vc-c04-pin" />
              <span className="vc-c04-pin" />
            </div>
          </div>
        </article>
      );
    }

    case '05': {
      const clampGradId = `vc05_clamp_${safeId}`;
      const clampBarId = `vc05_clamp_bar_${safeId}`;
      return (
        <article className={`vc-card-05${extraClass}`} style={WOOD_TEXTURE_CSS_VARS}>
          <div className="vc-c05-board">
            <div className="vc-c05-clamp" aria-hidden="true">
              <svg width="96" height="28" viewBox="0 0 96 28" fill="none">
                <defs>
                  <linearGradient id={clampGradId} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--c05-clamp-hi)" />
                    <stop offset="55%" stopColor="var(--c05-clamp-mid)" />
                    <stop offset="100%" stopColor="var(--c05-clamp-lo)" />
                  </linearGradient>
                  <linearGradient id={clampBarId} x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="var(--c05-clamp-lo)" />
                    <stop offset="50%" stopColor="var(--c05-clamp-hi)" />
                    <stop offset="100%" stopColor="var(--c05-clamp-lo)" />
                  </linearGradient>
                </defs>
                <path
                  d="M35 12V7C35 3.7 37.7 1 41 1H55C58.3 1 61 3.7 61 7V12"
                  stroke={`url(#${clampBarId})`}
                  strokeWidth="2.6"
                  strokeLinecap="round"
                />
                <rect
                  x="8"
                  y="10"
                  width="80"
                  height="15"
                  rx="4"
                  fill={`url(#${clampGradId})`}
                  stroke="var(--c05-clamp-stroke)"
                  strokeWidth="1.1"
                />
                <rect x="18" y="15.5" width="60" height="3.2" rx="1.6" fill="var(--c05-clamp-stroke)" opacity="0.32" />
                <circle cx="15" cy="17.5" r="2" fill="var(--c05-clamp-hi)" stroke="var(--c05-clamp-stroke)" strokeWidth="0.8" />
                <circle cx="81" cy="17.5" r="2" fill="var(--c05-clamp-hi)" stroke="var(--c05-clamp-stroke)" strokeWidth="0.8" />
              </svg>
            </div>
            <div className="vc-c05-sheet flex-1 flex flex-col justify-between">{children}</div>
          </div>
        </article>
      );
    }

    case '06':
      return (
        <article className={`vc-card-06${extraClass}`} style={WOOD_TEXTURE_CSS_VARS}>
          <div className="vc-06-canopy" aria-hidden="true">
            <div className="vc-06-recess" />
            <span className="vc-06-rail vc-06-rail-l" />
            <span className="vc-06-rail vc-06-rail-r" />
            <div className="vc-06-slats">
              <span className="vc-06-grip" />
            </div>
          </div>
          <div className="vc-06-body flex-1 flex flex-col justify-between">{children}</div>
        </article>
      );

    case '07': {
      const sapGradId = `vc07_sap_${safeId}`;
      const bowtieGradId = `vc07_bowtie_${safeId}`;
      return (
        <article className={`vc-card-07${extraClass}`} style={WOOD_TEXTURE_CSS_VARS}>
          <div className="vc-07-crown" aria-hidden="true">
            <svg className="vc-07-edge-svg" viewBox="0 0 380 44" preserveAspectRatio="none">
              <defs>
                <linearGradient id={sapGradId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" style={{ stopColor: 'var(--le-sap)' }} />
                  <stop offset="100%" style={{ stopColor: 'var(--le-heart)' }} />
                </linearGradient>
              </defs>
              <path d="M0,0 L380,0 L380,44 L0,44 Z" style={{ fill: 'var(--le-bark)' }} />
              <path
                d="M0,14 C36,9 68,20 112,13 C158,6 196,19 242,12 C286,5 332,17 380,10 L380,44 L0,44 Z"
                fill={`url(#${sapGradId})`}
              />
              <path
                d="M0,25 C44,19 88,30 134,24 C180,18 220,29 266,22 C310,16 346,27 380,21 L380,44 L0,44 Z"
                style={{ fill: 'var(--le-heart)', opacity: 0.82 }}
              />
              <path
                d="M327,6 C325,18 330,30 326,44"
                fill="none"
                style={{ stroke: 'var(--le-crack)' }}
                strokeWidth="2.2"
                strokeLinecap="round"
              />
            </svg>
            <div className="vc-07-sheen" />
            <svg className="vc-07-bowtie" viewBox="0 0 44 22">
              <defs>
                <linearGradient id={bowtieGradId} x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" style={{ stopColor: 'var(--bt-fill-1)' }} />
                  <stop offset="100%" style={{ stopColor: 'var(--bt-fill-2)' }} />
                </linearGradient>
              </defs>
              <polygon
                points="2,2 19,8 25,8 42,2 42,20 25,14 19,14 2,20"
                fill={`url(#${bowtieGradId})`}
                style={{ stroke: 'var(--bt-stroke)' }}
                strokeWidth="1.4"
                strokeLinejoin="round"
              />
            </svg>
          </div>
          <div className="vc-07-body flex-1 flex flex-col justify-between">{children}</div>
        </article>
      );
    }

    case '08': {
      const pegTopId = `vc08_peg_top_${safeId}`;
      const pegBtmId = `vc08_peg_btm_${safeId}`;
      return (
        <article className={`vc-card-08${extraClass}`} style={WOOD_TEXTURE_CSS_VARS}>
          <div className="vc-08-lintel" aria-hidden="true" />
          <div className="vc-08-post" aria-hidden="true">
            <svg className="vc-08-peg vc-08-peg-1" viewBox="0 0 24 24" aria-hidden="true">
              <defs>
                <linearGradient id={pegTopId} x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" style={{ stopColor: 'var(--peg-hi)' }} />
                  <stop offset="100%" style={{ stopColor: 'var(--peg-fill)' }} />
                </linearGradient>
              </defs>
              <polygon
                points="8,2 16,2 22,8 22,16 16,22 8,22 2,16 2,8"
                fill={`url(#${pegTopId})`}
                style={{ stroke: 'var(--peg-stroke)' }}
                strokeWidth="1.8"
                strokeLinejoin="round"
              />
              <polygon
                points="9.5,5.5 14.5,5.5 18.5,9.5 18.5,14.5 14.5,18.5 9.5,18.5 5.5,14.5 5.5,9.5"
                fill="none"
                style={{ stroke: 'var(--peg-hi)', opacity: 0.45 }}
                strokeWidth="1"
              />
            </svg>
            <svg className="vc-08-peg vc-08-peg-2" viewBox="0 0 24 24" aria-hidden="true">
              <defs>
                <linearGradient id={pegBtmId} x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" style={{ stopColor: 'var(--peg-hi)' }} />
                  <stop offset="100%" style={{ stopColor: 'var(--peg-fill)' }} />
                </linearGradient>
              </defs>
              <polygon
                points="8,2 16,2 22,8 22,16 16,22 8,22 2,16 2,8"
                fill={`url(#${pegBtmId})`}
                style={{ stroke: 'var(--peg-stroke)' }}
                strokeWidth="1.8"
                strokeLinejoin="round"
              />
              <polygon
                points="9.5,5.5 14.5,5.5 18.5,9.5 18.5,14.5 14.5,18.5 9.5,18.5 5.5,14.5 5.5,9.5"
                fill="none"
                style={{ stroke: 'var(--peg-hi)', opacity: 0.45 }}
                strokeWidth="1"
              />
            </svg>
          </div>
          <div className="vc-08-body flex-1 flex flex-col justify-between">{children}</div>
        </article>
      );
    }

    case '09': {
      const parquetPatId = `vc09_parquet_${safeId}`;
      return (
        <article className={`vc-card-09${extraClass}`} style={WOOD_TEXTURE_CSS_VARS}>
          <div className="vc-09-band" aria-hidden="true">
            <svg className="vc-09-svg" viewBox="0 0 380 36" preserveAspectRatio="xMidYMid slice">
              <defs>
                <pattern id={parquetPatId} width="36" height="36" patternUnits="userSpaceOnUse">
                  <rect width="36" height="36" style={{ fill: 'var(--mq-bg)' }} />
                  <polygon
                    points="18,0 36,18 18,36 0,18"
                    style={{ fill: 'var(--mq-mid)', stroke: 'var(--mq-line)' }}
                    strokeWidth="0.9"
                  />
                  <polygon
                    points="18,0 27,9 18,18 9,9"
                    style={{ fill: 'var(--mq-light)', stroke: 'var(--mq-line)' }}
                    strokeWidth="0.8"
                  />
                  <polygon
                    points="18,18 27,27 18,36 9,27"
                    style={{ fill: 'var(--mq-light)', stroke: 'var(--mq-line)' }}
                    strokeWidth="0.8"
                  />
                  <polygon points="0,0 9,9 0,18" style={{ fill: 'var(--mq-light)', opacity: 0.78 }} />
                  <polygon points="36,0 36,18 27,9" style={{ fill: 'var(--mq-light)', opacity: 0.78 }} />
                </pattern>
              </defs>
              <rect width="380" height="36" fill={`url(#${parquetPatId})`} />
            </svg>
          </div>
          <div className="vc-09-fillet" aria-hidden="true" />
          <div className="vc-09-body flex-1 flex flex-col justify-between">{children}</div>
        </article>
      );
    }

    case '10':
    default:
      return (
        <article className={`vc-card-10${extraClass}`} style={WOOD_TEXTURE_CSS_VARS}>
          <span className="vc-10-nail vc-10-tl" aria-hidden="true" />
          <span className="vc-10-nail vc-10-tr" aria-hidden="true" />
          <span className="vc-10-nail vc-10-bl" aria-hidden="true" />
          <span className="vc-10-nail vc-10-br" aria-hidden="true" />
          <div className="vc-10-panel">
            <div className="vc-10-header">
              <span className="vc-10-stencil">CRATE // 10</span>
              <span className="vc-10-stamp">
                <svg
                  width="10"
                  height="10"
                  viewBox="0 0 16 16"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  aria-hidden="true"
                >
                  <path d="M8 1.5L14 5v6l-6 3.5L2 11V5l6-3.5z" />
                  <path d="M8 5v6M5 8h6" />
                </svg>
                <span>KILN A1</span>
              </span>
            </div>
            <div className="vc-10-body flex-1 flex flex-col justify-between">{children}</div>
          </div>
        </article>
      );
  }
}
