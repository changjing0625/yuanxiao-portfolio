(() => {
  document.documentElement.classList.add("js");
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Reveal on scroll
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

  // Active nav
  const navLinks = [...document.querySelectorAll(".site-nav a")];
  const sections = navLinks
    .map((a) => document.querySelector(a.getAttribute("href")))
    .filter(Boolean);
  if ("IntersectionObserver" in window && sections.length) {
    const navIo = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        const id = "#" + e.target.id;
        navLinks.forEach((a) => {
          const on = a.getAttribute("href") === id;
          if (on) a.setAttribute("aria-current", "true");
          else a.removeAttribute("aria-current");
        });
      });
    }, { rootMargin: "-35% 0px -50% 0px", threshold: 0 });
    sections.forEach((s) => navIo.observe(s));
  }

  // Shade video: play when in view, pause when out; no loop gate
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

  // Before/After slider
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
      // Keep before image full-frame width matching after
      const w = frame.clientWidth;
      beforeImg.style.width = w + "px";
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
})();
