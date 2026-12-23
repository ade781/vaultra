(function () {
  "use strict";

  window.WOODCRAFT_CARDS = window.WOODCRAFT_CARDS || [];
  window.WOODCRAFT_CARDS.push({
    num: "01",
    id: "apothecary-drawer",
    category: "joinery",
    title: "Apothecary Drawer",
    render: function (innerHtml) {
      return (
        '<article class="wc-card-01">' +
          '<div class="wc-c01-lip" aria-hidden="true"></div>' +
          '<div class="wc-c01-face">' +
            '<div class="wc-c01-header">' +
              '<span class="wc-c01-plate">' +
                '<span class="wc-c01-rivet" aria-hidden="true"></span>' +
                '<span>LACI 01</span>' +
                '<span class="wc-c01-rivet" aria-hidden="true"></span>' +
              '</span>' +
            '</div>' +
            '<div class="wc-c01-body">' + innerHtml + '</div>' +
            '<div class="wc-c01-pull-row" aria-hidden="true">' +
              '<span class="wc-c01-pull">' +
                '<svg width="68" height="22" viewBox="0 0 68 22" fill="none">' +
                  '<defs>' +
                    '<linearGradient id="card01_pull_grad" x1="0" y1="0" x2="0" y2="1">' +
                      '<stop offset="0%" stop-color="var(--c01-pull-hi)"/>' +
                      '<stop offset="52%" stop-color="var(--c01-pull-mid)"/>' +
                      '<stop offset="100%" stop-color="var(--c01-pull-lo)"/>' +
                    '</linearGradient>' +
                    '<linearGradient id="card01_pull_inner" x1="0" y1="0" x2="0" y2="1">' +
                      '<stop offset="0%" stop-color="#140c06" stop-opacity="0.72"/>' +
                      '<stop offset="100%" stop-color="#140c06" stop-opacity="0.16"/>' +
                    '</linearGradient>' +
                  '</defs>' +
                  '<path d="M5 4H63C61.5 14.5 50.5 20 34 20C17.5 20 6.5 14.5 5 4Z" fill="url(#card01_pull_grad)" stroke="var(--c01-pull-stroke)" stroke-width="1.2"/>' +
                  '<path d="M13 6.5H55C53.2 13 45.2 16.5 34 16.5C22.8 16.5 14.8 13 13 6.5Z" fill="url(#card01_pull_inner)"/>' +
                  '<circle cx="10.5" cy="7.5" r="1.6" fill="var(--c01-pull-hi)" stroke="var(--c01-pull-stroke)" stroke-width="0.7"/>' +
                  '<circle cx="57.5" cy="7.5" r="1.6" fill="var(--c01-pull-hi)" stroke="var(--c01-pull-stroke)" stroke-width="0.7"/>' +
                '</svg>' +
              '</span>' +
            '</div>' +
          '</div>' +
        '</article>'
      );
    },
    renderPopup: function (detailHtml, closeBtnHtml) {
      return (
        '<div class="wc-pop-01">' +
          '<div class="wc-p01-tray">' +
            '<div class="wc-p01-header">' +
              '<span class="wc-p01-plate">' +
                '<span class="wc-p01-rivet" aria-hidden="true"></span>' +
                '<span>LACI 01 · DETAIL ARSIP</span>' +
                '<span class="wc-p01-rivet" aria-hidden="true"></span>' +
              '</span>' +
              closeBtnHtml +
            '</div>' +
            '<div class="wc-p01-body">' + detailHtml + '</div>' +
          '</div>' +
          '<div class="wc-p01-lip" aria-hidden="true">' +
            '<span class="wc-p01-pull">' +
              '<svg width="92" height="26" viewBox="0 0 92 26" fill="none">' +
                '<defs>' +
                  '<linearGradient id="pop01_pull_grad" x1="0" y1="0" x2="0" y2="1">' +
                    '<stop offset="0%" stop-color="var(--p01-pull-hi)"/>' +
                    '<stop offset="52%" stop-color="var(--p01-pull-mid)"/>' +
                    '<stop offset="100%" stop-color="var(--p01-pull-lo)"/>' +
                  '</linearGradient>' +
                  '<linearGradient id="pop01_pull_inner" x1="0" y1="0" x2="0" y2="1">' +
                    '<stop offset="0%" stop-color="#140c06" stop-opacity="0.72"/>' +
                    '<stop offset="100%" stop-color="#140c06" stop-opacity="0.16"/>' +
                  '</linearGradient>' +
                '</defs>' +
                '<path d="M6 4H86C84 17 69 24 46 24C23 24 8 17 6 4Z" fill="url(#pop01_pull_grad)" stroke="var(--p01-pull-stroke)" stroke-width="1.3"/>' +
                '<path d="M17 7H75C72.6 15 61.5 19.5 46 19.5C30.5 19.5 19.4 15 17 7Z" fill="url(#pop01_pull_inner)"/>' +
                '<circle cx="13.5" cy="8.5" r="2" fill="var(--p01-pull-hi)" stroke="var(--p01-pull-stroke)" stroke-width="0.8"/>' +
                '<circle cx="78.5" cy="8.5" r="2" fill="var(--p01-pull-hi)" stroke="var(--p01-pull-stroke)" stroke-width="0.8"/>' +
              '</svg>' +
            '</span>' +
          '</div>' +
        '</div>'
      );
    }
  });
})();
