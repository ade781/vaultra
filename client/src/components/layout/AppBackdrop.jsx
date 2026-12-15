import React from 'react';
import CrossFadeWoodLayer from '../ui/CrossFadeWoodLayer';

export default function AppBackdrop({ backdrops }) {
  return (
    <div
      aria-hidden="true"
      className="fixed top-0 left-0 right-0 min-h-screen h-[100lvh] pointer-events-none z-0 overflow-hidden [transform:translate3d(0,0,0)] [backface-visibility:hidden] [contain:strict]"
    >
      <div className="absolute inset-0 vaultra-canvas" />

      {/* Curated Woodcraft Backdrops (1-Minute Server-Synced Rotation, Locked to 100lvh to prevent mobile scroll blink) */}
      <div className="vaultra-no-theme-transition absolute inset-0 opacity-0 invisible dark:opacity-100 dark:visible transition-[opacity,visibility] duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none">
        <div className="absolute inset-0 opacity-76">
          <CrossFadeWoodLayer imageUrl={backdrops.dashboardDark} />
        </div>
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(16, 11, 8, 0.28) 0%, rgba(14, 10, 7, 0.42) 55%, rgba(10, 7, 5, 0.66) 100%)',
          }}
        />
      </div>

      <div className="vaultra-no-theme-transition absolute inset-0 opacity-100 visible dark:opacity-0 dark:invisible transition-[opacity,visibility] duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none">
        <div className="absolute inset-0 opacity-78">
          <CrossFadeWoodLayer imageUrl={backdrops.dashboardLight} />
        </div>
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(242, 234, 222, 0.18) 0%, rgba(238, 229, 215, 0.26) 55%, rgba(230, 219, 203, 0.36) 100%)',
          }}
        />
      </div>
    </div>
  );
}
