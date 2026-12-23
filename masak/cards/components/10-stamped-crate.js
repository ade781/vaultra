(function () {
  window.WOODCRAFT_CARDS = window.WOODCRAFT_CARDS || [];
  window.WOODCRAFT_CARDS.push({
    num: "10",
    id: "stamped-crate",
    category: "workshop",
    title: "Stamped Timber Crate",
    render: function (innerHtml) {
      return (
        '<article class="wc-card-10">' +
          '<span class="wc-10-nail wc-10-tl" aria-hidden="true"></span>' +
          '<span class="wc-10-nail wc-10-tr" aria-hidden="true"></span>' +
          '<span class="wc-10-nail wc-10-bl" aria-hidden="true"></span>' +
          '<span class="wc-10-nail wc-10-br" aria-hidden="true"></span>' +
          '<div class="wc-10-panel">' +
            '<div class="wc-10-header">' +
              '<span class="wc-10-stencil">CRATE // 10</span>' +
              '<span class="wc-10-stamp">' +
                '<svg width="10" height="10" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">' +
                  '<path d="M8 1.5L14 5v6l-6 3.5L2 11V5l6-3.5z" />' +
                  '<path d="M8 5v6M5 8h6" />' +
                '</svg>' +
                '<span>KILN A1</span>' +
              '</span>' +
            '</div>' +
            '<div class="wc-10-body">' + innerHtml + '</div>' +
          '</div>' +
        '</article>'
      );
    },
    renderPopup: function (detailHtml, closeBtnHtml) {
      return (
        '<section class="wc-pop-10">' +
          '<span class="wc-pop-10-nail wc-pop-10-tl" aria-hidden="true"></span>' +
          '<span class="wc-pop-10-nail wc-pop-10-tr" aria-hidden="true"></span>' +
          '<span class="wc-pop-10-nail wc-pop-10-bl" aria-hidden="true"></span>' +
          '<span class="wc-pop-10-nail wc-pop-10-br" aria-hidden="true"></span>' +
          '<div class="wc-pop-10-panel">' +
            '<div class="wc-pop-10-header">' +
              '<span class="wc-pop-10-stencil">MANIFEST // CRATE-10</span>' +
              '<div class="wc-pop-10-head-right">' +
                '<span class="wc-pop-10-stamp">' +
                  '<svg width="11" height="11" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">' +
                    '<path d="M8 1.5L14 5v6l-6 3.5L2 11V5l6-3.5z" />' +
                    '<polyline points="5.5 8.2 7.3 10 10.8 6.3" />' +
                  '</svg>' +
                  '<span>TERVERIFIKASI</span>' +
                '</span>' +
                closeBtnHtml +
              '</div>' +
            '</div>' +
            '<div class="wc-pop-10-body">' + detailHtml + '</div>' +
          '</div>' +
        '</section>'
      );
    }
  });
})();
