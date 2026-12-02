(() => {
  const DATA = window.WISHLIST_DATA;
  if (!DATA) return;

  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const params = new URLSearchParams(window.location.search);
  const skipIntroParam = params.get("skipIntro") === "1";

  // DOM References
  const introOverlay = document.getElementById("intro-overlay");
  const envelopeCard = document.getElementById("envelope-card");
  const waxSealBtn = document.getElementById("wax-seal-btn");
  const openEnvelopeBtn = document.getElementById("open-envelope-btn");
  const introSkipBtn = document.getElementById("intro-skip");
  const replayIntroBtn = document.getElementById("replay-intro-btn");
  const copyLinkBtn = document.getElementById("copy-link-btn");

  const catalogGrid = document.getElementById("catalog-grid");
  const catalogCount = document.getElementById("catalog-count");
  const resetFiltersBtn = document.getElementById("reset-filters-btn");
  const categoryFilterWrap = document.getElementById("category-filters");
  const budgetToggleBtn = document.getElementById("budget-toggle");
  const sortSelect = document.getElementById("sort-select");

  // Modal refs
  const modalBackdrop = document.getElementById("product-modal");
  const modalCloseBtn = document.getElementById("modal-close");
  const modalImg = document.getElementById("modal-img");
  const modalIndex = document.getElementById("modal-index");
  const modalCategory = document.getElementById("modal-category");
  const modalStock = document.getElementById("modal-stock");
  const modalTitle = document.getElementById("modal-title");
  const modalVariant = document.getElementById("modal-variant");
  const modalPrice = document.getElementById("modal-price");
  const modalOldPrice = document.getElementById("modal-old-price");
  const modalDiscount = document.getElementById("modal-discount");
  const modalPitch = document.getElementById("modal-pitch");
  const modalSpecs = document.getElementById("modal-specs");
  const modalAmazonLink = document.getElementById("modal-amazon-link");

  // Roulette refs
  const rouletteStage = document.getElementById("roulette-stage");
  const rouletteViewport = document.getElementById("roulette-viewport");
  const rouletteTrack = document.getElementById("roulette-track");
  const rouletteVerdict = document.getElementById("roulette-verdict");
  const spinBtn = document.getElementById("spin-btn");
  const winnerLinks = document.getElementById("roulette-winner-links");
  const rouletteDetailsBtn = document.getElementById("roulette-details-btn");
  const rouletteAmazonBtn = document.getElementById("roulette-amazon-btn");

  // State
  const state = {
    category: "all",
    maxPrice: null, // null | 55 | 60 | 85 | "55to85" | "over85"
    sort: "default",
    rouletteBudget: "all",
    spinning: false,
    rouletteWinner: null,
    lastFocused: null
  };

  /* =========================================================================
     1. Ambient Canvas & Intro Spark Burst
     ========================================================================= */
  function createDustEngine(canvas, countMobile, countDesktop) {
    if (!canvas || prefersReducedMotion) return { burst: () => {} };
    const ctx = canvas.getContext("2d");
    let width = 0;
    let height = 0;
    let particles = [];
    let rafId = null;

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = canvas.clientWidth || window.innerWidth;
      height = canvas.clientHeight || window.innerHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function seed() {
      const target = width < 640 ? countMobile : countDesktop;
      particles = Array.from({ length: target }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        r: 0.7 + Math.random() * 1.7,
        vx: (Math.random() - 0.5) * 0.22,
        vy: 0.14 + Math.random() * 0.34,
        alpha: 0.16 + Math.random() * 0.48,
        gold: Math.random() > 0.38
      }));
    }

    const sparks = [];

    function burst(cx, cy) {
      for (let i = 0; i < 36; i++) {
        const angle = (Math.PI * 2 * i) / 36 + Math.random() * 0.2;
        const speed = 2.2 + Math.random() * 4.5;
        sparks.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 0.8,
          life: 1,
          r: 1.5 + Math.random() * 2.2
        });
      }
    }

    function tick() {
      if (document.hidden) {
        rafId = requestAnimationFrame(tick);
        return;
      }
      ctx.clearRect(0, 0, width, height);

      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        if (p.y > height + 6) {
          p.y = -6;
          p.x = Math.random() * width;
        }
        if (p.x < -6) p.x = width + 6;
        if (p.x > width + 6) p.x = -6;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = p.gold
          ? `rgba(231, 202, 139, ${p.alpha})`
          : `rgba(245, 240, 230, ${p.alpha * 0.7})`;
        ctx.fill();
      }

      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.x += s.vx;
        s.y += s.vy;
        s.vy += 0.12;
        s.life -= 0.025;
        if (s.life <= 0) {
          sparks.splice(i, 1);
          continue;
        }
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(231, 202, 139, ${s.life})`;
        ctx.fill();
      }

      rafId = requestAnimationFrame(tick);
    }

    resize();
    seed();
    rafId = requestAnimationFrame(tick);
    window.addEventListener("resize", () => {
      resize();
      seed();
    }, { passive: true });

    return { burst };
  }

  createDustEngine(document.getElementById("ambient-canvas"), 22, 40);
  const introDust = createDustEngine(document.getElementById("intro-canvas"), 24, 42);

  /* =========================================================================
     2. Envelope Intro Choreography
     ========================================================================= */
  function revealHeroImmediately() {
    introOverlay.classList.add("is-hidden");
    introOverlay.setAttribute("aria-hidden", "true");
    document.body.classList.remove("intro-locked");
    document.body.classList.add("hero-entered");
  }

  function openEnvelope(instant = false) {
    if (instant || prefersReducedMotion) {
      revealHeroImmediately();
      return;
    }

    const rect = waxSealBtn.getBoundingClientRect();
    introDust.burst(rect.left + rect.width / 2, rect.top + rect.height / 2);

    envelopeCard.classList.add("is-opening");
    setTimeout(() => {
      introOverlay.classList.add("is-hidden");
      introOverlay.setAttribute("aria-hidden", "true");
      document.body.classList.remove("intro-locked");
      document.body.classList.add("hero-entered");
    }, 440);
  }

  function replayEnvelope() {
    window.scrollTo({ top: 0, behavior: prefersReducedMotion ? "auto" : "smooth" });
    envelopeCard.classList.remove("is-opening");
    introOverlay.classList.remove("is-hidden");
    introOverlay.removeAttribute("aria-hidden");
    document.body.classList.add("intro-locked");
    document.body.classList.remove("hero-entered");
    waxSealBtn.focus();
  }

  if (skipIntroParam || prefersReducedMotion) {
    revealHeroImmediately();
  }

  waxSealBtn.addEventListener("click", () => openEnvelope(false));
  openEnvelopeBtn.addEventListener("click", () => openEnvelope(false));
  introSkipBtn.addEventListener("click", () => openEnvelope(true));
  replayIntroBtn.addEventListener("click", replayEnvelope);

  /* =========================================================================
     3. Word-Highlight Scroll Moment
     ========================================================================= */
  const wordHighlightEl = document.getElementById("word-highlight");
  if (wordHighlightEl) {
    const rawWords = wordHighlightEl.textContent.trim().split(/\s+/);
    wordHighlightEl.innerHTML = rawWords
      .map((w) => `<span class="wh-word">${w}</span>`)
      .join(" ");
    const wordSpans = Array.from(wordHighlightEl.querySelectorAll(".wh-word"));

    function updateWordHighlight() {
      if (prefersReducedMotion) return;
      const rect = wordHighlightEl.getBoundingClientRect();
      const vh = window.innerHeight || 800;
      // Progress 0..1 as block moves through comfortable reading band
      const progress = Math.min(1, Math.max(0, (vh * 0.82 - rect.top) / (rect.height + vh * 0.35)));
      const litCount = Math.max(4, Math.round(progress * wordSpans.length));
      for (let i = 0; i < wordSpans.length; i++) {
        wordSpans[i].classList.toggle("is-lit", i < litCount);
      }
    }

    updateWordHighlight();
    window.addEventListener("scroll", updateWordHighlight, { passive: true });
  }

  /* =========================================================================
     4. Catalogue Filtering, Rendering & Art Dividers
     ========================================================================= */
  function matchesBudget(product, budgetMode) {
    if (!budgetMode || budgetMode === "all") return true;
    if (budgetMode === "under55") return product.priceNum <= 55;
    if (budgetMode === "under60") return product.priceNum <= 60;
    if (budgetMode === "55to85") return product.priceNum >= 55 && product.priceNum <= 85;
    if (budgetMode === "over80") return product.priceNum >= 80;
    if (budgetMode === "over85") return product.priceNum > 85;
    return true;
  }

  function getFilteredProducts() {
    let list = DATA.products.filter((p) => {
      const catOk = state.category === "all" || p.category === state.category;
      const budgetOk = matchesBudget(p, state.maxPrice);
      return catOk && budgetOk;
    });

    if (state.sort === "asc") {
      list = [...list].sort((a, b) => a.priceNum - b.priceNum);
    } else if (state.sort === "desc") {
      list = [...list].sort((a, b) => b.priceNum - a.priceNum);
    }
    return list;
  }

  function createProductCardHTML(p) {
    const discountHtml = p.discount ? `<span class="badge-discount mono">${p.discount}</span>` : "";
    const oldPriceHtml = p.oldPriceDisplay ? `<span class="price-old mono">${p.oldPriceDisplay}</span>` : "";

    return `
      <article class="product-card" data-id="${p.id}">
        <div class="card-top">
          <div class="card-top-left">
            <span class="mono badge-index">№${p.id}</span>
            <span class="badge-cat">${p.categoryLabel}</span>
          </div>
          ${discountHtml}
        </div>

        <a href="${p.url}" target="_blank" rel="noopener noreferrer" class="product-stage" aria-label="Відкрити ${p.name} на Amazon.it">
          <img
            class="product-img"
            src="${p.image}"
            onerror="this.onerror=null;this.src='${p.fallbackImage}'"
            alt="${p.name}"
          />
        </a>

        <div class="card-body">
          <h3 class="card-title">${p.name}</h3>
          <span class="card-variant">${p.variant}</span>
          <p class="card-pitch">${p.shortPitch}</p>
        </div>

        <div class="card-bottom">
          <div class="price-row">
            <div class="price-group">
              <span class="price-live mono">${p.priceDisplay}</span>
              ${oldPriceHtml}
            </div>
            <span class="stock-note">${p.availability}</span>
          </div>

          <div class="card-actions">
            <button type="button" class="btn btn--ghost btn--sm js-open-details" data-id="${p.id}">
              Деталі
            </button>
            <a href="${p.url}" target="_blank" rel="noopener noreferrer" class="btn btn--gold btn--sm">
              Amazon ↗
            </a>
          </div>
        </div>
      </article>
    `;
  }

  function renderCatalog() {
    const list = getFilteredProducts();
    const isDefaultAll = state.category === "all" && !state.maxPrice && state.sort === "default";

    catalogCount.textContent = `Показано ${list.length} з ${DATA.products.length} лотів`;
    resetFiltersBtn.hidden = isDefaultAll;

    if (list.length === 0) {
      catalogGrid.innerHTML = `
        <div style="grid-column: 1 / -1; padding: 36px 20px; text-align: center; border: 1px dashed var(--border-strong); border-radius: 16px;">
          <p style="margin: 0 0 14px; color: var(--muted);">За цим фільтром лотів немає — спробуй скинути обмеження.</p>
          <button type="button" class="btn btn--gold btn--sm" id="empty-reset-btn">Показати всі 12</button>
        </div>
      `;
      document.getElementById("empty-reset-btn")?.addEventListener("click", resetFilters);
      return;
    }

    const chunks = [];
    list.forEach((product, idx) => {
      chunks.push(createProductCardHTML(product));
      // Add decorative editorial dividers when viewing full curated list
      if (isDefaultAll && idx === 5) {
        chunks.push(`
          <div class="art-divider" aria-hidden="true">
            <img src="assets/art/divider-tech.webp" alt="" />
          </div>
        `);
      }
      if (isDefaultAll && idx === 8) {
        chunks.push(`
          <div class="art-divider" aria-hidden="true">
            <img src="assets/art/divider-craft.webp" alt="" />
          </div>
        `);
      }
    });

    catalogGrid.innerHTML = chunks.join("");
  }

  function resetFilters() {
    state.category = "all";
    state.maxPrice = null;
    state.sort = "default";
    sortSelect.value = "default";
    budgetToggleBtn.classList.remove("is-active");
    budgetToggleBtn.setAttribute("aria-pressed", "false");
    categoryFilterWrap.querySelectorAll(".chip").forEach((btn) => {
      const active = btn.dataset.cat === "all";
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", String(active));
    });
    renderCatalog();
  }

  categoryFilterWrap.addEventListener("click", (e) => {
    const btn = e.target.closest(".chip[data-cat]");
    if (!btn) return;
    state.category = btn.dataset.cat;
    categoryFilterWrap.querySelectorAll(".chip").forEach((b) => {
      const active = b === btn;
      b.classList.toggle("is-active", active);
      b.setAttribute("aria-pressed", String(active));
    });
    renderCatalog();
  });

  budgetToggleBtn.addEventListener("click", () => {
    const next = state.maxPrice === "under60" ? null : "under60";
    state.maxPrice = next;
    budgetToggleBtn.classList.toggle("is-active", next === "under60");
    budgetToggleBtn.setAttribute("aria-pressed", String(next === "under60"));
    renderCatalog();
  });

  sortSelect.addEventListener("change", (e) => {
    state.sort = e.target.value;
    renderCatalog();
  });

  resetFiltersBtn.addEventListener("click", resetFilters);

  // Quick budget jumps from Editorial Note
  document.querySelectorAll("[data-jump-budget]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.category = "all";
      state.maxPrice = btn.dataset.jumpBudget;
      state.sort = "asc";
      sortSelect.value = "asc";
      budgetToggleBtn.classList.remove("is-active");
      budgetToggleBtn.setAttribute("aria-pressed", "false");
      categoryFilterWrap.querySelectorAll(".chip").forEach((b) => {
        const active = b.dataset.cat === "all";
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-pressed", String(active));
      });
      renderCatalog();
      document.getElementById("catalog").scrollIntoView({
        behavior: prefersReducedMotion ? "auto" : "smooth"
      });
    });
  });

  /* =========================================================================
     5. Modal / Mobile Bottom Sheet
     ========================================================================= */
  function openModal(productId) {
    const p = DATA.products.find((item) => item.id === productId);
    if (!p) return;

    state.lastFocused = document.activeElement;

    modalImg.src = p.image;
    modalImg.onerror = () => {
      modalImg.onerror = null;
      modalImg.src = p.fallbackImage;
    };
    modalImg.alt = p.name;
    modalIndex.textContent = `№${p.id}`;
    modalCategory.textContent = p.categoryLabel;
    modalStock.textContent = p.availability;
    modalTitle.textContent = p.name;
    modalVariant.textContent = p.variant;
    modalPrice.textContent = p.priceDisplay;

    if (p.oldPriceDisplay) {
      modalOldPrice.textContent = p.oldPriceDisplay;
      modalOldPrice.hidden = false;
    } else {
      modalOldPrice.hidden = true;
    }

    if (p.discount) {
      modalDiscount.textContent = p.discount;
      modalDiscount.hidden = false;
    } else {
      modalDiscount.hidden = true;
    }

    modalPitch.textContent = p.shortPitch;
    modalSpecs.innerHTML = p.specs.map((s) => `<li>${s}</li>`).join("");
    modalAmazonLink.href = p.url;

    modalBackdrop.hidden = false;
    document.body.classList.add("modal-open");
    requestAnimationFrame(() => {
      modalBackdrop.classList.add("is-open");
      modalCloseBtn.focus();
    });
  }

  function closeModal() {
    modalBackdrop.classList.remove("is-open");
    document.body.classList.remove("modal-open");
    setTimeout(() => {
      modalBackdrop.hidden = true;
      if (state.lastFocused && typeof state.lastFocused.focus === "function") {
        state.lastFocused.focus();
      }
    }, prefersReducedMotion ? 0 : 220);
  }

  catalogGrid.addEventListener("click", (e) => {
    const detailsBtn = e.target.closest(".js-open-details");
    if (detailsBtn) {
      openModal(detailsBtn.dataset.id);
    }
  });

  modalCloseBtn.addEventListener("click", closeModal);
  modalBackdrop.addEventListener("click", (e) => {
    if (e.target === modalBackdrop) closeModal();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !modalBackdrop.hidden) closeModal();
  });

  /* =========================================================================
     6. «Рулетка для Санти» Precision Reel
     ========================================================================= */
  const TILE_WIDTH = 176;
  const TILE_GAP = 14;
  const TILE_STEP = TILE_WIDTH + TILE_GAP;

  let currentReelItems = [];

  function buildRouletteTrack() {
    const pool = DATA.products.filter((p) => matchesBudget(p, state.rouletteBudget));
    // Repeat pool enough times for smooth multi-loop spin
    const repeats = pool.length <= 4 ? 10 : 5;
    currentReelItems = [];
    for (let r = 0; r < repeats; r++) {
      currentReelItems.push(...pool);
    }

    rouletteTrack.innerHTML = currentReelItems
      .map(
        (p, idx) => `
      <div class="reel-tile" data-reel-idx="${idx}" data-id="${p.id}">
        <div class="reel-thumb">
          <img src="${p.image}" alt="${p.name}" />
        </div>
        <div class="reel-meta mono">
          <span class="reel-id">№${p.id}</span>
          <span class="reel-price">${p.priceDisplay}</span>
        </div>
        <p class="reel-title">${p.name}</p>
      </div>
    `
      )
      .join("");

    rouletteTrack.style.transform = "translate3d(0, 0, 0)";
    rouletteStage.classList.remove("has-winner");
    winnerLinks.hidden = true;
  }

  document.querySelectorAll("[data-r-budget]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (state.spinning) return;
      state.rouletteBudget = btn.dataset.rBudget;
      document.querySelectorAll("[data-r-budget]").forEach((b) => {
        const active = b === btn;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-pressed", String(active));
      });
      buildRouletteTrack();
      rouletteVerdict.innerHTML = `
        <span class="mono verdict-kicker">БЮДЖЕТ ОНОВЛЕНО</span>
        <p class="verdict-text">У барабані зараз ${DATA.products.filter((p) => matchesBudget(p, state.rouletteBudget)).length} відповідних лотів. Крутимо!</p>
      `;
    });
  });

  function spinRoulette() {
    if (state.spinning) return;
    const pool = DATA.products.filter((p) => matchesBudget(p, state.rouletteBudget));
    if (pool.length === 0) return;

    state.spinning = true;
    spinBtn.disabled = true;
    winnerLinks.hidden = true;
    rouletteStage.classList.remove("has-winner");
    rouletteTrack.querySelectorAll(".reel-tile.is-winner").forEach((el) => el.classList.remove("is-winner"));

    // Pick random winning item in the second half of the track so we have generous travel
    const minIdx = Math.floor(currentReelItems.length * 0.55);
    const maxIdx = currentReelItems.length - 3;
    const targetIdx = minIdx + Math.floor(Math.random() * Math.max(1, maxIdx - minIdx + 1));
    const winner = currentReelItems[targetIdx];

    const viewportWidth = rouletteViewport.clientWidth || 340;
    const tileCenter = 14 + targetIdx * TILE_STEP + TILE_WIDTH / 2;
    const finalX = -(tileCenter - viewportWidth / 2);

    const startX = 0;
    const duration = prefersReducedMotion ? 10 : 2400;
    const startTime = performance.now();
    let lastTickStep = 0;

    rouletteVerdict.innerHTML = `
      <span class="mono verdict-kicker">БАРАБАН КРУТИТЬСЯ...</span>
      <p class="verdict-text">Шукаємо ідеальний подарунок для Валюсика...</p>
    `;

    function easeOutQuint(t) {
      return 1 - Math.pow(1 - t, 5);
    }

    function frame(now) {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / duration);
      const eased = easeOutQuint(t);
      const x = startX + (finalX - startX) * eased;
      rouletteTrack.style.transform = `translate3d(${x}px, 0, 0)`;

      if (t < 1) {
        requestAnimationFrame(frame);
      } else {
        state.spinning = false;
        state.rouletteWinner = winner;
        spinBtn.disabled = false;
        rouletteStage.classList.add("has-winner");
        const winTile = rouletteTrack.querySelector(`[data-reel-idx="${targetIdx}"]`);
        winTile?.classList.add("is-winner");

        rouletteVerdict.innerHTML = `
          <span class="mono verdict-kicker">ВИБІР РУЛЕТКИ · №${winner.id} · ${winner.priceDisplay}</span>
          <p class="verdict-text"><strong>${winner.name}</strong> — ${winner.santaVerdict}</p>
        `;
        rouletteAmazonBtn.href = winner.url;
        winnerLinks.hidden = false;
      }
    }

    requestAnimationFrame(frame);
  }

  spinBtn.addEventListener("click", spinRoulette);
  rouletteDetailsBtn.addEventListener("click", () => {
    if (state.rouletteWinner) openModal(state.rouletteWinner.id);
  });

  /* =========================================================================
     7. Copy WhatsApp Share Link
     ========================================================================= */
  copyLinkBtn.addEventListener("click", async () => {
    const shareUrl = window.location.href.startsWith("http") && !window.location.hostname.includes("127.0.0.1")
      ? window.location.href
      : DATA.liveUrl;

    try {
      await navigator.clipboard.writeText(shareUrl);
      const original = copyLinkBtn.textContent;
      copyLinkBtn.textContent = "✓ Скопійовано для WhatsApp";
      setTimeout(() => {
        copyLinkBtn.textContent = original;
      }, 2200);
    } catch {
      copyLinkBtn.textContent = shareUrl;
    }
  });

  // Initial Render
  renderCatalog();
  buildRouletteTrack();
})();
