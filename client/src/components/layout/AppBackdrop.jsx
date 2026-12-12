import React from 'react';
import CrossFadeWoodLayer from '../ui/CrossFadeWoodLayer';

export default function AppBackdrop({ backdrops }) {
  return (
    <>
      <div aria-hidden="true" className="fixed inset-0 pointer-events-none z-0 vaultra-canvas" />

      {/* Curated Woodcraft Backdrops (1-Minute Server-Synced Rotation, Unified Across All Views) */}
      <div
        aria-hidden="true"
        className="fixed inset-0 pointer-events-none z-0 overflow-hidden opacity-0 dark:opacity-100 transition-opacity duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)]"
      >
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

      <div
        aria-hidden="true"
        className="fixed inset-0 pointer-events-none z-0 overflow-hidden opacity-100 dark:opacity-0 transition-opacity duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)]"
      >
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
    </>
  );
}
