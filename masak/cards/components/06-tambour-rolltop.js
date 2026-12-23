(function () {
  window.WOODCRAFT_CARDS = window.WOODCRAFT_CARDS || [];
  window.WOODCRAFT_CARDS.push({
    num: "06",
    id: "tambour-rolltop",
    category: "joinery",
    title: "Tambour Roll-Top",
    render: function (innerHtml) {
      return (
        '<article class="wc-card-06">' +
          '<div class="wc-06-canopy" aria-hidden="true">' +
            '<div class="wc-06-recess"></div>' +
            '<span class="wc-06-rail wc-06-rail-l"></span>' +
            '<span class="wc-06-rail wc-06-rail-r"></span>' +
            '<div class="wc-06-slats">' +
              '<span class="wc-06-grip"></span>' +
            '</div>' +
          '</div>' +
          '<div class="wc-06-body">' + innerHtml + '</div>' +
        '</article>'
      );
    },
    renderPopup: function (detailHtml, closeBtnHtml) {
      return (
        '<section class="wc-pop-06">' +
          '<div class="wc-pop-06-hood">' +
            '<div class="wc-pop-06-recess" aria-hidden="true"></div>' +
            '<span class="wc-pop-06-rail wc-pop-06-rail-l" aria-hidden="true"></span>' +
            '<span class="wc-pop-06-rail wc-pop-06-rail-r" aria-hidden="true"></span>' +
            '<div class="wc-pop-06-slats" aria-hidden="true"></div>' +
            '<div class="wc-pop-06-bar">' +
              '<span class="wc-pop-06-label">ROLL-TOP // 06</span>' +
              '<span class="wc-pop-06-grip" aria-hidden="true"></span>' +
              '<div class="wc-pop-06-close">' + closeBtnHtml + '</div>' +
            '</div>' +
          '</div>' +
          '<div class="wc-pop-06-body">' + detailHtml + '</div>' +
        '</section>'
      );
    }
  });
})();
