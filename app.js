(() => {
  document.documentElement.classList.add("js");
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ---- Reveal ----
  const reveals = document.querySelectorAll(".reveal");
  if (reduce) {
    reveals.forEach((el) => el.classList.add("is-in"));
  } else if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add("is-in");
          io.unobserve(e.target);
        }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.12 });
    reveals.forEach((el) => io.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add("is-in"));
  }

  // ---- Active nav ----
  const navLinks = [...document.querySelectorAll(".site-nav a")];
  const sectionMap = navLinks
    .map((a) => {
      const href = a.getAttribute("href");
      const el = document.querySelector(href === "#top" ? "#home" : href);
      return el ? { a, el, href } : null;
    })
    .filter(Boolean);
  if ("IntersectionObserver" in window && sectionMap.length) {
    const navIo = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        const hit = sectionMap.find((s) => s.el === e.target);
        if (!hit) return;
        navLinks.forEach((a) => {
          if (a === hit.a) a.setAttribute("aria-current", "true");
          else a.removeAttribute("aria-current");
        });
      });
    }, { rootMargin: "-30% 0px -55% 0px", threshold: 0 });
    sectionMap.forEach((s) => navIo.observe(s.el));
  }

  // ---- Hero slideshow + slogan rotator ----
  const hero = document.querySelector("[data-hero]");
  if (hero) {
    const slides = [...hero.querySelectorAll("[data-slide]")];
    const slogans = [...hero.querySelectorAll("[data-slogan] .slogan")];
    const dotsWrap = hero.querySelector("[data-hero-dots]");
    const prevBtn = hero.querySelector("[data-hero-prev]");
    const nextBtn = hero.querySelector("[data-hero-next]");
    let index = 0;
    let timer = null;
    let paused = false;
    const INTERVAL = 5000;

    const dots = slides.map((_, i) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "hero-dot";
      b.setAttribute("role", "tab");
      b.setAttribute("aria-label", "第 " + (i + 1) + " 张");
      b.addEventListener("click", () => go(i, true));
      dotsWrap && dotsWrap.appendChild(b);
      return b;
    });

    const paint = () => {
      slides.forEach((s, i) => s.classList.toggle("is-active", i === index));
      dots.forEach((d, i) => d.setAttribute("aria-selected", i === index ? "true" : "false"));
      if (slogans.length) {
        const si = index % slogans.length;
        slogans.forEach((s, i) => s.classList.toggle("is-active", i === si));
      }
    };

    const stop = () => {
      if (timer) {
        clearInterval(timer);
        timer = null;
      }
    };

    const start = () => {
      stop();
      if (reduce || paused || slides.length < 2) return;
      timer = setInterval(() => go(index + 1, false), INTERVAL);
    };

    const go = (i, user) => {
      index = ((i % slides.length) + slides.length) % slides.length;
      paint();
      if (user) start();
    };

    paint();
    start();

    prevBtn && prevBtn.addEventListener("click", () => go(index - 1, true));
    nextBtn && nextBtn.addEventListener("click", () => go(index + 1, true));

    const pause = () => { paused = true; stop(); };
    const resume = () => { paused = false; start(); };
    hero.addEventListener("mouseenter", pause);
    hero.addEventListener("mouseleave", resume);
    hero.addEventListener("focusin", pause);
    hero.addEventListener("focusout", (e) => {
      if (!hero.contains(e.relatedTarget)) resume();
    });
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) stop();
      else if (!paused) start();
    });
  }

  // ---- Expertise highlight on scroll ----
  const expItems = [...document.querySelectorAll("[data-exp]")];
  if (expItems.length && "IntersectionObserver" in window) {
    const expIo = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          expItems.forEach((el) => el.classList.toggle("is-active", el === e.target));
        }
      });
    }, { rootMargin: "-40% 0px -40% 0px", threshold: 0.2 });
    expItems.forEach((el) => expIo.observe(el));
  }

  // ---- Horizontal strips ----
  document.querySelectorAll("[data-hstrip]").forEach((root) => {
    const track = root.querySelector("[data-hstrip-track]");
    const prev = root.querySelector("[data-hstrip-prev]");
    const next = root.querySelector("[data-hstrip-next]");
    if (!track) return;

    const step = (dir) => {
      const amount = Math.max(240, Math.floor(track.clientWidth * 0.75));
      track.scrollBy({ left: dir * amount, behavior: reduce ? "auto" : "smooth" });
    };
    prev && prev.addEventListener("click", () => step(-1));
    next && next.addEventListener("click", () => step(1));

    // Pointer drag
    let dragging = false;
    let startX = 0;
    let startScroll = 0;
    let moved = false;
    track.addEventListener("pointerdown", (e) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      dragging = true;
      moved = false;
      startX = e.clientX;
      startScroll = track.scrollLeft;
      track.classList.add("is-dragging");
      try { track.setPointerCapture(e.pointerId); } catch (_) {}
    });
    track.addEventListener("pointermove", (e) => {
      if (!dragging) return;
      const dx = e.clientX - startX;
      if (Math.abs(dx) > 4) moved = true;
      track.scrollLeft = startScroll - dx;
    });
    const endDrag = (e) => {
      if (!dragging) return;
      dragging = false;
      track.classList.remove("is-dragging");
      try { track.releasePointerCapture(e.pointerId); } catch (_) {}
    };
    track.addEventListener("pointerup", endDrag);
    track.addEventListener("pointercancel", endDrag);
    track.addEventListener("click", (e) => {
      if (moved) {
        e.preventDefault();
        e.stopPropagation();
        moved = false;
      }
    }, true);

    // Horizontal wheel when over strip
    track.addEventListener("wheel", (e) => {
      if (Math.abs(e.deltaY) > Math.abs(e.deltaX) && track.scrollWidth > track.clientWidth + 8) {
        track.scrollLeft += e.deltaY;
        e.preventDefault();
      }
    }, { passive: false });
  });

  // ---- Shade video ----
  const video = document.getElementById("shadeVideo");
  if (video) {
    video.loop = false;
    video.muted = true;
    const tryPlay = () => {
      const p = video.play();
      if (p && p.catch) p.catch(() => {});
    };
    if ("IntersectionObserver" in window) {
      const vio = new IntersectionObserver((entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting && e.intersectionRatio >= 0.45) tryPlay();
          else video.pause();
        });
      }, { threshold: [0, 0.45, 0.75] });
      vio.observe(video);
    }
  }

  // ---- Before/After ----
  document.querySelectorAll("[data-ba]").forEach((root) => {
    const frame = root.querySelector(".ba-frame");
    const range = root.querySelector(".ba-range");
    const clip = root.querySelector(".ba-before-clip");
    const beforeImg = root.querySelector(".ba-before");
    if (!frame || !range || !clip || !beforeImg) return;

    const setPos = (pct) => {
      const v = Math.max(0, Math.min(100, Number(pct)));
      frame.style.setProperty("--pos", v + "%");
      range.value = String(v);
      range.setAttribute("aria-valuenow", String(Math.round(v)));
      beforeImg.style.width = frame.clientWidth + "px";
    };

    setPos(range.value || 50);
    range.addEventListener("input", () => setPos(range.value));
    range.addEventListener("change", () => setPos(range.value));

    let dragging = false;
    const posFromEvent = (clientX) => {
      const r = frame.getBoundingClientRect();
      return ((clientX - r.left) / r.width) * 100;
    };
    const onDown = (e) => {
      if (e.target === range) return;
      dragging = true;
      frame.setPointerCapture?.(e.pointerId);
      setPos(posFromEvent(e.clientX));
    };
    const onMove = (e) => {
      if (!dragging) return;
      setPos(posFromEvent(e.clientX));
    };
    const onUp = (e) => {
      dragging = false;
      try { frame.releasePointerCapture?.(e.pointerId); } catch (_) {}
    };
    frame.addEventListener("pointerdown", onDown);
    frame.addEventListener("pointermove", onMove);
    frame.addEventListener("pointerup", onUp);
    frame.addEventListener("pointercancel", onUp);
    window.addEventListener("resize", () => setPos(range.value));
  });

  // ---- Lightbox ----
  const lbRoot = document.querySelector("[data-lightbox-root]");
  if (lbRoot) {
    const lbImg = lbRoot.querySelector("[data-lb-img]");
    const lbCap = lbRoot.querySelector("[data-lb-cap]");
    const items = [...document.querySelectorAll("[data-lightbox]")].filter((fig) => fig.querySelector("img"));
    let lbIndex = 0;

    const open = (i) => {
      lbIndex = i;
      const fig = items[lbIndex];
      const img = fig.querySelector("img");
      const cap = fig.querySelector("figcaption");
      lbImg.src = img.currentSrc || img.src;
      lbImg.alt = img.alt || "";
      lbCap.textContent = cap ? cap.textContent.trim() : "";
      lbRoot.hidden = false;
      document.body.style.overflow = "hidden";
      lbRoot.querySelector("[data-lb-close]")?.focus();
    };
    const close = () => {
      lbRoot.hidden = true;
      lbImg.removeAttribute("src");
      document.body.style.overflow = "";
    };
    const step = (d) => {
      if (!items.length) return;
      open((lbIndex + d + items.length) % items.length);
    };

    items.forEach((fig, i) => {
      fig.addEventListener("click", (e) => {
        if (e.target.closest("video")) return;
        open(i);
      });
      fig.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          open(i);
        }
      });
      if (!fig.hasAttribute("tabindex")) fig.tabIndex = 0;
    });

    lbRoot.querySelector("[data-lb-close]")?.addEventListener("click", close);
    lbRoot.querySelector("[data-lb-prev]")?.addEventListener("click", () => step(-1));
    lbRoot.querySelector("[data-lb-next]")?.addEventListener("click", () => step(1));
    lbRoot.addEventListener("click", (e) => {
      if (e.target === lbRoot) close();
    });
    document.addEventListener("keydown", (e) => {
      if (lbRoot.hidden) return;
      if (e.key === "Escape") close();
      if (e.key === "ArrowLeft") step(-1);
      if (e.key === "ArrowRight") step(1);
    });
  }
})();
