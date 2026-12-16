import React, { useId } from 'react';
import { WOOD_TEXTURE_CSS_VARS } from '../../utils/cardRotation';

function normalizeStyleNum(styleNum) {
  const num = String(styleNum || '01').padStart(2, '0');
  return ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10'].includes(num) ? num : '01';
}

export default function WoodcraftPopupFrame({
  styleNum = '01',
  dialogRef,
  ariaLabelledBy,
  closeButton,
  className = '',
  onClick,
  children,
}) {
  const safeId = useId().replace(/[^a-zA-Z0-9_-]/g, '_');
  const num = normalizeStyleNum(styleNum);
  const extraClass = className ? ` ${className}` : '';

  const dialogProps = {
    ref: dialogRef,
    role: 'dialog',
    'aria-modal': 'true',
    'aria-labelledby': ariaLabelledBy,
    style: WOOD_TEXTURE_CSS_VARS,
    onClick,
  };

  switch (num) {
    case '01': {
      const pullGradId = `vp01_pull_${safeId}`;
      const pullInnerId = `vp01_pull_in_${safeId}`;
      return (
        <div className={`vc-pop-01${extraClass}`} {...dialogProps}>
          <div className="vc-p01-tray">
            <div className="vc-p01-header">
              <span className="vc-p01-plate">
                <span className="vc-p01-rivet" aria-hidden="true" />
                <span>LACI 01 · DETAIL ARSIP</span>
                <span className="vc-p01-rivet" aria-hidden="true" />
              </span>
              {closeButton}
            </div>
            <div className="vc-p01-body">{children}</div>
          </div>
          <div className="vc-p01-lip" aria-hidden="true">
            <span className="vc-p01-pull">
              <svg width="92" height="26" viewBox="0 0 92 26" fill="none">
                <defs>
                  <linearGradient id={pullGradId} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--p01-pull-hi)" />
                    <stop offset="52%" stopColor="var(--p01-pull-mid)" />
                    <stop offset="100%" stopColor="var(--p01-pull-lo)" />
                  </linearGradient>
                  <linearGradient id={pullInnerId} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#140c06" stopOpacity="0.72" />
                    <stop offset="100%" stopColor="#140c06" stopOpacity="0.16" />
                  </linearGradient>
                </defs>
                <path
                  d="M6 4H86C84 17 69 24 46 24C23 24 8 17 6 4Z"
                  fill={`url(#${pullGradId})`}
                  stroke="var(--p01-pull-stroke)"
                  strokeWidth="1.3"
                />
                <path
                  d="M17 7H75C72.6 15 61.5 19.5 46 19.5C30.5 19.5 19.4 15 17 7Z"
                  fill={`url(#${pullInnerId})`}
                />
                <circle cx="13.5" cy="8.5" r="2" fill="var(--p01-pull-hi)" stroke="var(--p01-pull-stroke)" strokeWidth="0.8" />
                <circle cx="78.5" cy="8.5" r="2" fill="var(--p01-pull-hi)" stroke="var(--p01-pull-stroke)" strokeWidth="0.8" />
              </svg>
            </span>
          </div>
        </div>
      );
    }

    case '02': {
      const kumikoPatId = `vp02_kumiko_${safeId}`;
      return (
        <div className={`vc-pop-02${extraClass}`} {...dialogProps}>
          <div className="vc-p02-grid">
            <div className="vc-p02-kumiko-rail" aria-hidden="true">
              <div className="vc-p02-glow" />
              <svg className="vc-p02-lattice-svg" width="100%" height="100%">
                <defs>
                  <pattern id={kumikoPatId} width="38" height="38" patternUnits="userSpaceOnUse">
                    <path d="M0 19H38 M19 0V38" stroke="var(--p02-strut)" strokeWidth="1.15" opacity="0.88" />
                    <path d="M0 0L38 38 M38 0L0 38" stroke="var(--p02-strut)" strokeWidth="1" opacity="0.78" />
                    <polygon points="19,4 34,19 19,34 4,19" fill="none" stroke="var(--p02-strut)" strokeWidth="1.2" />
                    <polygon points="19,11 27,19 19,27 11,19" fill="none" stroke="var(--p02-strut-soft)" strokeWidth="0.9" />
                    <circle cx="19" cy="19" r="1.5" fill="var(--p02-strut)" />
                  </pattern>
                </defs>
                <rect width="100%" height="100%" fill={`url(#${kumikoPatId})`} />
              </svg>
            </div>
            <div className="vc-p02-washi">
              <div className="vc-p02-bar">
                <span className="vc-p02-kicker">SHOJI 02 · RUANG BACA</span>
                {closeButton}
              </div>
              <div className="vc-p02-body">{children}</div>
            </div>
          </div>
        </div>
      );
    }

    case '03': {
      const dtLeftId = `vp03_dt_l_${safeId}`;
      const dtRightId = `vp03_dt_r_${safeId}`;
      return (
        <div className={`vc-pop-03${extraClass}`} {...dialogProps}>
          <div className="vc-p03-hinges" aria-hidden="true">
            <span className="vc-p03-hinge" />
            <span className="vc-p03-hinge" />
          </div>
          <div className="vc-p03-chest">
            <div className="vc-p03-rail vc-p03-rail-left" aria-hidden="true">
              <svg viewBox="0 0 22 360" preserveAspectRatio="none">
                <defs>
                  <linearGradient id={dtLeftId} x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#ffffff" stopOpacity="0.18" />
                    <stop offset="100%" stopColor="#000000" stopOpacity="0.2" />
                  </linearGradient>
                </defs>
                <rect width="22" height="360" className="vc-p03-tail" />
                <polygon points="0,16 22,26 22,56 0,66" className="vc-p03-pin vc-p03-seam" />
                <polygon points="0,88 22,98 22,128 0,138" className="vc-p03-pin vc-p03-seam" />
                <polygon points="0,160 22,170 22,200 0,210" className="vc-p03-pin vc-p03-seam" />
                <polygon points="0,232 22,242 22,272 0,282" className="vc-p03-pin vc-p03-seam" />
                <polygon points="0,304 22,314 22,344 0,354" className="vc-p03-pin vc-p03-seam" />
                <rect width="22" height="360" fill={`url(#${dtLeftId})`} />
              </svg>
            </div>
            <div className="vc-p03-interior">
              <div className="vc-p03-bar">
                <span className="vc-p03-kicker">DOVETAIL 03 · PETI ARSIP</span>
                {closeButton}
              </div>
              <div className="vc-p03-body">{children}</div>
            </div>
            <div className="vc-p03-rail vc-p03-rail-right" aria-hidden="true">
              <svg viewBox="0 0 22 360" preserveAspectRatio="none">
                <defs>
                  <linearGradient id={dtRightId} x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#000000" stopOpacity="0.2" />
                    <stop offset="100%" stopColor="#ffffff" stopOpacity="0.18" />
                  </linearGradient>
                </defs>
                <rect width="22" height="360" className="vc-p03-tail" />
                <polygon points="22,16 0,26 0,56 22,66" className="vc-p03-pin vc-p03-seam" />
                <polygon points="22,88 0,98 0,128 22,138" className="vc-p03-pin vc-p03-seam" />
                <polygon points="22,160 0,170 0,200 22,210" className="vc-p03-pin vc-p03-seam" />
                <polygon points="22,232 0,242 0,272 22,282" className="vc-p03-pin vc-p03-seam" />
                <polygon points="22,304 0,314 0,344 22,354" className="vc-p03-pin vc-p03-seam" />
                <rect width="22" height="360" fill={`url(#${dtRightId})`} />
              </svg>
            </div>
          </div>
        </div>
      );
    }

    case '04': {
      const rosetteGradId = `vp04_rosette_${safeId}`;
      return (
        <div className={`vc-pop-04${extraClass}`} {...dialogProps}>
          <div className="vc-p04-purfling" aria-hidden="true" />
          <div className="vc-p04-board">
            <div className="vc-p04-rosette-wrap" aria-hidden="true">
              <svg className="vc-p04-rosette-svg" viewBox="0 0 120 120" fill="none">
                <defs>
                  <linearGradient id={rosetteGradId} x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="var(--p04-rosette-inner)" />
                    <stop offset="50%" stopColor="var(--p04-rosette-outer)" />
                    <stop offset="100%" stopColor="var(--p04-rosette-mid)" />
                  </linearGradient>
                </defs>
                <circle cx="60" cy="60" r="56" stroke={`url(#${rosetteGradId})`} strokeWidth="2" />
                <circle cx="60" cy="60" r="49" stroke="var(--p04-rosette-outer)" strokeWidth="4" strokeDasharray="5 3.5" />
                <circle cx="60" cy="60" r="41" stroke="var(--p04-rosette-inner)" strokeWidth="1.4" />
                <circle cx="60" cy="60" r="34" stroke="var(--p04-rosette-mid)" strokeWidth="2.6" strokeDasharray="2.5 4.5" />
                <circle cx="60" cy="60" r="26" fill="var(--p04-rosette-core)" stroke="var(--p04-rosette-outer)" strokeWidth="1.5" />
              </svg>
            </div>
            <div className="vc-p04-topbar">
              <span className="vc-p04-kicker">SOUNDBOARD 04 · AKUSTIK</span>
              {closeButton}
            </div>
            <div className="vc-p04-content">{children}</div>
          </div>
          <div className="vc-p04-bridge" aria-hidden="true">
            <span className="vc-p04-saddle" />
            <div className="vc-p04-pins">
              <span className="vc-p04-pin" />
              <span className="vc-p04-pin" />
              <span className="vc-p04-pin" />
              <span className="vc-p04-pin" />
              <span className="vc-p04-pin" />
              <span className="vc-p04-pin" />
            </div>
          </div>
        </div>
      );
    }

    case '05': {
      const clampGradId = `vp05_clamp_${safeId}`;
      const clampBarId = `vp05_clamp_bar_${safeId}`;
      return (
        <div className={`vc-pop-05${extraClass}`} {...dialogProps}>
          <div className="vc-p05-board">
            <div className="vc-p05-clamp" aria-hidden="true">
              <svg width="132" height="34" viewBox="0 0 132 34" fill="none">
                <defs>
                  <linearGradient id={clampGradId} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--p05-clamp-hi)" />
                    <stop offset="55%" stopColor="var(--p05-clamp-mid)" />
                    <stop offset="100%" stopColor="var(--p05-clamp-lo)" />
                  </linearGradient>
                  <linearGradient id={clampBarId} x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="var(--p05-clamp-lo)" />
                    <stop offset="50%" stopColor="var(--p05-clamp-hi)" />
                    <stop offset="100%" stopColor="var(--p05-clamp-lo)" />
                  </linearGradient>
                </defs>
                <path
                  d="M48 15V8.5C48 4.6 51.1 1.5 55 1.5H77C80.9 1.5 84 4.6 84 8.5V15"
                  stroke={`url(#${clampBarId})`}
                  strokeWidth="3"
                  strokeLinecap="round"
                />
                <rect
                  x="10"
                  y="12"
                  width="112"
                  height="19"
                  rx="5"
                  fill={`url(#${clampGradId})`}
                  stroke="var(--p05-clamp-stroke)"
                  strokeWidth="1.2"
                />
                <rect x="26" y="19" width="80" height="3.8" rx="1.9" fill="var(--p05-clamp-stroke)" opacity="0.32" />
                <circle cx="19" cy="21.5" r="2.4" fill="var(--p05-clamp-hi)" stroke="var(--p05-clamp-stroke)" strokeWidth="0.9" />
                <circle cx="113" cy="21.5" r="2.4" fill="var(--p05-clamp-hi)" stroke="var(--p05-clamp-stroke)" strokeWidth="0.9" />
              </svg>
            </div>
            <div className="vc-p05-sheet">
              <div className="vc-p05-sheet-bar">
                <span className="vc-p05-kicker">LEMBAR 05 · BENGKEL</span>
                {closeButton}
              </div>
              <div className="vc-p05-body">{children}</div>
            </div>
          </div>
        </div>
      );
    }

    case '06':
      return (
        <section className={`vc-pop-06${extraClass}`} {...dialogProps}>
          <div className="vc-pop-06-hood">
            <div className="vc-pop-06-recess" aria-hidden="true" />
            <span className="vc-pop-06-rail vc-pop-06-rail-l" aria-hidden="true" />
            <span className="vc-pop-06-rail vc-pop-06-rail-r" aria-hidden="true" />
            <div className="vc-pop-06-slats" aria-hidden="true" />
            <div className="vc-pop-06-bar">
              <span className="vc-pop-06-label">ROLL-TOP // 06</span>
              <span className="vc-pop-06-grip" aria-hidden="true" />
              <div className="vc-pop-06-close">{closeButton}</div>
            </div>
          </div>
          <div className="vc-pop-06-body">{children}</div>
        </section>
      );

    case '07': {
      const sapGradId = `vp07_sap_${safeId}`;
      const bowtieTopId = `vp07_bowtie_a_${safeId}`;
      const bowtieBtmId = `vp07_bowtie_b_${safeId}`;
      return (
        <section className={`vc-pop-07${extraClass}`} {...dialogProps}>
          <div className="vc-pop-07-crown">
            <svg className="vc-pop-07-edge-svg" viewBox="0 0 580 58" preserveAspectRatio="none" aria-hidden="true">
              <defs>
                <linearGradient id={sapGradId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" style={{ stopColor: 'var(--le-sap)' }} />
                  <stop offset="100%" style={{ stopColor: 'var(--le-heart)' }} />
                </linearGradient>
              </defs>
              <path d="M0,0 L580,0 L580,58 L0,58 Z" style={{ fill: 'var(--le-bark)' }} />
              <path
                d="M0,18 C52,10 104,26 168,16 C234,6 296,24 366,14 C434,5 506,22 580,12 L580,58 L0,58 Z"
                fill={`url(#${sapGradId})`}
              />
              <path
                d="M0,33 C66,24 132,39 202,31 C272,22 336,37 408,28 C474,20 528,34 580,27 L580,58 L0,58 Z"
                style={{ fill: 'var(--le-heart)', opacity: 0.84 }}
              />
              <path
                d="M472,8 C469,24 476,40 471,58"
                fill="none"
                style={{ stroke: 'var(--le-crack)' }}
                strokeWidth="2.4"
                strokeLinecap="round"
              />
            </svg>
            <svg className="vc-pop-07-bowtie vc-pop-07-bowtie-top" viewBox="0 0 48 24" aria-hidden="true">
              <defs>
                <linearGradient id={bowtieTopId} x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" style={{ stopColor: 'var(--bt-fill-1)' }} />
                  <stop offset="100%" style={{ stopColor: 'var(--bt-fill-2)' }} />
                </linearGradient>
              </defs>
              <polygon
                points="2,2 21,8.5 27,8.5 46,2 46,22 27,15.5 21,15.5 2,22"
                fill={`url(#${bowtieTopId})`}
                style={{ stroke: 'var(--bt-stroke)' }}
                strokeWidth="1.5"
                strokeLinejoin="round"
              />
            </svg>
            <div className="vc-pop-07-close">{closeButton}</div>
          </div>
          <div className="vc-pop-07-body">{children}</div>
          <div className="vc-pop-07-foot-check" aria-hidden="true">
            <svg className="vc-pop-07-crack-svg" viewBox="0 0 96 24">
              <path
                d="M48,0 C45,8 51,16 47,24"
                fill="none"
                style={{ stroke: 'var(--le-crack)' }}
                strokeWidth="2.2"
                strokeLinecap="round"
              />
            </svg>
            <svg className="vc-pop-07-bowtie vc-pop-07-bowtie-btm" viewBox="0 0 44 22">
              <defs>
                <linearGradient id={bowtieBtmId} x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" style={{ stopColor: 'var(--bt-fill-1)' }} />
                  <stop offset="100%" style={{ stopColor: 'var(--bt-fill-2)' }} />
                </linearGradient>
              </defs>
              <polygon
                points="2,2 19,8 25,8 42,2 42,20 25,14 19,14 2,20"
                fill={`url(#${bowtieBtmId})`}
                style={{ stroke: 'var(--bt-stroke)' }}
                strokeWidth="1.4"
                strokeLinejoin="round"
              />
            </svg>
          </div>
        </section>
      );
    }

    case '08': {
      const pegIds = [`vp08_peg_1_${safeId}`, `vp08_peg_2_${safeId}`, `vp08_peg_3_${safeId}`];
      return (
        <section className={`vc-pop-08${extraClass}`} {...dialogProps}>
          <div className="vc-pop-08-lintel">
            <span className="vc-pop-08-beam-tag">TIMBER FRAME // 08</span>
            <div className="vc-pop-08-close">{closeButton}</div>
          </div>
          <div className="vc-pop-08-post" aria-hidden="true">
            {pegIds.map((gradId) => (
              <svg key={gradId} className="vc-pop-08-peg" viewBox="0 0 24 24" aria-hidden="true">
                <defs>
                  <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" style={{ stopColor: 'var(--peg-hi)' }} />
                    <stop offset="100%" style={{ stopColor: 'var(--peg-fill)' }} />
                  </linearGradient>
                </defs>
                <polygon
                  points="8,2 16,2 22,8 22,16 16,22 8,22 2,16 2,8"
                  fill={`url(#${gradId})`}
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
            ))}
          </div>
          <div className="vc-pop-08-body">{children}</div>
        </section>
      );
    }

    case '09': {
      const parquetTopId = `vp09_parquet_top_${safeId}`;
      const parquetBtmId = `vp09_parquet_btm_${safeId}`;
      return (
        <section className={`vc-pop-09${extraClass}`} {...dialogProps}>
          <div className="vc-pop-09-band vc-pop-09-band-top" aria-hidden="true">
            <svg className="vc-pop-09-svg" viewBox="0 0 580 34" preserveAspectRatio="xMidYMid slice">
              <defs>
                <pattern id={parquetTopId} width="34" height="34" patternUnits="userSpaceOnUse">
                  <rect width="34" height="34" style={{ fill: 'var(--mq-bg)' }} />
                  <polygon
                    points="17,0 34,17 17,34 0,17"
                    style={{ fill: 'var(--mq-mid)', stroke: 'var(--mq-line)' }}
                    strokeWidth="0.9"
                  />
                  <polygon
                    points="17,0 25.5,8.5 17,17 8.5,8.5"
                    style={{ fill: 'var(--mq-light)', stroke: 'var(--mq-line)' }}
                    strokeWidth="0.8"
                  />
                  <polygon
                    points="17,17 25.5,25.5 17,34 8.5,25.5"
                    style={{ fill: 'var(--mq-light)', stroke: 'var(--mq-line)' }}
                    strokeWidth="0.8"
                  />
                  <polygon points="0,0 8.5,8.5 0,17" style={{ fill: 'var(--mq-light)', opacity: 0.78 }} />
                  <polygon points="34,0 34,17 25.5,8.5" style={{ fill: 'var(--mq-light)', opacity: 0.78 }} />
                </pattern>
              </defs>
              <rect width="580" height="34" fill={`url(#${parquetTopId})`} />
            </svg>
          </div>
          <div className="vc-pop-09-fillet" aria-hidden="true" />
          <div className="vc-pop-09-cabinet">
            <span className="vc-pop-09-bead vc-pop-09-bead-tl" aria-hidden="true" />
            <span className="vc-pop-09-bead vc-pop-09-bead-tr" aria-hidden="true" />
            <span className="vc-pop-09-bead vc-pop-09-bead-bl" aria-hidden="true" />
            <span className="vc-pop-09-bead vc-pop-09-bead-br" aria-hidden="true" />
            <div className="vc-pop-09-topbar">
              <span className="vc-pop-09-label">MARQUETRY CABINET // 09</span>
              {closeButton}
            </div>
            <div className="vc-pop-09-body">{children}</div>
          </div>
          <div className="vc-pop-09-fillet" aria-hidden="true" />
          <div className="vc-pop-09-band vc-pop-09-band-btm" aria-hidden="true">
            <svg className="vc-pop-09-svg" viewBox="0 0 580 12" preserveAspectRatio="xMidYMid slice">
              <defs>
                <pattern id={parquetBtmId} width="24" height="12" patternUnits="userSpaceOnUse">
                  <rect width="24" height="12" style={{ fill: 'var(--mq-bg)' }} />
                  <polygon
                    points="12,0 24,6 12,12 0,6"
                    style={{ fill: 'var(--mq-mid)', stroke: 'var(--mq-line)' }}
                    strokeWidth="0.7"
                  />
                  <polygon
                    points="12,0 18,3 12,6 6,3"
                    style={{ fill: 'var(--mq-light)', stroke: 'var(--mq-line)' }}
                    strokeWidth="0.6"
                  />
                  <polygon
                    points="12,6 18,9 12,12 6,9"
                    style={{ fill: 'var(--mq-light)', stroke: 'var(--mq-line)' }}
                    strokeWidth="0.6"
                  />
                </pattern>
              </defs>
              <rect width="580" height="12" fill={`url(#${parquetBtmId})`} />
            </svg>
          </div>
        </section>
      );
    }

    case '10':
    default:
      return (
        <section className={`vc-pop-10${extraClass}`} {...dialogProps}>
          <span className="vc-pop-10-nail vc-pop-10-tl" aria-hidden="true" />
          <span className="vc-pop-10-nail vc-pop-10-tr" aria-hidden="true" />
          <span className="vc-pop-10-nail vc-pop-10-bl" aria-hidden="true" />
          <span className="vc-pop-10-nail vc-pop-10-br" aria-hidden="true" />
          <div className="vc-pop-10-panel">
            <div className="vc-pop-10-header">
              <span className="vc-pop-10-stencil">MANIFEST // CRATE-10</span>
              <div className="vc-pop-10-head-right">
                <span className="vc-pop-10-stamp">
                  <svg
                    width="11"
                    height="11"
                    viewBox="0 0 16 16"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    aria-hidden="true"
                  >
                    <path d="M8 1.5L14 5v6l-6 3.5L2 11V5l6-3.5z" />
                    <polyline points="5.5 8.2 7.3 10 10.8 6.3" />
                  </svg>
                  <span>TERVERIFIKASI</span>
                </span>
                {closeButton}
              </div>
            </div>
            <div className="vc-pop-10-body">{children}</div>
          </div>
        </section>
      );
  }
}
