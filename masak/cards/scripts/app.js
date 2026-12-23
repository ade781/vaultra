(function () {
  "use strict";

  const ICONS = {
    sun: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="5"></circle><line x1="12" y1="1" x2="12" y2="3"></line><line x1="12" y1="21" x2="12" y2="23"></line><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line><line x1="1" y1="12" x2="3" y2="12"></line><line x1="21" y1="12" x2="23" y2="12"></line><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line></svg>',
    moon: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path></svg>',
    copy: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>',
    check: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>',
    ext: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path><polyline points="15 3 21 3 21 9"></polyline><line x1="10" y1="14" x2="21" y2="3"></line></svg>',
    lock: '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg>',
    folder: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"></path></svg>',
    close: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>',
    edit: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"></path><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path></svg>',
    trash: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"></path><path d="M10 11v6"></path><path d="M14 11v6"></path></svg>'
  };

  const DEMO_SAMPLES = [
    { title: "Arsip Blueprint Furnitur", url: "drive.google.com/folders/1Wk9Ab", isPrivate: true, shared: "@nadia, @raka", author: "Ade Pratama", date: "11 Des 2026", kpi: "128", kpiSub: "Tautan arsip aktif (+14%)", note: "Cetak biru sambungan kayu jati dan ukuran papan rak arsip studio lengkap dengan skema ketebalan.", tags: ["#blueprint", "#walnut"] },
    { title: "Referensi Kisi Shoji", url: "pinterest.com/atelier/shoji-grid", isPrivate: false, shared: "", author: "Nadia Kusuma", date: "10 Des 2026", kpi: "94.2%", kpiSub: "Skor kerapian katalog", note: "Pola sudut 45 derajat dengan ketebalan bilah 4mm untuk bingkai kayu Hinoki yang ringan.", tags: ["#kumiko", "#hinoki"] },
    { title: "Stok Papan Maple & Ek", url: "docs.google.com/spreadsheets/8XzP", isPrivate: true, shared: "@ade781", author: "Raka Wijaya", date: "09 Des 2026", kpi: "42 m3", kpiSub: "Papan kering oven siap potong", note: "Daftar stok papan Maple, Cherry, dan Walnut per kubik beserta kadar air terbaru.", tags: ["#stok", "#dovetail"] },
    { title: "Panduan Pernis Luthier", url: "notion.so/vaultra/varnish-guide", isPrivate: false, shared: "", author: "Bima Santoso", date: "08 Des 2026", kpi: "18 Jam", kpiSub: "Pengeringan minyak tung 3 lapis", note: "Kombinasi amplas grit 400 dan lapisan beeswax menghasilkan kilau serat kayu alami.", tags: ["#finishing", "#spruce"] },
    { title: "Checklist Bengkel Mingguan", url: "linear.app/vaultra/timber-sprint", isPrivate: true, shared: "@bima, @laras", author: "Siti Rahma", date: "07 Des 2026", kpi: "19 / 25", kpiSub: "Tugas bengkel selesai", note: "Pemeriksaan kelembapan kayu, pemotongan kaki kursi, dan uji presisi sambungan pasak.", tags: ["#sprint", "#bengkel"] },
    { title: "Dokumentasi API Vaultra", url: "github.com/vaultra/core-api", isPrivate: false, shared: "", author: "Ade Pratama", date: "06 Des 2026", kpi: "99.98%", kpiSub: "Uptime sinkronisasi brankas", note: "Endpoint batch import 100 tautan aktif dengan validasi domain ketat dan pembersihan sesi live.", tags: ["#api", "#teak"] },
    { title: "Sketsa Meja Live-Edge", url: "figma.com/file/LiveEdgeSlab", isPrivate: true, shared: "@nadia", author: "Laras Putri", date: "05 Des 2026", kpi: "3.4 s", kpiSub: "Durasi siklus animasi kriya", note: "Kontur alami kulit pohon dibiarkan utuh di tepi atas dan dikunci pasak kupu-kupu.", tags: ["#live-edge", "#bowtie"] },
    { title: "Spesifikasi Timber Frame", url: "vaultra.my.id/docs/mortise-spec", isPrivate: false, shared: "", author: "Darmawan", date: "04 Des 2026", kpi: "10 Model", kpiSub: "Komponen container kayu", note: "Tiang vertikal dan ambang atas dikunci pasak segi delapan untuk konstruksi kokoh.", tags: ["#timber", "#pasak"] },
    { title: "Pola Veneer Marquetry", url: "behance.net/gallery/parquet-ui", isPrivate: true, shared: "@siti", author: "Nadia Kusuma", date: "03 Des 2026", kpi: "3 Kayu", kpiSub: "Sycamore, Pear, dan Cedar", note: "Pita mozaik veneer tiga warna di mahkota atas menjaga ruang baca tetap lega dan tenang.", tags: ["#marquetry", "#veneer"] },
    { title: "Manifes Backup JSON", url: "vaultra.my.id/backup/manifest", isPrivate: false, shared: "", author: "Raka Wijaya", date: "02 Des 2026", kpi: "240 KB", kpiSub: "Arsip cadangan terkompresi", note: "Format peti kayu stensil untuk kartu status sistem, log pengiriman, dan arsip cadangan berkala.", tags: ["#crate", "#backup"] }
  ];

  function renderWoodQrSvg(seedText) {
    let hash = 2166136261;
    for (let i = 0; i < seedText.length; i += 1) {
      hash ^= seedText.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    const size = 15;
    let rects = "";
    const isFinder = function (r, c) {
      const tl = r < 5 && c < 5;
      const tr = r < 5 && c >= size - 5;
      const bl = r >= size - 5 && c < 5;
      return tl || tr || bl;
    };
    const drawFinder = function (ox, oy) {
      return (
        '<rect x="' + ox + '" y="' + oy + '" width="5" height="5" fill="#23160d"/>' +
        '<rect x="' + (ox + 1) + '" y="' + (oy + 1) + '" width="3" height="3" fill="#fbf7f0"/>' +
        '<rect x="' + (ox + 2) + '" y="' + (oy + 2) + '" width="1" height="1" fill="#23160d"/>'
      );
    };
    rects += drawFinder(0, 0) + drawFinder(size - 5, 0) + drawFinder(0, size - 5);
    for (let r = 0; r < size; r += 1) {
      for (let c = 0; c < size; c += 1) {
        if (isFinder(r, c)) continue;
        hash = (Math.imul(hash ^ (r * 31 + c * 17), 1664525) + 1013904223) >>> 0;
        if ((hash & 3) === 0 || (hash & 5) === 5) {
          rects += '<rect x="' + c + '" y="' + r + '" width="1" height="1" fill="#23160d"/>';
        }
      }
    }
    return (
      '<svg width="88" height="88" viewBox="0 0 ' + size + ' ' + size + '" shape-rendering="crispEdges" aria-hidden="true">' +
        '<rect width="' + size + '" height="' + size + '" fill="#fbf7f0"/>' +
        rects +
      '</svg>'
    );
  }

  function renderInnerContent(sample, mode) {
    const badgeHtml = sample.isPrivate
      ? '<span class="wc-badge wc-badge-private">' + ICONS.lock + '<span>Privat</span></span>'
      : '<span class="wc-badge wc-badge-public"><span>Publik</span></span>';

    if (mode === "kpi") {
      return (
        '<div class="wc-inner-head">' +
          '<div class="wc-inner-title-row">' +
            '<span class="wc-domain-ico" aria-hidden="true">' + ICONS.folder + '</span>' +
            '<h3 class="wc-card-h3">' + sample.title + '</h3>' +
          '</div>' +
          badgeHtml +
        '</div>' +
        '<div class="wc-kpi-value">' + sample.kpi + '</div>' +
        '<p class="wc-kpi-sub">' + sample.kpiSub + '</p>' +
        '<div class="wc-progress-track" aria-hidden="true"><div class="wc-progress-fill"></div></div>' +
        '<div class="wc-meta-row"><span>' + sample.author + '</span><span class="wc-meta-mono">' + sample.date + '</span></div>'
      );
    }

    if (mode === "note") {
      const tagsHtml = sample.tags.map(function (t) {
        return '<span class="wc-tag">' + t + '</span>';
      }).join("");
      return (
        '<div class="wc-inner-head">' +
          '<h3 class="wc-card-h3">' + sample.title + '</h3>' +
          badgeHtml +
        '</div>' +
        '<p class="wc-note-body">' + sample.note + '</p>' +
        '<div class="wc-tag-list">' + tagsHtml + '</div>' +
        '<div class="wc-meta-row"><span>' + sample.author + '</span><span class="wc-meta-mono">' + sample.date + '</span></div>'
      );
    }

    return (
      '<div class="wc-inner-head">' +
        '<div class="wc-inner-title-row">' +
          '<span class="wc-domain-ico" aria-hidden="true">' + ICONS.folder + '</span>' +
          '<h3 class="wc-card-h3">' + sample.title + '</h3>' +
        '</div>' +
        badgeHtml +
      '</div>' +
      '<div class="wc-url-box">' +
        '<span class="wc-url-text">' + sample.url + '</span>' +
        '<div class="wc-mini-actions">' +
          '<button type="button" class="wc-mini-btn" data-card-copy="' + sample.url + '" title="Salin tautan" aria-label="Salin tautan">' + ICONS.copy + '</button>' +
          '<a href="https://' + sample.url + '" target="_blank" rel="noopener noreferrer" class="wc-mini-btn wc-mini-btn-open" title="Buka tautan" aria-label="Buka tautan">' + ICONS.ext + '</a>' +
        '</div>' +
      '</div>' +
      '<div class="wc-meta-row"><span>' + sample.author + '</span><span class="wc-meta-mono">' + sample.date + '</span></div>'
    );
  }

  function renderPopupContent(sample) {
    const badgeHtml = sample.isPrivate
      ? '<span class="wc-badge wc-badge-private">' + ICONS.lock + '<span>Privat</span></span>'
      : '<span class="wc-badge wc-badge-public"><span>Publik</span></span>';

    const tagsHtml = sample.tags.map(function (t) {
      return '<span class="wc-tag">' + t + '</span>';
    }).join("");

    const sharedLine = sample.isPrivate && sample.shared
      ? '<span>Dibagikan: <strong>' + sample.shared + '</strong></span>'
      : '';

    return (
      '<div class="wc-detail-head">' +
        '<h2 id="wcModalHeading" class="wc-detail-title">' + sample.title + '</h2>' +
        badgeHtml +
      '</div>' +
      '<div class="wc-detail-url-box">' +
        '<span class="wc-detail-url-text">https://' + sample.url + '</span>' +
        '<div class="wc-detail-url-actions">' +
          '<button type="button" class="wc-detail-btn" data-pop-copy="https://' + sample.url + '">' + ICONS.copy + '<span>Salin</span></button>' +
          '<a href="https://' + sample.url + '" target="_blank" rel="noopener noreferrer" class="wc-detail-btn wc-detail-btn-primary">' + ICONS.ext + '<span>Buka</span></a>' +
        '</div>' +
      '</div>' +
      '<div class="wc-detail-grid">' +
        '<div>' +
          '<p class="wc-detail-note">' + sample.note + '</p>' +
          '<div class="wc-tag-list">' + tagsHtml + '</div>' +
          '<div class="wc-detail-meta">' +
            '<span>Pembuat: <strong>' + sample.author + '</strong></span>' +
            '<span>Tanggal: <strong class="wc-meta-mono">' + sample.date + '</strong></span>' +
            sharedLine +
          '</div>' +
        '</div>' +
        '<div class="wc-detail-qr-mount">' +
          renderWoodQrSvg(sample.url) +
          '<span class="wc-detail-qr-cap">Scan QR</span>' +
        '</div>' +
      '</div>' +
      '<div class="wc-detail-actions">' +
        '<button type="button" class="wc-detail-btn" data-modal-close>' + ICONS.edit + '<span>Edit Tautan</span></button>' +
        '<button type="button" class="wc-detail-btn wc-detail-btn-danger" data-modal-close>' + ICONS.trash + '<span>Hapus</span></button>' +
      '</div>'
    );
  }

  function copyTextSafe(text) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      return navigator.clipboard.writeText(text).catch(function () {
        return fallbackCopy(text);
      });
    }
    return fallbackCopy(text);
  }

  function fallbackCopy(text) {
    return new Promise(function (resolve, reject) {
      try {
        const ta = document.createElement("textarea");
        ta.value = text;
        ta.setAttribute("readonly", "");
        ta.style.position = "fixed";
        ta.style.top = "-9999px";
        document.body.appendChild(ta);
        ta.select();
        const ok = document.execCommand("copy");
        document.body.removeChild(ta);
        if (ok) resolve();
        else reject(new Error("Copy gagal"));
      } catch (err) {
        reject(err);
      }
    });
  }

  const cards = (window.WOODCRAFT_CARDS || []).slice().sort(function (a, b) {
    return String(a.num).localeCompare(String(b.num));
  });

  const state = {
    theme: "dark",
    category: "all",
    contentMode: "link",
    surface: "auto",
    query: ""
  };

  const gridEl = document.getElementById("cardsGrid");
  const emptyEl = document.getElementById("emptyState");
  const countBadgeEl = document.getElementById("countBadge");
  const searchInputEl = document.getElementById("searchInput");
  const categorySelect = document.getElementById("categorySelect");
  const contentSelect = document.getElementById("contentSelect");
  const surfaceSelect = document.getElementById("surfaceSelect");
  const themeToggle = document.getElementById("themeToggle");
  const themeIcon = document.getElementById("themeIcon");
  const themeLabel = document.getElementById("themeLabel");
  const modalBackdrop = document.getElementById("cardModalBackdrop");
  const modalSlot = document.getElementById("cardModalSlot");

  const slotRefs = [];
  let lastFocusedEl = null;

  function openCardPopup(model, sample, triggerEl) {
    lastFocusedEl = triggerEl || document.activeElement;
    const closeBtnHtml =
      '<button type="button" class="wc-modal-close" data-modal-close aria-label="Tutup popup">' +
        ICONS.close +
      '</button>';
    const detailHtml = renderPopupContent(sample);

    if (typeof model.renderPopup === "function") {
      modalSlot.innerHTML = model.renderPopup(detailHtml, closeBtnHtml);
    } else {
      modalSlot.innerHTML = '<div class="wc-pop-fallback">' + closeBtnHtml + detailHtml + '</div>';
    }

    modalBackdrop.hidden = false;
    document.body.style.overflow = "hidden";

    const closeBtn = modalSlot.querySelector("[data-modal-close]");
    if (closeBtn) closeBtn.focus();
  }

  function closeCardPopup() {
    if (modalBackdrop.hidden) return;
    modalBackdrop.hidden = true;
    modalSlot.innerHTML = "";
    document.body.style.overflow = "";
    if (lastFocusedEl && typeof lastFocusedEl.focus === "function") {
      lastFocusedEl.focus();
    }
    lastFocusedEl = null;
  }

  function updateThemeUI() {
    document.documentElement.setAttribute("data-theme", state.theme);
    if (state.theme === "dark") {
      themeIcon.innerHTML = ICONS.sun;
      themeLabel.textContent = "Siang";
    } else {
      themeIcon.innerHTML = ICONS.moon;
      themeLabel.textContent = "Malam";
    }
  }

  function buildSlots() {
    const frag = document.createDocumentFragment();
    cards.forEach(function (model, idx) {
      const sample = DEMO_SAMPLES[idx % DEMO_SAMPLES.length];
      const section = document.createElement("section");
      section.className = "showcase-slot";
      section.setAttribute("data-model-id", model.id);

      section.innerHTML =
        '<div class="slot-bar">' +
          '<div class="slot-label">' +
            '<span class="slot-num">#' + model.num + '</span>' +
            '<h2 class="slot-title">' + model.title + '</h2>' +
          '</div>' +
        '</div>' +
        '<div class="stage-area" data-surface="' + state.surface + '">' +
          '<div class="stage-card-mount" tabindex="0" role="button" aria-label="Buka popup detail ' + model.title + '"></div>' +
        '</div>';

      const mountEl = section.querySelector(".stage-card-mount");
      const stageEl = section.querySelector(".stage-area");
      mountEl.innerHTML = model.render(renderInnerContent(sample, state.contentMode));

      mountEl.addEventListener("click", function (event) {
        const copyBtn = event.target.closest("[data-card-copy]");
        if (copyBtn) {
          event.stopPropagation();
          const urlVal = copyBtn.getAttribute("data-card-copy");
          copyTextSafe("https://" + urlVal).then(function () {
            copyBtn.innerHTML = ICONS.check;
            setTimeout(function () {
              copyBtn.innerHTML = ICONS.copy;
            }, 1400);
          }).catch(function () {});
          return;
        }
        if (event.target.closest("a")) {
          event.stopPropagation();
          return;
        }
        openCardPopup(model, sample, mountEl);
      });

      mountEl.addEventListener("keydown", function (event) {
        if (event.key === "Enter" || event.key === " ") {
          if (event.target.closest("button, a")) return;
          event.preventDefault();
          openCardPopup(model, sample, mountEl);
        }
      });

      slotRefs.push({
        model: model,
        sample: sample,
        el: section,
        mountEl: mountEl,
        stageEl: stageEl
      });
      frag.appendChild(section);
    });
    gridEl.appendChild(frag);
  }

  function refreshCardContents() {
    slotRefs.forEach(function (ref) {
      ref.mountEl.innerHTML = ref.model.render(
        renderInnerContent(ref.sample, state.contentMode)
      );
    });
  }

  function applyFilters() {
    const q = state.query.trim().toLowerCase();
    let visible = 0;

    slotRefs.forEach(function (ref) {
      const catMatch = state.category === "all" || ref.model.category === state.category;
      const haystack = (ref.model.num + " " + ref.model.title + " " + ref.model.id + " " + ref.model.category).toLowerCase();
      const queryMatch = q === "" || haystack.indexOf(q) !== -1;
      const show = catMatch && queryMatch;
      ref.el.style.display = show ? "" : "none";
      if (show) visible += 1;
    });

    countBadgeEl.textContent =
      visible === cards.length ? cards.length + " Card" : visible + " / " + cards.length;
    emptyEl.classList.toggle("visible", visible === 0);
  }

  modalBackdrop.addEventListener("click", function (event) {
    if (event.target === modalBackdrop) {
      closeCardPopup();
      return;
    }
    const closeTrigger = event.target.closest("[data-modal-close]");
    if (closeTrigger) {
      closeCardPopup();
      return;
    }
    const popCopyBtn = event.target.closest("[data-pop-copy]");
    if (popCopyBtn) {
      const val = popCopyBtn.getAttribute("data-pop-copy") || "";
      copyTextSafe(val).then(function () {
        popCopyBtn.classList.add("is-copied");
        popCopyBtn.innerHTML = ICONS.check + "<span>Tersalin</span>";
        setTimeout(function () {
          popCopyBtn.classList.remove("is-copied");
          popCopyBtn.innerHTML = ICONS.copy + "<span>Salin</span>";
        }, 1500);
      }).catch(function () {});
    }
  });

  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && !modalBackdrop.hidden) {
      closeCardPopup();
    }
  });

  themeToggle.addEventListener("click", function () {
    state.theme = state.theme === "dark" ? "light" : "dark";
    updateThemeUI();
  });

  categorySelect.addEventListener("change", function (e) {
    state.category = e.target.value || "all";
    applyFilters();
  });

  contentSelect.addEventListener("change", function (e) {
    state.contentMode = e.target.value || "link";
    refreshCardContents();
  });

  surfaceSelect.addEventListener("change", function (e) {
    state.surface = e.target.value || "auto";
    slotRefs.forEach(function (ref) {
      ref.stageEl.setAttribute("data-surface", state.surface);
    });
  });

  searchInputEl.addEventListener("input", function (e) {
    state.query = e.target.value || "";
    applyFilters();
  });

  updateThemeUI();
  buildSlots();
  applyFilters();
})();
