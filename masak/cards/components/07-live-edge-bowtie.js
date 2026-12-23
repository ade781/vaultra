(function () {
  window.WOODCRAFT_CARDS = window.WOODCRAFT_CARDS || [];
  window.WOODCRAFT_CARDS.push({
    num: "07",
    id: "live-edge-bowtie",
    category: "artisan",
    title: "Live-Edge & Bowtie",
    render: function (innerHtml) {
      return (
        '<article class="wc-card-07">' +
          '<div class="wc-07-crown" aria-hidden="true">' +
            '<svg class="wc-07-edge-svg" viewBox="0 0 380 44" preserveAspectRatio="none">' +
              '<defs>' +
                '<linearGradient id="card07_sap_grad" x1="0" y1="0" x2="0" y2="1">' +
                  '<stop offset="0%" style="stop-color:var(--le-sap)" />' +
                  '<stop offset="100%" style="stop-color:var(--le-heart)" />' +
                '</linearGradient>' +
              '</defs>' +
              '<path d="M0,0 L380,0 L380,44 L0,44 Z" style="fill:var(--le-bark)" />' +
              '<path d="M0,14 C36,9 68,20 112,13 C158,6 196,19 242,12 C286,5 332,17 380,10 L380,44 L0,44 Z" fill="url(#card07_sap_grad)" />' +
              '<path d="M0,25 C44,19 88,30 134,24 C180,18 220,29 266,22 C310,16 346,27 380,21 L380,44 L0,44 Z" style="fill:var(--le-heart);opacity:0.82" />' +
              '<path d="M327,6 C325,18 330,30 326,44" fill="none" style="stroke:var(--le-crack)" stroke-width="2.2" stroke-linecap="round" />' +
            '</svg>' +
            '<div class="wc-07-sheen"></div>' +
            '<svg class="wc-07-bowtie" viewBox="0 0 44 22">' +
              '<defs>' +
                '<linearGradient id="card07_bowtie_grad" x1="0" y1="0" x2="1" y2="1">' +
                  '<stop offset="0%" style="stop-color:var(--bt-fill-1)" />' +
                  '<stop offset="100%" style="stop-color:var(--bt-fill-2)" />' +
                '</linearGradient>' +
              '</defs>' +
              '<polygon points="2,2 19,8 25,8 42,2 42,20 25,14 19,14 2,20" fill="url(#card07_bowtie_grad)" style="stroke:var(--bt-stroke)" stroke-width="1.4" stroke-linejoin="round" />' +
            '</svg>' +
          '</div>' +
          '<div class="wc-07-body">' + innerHtml + '</div>' +
        '</article>'
      );
    },
    renderPopup: function (detailHtml, closeBtnHtml) {
      return (
        '<section class="wc-pop-07">' +
          '<div class="wc-pop-07-crown">' +
            '<svg class="wc-pop-07-edge-svg" viewBox="0 0 580 58" preserveAspectRatio="none" aria-hidden="true">' +
              '<defs>' +
                '<linearGradient id="pop07_sap_grad" x1="0" y1="0" x2="0" y2="1">' +
                  '<stop offset="0%" style="stop-color:var(--le-sap)" />' +
                  '<stop offset="100%" style="stop-color:var(--le-heart)" />' +
                '</linearGradient>' +
              '</defs>' +
              '<path d="M0,0 L580,0 L580,58 L0,58 Z" style="fill:var(--le-bark)" />' +
              '<path d="M0,18 C52,10 104,26 168,16 C234,6 296,24 366,14 C434,5 506,22 580,12 L580,58 L0,58 Z" fill="url(#pop07_sap_grad)" />' +
              '<path d="M0,33 C66,24 132,39 202,31 C272,22 336,37 408,28 C474,20 528,34 580,27 L580,58 L0,58 Z" style="fill:var(--le-heart);opacity:0.84" />' +
              '<path d="M472,8 C469,24 476,40 471,58" fill="none" style="stroke:var(--le-crack)" stroke-width="2.4" stroke-linecap="round" />' +
            '</svg>' +
            '<svg class="wc-pop-07-bowtie wc-pop-07-bowtie-top" viewBox="0 0 48 24" aria-hidden="true">' +
              '<defs>' +
                '<linearGradient id="pop07_bowtie_a" x1="0" y1="0" x2="1" y2="1">' +
                  '<stop offset="0%" style="stop-color:var(--bt-fill-1)" />' +
                  '<stop offset="100%" style="stop-color:var(--bt-fill-2)" />' +
                '</linearGradient>' +
              '</defs>' +
              '<polygon points="2,2 21,8.5 27,8.5 46,2 46,22 27,15.5 21,15.5 2,22" fill="url(#pop07_bowtie_a)" style="stroke:var(--bt-stroke)" stroke-width="1.5" stroke-linejoin="round" />' +
            '</svg>' +
            '<div class="wc-pop-07-close">' + closeBtnHtml + '</div>' +
          '</div>' +
          '<div class="wc-pop-07-body">' + detailHtml + '</div>' +
          '<div class="wc-pop-07-foot-check" aria-hidden="true">' +
            '<svg class="wc-pop-07-crack-svg" viewBox="0 0 96 24">' +
              '<path d="M48,0 C45,8 51,16 47,24" fill="none" style="stroke:var(--le-crack)" stroke-width="2.2" stroke-linecap="round" />' +
            '</svg>' +
            '<svg class="wc-pop-07-bowtie wc-pop-07-bowtie-btm" viewBox="0 0 44 22">' +
              '<defs>' +
                '<linearGradient id="pop07_bowtie_b" x1="0" y1="0" x2="1" y2="1">' +
                  '<stop offset="0%" style="stop-color:var(--bt-fill-1)" />' +
                  '<stop offset="100%" style="stop-color:var(--bt-fill-2)" />' +
                '</linearGradient>' +
              '</defs>' +
              '<polygon points="2,2 19,8 25,8 42,2 42,20 25,14 19,14 2,20" fill="url(#pop07_bowtie_b)" style="stroke:var(--bt-stroke)" stroke-width="1.4" stroke-linejoin="round" />' +
            '</svg>' +
          '</div>' +
        '</section>'
      );
    }
  });
})();
