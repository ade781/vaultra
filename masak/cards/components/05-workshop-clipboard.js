(function () {
  "use strict";

  window.WOODCRAFT_CARDS = window.WOODCRAFT_CARDS || [];
  window.WOODCRAFT_CARDS.push({
    num: "05",
    id: "workshop-clipboard",
    category: "workshop",
    title: "Workshop Clipboard",
    render: function (innerHtml) {
      return (
        '<article class="wc-card-05">' +
          '<div class="wc-c05-board">' +
            '<div class="wc-c05-clamp" aria-hidden="true">' +
              '<svg width="96" height="28" viewBox="0 0 96 28" fill="none">' +
                '<defs>' +
                  '<linearGradient id="card05_clamp_grad" x1="0" y1="0" x2="0" y2="1">' +
                    '<stop offset="0%" stop-color="var(--c05-clamp-hi)"/>' +
                    '<stop offset="55%" stop-color="var(--c05-clamp-mid)"/>' +
                    '<stop offset="100%" stop-color="var(--c05-clamp-lo)"/>' +
                  '</linearGradient>' +
                  '<linearGradient id="card05_clamp_bar" x1="0" y1="0" x2="1" y2="0">' +
                    '<stop offset="0%" stop-color="var(--c05-clamp-lo)"/>' +
                    '<stop offset="50%" stop-color="var(--c05-clamp-hi)"/>' +
                    '<stop offset="100%" stop-color="var(--c05-clamp-lo)"/>' +
                  '</linearGradient>' +
                '</defs>' +
                '<path d="M35 12V7C35 3.7 37.7 1 41 1H55C58.3 1 61 3.7 61 7V12" stroke="url(#card05_clamp_bar)" stroke-width="2.6" stroke-linecap="round"/>' +
                '<rect x="8" y="10" width="80" height="15" rx="4" fill="url(#card05_clamp_grad)" stroke="var(--c05-clamp-stroke)" stroke-width="1.1"/>' +
                '<rect x="18" y="15.5" width="60" height="3.2" rx="1.6" fill="var(--c05-clamp-stroke)" opacity="0.32"/>' +
                '<circle cx="15" cy="17.5" r="2" fill="var(--c05-clamp-hi)" stroke="var(--c05-clamp-stroke)" stroke-width="0.8"/>' +
                '<circle cx="81" cy="17.5" r="2" fill="var(--c05-clamp-hi)" stroke="var(--c05-clamp-stroke)" stroke-width="0.8"/>' +
              '</svg>' +
            '</div>' +
            '<div class="wc-c05-sheet">' + innerHtml + '</div>' +
          '</div>' +
        '</article>'
      );
    },
    renderPopup: function (detailHtml, closeBtnHtml) {
      return (
        '<div class="wc-pop-05">' +
          '<div class="wc-p05-board">' +
            '<div class="wc-p05-clamp" aria-hidden="true">' +
              '<svg width="132" height="34" viewBox="0 0 132 34" fill="none">' +
                '<defs>' +
                  '<linearGradient id="pop05_clamp_grad" x1="0" y1="0" x2="0" y2="1">' +
                    '<stop offset="0%" stop-color="var(--p05-clamp-hi)"/>' +
                    '<stop offset="55%" stop-color="var(--p05-clamp-mid)"/>' +
                    '<stop offset="100%" stop-color="var(--p05-clamp-lo)"/>' +
                  '</linearGradient>' +
                  '<linearGradient id="pop05_clamp_bar" x1="0" y1="0" x2="1" y2="0">' +
                    '<stop offset="0%" stop-color="var(--p05-clamp-lo)"/>' +
                    '<stop offset="50%" stop-color="var(--p05-clamp-hi)"/>' +
                    '<stop offset="100%" stop-color="var(--p05-clamp-lo)"/>' +
                  '</linearGradient>' +
                '</defs>' +
                '<path d="M48 15V8.5C48 4.6 51.1 1.5 55 1.5H77C80.9 1.5 84 4.6 84 8.5V15" stroke="url(#pop05_clamp_bar)" stroke-width="3" stroke-linecap="round"/>' +
                '<rect x="10" y="12" width="112" height="19" rx="5" fill="url(#pop05_clamp_grad)" stroke="var(--p05-clamp-stroke)" stroke-width="1.2"/>' +
                '<rect x="26" y="19" width="80" height="3.8" rx="1.9" fill="var(--p05-clamp-stroke)" opacity="0.32"/>' +
                '<circle cx="19" cy="21.5" r="2.4" fill="var(--p05-clamp-hi)" stroke="var(--p05-clamp-stroke)" stroke-width="0.9"/>' +
                '<circle cx="113" cy="21.5" r="2.4" fill="var(--p05-clamp-hi)" stroke="var(--p05-clamp-stroke)" stroke-width="0.9"/>' +
              '</svg>' +
            '</div>' +
            '<div class="wc-p05-sheet">' +
              '<div class="wc-p05-sheet-bar">' +
                '<span class="wc-p05-kicker">LEMBAR 05 · BENGKEL</span>' +
                closeBtnHtml +
              '</div>' +
              '<div class="wc-p05-body">' + detailHtml + '</div>' +
            '</div>' +
          '</div>' +
        '</div>'
      );
    }
  });
})();
