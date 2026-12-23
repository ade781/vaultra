(function () {
  "use strict";

  window.WOODCRAFT_CARDS = window.WOODCRAFT_CARDS || [];
  window.WOODCRAFT_CARDS.push({
    num: "04",
    id: "luthier-soundboard",
    category: "artisan",
    title: "Luthier Soundboard",
    render: function (innerHtml) {
      return (
        '<article class="wc-card-04">' +
          '<div class="wc-c04-purfling" aria-hidden="true"></div>' +
          '<div class="wc-c04-board">' +
            '<div class="wc-c04-rosette-wrap" aria-hidden="true">' +
              '<svg class="wc-c04-rosette-svg" viewBox="0 0 80 80" fill="none">' +
                '<defs>' +
                  '<linearGradient id="card04_rosette_ring" x1="0" y1="0" x2="1" y2="1">' +
                    '<stop offset="0%" stop-color="var(--c04-rosette-inner)"/>' +
                    '<stop offset="50%" stop-color="var(--c04-rosette-outer)"/>' +
                    '<stop offset="100%" stop-color="var(--c04-rosette-mid)"/>' +
                  '</linearGradient>' +
                '</defs>' +
                '<circle cx="40" cy="40" r="37" stroke="url(#card04_rosette_ring)" stroke-width="1.6"/>' +
                '<circle cx="40" cy="40" r="32" stroke="var(--c04-rosette-outer)" stroke-width="3.2" stroke-dasharray="4 3"/>' +
                '<circle cx="40" cy="40" r="26.5" stroke="var(--c04-rosette-inner)" stroke-width="1.2"/>' +
                '<circle cx="40" cy="40" r="22" stroke="var(--c04-rosette-mid)" stroke-width="2" stroke-dasharray="2 4"/>' +
                '<circle cx="40" cy="40" r="17" fill="var(--c04-rosette-core)" stroke="var(--c04-rosette-outer)" stroke-width="1.2"/>' +
              '</svg>' +
            '</div>' +
            '<div class="wc-c04-content">' + innerHtml + '</div>' +
          '</div>' +
          '<div class="wc-c04-bridge" aria-hidden="true">' +
            '<span class="wc-c04-saddle"></span>' +
            '<div class="wc-c04-pins">' +
              '<span class="wc-c04-pin"></span>' +
              '<span class="wc-c04-pin"></span>' +
              '<span class="wc-c04-pin"></span>' +
              '<span class="wc-c04-pin"></span>' +
            '</div>' +
          '</div>' +
        '</article>'
      );
    },
    renderPopup: function (detailHtml, closeBtnHtml) {
      return (
        '<div class="wc-pop-04">' +
          '<div class="wc-p04-purfling" aria-hidden="true"></div>' +
          '<div class="wc-p04-board">' +
            '<div class="wc-p04-rosette-wrap" aria-hidden="true">' +
              '<svg class="wc-p04-rosette-svg" viewBox="0 0 120 120" fill="none">' +
                '<defs>' +
                  '<linearGradient id="pop04_rosette_grad" x1="0" y1="0" x2="1" y2="1">' +
                    '<stop offset="0%" stop-color="var(--p04-rosette-inner)"/>' +
                    '<stop offset="50%" stop-color="var(--p04-rosette-outer)"/>' +
                    '<stop offset="100%" stop-color="var(--p04-rosette-mid)"/>' +
                  '</linearGradient>' +
                '</defs>' +
                '<circle cx="60" cy="60" r="56" stroke="url(#pop04_rosette_grad)" stroke-width="2"/>' +
                '<circle cx="60" cy="60" r="49" stroke="var(--p04-rosette-outer)" stroke-width="4" stroke-dasharray="5 3.5"/>' +
                '<circle cx="60" cy="60" r="41" stroke="var(--p04-rosette-inner)" stroke-width="1.4"/>' +
                '<circle cx="60" cy="60" r="34" stroke="var(--p04-rosette-mid)" stroke-width="2.6" stroke-dasharray="2.5 4.5"/>' +
                '<circle cx="60" cy="60" r="26" fill="var(--p04-rosette-core)" stroke="var(--p04-rosette-outer)" stroke-width="1.5"/>' +
              '</svg>' +
            '</div>' +
            '<div class="wc-p04-topbar">' +
              '<span class="wc-p04-kicker">SOUNDBOARD 04 · AKUSTIK</span>' +
              closeBtnHtml +
            '</div>' +
            '<div class="wc-p04-content">' + detailHtml + '</div>' +
          '</div>' +
          '<div class="wc-p04-bridge" aria-hidden="true">' +
            '<span class="wc-p04-saddle"></span>' +
            '<div class="wc-p04-pins">' +
              '<span class="wc-p04-pin"></span>' +
              '<span class="wc-p04-pin"></span>' +
              '<span class="wc-p04-pin"></span>' +
              '<span class="wc-p04-pin"></span>' +
              '<span class="wc-p04-pin"></span>' +
              '<span class="wc-p04-pin"></span>' +
            '</div>' +
          '</div>' +
        '</div>'
      );
    }
  });
})();
