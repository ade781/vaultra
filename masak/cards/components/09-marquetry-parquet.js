(function () {
  window.WOODCRAFT_CARDS = window.WOODCRAFT_CARDS || [];
  window.WOODCRAFT_CARDS.push({
    num: "09",
    id: "marquetry-parquet",
    category: "artisan",
    title: "Marquetry Parquet",
    render: function (innerHtml) {
      return (
        '<article class="wc-card-09">' +
          '<div class="wc-09-band" aria-hidden="true">' +
            '<svg class="wc-09-svg" viewBox="0 0 380 36" preserveAspectRatio="xMidYMid slice">' +
              '<defs>' +
                '<pattern id="card09_parquet_pat" width="36" height="36" patternUnits="userSpaceOnUse">' +
                  '<rect width="36" height="36" style="fill:var(--mq-bg)" />' +
                  '<polygon points="18,0 36,18 18,36 0,18" style="fill:var(--mq-mid);stroke:var(--mq-line)" stroke-width="0.9" />' +
                  '<polygon points="18,0 27,9 18,18 9,9" style="fill:var(--mq-light);stroke:var(--mq-line)" stroke-width="0.8" />' +
                  '<polygon points="18,18 27,27 18,36 9,27" style="fill:var(--mq-light);stroke:var(--mq-line)" stroke-width="0.8" />' +
                  '<polygon points="0,0 9,9 0,18" style="fill:var(--mq-light);opacity:0.78" />' +
                  '<polygon points="36,0 36,18 27,9" style="fill:var(--mq-light);opacity:0.78" />' +
                '</pattern>' +
              '</defs>' +
              '<rect width="380" height="36" fill="url(#card09_parquet_pat)" />' +
            '</svg>' +
          '</div>' +
          '<div class="wc-09-fillet" aria-hidden="true"></div>' +
          '<div class="wc-09-body">' + innerHtml + '</div>' +
        '</article>'
      );
    },
    renderPopup: function (detailHtml, closeBtnHtml) {
      return (
        '<section class="wc-pop-09">' +
          '<div class="wc-pop-09-band wc-pop-09-band-top" aria-hidden="true">' +
            '<svg class="wc-pop-09-svg" viewBox="0 0 580 34" preserveAspectRatio="xMidYMid slice">' +
              '<defs>' +
                '<pattern id="pop09_parquet_pat" width="34" height="34" patternUnits="userSpaceOnUse">' +
                  '<rect width="34" height="34" style="fill:var(--mq-bg)" />' +
                  '<polygon points="17,0 34,17 17,34 0,17" style="fill:var(--mq-mid);stroke:var(--mq-line)" stroke-width="0.9" />' +
                  '<polygon points="17,0 25.5,8.5 17,17 8.5,8.5" style="fill:var(--mq-light);stroke:var(--mq-line)" stroke-width="0.8" />' +
                  '<polygon points="17,17 25.5,25.5 17,34 8.5,25.5" style="fill:var(--mq-light);stroke:var(--mq-line)" stroke-width="0.8" />' +
                  '<polygon points="0,0 8.5,8.5 0,17" style="fill:var(--mq-light);opacity:0.78" />' +
                  '<polygon points="34,0 34,17 25.5,8.5" style="fill:var(--mq-light);opacity:0.78" />' +
                '</pattern>' +
              '</defs>' +
              '<rect width="580" height="34" fill="url(#pop09_parquet_pat)" />' +
            '</svg>' +
          '</div>' +
          '<div class="wc-pop-09-fillet" aria-hidden="true"></div>' +
          '<div class="wc-pop-09-cabinet">' +
            '<span class="wc-pop-09-bead wc-pop-09-bead-tl" aria-hidden="true"></span>' +
            '<span class="wc-pop-09-bead wc-pop-09-bead-tr" aria-hidden="true"></span>' +
            '<span class="wc-pop-09-bead wc-pop-09-bead-bl" aria-hidden="true"></span>' +
            '<span class="wc-pop-09-bead wc-pop-09-bead-br" aria-hidden="true"></span>' +
            '<div class="wc-pop-09-topbar">' +
              '<span class="wc-pop-09-label">MARQUETRY CABINET // 09</span>' +
              closeBtnHtml +
            '</div>' +
            '<div class="wc-pop-09-body">' + detailHtml + '</div>' +
          '</div>' +
          '<div class="wc-pop-09-fillet" aria-hidden="true"></div>' +
          '<div class="wc-pop-09-band wc-pop-09-band-btm" aria-hidden="true">' +
            '<svg class="wc-pop-09-svg" viewBox="0 0 580 12" preserveAspectRatio="xMidYMid slice">' +
              '<defs>' +
                '<pattern id="pop09_parquet_pat_btm" width="24" height="12" patternUnits="userSpaceOnUse">' +
                  '<rect width="24" height="12" style="fill:var(--mq-bg)" />' +
                  '<polygon points="12,0 24,6 12,12 0,6" style="fill:var(--mq-mid);stroke:var(--mq-line)" stroke-width="0.7" />' +
                  '<polygon points="12,0 18,3 12,6 6,3" style="fill:var(--mq-light);stroke:var(--mq-line)" stroke-width="0.6" />' +
                  '<polygon points="12,6 18,9 12,12 6,9" style="fill:var(--mq-light);stroke:var(--mq-line)" stroke-width="0.6" />' +
                '</pattern>' +
              '</defs>' +
              '<rect width="580" height="12" fill="url(#pop09_parquet_pat_btm)" />' +
            '</svg>' +
          '</div>' +
        '</section>'
      );
    }
  });
})();
