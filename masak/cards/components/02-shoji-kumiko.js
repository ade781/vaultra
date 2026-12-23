(function () {
  "use strict";

  window.WOODCRAFT_CARDS = window.WOODCRAFT_CARDS || [];
  window.WOODCRAFT_CARDS.push({
    num: "02",
    id: "shoji-kumiko",
    category: "artisan",
    title: "Shoji & Kumiko",
    render: function (innerHtml) {
      return (
        '<article class="wc-card-02">' +
          '<div class="wc-c02-kumiko-band" aria-hidden="true">' +
            '<div class="wc-c02-glow"></div>' +
            '<svg class="wc-c02-lattice-svg" viewBox="0 0 360 38" preserveAspectRatio="xMidYMid slice">' +
              '<defs>' +
                '<pattern id="card02_kumiko_pat" width="38" height="38" patternUnits="userSpaceOnUse">' +
                  '<path d="M0 19H38 M19 0V38" stroke="var(--c02-strut)" stroke-width="1.15" opacity="0.88"/>' +
                  '<path d="M0 0L38 38 M38 0L0 38" stroke="var(--c02-strut)" stroke-width="1" opacity="0.78"/>' +
                  '<polygon points="19,4 34,19 19,34 4,19" fill="none" stroke="var(--c02-strut)" stroke-width="1.2"/>' +
                  '<polygon points="19,11 27,19 19,27 11,19" fill="none" stroke="var(--c02-strut-soft)" stroke-width="0.9"/>' +
                  '<circle cx="19" cy="19" r="1.5" fill="var(--c02-strut)"/>' +
                '</pattern>' +
              '</defs>' +
              '<rect width="360" height="38" fill="url(#card02_kumiko_pat)"/>' +
            '</svg>' +
          '</div>' +
          '<div class="wc-c02-washi">' + innerHtml + '</div>' +
        '</article>'
      );
    },
    renderPopup: function (detailHtml, closeBtnHtml) {
      return (
        '<div class="wc-pop-02">' +
          '<div class="wc-p02-grid">' +
            '<div class="wc-p02-kumiko-rail" aria-hidden="true">' +
              '<div class="wc-p02-glow"></div>' +
              '<svg class="wc-p02-lattice-svg" width="100%" height="100%">' +
                '<defs>' +
                  '<pattern id="pop02_kumiko_pat" width="38" height="38" patternUnits="userSpaceOnUse">' +
                    '<path d="M0 19H38 M19 0V38" stroke="var(--p02-strut)" stroke-width="1.15" opacity="0.88"/>' +
                    '<path d="M0 0L38 38 M38 0L0 38" stroke="var(--p02-strut)" stroke-width="1" opacity="0.78"/>' +
                    '<polygon points="19,4 34,19 19,34 4,19" fill="none" stroke="var(--p02-strut)" stroke-width="1.2"/>' +
                    '<polygon points="19,11 27,19 19,27 11,19" fill="none" stroke="var(--p02-strut-soft)" stroke-width="0.9"/>' +
                    '<circle cx="19" cy="19" r="1.5" fill="var(--p02-strut)"/>' +
                  '</pattern>' +
                '</defs>' +
                '<rect width="100%" height="100%" fill="url(#pop02_kumiko_pat)"/>' +
              '</svg>' +
            '</div>' +
            '<div class="wc-p02-washi">' +
              '<div class="wc-p02-bar">' +
                '<span class="wc-p02-kicker">SHOJI 02 · RUANG BACA</span>' +
                closeBtnHtml +
              '</div>' +
              '<div class="wc-p02-body">' + detailHtml + '</div>' +
            '</div>' +
          '</div>' +
        '</div>'
      );
    }
  });
})();
