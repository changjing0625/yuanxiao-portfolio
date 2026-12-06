(() => {
  const stage = document.getElementById("stage");
  const hud = document.getElementById("hud");
  const hint = document.getElementById("hint");
  const beats = [...document.querySelectorAll(".beat")];
  let i = 0;
  let autoTimer = null;
  let videoTimer = null;
  let videoHandler = null;
  let paused = false;

  function fit() {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const s = Math.max(vw / 1920, vh / 1080);
    stage.style.transform = `scale(${s})`;
  }

  function setHud(beat) {
    const n = beat.dataset.hud || String(i + 1);
    hud.textContent = n;
    const light = beat.dataset.hudStyle === "light" || beat.classList.contains("costume");
    hud.classList.toggle("light", light);
    if (hint) {
      hint.classList.toggle("light", light);
      hint.hidden = true;
    }
  }

  function clearAuto() {
    if (autoTimer) { clearTimeout(autoTimer); autoTimer = null; }
    if (videoTimer) { clearTimeout(videoTimer); videoTimer = null; }
    if (videoHandler) {
      const v = document.getElementById("shadeVideo");
      if (v) v.removeEventListener("ended", videoHandler);
      videoHandler = null;
    }
  }

  function stopVideos() {
    document.querySelectorAll("video").forEach((v) => {
      v.pause();
      try { v.currentTime = 0; } catch (_) {}
    });
  }

  function playBeatVideo(beat) {
    const id = beat.dataset.video;
    if (!id) return null;
    const v = document.getElementById(id);
    if (!v) return null;
    v.muted = true;
    v.loop = false;
    v.setAttribute("playsinline", "");
    v.setAttribute("webkit-playsinline", "");
    try { v.currentTime = 0; } catch (_) {}
    const p = v.play();
    if (p && p.catch) p.catch(() => {});
    return v;
  }

  function preloadNearby(idx) {
    for (let k = idx; k < Math.min(beats.length, idx + 4); k++) {
      const el = beats[k];
      el.querySelectorAll("video").forEach((node) => {
        node.preload = "auto";
      });
      const style = el.querySelector(".full-photo")?.getAttribute("style") || "";
      const m = style.match(/url\(['"]?([^'")]+)['"]?\)/);
      if (m) { const img = new Image(); img.src = m[1]; }
    }
  }

  function holdMs(beat) {
    const n = Number(beat.dataset.hold);
    return Number.isFinite(n) && n > 0 ? n : 4000;
  }

  function scheduleAdvance(beat) {
    clearAuto();
    if (paused) return;
    let fired = false;
    const go = () => {
      if (fired || paused) return;
      fired = true;
      clearAuto();
      advance();
    };
    if (beat.dataset.video) {
      const v = playBeatVideo(beat);
      videoHandler = go;
      if (v) v.addEventListener("ended", videoHandler);
      // Fallback if play is blocked, or if ended never fires: ~12s (data-hold)
      videoTimer = setTimeout(go, holdMs(beat));
      return;
    }
    autoTimer = setTimeout(go, holdMs(beat));
  }

  function show(idx) {
    if (idx < 0 || idx >= beats.length) return;
    clearAuto();
    stopVideos();
    const prev = beats[i];
    const next = beats[idx];
    if (prev && prev !== next) {
      prev.classList.remove("active");
      prev.classList.add("leaving");
      setTimeout(() => prev.classList.remove("leaving"), 480);
    }
    next.classList.add("active");
    i = idx;
    setHud(next);
    preloadNearby(idx);
    if (location.hash !== `#${next.dataset.id}`) {
      history.replaceState(null, "", `#${next.dataset.id}`);
    }
    scheduleAdvance(next);
  }

  function advance() {
    show((i + 1) % beats.length);
  }

  function togglePause() {
    paused = !paused;
    if (paused) {
      clearAuto();
      document.querySelectorAll("video").forEach((v) => { try { v.pause(); } catch (_) {} });
    } else {
      scheduleAdvance(beats[i]);
    }
  }

  function toggleFullscreen() {
    const root = document.documentElement;
    if (!document.fullscreenElement) root.requestFullscreen?.().catch(() => {});
    else document.exitFullscreen?.();
  }

  window.addEventListener("resize", fit);
  window.addEventListener("orientationchange", () => setTimeout(fit, 120));
  window.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight" || e.key === "PageDown") {
      e.preventDefault();
      paused = false;
      show((i + 1) % beats.length);
    } else if (e.key === "ArrowLeft" || e.key === "PageUp") {
      e.preventDefault();
      paused = false;
      show(i === 0 ? beats.length - 1 : i - 1);
    } else if (e.key === " ") {
      e.preventDefault();
      togglePause();
    } else if (e.key === "f" || e.key === "F") {
      e.preventDefault();
      toggleFullscreen();
    } else if (e.key === "Home") {
      e.preventDefault();
      paused = false;
      show(0);
    } else if (e.key === "End") {
      e.preventDefault();
      paused = false;
      show(beats.length - 1);
    }
  });

  // Unadvertised click toggles pause/resume; no tap/swipe advance
  stage.addEventListener("click", (e) => {
    if (e.pointerType === "touch") return;
    togglePause();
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
    beats,
    show,
    advance,
    fit,
    count: () => beats.length,
    index: () => i,
    ids: () => beats.map((b) => b.dataset.id),
    holds: () => beats.map((b) => Number(b.dataset.hold)),
    paused: () => paused,
    setPaused: (v) => { paused = !!v; if (paused) clearAuto(); else scheduleAdvance(beats[i]); },
    clearAuto,
  };
})();
