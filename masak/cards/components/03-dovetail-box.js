(function () {
  "use strict";

  window.WOODCRAFT_CARDS = window.WOODCRAFT_CARDS || [];
  window.WOODCRAFT_CARDS.push({
    num: "03",
    id: "dovetail-box",
    category: "joinery",
    title: "Dovetail Box",
    render: function (innerHtml) {
      return (
        '<article class="wc-card-03">' +
          '<span class="wc-c03-glint" aria-hidden="true"></span>' +
          '<div class="wc-c03-rail wc-c03-rail-left" aria-hidden="true">' +
            '<svg viewBox="0 0 22 220" preserveAspectRatio="none">' +
              '<defs>' +
                '<linearGradient id="card03_sheen_l" x1="0" y1="0" x2="1" y2="0">' +
                  '<stop offset="0%" stop-color="#ffffff" stop-opacity="0.16"/>' +
                  '<stop offset="100%" stop-color="#000000" stop-opacity="0.18"/>' +
                '</linearGradient>' +
              '</defs>' +
              '<rect width="22" height="220" class="wc-c03-tail"/>' +
              '<polygon points="0,12 22,22 22,52 0,62" class="wc-c03-pin wc-c03-seam"/>' +
              '<polygon points="0,85 22,95 22,125 0,135" class="wc-c03-pin wc-c03-seam"/>' +
              '<polygon points="0,158 22,168 22,198 0,208" class="wc-c03-pin wc-c03-seam"/>' +
              '<rect width="22" height="220" fill="url(#card03_sheen_l)"/>' +
            '</svg>' +
          '</div>' +
          '<div class="wc-c03-body">' + innerHtml + '</div>' +
          '<div class="wc-c03-rail wc-c03-rail-right" aria-hidden="true">' +
            '<svg viewBox="0 0 22 220" preserveAspectRatio="none">' +
              '<defs>' +
                '<linearGradient id="card03_sheen_r" x1="0" y1="0" x2="1" y2="0">' +
                  '<stop offset="0%" stop-color="#000000" stop-opacity="0.18"/>' +
                  '<stop offset="100%" stop-color="#ffffff" stop-opacity="0.16"/>' +
                '</linearGradient>' +
              '</defs>' +
              '<rect width="22" height="220" class="wc-c03-tail"/>' +
              '<polygon points="22,12 0,22 0,52 22,62" class="wc-c03-pin wc-c03-seam"/>' +
              '<polygon points="22,85 0,95 0,125 22,135" class="wc-c03-pin wc-c03-seam"/>' +
              '<polygon points="22,158 0,168 0,198 22,208" class="wc-c03-pin wc-c03-seam"/>' +
              '<rect width="22" height="220" fill="url(#card03_sheen_r)"/>' +
            '</svg>' +
          '</div>' +
        '</article>'
      );
    },
    renderPopup: function (detailHtml, closeBtnHtml) {
      return (
        '<div class="wc-pop-03">' +
          '<div class="wc-p03-hinges" aria-hidden="true">' +
            '<span class="wc-p03-hinge"></span>' +
            '<span class="wc-p03-hinge"></span>' +
          '</div>' +
          '<div class="wc-p03-chest">' +
            '<div class="wc-p03-rail wc-p03-rail-left" aria-hidden="true">' +
              '<svg viewBox="0 0 22 360" preserveAspectRatio="none">' +
                '<defs>' +
                  '<linearGradient id="pop03_dt_l" x1="0" y1="0" x2="1" y2="0">' +
                    '<stop offset="0%" stop-color="#ffffff" stop-opacity="0.18"/>' +
                    '<stop offset="100%" stop-color="#000000" stop-opacity="0.2"/>' +
                  '</linearGradient>' +
                '</defs>' +
                '<rect width="22" height="360" class="wc-p03-tail"/>' +
                '<polygon points="0,16 22,26 22,56 0,66" class="wc-p03-pin wc-p03-seam"/>' +
                '<polygon points="0,88 22,98 22,128 0,138" class="wc-p03-pin wc-p03-seam"/>' +
                '<polygon points="0,160 22,170 22,200 0,210" class="wc-p03-pin wc-p03-seam"/>' +
                '<polygon points="0,232 22,242 22,272 0,282" class="wc-p03-pin wc-p03-seam"/>' +
                '<polygon points="0,304 22,314 22,344 0,354" class="wc-p03-pin wc-p03-seam"/>' +
                '<rect width="22" height="360" fill="url(#pop03_dt_l)"/>' +
              '</svg>' +
            '</div>' +
            '<div class="wc-p03-interior">' +
              '<div class="wc-p03-bar">' +
                '<span class="wc-p03-kicker">DOVETAIL 03 · PETI ARSIP</span>' +
                closeBtnHtml +
              '</div>' +
              '<div class="wc-p03-body">' + detailHtml + '</div>' +
            '</div>' +
            '<div class="wc-p03-rail wc-p03-rail-right" aria-hidden="true">' +
              '<svg viewBox="0 0 22 360" preserveAspectRatio="none">' +
                '<defs>' +
                  '<linearGradient id="pop03_dt_r" x1="0" y1="0" x2="1" y2="0">' +
                    '<stop offset="0%" stop-color="#000000" stop-opacity="0.2"/>' +
                    '<stop offset="100%" stop-color="#ffffff" stop-opacity="0.18"/>' +
                  '</linearGradient>' +
                '</defs>' +
                '<rect width="22" height="360" class="wc-p03-tail"/>' +
                '<polygon points="22,16 0,26 0,56 22,66" class="wc-p03-pin wc-p03-seam"/>' +
                '<polygon points="22,88 0,98 0,128 22,138" class="wc-p03-pin wc-p03-seam"/>' +
                '<polygon points="22,160 0,170 0,200 22,210" class="wc-p03-pin wc-p03-seam"/>' +
                '<polygon points="22,232 0,242 0,272 22,282" class="wc-p03-pin wc-p03-seam"/>' +
                '<polygon points="22,304 0,314 0,344 22,354" class="wc-p03-pin wc-p03-seam"/>' +
                '<rect width="22" height="360" fill="url(#pop03_dt_r)"/>' +
              '</svg>' +
            '</div>' +
          '</div>' +
        '</div>'
      );
    }
  });
})();
