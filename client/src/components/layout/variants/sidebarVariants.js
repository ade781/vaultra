export const SIDEBAR_VARIANT_STYLES = {
  atelier: {
    aside:
      'bg-[#EFE8DC] dark:bg-[#171311] border-r border-[#DFD3C3] dark:border-[#332B25]',
    innerShell: 'flex flex-col justify-between h-full w-full',
    navItemActive:
      'rounded-xl bg-[#E5D6C0] text-[#5C3410] border border-[#C5A47E]/85 dark:bg-[#27211C] dark:text-[#F4F1EC] dark:border-[#E2B574]/45 shadow-xs',
    navItemIdle:
      'rounded-xl text-[#5B4B3E] hover:bg-[#E5DBCC] hover:text-[#1E1713] dark:text-[#C4B9AE] dark:hover:bg-[#221D19] dark:hover:text-[#F4F1EC] border border-transparent',
    activeIconClass: 'text-[#9B5B22] dark:text-[#E2B574]',
    footerBox: 'rounded-xl',
    navIndicator: 'icon',
    showFloatingBrassFrame: false,
    showShortcutKbd: false,
  },
  floating: {
    aside: 'bg-transparent border-r-0 p-2.5',
    innerShell:
      'relative overflow-hidden flex flex-col justify-between h-full w-full rounded-2xl bg-[#FFFDF9] dark:bg-[#1C120C] border-[1.5px] border-[#C8B49A] dark:border-[#5A4332] shadow-[4px_4px_0_#D8C7B0] dark:shadow-[0_20px_40px_rgba(0,0,0,0.55)]',
    navItemActive:
      'rounded-xl bg-[#EFE6D8] text-[#1F140D] border border-[#C8B49A] dark:bg-[#E2B574]/16 dark:text-[#F5EDE0] dark:border-[#E2B574]/50',
    navItemIdle:
      'rounded-xl text-[#5A4332] hover:bg-[#F7F2EA] hover:text-[#1F140D] dark:text-[#BBA289] dark:hover:bg-[#261810] dark:hover:text-[#F5EDE0] border border-transparent',
    activeIconClass: 'text-[#9B5B22] dark:text-[#E2B574]',
    footerBox: 'rounded-xl',
    navIndicator: 'icon',
    showFloatingBrassFrame: true,
    showShortcutKbd: false,
  },
  swiss: {
    aside:
      'bg-[#F7F2EA] dark:bg-[#160E09] border-r-2 border-[#1F140D] dark:border-[#5A4332]',
    innerShell: 'flex flex-col justify-between h-full w-full',
    navItemActive:
      'rounded-none bg-[#8C5A1E] text-[#FFFDF9] border border-[#613C11] dark:bg-[#2B1C13] dark:text-[#F5EDE0] dark:border-[#E2B574]',
    navItemIdle:
      'rounded-none text-[#1F140D] hover:bg-[#EFE6D8] dark:text-[#BBA289] dark:hover:bg-[#21150E] dark:hover:text-[#F5EDE0] border border-transparent border-b-[#DDD0BE] dark:border-b-[#2E1E14]',
    activeIconClass: 'text-[#FFFDF9] dark:text-[#E2B574]',
    footerBox: 'rounded-none',
    navIndicator: 'icon',
    showFloatingBrassFrame: false,
    showShortcutKbd: true,
  },
  archival: {
    aside:
      'bg-[#EFE6D8] dark:bg-[#170F0A] border-r-[3px] border-double border-[#B89D7D] dark:border-[#8C5A1E]',
    innerShell: 'flex flex-col justify-between h-full w-full',
    navItemActive:
      'rounded-lg bg-[#FFFDF9] text-[#1F140D] border-b-2 border-[#8C5A1E] dark:bg-[#24170F] dark:text-[#F5EDE0] dark:border-[#E2B574] shadow-xs',
    navItemIdle:
      'rounded-lg text-[#5A4332] hover:bg-[#F7F2EA]/75 hover:text-[#1F140D] dark:text-[#D6C3AE] dark:hover:bg-[#21150E] border-b border-dashed border-[#C8B49A]/80 dark:border-[#3A2619]',
    activeIconClass: 'text-[#8C5A1E] dark:text-[#E2B574]',
    footerBox: 'rounded-lg',
    navIndicator: 'roman',
    showFloatingBrassFrame: false,
    showShortcutKbd: false,
  },
  zen: {
    aside:
      'bg-[#FBF8F3] dark:bg-[#140C08] border-r-[5px] border-[#D9C3A3] dark:border-[#3D281B]',
    innerShell: 'flex flex-col justify-between h-full w-full',
    navItemActive:
      'rounded-[4px] bg-transparent text-[#1F140D] dark:text-[#F5EDE0] border-b border-[#8C5A1E] dark:border-[#E2B574]',
    navItemIdle:
      'rounded-[4px] text-[#6D533E] hover:text-[#1F140D] dark:text-[#BBA289] dark:hover:text-[#F5EDE0] border-b border-[#EAE0D1] dark:border-[#2B1C13]',
    activeIconClass: 'text-[#8C5A1E] dark:text-[#E2B574]',
    footerBox: 'rounded-md',
    navIndicator: 'dot',
    showFloatingBrassFrame: false,
    showShortcutKbd: false,
  },
};
