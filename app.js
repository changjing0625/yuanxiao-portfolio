(() => {
  const stage = document.getElementById("stage");
  const hud = document.getElementById("hud");
  const hint = document.getElementById("hint");
  const beats = [...document.querySelectorAll(".beat")];
  let i = 0;
  let transitioning = false;

  function fit() {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const s = Math.min(vw / 1920, vh / 1080);
    stage.style.transform = `scale(${s})`;
  }

  function setHud(beat) {
    const n = beat.dataset.hud || String(i + 1);
    hud.textContent = n;
    const light = beat.dataset.hudStyle === "light" || beat.classList.contains("costume");
    hud.classList.toggle("light", light);
    hint.classList.toggle("light", light);
  }

  function stopVideos() {
    document.querySelectorAll("video").forEach((v) => {
      v.pause();
      try { v.currentTime = 0; } catch (_) {}
    });
  }

  function playBeatVideo(beat) {
    const id = beat.dataset.video;
    if (!id) return;
    const v = document.getElementById(id);
    if (!v) return;
    v.muted = true;
    v.setAttribute("playsinline", "");
    const p = v.play();
    if (p && p.catch) p.catch(() => {});
  }

  function preloadNearby(idx) {
    for (let k = idx; k < Math.min(beats.length, idx + 4); k++) {
      const el = beats[k];
      el.querySelectorAll("video").forEach((node) => {
        node.preload = "auto";
        try { node.load(); } catch (_) {}
      });
      const style = el.querySelector(".full-photo")?.getAttribute("style") || "";
      const m = style.match(/url\(['"]?([^'")]+)['"]?\)/);
      if (m) { const img = new Image(); img.src = m[1]; }
    }
  }

  function show(idx) {
    if (idx < 0 || idx >= beats.length || transitioning) return;
    transitioning = true;
    const prev = beats[i];
    const next = beats[idx];
    stopVideos();
    if (prev && prev !== next) {
      prev.classList.remove("active");
      prev.classList.add("leaving");
      setTimeout(() => prev.classList.remove("leaving"), 480);
    }
    next.classList.add("active");
    i = idx;
    setHud(next);
    playBeatVideo(next);
    preloadNearby(idx);
    if (location.hash !== `#${next.dataset.id}`) {
      history.replaceState(null, "", `#${next.dataset.id}`);
    }
    if (idx > 0) hint.classList.add("hide");
    setTimeout(() => { transitioning = false; }, 260);
  }

  const next = () => show(i + 1);
  const prev = () => show(i - 1);

  function toggleFullscreen() {
    const root = document.documentElement;
    if (!document.fullscreenElement) root.requestFullscreen?.().catch(() => {});
    else document.exitFullscreen?.();
  }

  window.addEventListener("resize", fit);
  window.addEventListener("orientationchange", () => setTimeout(fit, 120));
  window.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight" || e.key === " " || e.key === "PageDown") { e.preventDefault(); next(); }
    else if (e.key === "ArrowLeft" || e.key === "PageUp") { e.preventDefault(); prev(); }
    else if (e.key === "f" || e.key === "F") { e.preventDefault(); toggleFullscreen(); }
    else if (e.key === "Home") { e.preventDefault(); show(0); }
    else if (e.key === "End") { e.preventDefault(); show(beats.length - 1); }
  });

  // Tap zones + swipe
  let touchX = 0, touchY = 0, touchT = 0;
  stage.addEventListener("touchstart", (e) => {
    const t = e.changedTouches[0];
    touchX = t.clientX; touchY = t.clientY; touchT = Date.now();
  }, { passive: true });
  stage.addEventListener("touchend", (e) => {
    const t = e.changedTouches[0];
    const dx = t.clientX - touchX;
    const dy = t.clientY - touchY;
    const dt = Date.now() - touchT;
    if (dt < 700 && Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.2) {
      if (dx < 0) next(); else prev();
      return;
    }
    // tap advance if short movement
    if (dt < 450 && Math.abs(dx) < 18 && Math.abs(dy) < 18) {
      const rect = stage.getBoundingClientRect();
      const x = (t.clientX - rect.left) / rect.width;
      if (x < 0.28) prev(); else next();
    }
  }, { passive: true });

  stage.addEventListener("click", (e) => {
    if (e.pointerType === "touch") return;
    if (e.target.closest("video")) return;
    const rect = stage.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    if (x < 0.28) prev(); else next();
  });

  const hash = location.hash.replace(/^#/, "");
  let start = 0;
  if (hash) {
    const found = beats.findIndex((b) => b.dataset.id === hash);
    if (found >= 0) start = found;
  }
  fit();
  show(start);
  preloadNearby(0);
  window.__deck = {
    beats, show, count: () => beats.length, index: () => i,
    ids: () => beats.map((b) => b.dataset.id),
  };
})();
