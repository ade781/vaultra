(function () {
  window.WOODCRAFT_CARDS = window.WOODCRAFT_CARDS || [];
  window.WOODCRAFT_CARDS.push({
    num: "08",
    id: "mortise-pegged-beam",
    category: "joinery",
    title: "Mortise & Pegged Beam",
    render: function (innerHtml) {
      var pegTop =
        '<svg class="wc-08-peg wc-08-peg-1" viewBox="0 0 24 24" aria-hidden="true">' +
          '<defs>' +
            '<linearGradient id="card08_peg_top" x1="0" y1="0" x2="1" y2="1">' +
              '<stop offset="0%" style="stop-color:var(--peg-hi)" />' +
              '<stop offset="100%" style="stop-color:var(--peg-fill)" />' +
            '</linearGradient>' +
          '</defs>' +
          '<polygon points="8,2 16,2 22,8 22,16 16,22 8,22 2,16 2,8" fill="url(#card08_peg_top)" style="stroke:var(--peg-stroke)" stroke-width="1.8" stroke-linejoin="round" />' +
          '<polygon points="9.5,5.5 14.5,5.5 18.5,9.5 18.5,14.5 14.5,18.5 9.5,18.5 5.5,14.5 5.5,9.5" fill="none" style="stroke:var(--peg-hi);opacity:0.45" stroke-width="1" />' +
        '</svg>';

      var pegBottom =
        '<svg class="wc-08-peg wc-08-peg-2" viewBox="0 0 24 24" aria-hidden="true">' +
          '<defs>' +
            '<linearGradient id="card08_peg_btm" x1="0" y1="0" x2="1" y2="1">' +
              '<stop offset="0%" style="stop-color:var(--peg-hi)" />' +
              '<stop offset="100%" style="stop-color:var(--peg-fill)" />' +
            '</linearGradient>' +
          '</defs>' +
          '<polygon points="8,2 16,2 22,8 22,16 16,22 8,22 2,16 2,8" fill="url(#card08_peg_btm)" style="stroke:var(--peg-stroke)" stroke-width="1.8" stroke-linejoin="round" />' +
          '<polygon points="9.5,5.5 14.5,5.5 18.5,9.5 18.5,14.5 14.5,18.5 9.5,18.5 5.5,14.5 5.5,9.5" fill="none" style="stroke:var(--peg-hi);opacity:0.45" stroke-width="1" />' +
        '</svg>';

      return (
        '<article class="wc-card-08">' +
          '<div class="wc-08-lintel" aria-hidden="true"></div>' +
          '<div class="wc-08-post" aria-hidden="true">' +
            pegTop +
            pegBottom +
          '</div>' +
          '<div class="wc-08-body">' + innerHtml + '</div>' +
        '</article>'
      );
    },
    renderPopup: function (detailHtml, closeBtnHtml) {
      function makePopPeg(gradId) {
        return (
          '<svg class="wc-pop-08-peg" viewBox="0 0 24 24" aria-hidden="true">' +
            '<defs>' +
              '<linearGradient id="' + gradId + '" x1="0" y1="0" x2="1" y2="1">' +
                '<stop offset="0%" style="stop-color:var(--peg-hi)" />' +
                '<stop offset="100%" style="stop-color:var(--peg-fill)" />' +
              '</linearGradient>' +
            '</defs>' +
            '<polygon points="8,2 16,2 22,8 22,16 16,22 8,22 2,16 2,8" fill="url(#' + gradId + ')" style="stroke:var(--peg-stroke)" stroke-width="1.8" stroke-linejoin="round" />' +
            '<polygon points="9.5,5.5 14.5,5.5 18.5,9.5 18.5,14.5 14.5,18.5 9.5,18.5 5.5,14.5 5.5,9.5" fill="none" style="stroke:var(--peg-hi);opacity:0.45" stroke-width="1" />' +
          '</svg>'
        );
      }

      return (
        '<section class="wc-pop-08">' +
          '<div class="wc-pop-08-lintel">' +
            '<span class="wc-pop-08-beam-tag">TIMBER FRAME // 08</span>' +
            '<div class="wc-pop-08-close">' + closeBtnHtml + '</div>' +
          '</div>' +
          '<div class="wc-pop-08-post" aria-hidden="true">' +
            makePopPeg("pop08_peg_1") +
            makePopPeg("pop08_peg_2") +
            makePopPeg("pop08_peg_3") +
          '</div>' +
          '<div class="wc-pop-08-body">' + detailHtml + '</div>' +
        '</section>'
      );
    }
  });
})();
