export const NAVBAR_VARIANT_STYLES = {
  atelier: {
    wrapper: 'sticky top-0 z-30',
    header:
      'relative overflow-hidden bg-[#F7F2EA] dark:bg-[#171311] border-b border-[#DFD3C3] dark:border-[#332B25]',
    inner: 'max-w-6xl mx-auto px-3.5 sm:px-6 h-16 flex items-center justify-between gap-2',
    iconBox:
      'w-8 h-8 rounded-lg bg-[#EFE8DC] dark:bg-[#221D19] border border-[#DFD3C3] dark:border-[#332B25] flex items-center justify-center shrink-0',
    actionBtn:
      'rounded-xl bg-[#EFE8DC] hover:bg-[#E4D9C8] border border-[#C5B49F] text-[#5B4B3E] hover:text-[#1E1713] dark:bg-[#221D19] dark:hover:bg-[#29231F] dark:border-[#332B25] dark:text-[#C4B9AE] dark:hover:text-[#F4F1EC]',
    ctaBtn:
      'rounded-xl bg-[#9B5B22] hover:bg-[#844B1A] text-[#FFFFFF] border border-[#844B1A]/60 dark:bg-[#E2B574] dark:hover:bg-[#ECC68E] dark:text-[#171311] dark:border-[#F2D5A3]/70 shadow-sm',
    showSectionCode: false,
    showAtelierTag: false,
    showBottomTrim: true,
    showZenLine: false,
  },
  floating: {
    wrapper: 'sticky top-0 z-30 px-2.5 sm:px-5 pt-2',
    header:
      'relative overflow-hidden max-w-6xl mx-auto rounded-2xl bg-[#FFFDF9] dark:bg-[#1D130D] border-[1.5px] border-[#C5AF91] dark:border-[#6E5137] shadow-[0_3px_0_#C8B49A,0_10px_24px_rgba(31,20,13,0.08)] dark:shadow-[inset_0_1px_0_rgba(226,181,116,0.32),0_14px_30px_rgba(0,0,0,0.48)]',
    inner: 'px-3 sm:px-5 h-14 flex items-center justify-between gap-2',
    iconBox:
      'w-8 h-8 rounded-full bg-[#EFE6D8] dark:bg-[#2B1C13] border border-[#C8B49A] dark:border-[#6E5137] flex items-center justify-center shrink-0',
    actionBtn:
      'rounded-full bg-[#F7F2EA] hover:bg-[#EFE6D8] border border-[#C8B49A] text-[#5A4332] hover:text-[#1F140D] dark:bg-[#261810] dark:hover:bg-[#312016] dark:border-[#5A4332] dark:text-[#D6C3AE] dark:hover:text-[#F5EDE0]',
    ctaBtn:
      'rounded-full bg-[#1F140D] hover:bg-[#332116] text-[#F7F2EA] border border-[#1F140D] dark:bg-[#E2B574] dark:hover:bg-[#ECC68E] dark:text-[#160E09] dark:border-[#F0CC92]',
    showSectionCode: false,
    showAtelierTag: false,
    showBottomTrim: false,
    showZenLine: false,
  },
  swiss: {
    wrapper: 'sticky top-0 z-30',
    header:
      'relative overflow-hidden bg-[#F7F2EA] dark:bg-[#160E09] border-b-2 border-[#1F140D] dark:border-[#5A4332]',
    inner: 'max-w-6xl mx-auto px-3.5 sm:px-6 h-16 flex items-center justify-between gap-2',
    iconBox:
      'w-8 h-8 rounded-none bg-[#FFFDF9] dark:bg-[#21150E] border border-[#1F140D]/40 dark:border-[#8E7458]/60 flex items-center justify-center shrink-0',
    actionBtn:
      'rounded-none bg-[#FFFDF9] hover:bg-[#EFE6D8] border border-[#1F140D]/35 text-[#1F140D] dark:bg-[#21150E] dark:hover:bg-[#2B1C13] dark:border-[#5A4332] dark:text-[#F5EDE0]',
    ctaBtn:
      'rounded-none bg-[#8C5A1E] hover:bg-[#734816] text-[#FFFDF9] border border-[#613C11] dark:bg-[#8C5A1E] dark:hover:bg-[#A16A26] dark:text-[#FAF4EA] dark:border-[#E2B574] font-mono uppercase tracking-wider text-xs',
    showSectionCode: true,
    showAtelierTag: false,
    showBottomTrim: false,
    showZenLine: false,
  },
  archival: {
    wrapper: 'sticky top-0 z-30',
    header:
      'relative overflow-hidden bg-[#EFE6D8] dark:bg-[#1B120C] border-b-[3px] border-double border-[#B89D7D] dark:border-[#8C5A1E]',
    inner: 'max-w-6xl mx-auto px-3.5 sm:px-6 h-16 flex items-center justify-between gap-2',
    iconBox:
      'w-8 h-8 rounded-md bg-[#FFFDF9] dark:bg-[#2B1C13] border border-[#C8B49A] dark:border-[#E2B574]/60 shadow-[0_2px_0_#C8B49A] dark:shadow-[0_2px_0_#0D0704] flex items-center justify-center shrink-0',
    actionBtn:
      'rounded-lg bg-[#FFFDF9] hover:bg-[#F7F2EA] border border-[#C8B49A] shadow-[0_2px_0_#C8B49A] active:translate-y-[1px] text-[#1F140D] dark:bg-[#261810] dark:hover:bg-[#312016] dark:border-[#5A4332] dark:shadow-[0_2px_0_#0D0704] dark:text-[#E2B574]',
    ctaBtn:
      'rounded-lg bg-[#8C5A1E] hover:bg-[#764B18] text-[#FFFDF9] border border-[#6B4314] shadow-[0_2px_0_#5C380F] dark:bg-[#E2B574] dark:hover:bg-[#ECC68E] dark:text-[#160E09] dark:border-[#F2D5A3]',
    showSectionCode: true,
    showAtelierTag: false,
    showBottomTrim: false,
    showZenLine: false,
  },
  zen: {
    wrapper: 'sticky top-0 z-30',
    header:
      'relative overflow-hidden bg-[#FAF6F0] dark:bg-[#140C08] border-b border-[#E5D9C8] dark:border-[#3D281B]',
    inner: 'max-w-6xl mx-auto px-3.5 sm:px-6 h-16 flex items-center justify-between gap-2',
    iconBox:
      'w-8 h-8 rounded-[4px] bg-transparent border-[1.5px] border-[#8C5A1E] dark:border-[#E2B574] flex items-center justify-center shrink-0',
    actionBtn:
      'rounded-[4px] bg-transparent hover:bg-[#EFE6D8]/70 border border-[#C8B49A] text-[#5A4332] hover:text-[#1F140D] dark:hover:bg-[#24170F] dark:border-[#432D1F] dark:text-[#D6C3AE] dark:hover:text-[#F5EDE0]',
    ctaBtn:
      'rounded-[4px] bg-transparent hover:bg-[#8C5A1E] text-[#8C5A1E] hover:text-[#FFFDF9] border-[1.5px] border-[#8C5A1E] dark:text-[#E2B574] dark:border-[#E2B574] dark:hover:bg-[#E2B574] dark:hover:text-[#140C08]',
    showSectionCode: false,
    showAtelierTag: true,
    showBottomTrim: false,
    showZenLine: true,
  },
};
