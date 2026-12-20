/*!
 * StylishPlayer — a lightweight, original video player with a JW-style API.
 * Usage:
 *   const p = stylishplayer("container-id").setup({
 *     file: "video.mp4", image: "poster.jpg", title: "My Video",
 *     autostart: false, mute: false, accent: "#7c5cff"
 *   });
 *   p.on("play", () => console.log("playing"));
 * HLS (.m3u8): include hls.js before this script and it is used automatically.
 */
(function (global) {
  "use strict";

  var CSS = `
.sp{--sp-accent:#7c5cff;--sp-bg:rgba(14,14,22,.72);position:relative;width:100%;aspect-ratio:16/9;background:#000;border-radius:16px;overflow:hidden;font-family:Inter,system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#fff;user-select:none;-webkit-user-select:none;box-shadow:0 20px 60px rgba(0,0,0,.45);outline:none}
.sp:fullscreen{border-radius:0;aspect-ratio:auto}
.sp video{width:100%;height:100%;display:block;object-fit:contain;background:#000}
.sp *{box-sizing:border-box}
.sp-title{position:absolute;top:0;left:0;right:0;padding:18px 22px 40px;font-weight:600;font-size:15px;letter-spacing:.2px;background:linear-gradient(#000a,transparent);transition:opacity .3s,transform .3s;pointer-events:none}
.sp-big{position:absolute;inset:0;margin:auto;width:84px;height:84px;border-radius:50%;border:0;cursor:pointer;color:#fff;background:var(--sp-accent);display:grid;place-items:center;box-shadow:0 0 0 0 color-mix(in srgb,var(--sp-accent) 60%,transparent);animation:sp-pulse 2.4s infinite;transition:transform .2s,opacity .25s}
.sp-big:hover{transform:scale(1.08)}
.sp-big svg{width:34px;height:34px;margin-left:4px}
.sp.playing .sp-big{opacity:0;pointer-events:none;animation:none}
@keyframes sp-pulse{70%{box-shadow:0 0 0 24px transparent}100%{box-shadow:0 0 0 0 transparent}}
.sp-spin{position:absolute;inset:0;margin:auto;width:52px;height:52px;border-radius:50%;border:3px solid #fff3;border-top-color:var(--sp-accent);animation:sp-rot .8s linear infinite;opacity:0;pointer-events:none;transition:opacity .2s}
.sp.loading .sp-spin{opacity:1}
@keyframes sp-rot{to{transform:rotate(360deg)}}
.sp-bar{position:absolute;left:12px;right:12px;bottom:12px;padding:10px 14px 8px;border-radius:14px;background:var(--sp-bg);backdrop-filter:blur(14px) saturate(1.4);-webkit-backdrop-filter:blur(14px) saturate(1.4);border:1px solid #ffffff14;transition:opacity .3s,transform .3s}
.sp.idle.playing .sp-bar,.sp.idle.playing .sp-title{opacity:0;transform:translateY(8px);pointer-events:none}
.sp.idle.playing{cursor:none}
.sp-prog{position:relative;height:16px;cursor:pointer;display:flex;align-items:center}
.sp-track{position:relative;width:100%;height:4px;border-radius:4px;background:#ffffff26;transition:height .15s}
.sp-prog:hover .sp-track{height:7px}
.sp-buf,.sp-fill{position:absolute;left:0;top:0;bottom:0;border-radius:4px}
.sp-buf{background:#ffffff40}
.sp-fill{background:linear-gradient(90deg,var(--sp-accent),color-mix(in srgb,var(--sp-accent) 55%,#fff))}
.sp-knob{position:absolute;top:50%;width:14px;height:14px;margin:-7px 0 0 -7px;border-radius:50%;background:#fff;box-shadow:0 2px 8px #0008;transform:scale(0);transition:transform .15s}
.sp-prog:hover .sp-knob,.sp.scrub .sp-knob{transform:scale(1)}
.sp-tip{position:absolute;bottom:22px;padding:3px 8px;border-radius:6px;background:#000c;font-size:12px;transform:translateX(-50%);opacity:0;pointer-events:none;white-space:nowrap}
.sp-prog:hover .sp-tip{opacity:1}
.sp-row{display:flex;align-items:center;gap:4px;margin-top:2px}
.sp-btn{width:36px;height:36px;border:0;background:none;color:#fff;border-radius:10px;cursor:pointer;display:grid;place-items:center;transition:background .15s,transform .15s}
.sp-btn:hover{background:#ffffff1f}
.sp-btn:active{transform:scale(.92)}
.sp-btn svg{width:20px;height:20px;fill:currentColor}
.sp-time{font-size:12.5px;font-variant-numeric:tabular-nums;opacity:.85;margin:0 8px;white-space:nowrap}
.sp-sp{flex:1}
.sp-vol{display:flex;align-items:center}
.sp-vslider{width:0;opacity:0;transition:width .2s,opacity .2s,margin .2s;accent-color:var(--sp-accent);height:4px;cursor:pointer}
.sp-vol:hover .sp-vslider,.sp-vslider:focus{width:74px;opacity:1;margin:0 8px 0 2px}
.sp-menu{position:relative}
.sp-pop{position:absolute;right:0;bottom:44px;min-width:110px;padding:6px;border-radius:12px;background:#12121cf2;border:1px solid #ffffff18;display:none;box-shadow:0 12px 32px #0009}
.sp-menu.open .sp-pop{display:block}
.sp-pop button{display:flex;justify-content:space-between;width:100%;padding:7px 12px;border:0;border-radius:8px;background:none;color:#fff;font:inherit;font-size:13px;cursor:pointer}
.sp-pop button:hover{background:#ffffff1a}
.sp-pop button.on{color:var(--sp-accent);font-weight:600}
.sp-toast{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%) scale(.9);padding:10px 18px;border-radius:999px;background:#000b;font-size:14px;font-weight:600;opacity:0;pointer-events:none;transition:opacity .25s,transform .25s}
.sp-toast.show{opacity:1;transform:translate(-50%,-50%) scale(1)}
@media(max-width:560px){.sp-vol,.sp-pip{display:none}.sp-bar{left:6px;right:6px;bottom:6px}}
`;

  var I = {
    play: '<svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>',
    pause: '<svg viewBox="0 0 24 24"><path d="M6 5h4v14H6zm8 0h4v14h-4z"/></svg>',
    vol: '<svg viewBox="0 0 24 24"><path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3A4.5 4.5 0 0 0 14 8v8a4.5 4.5 0 0 0 2.5-4zM14 3.2v2.1a7 7 0 0 1 0 13.4v2.1a9 9 0 0 0 0-17.6z"/></svg>',
    mute: '<svg viewBox="0 0 24 24"><path d="M16.5 12A4.5 4.5 0 0 0 14 8v2.2l2.5 2.5V12zM19 12a7 7 0 0 1-.9 3.4l1.5 1.5A9 9 0 0 0 21 12a9 9 0 0 0-7-8.8v2.1A7 7 0 0 1 19 12zM4.3 3 3 4.3 7.7 9H3v6h4l5 5v-6.7l4.3 4.3a7 7 0 0 1-2.3 1.2v2.1a9 9 0 0 0 3.7-1.9l2 2 1.3-1.3L4.3 3zM12 4 9.9 6.1 12 8.2V4z"/></svg>',
    full: '<svg viewBox="0 0 24 24"><path d="M7 14H5v5h5v-2H7v-3zm-2-4h2V7h3V5H5v5zm12 7h-3v2h5v-5h-2v3zM14 5v2h3v3h2V5h-5z"/></svg>',
    pip: '<svg viewBox="0 0 24 24"><path d="M19 7h-8v6h8V7zm2-4H3a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h18a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2zm0 16H3V5h18v14z"/></svg>',
    gear: '<svg viewBox="0 0 24 24"><path d="M19.4 13a7.5 7.5 0 0 0 0-2l2.1-1.6-2-3.5-2.5 1a7 7 0 0 0-1.7-1L15 3.3h-4l-.4 2.6a7 7 0 0 0-1.7 1l-2.5-1-2 3.5L6.6 11a7.500 7.500 0 0 0 0 2l-2.100 1.600 2 3.500 2.500-1a7 7 0 0 0 1.700 1l.4 2.600h4l.4-2.600a7 7 0 0 0 1.700-1l2.500 1 2-3.500L19.400 13zM13 15.500a3.500 3.500 0 1 1 0-7 3.500 3.500 0 0 1 0 7z"/></svg>',
    back: '<svg viewBox="0 0 24 24"><path d="M11 18V6l-8.500 6L11 18zm.5-6 8.500 6V6l-8.500 6z"/></svg>',
    fwd: '<svg viewBox="0 0 24 24"><path d="M4 18l8.500-6L4 6v12zm9-12v12l8.500-6L13 6z"/></svg>'
  };

  function injectCSS() {
    if (document.getElementById("sp-css")) return;
    var s = document.createElement("style");
    s.id = "sp-css";
    s.textContent = CSS;
    document.head.appendChild(s);
  }

  function fmt(t) {
    if (!isFinite(t)) return "0:00";
    t = Math.max(0, Math.floor(t));
    var h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), s = t % 60;
    var ss = (s < 10 ? "0" : "") + s;
    return h ? h + ":" + (m < 10 ? "0" : "") + m + ":" + ss : m + ":" + ss;
  }

  function el(tag, cls, html) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  }

  function Player(target) {
    this.root = typeof target === "string" ? document.getElementById(target) : target;
    if (!this.root) throw new Error("StylishPlayer: container not found");
    this._ev = {};
    this._idleT = null;
  }

  var P = Player.prototype;

  P.setup = function (cfg) {
    injectCSS();
    var self = this, c = (this.config = Object.assign({ speeds: [0.5, 0.75, 1, 1.25, 1.5, 2] }, cfg));
    var box = (this.box = el("div", "sp"));
    box.tabIndex = 0;
    if (c.accent) box.style.setProperty("--sp-accent", c.accent);

    var v = (this.video = el("video"));
    v.playsInline = true;
    v.preload = c.preload || "metadata";
    if (c.image) v.poster = c.image;
    v.muted = !!c.mute;
    v.loop = !!c.repeat;
    if (c.crossorigin) v.crossOrigin = c.crossorigin;

    var title = el("div", "sp-title", c.title || "");
    var big = el("button", "sp-big", I.play);
    big.setAttribute("aria-label", "Play");
    var spin = el("div", "sp-spin");
    var toast = (this.toast = el("div", "sp-toast"));

    var bar = el("div", "sp-bar");
    var prog = el("div", "sp-prog");
    var track = el("div", "sp-track");
    var buf = el("div", "sp-buf"), fill = el("div", "sp-fill"), knob = el("div", "sp-knob");
    var tip = el("div", "sp-tip", "0:00");
    track.append(buf, fill, knob);
    prog.append(track, tip);

    var row = el("div", "sp-row");
    var bPlay = el("button", "sp-btn", I.play);
    var bBack = el("button", "sp-btn", I.back);
    var bFwd = el("button", "sp-btn", I.fwd);
    bBack.title = "Back 10s (←)"; bFwd.title = "Forward 10s (→)";
    var bMute = el("button", "sp-btn", I.vol);
    var vslider = el("input", "sp-vslider");
    vslider.type = "range"; vslider.min = 0; vslider.max = 1; vslider.step = 0.01;
    vslider.value = c.mute ? 0 : (c.volume != null ? c.volume / 100 : 1);
    var vol = el("div", "sp-vol"); vol.append(bMute, vslider);
    var time = el("div", "sp-time", "0:00 / 0:00");
    var spacer = el("div", "sp-sp");

    var menu = el("div", "sp-menu");
    var bGear = el("button", "sp-btn", I.gear);
    bGear.title = "Playback speed";
    var pop = el("div", "sp-pop");
    c.speeds.forEach(function (s) {
      var b = el("button", s === 1 ? "on" : "", "<span>" + (s === 1 ? "Normal" : s + "×") + "</span>");
      b.onclick = function (e) {
        e.stopPropagation();
        self.setPlaybackRate(s);
        pop.querySelectorAll("button").forEach(function (x) { x.classList.remove("on"); });
        b.classList.add("on");
        menu.classList.remove("open");
      };
      pop.appendChild(b);
    });
    menu.append(bGear, pop);

    var bPip = el("button", "sp-btn sp-pip", I.pip);
    bPip.title = "Picture in picture";
    var bFull = el("button", "sp-btn", I.full);
    bFull.title = "Fullscreen (F)";

    row.append(bPlay, bBack, bFwd, vol, time, spacer, menu, bPip, bFull);
    bar.append(prog, row);
    box.append(v, title, spin, big, toast, bar);
    this.root.innerHTML = "";
    this.root.appendChild(box);

    // --- source loading ---
    this._load(c);

    // --- helpers ---
    function say(t) {
      toast.textContent = t;
      toast.classList.add("show");
      clearTimeout(say._t);
      say._t = setTimeout(function () { toast.classList.remove("show"); }, 700);
    }
    this._say = say;
    function pct(x) { return (x * 100).toFixed(3) + "%"; }
    function seekFromEvent(e) {
      var r = track.getBoundingClientRect();
      var x = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
      return x;
    }

    // --- video events ---
    v.addEventListener("play", function () { box.classList.add("playing"); bPlay.innerHTML = I.pause; self.trigger("play"); });
    v.addEventListener("pause", function () { box.classList.remove("playing"); bPlay.innerHTML = I.play; big.innerHTML = I.play; self.trigger("pause"); });
    v.addEventListener("ended", function () { self.trigger("complete"); });
    v.addEventListener("waiting", function () { box.classList.add("loading"); self.trigger("buffer"); });
    v.addEventListener("canplay", function () { box.classList.remove("loading"); });
    v.addEventListener("playing", function () { box.classList.remove("loading"); });
    v.addEventListener("error", function () { box.classList.remove("loading"); self.trigger("error", { message: "Media error" }); });
    v.addEventListener("loadedmetadata", function () {
      time.textContent = fmt(0) + " / " + fmt(v.duration);
      self.trigger("ready", { duration: v.duration });
    });
    v.addEventListener("timeupdate", function () {
      var d = v.duration || 0;
      var p = d ? v.currentTime / d : 0;
      fill.style.width = pct(p);
      knob.style.left = pct(p);
      time.textContent = fmt(v.currentTime) + " / " + fmt(d);
      self.trigger("time", { position: v.currentTime, duration: d });
    });
    v.addEventListener("progress", function () {
      if (v.buffered.length && v.duration) {
        buf.style.width = pct(v.buffered.end(v.buffered.length - 1) / v.duration);
      }
    });
    v.addEventListener("volumechange", function () {
      bMute.innerHTML = v.muted || v.volume === 0 ? I.mute : I.vol;
      self.trigger("volume", { volume: Math.round(v.volume * 100), mute: v.muted });
    });

    // --- controls ---
    function toggle() { v.paused ? self.play() : self.pause(); }
    big.onclick = bPlay.onclick = function (e) { e.stopPropagation(); toggle(); };
    v.addEventListener("click", toggle);
    v.addEventListener("dblclick", function () { self.setFullscreen(); });
    bBack.onclick = function () { self.seek(v.currentTime - 10); say("−10s"); };
    bFwd.onclick = function () { self.seek(v.currentTime + 10); say("+10s"); };
    bMute.onclick = function () { v.muted = !v.muted; if (!v.muted && v.volume === 0) v.volume = 0.5; vslider.value = v.muted ? 0 : v.volume; };
    vslider.oninput = function () { v.volume = +vslider.value; v.muted = v.volume === 0; };
    bFull.onclick = function () { self.setFullscreen(); };
    bPip.onclick = function () {
      if (document.pictureInPictureElement) document.exitPictureInPicture();
      else if (v.requestPictureInPicture) v.requestPictureInPicture().catch(function () {});
    };
    bGear.onclick = function (e) { e.stopPropagation(); menu.classList.toggle("open"); };
    document.addEventListener("click", function (e) { if (!menu.contains(e.target)) menu.classList.remove("open"); });
    if (!document.pictureInPictureEnabled) bPip.style.display = "none";

    // --- scrubbing ---
    var scrubbing = false;
    prog.addEventListener("pointerdown", function (e) {
      scrubbing = true; box.classList.add("scrub");
      prog.setPointerCapture(e.pointerId);
      v.currentTime = seekFromEvent(e) * (v.duration || 0);
    });
    prog.addEventListener("pointermove", function (e) {
      var x = seekFromEvent(e), r = track.getBoundingClientRect(), pr = prog.getBoundingClientRect();
      tip.style.left = (x * r.width + (r.left - pr.left)) + "px";
      tip.textContent = fmt(x * (v.duration || 0));
      if (scrubbing) v.currentTime = x * (v.duration || 0);
    });
    prog.addEventListener("pointerup", function () { scrubbing = false; box.classList.remove("scrub"); });

    // --- keyboard ---
    box.addEventListener("keydown", function (e) {
      var k = e.key.toLowerCase(), used = true;
      if (k === " " || k === "k") toggle();
      else if (k === "arrowleft" || k === "j") { self.seek(v.currentTime - 10); say("−10s"); }
      else if (k === "arrowright" || k === "l") { self.seek(v.currentTime + 10); say("+10s"); }
      else if (k === "arrowup") { v.volume = Math.min(1, v.volume + 0.05); vslider.value = v.volume; say("Volume " + Math.round(v.volume * 100) + "%"); }
      else if (k === "arrowdown") { v.volume = Math.max(0, v.volume - 0.05); vslider.value = v.volume; say("Volume " + Math.round(v.volume * 100) + "%"); }
      else if (k === "m") { bMute.click(); say(v.muted ? "Muted" : "Unmuted"); }
      else if (k === "f") self.setFullscreen();
      else if (/^[0-9]$/.test(k)) self.seek((v.duration || 0) * (+k / 10));
      else used = false;
      if (used) e.preventDefault();
    });

    // --- idle hiding ---
    function wake() {
      box.classList.remove("idle");
      clearTimeout(self._idleT);
      self._idleT = setTimeout(function () { box.classList.add("idle"); }, 2600);
    }
    box.addEventListener("mousemove", wake);
    box.addEventListener("touchstart", wake, { passive: true });
    box.addEventListener("mouseleave", function () { box.classList.add("idle"); });
    wake();

    if (c.autostart) { v.muted = v.muted || c.autostart === "viewable" || true; v.play().catch(function () {}); }
    return this;
  };

  P._load = function (c) {
    var v = this.video, self = this;
    var file = c.file || (c.sources && c.sources[0] && c.sources[0].file);
    if (!file) return;
    if (/\.m3u8(\?|$)/.test(file) && !v.canPlayType("application/vnd.apple.mpegurl") && global.Hls && global.Hls.isSupported()) {
      this.hls = new global.Hls();
      this.hls.loadSource(file);
      this.hls.attachMedia(v);
      this.hls.on(global.Hls.Events.ERROR, function (_, d) { if (d.fatal) self.trigger("error", d); });
    } else {
      v.src = file;
    }
    (c.tracks || []).forEach(function (t) {
      var tr = el("track");
      tr.kind = t.kind || "subtitles"; tr.src = t.file; tr.label = t.label || "Captions";
      tr.srclang = t.srclang || "en"; if (t.default) tr.default = true;
      v.appendChild(tr);
    });
  };

  // --- public API (JW-style) ---
  P.play = function () { var r = this.video.play(); if (r && r.catch) r.catch(function () {}); return this; };
  P.pause = function () { this.video.pause(); return this; };
  P.stop = function () { this.video.pause(); this.video.currentTime = 0; return this; };
  P.seek = function (t) { var d = this.video.duration || 0; this.video.currentTime = Math.min(d, Math.max(0, t)); return this; };
  P.getPosition = function () { return this.video.currentTime; };
  P.getDuration = function () { return this.video.duration || 0; };
  P.getVolume = function () { return Math.round(this.video.volume * 100); };
  P.setVolume = function (n) { this.video.volume = Math.min(100, Math.max(0, n)) / 100; return this; };
  P.getMute = function () { return this.video.muted; };
  P.setMute = function (m) { this.video.muted = m == null ? !this.video.muted : !!m; return this; };
  P.setPlaybackRate = function (r) { this.video.playbackRate = r; this._say && this._say(r + "×"); return this; };
  P.getState = function () { return this.video.ended ? "complete" : this.video.paused ? "paused" : "playing"; };
  P.load = function (cfg) { this.config = Object.assign(this.config, cfg); this.video.poster = cfg.image || ""; this._load(this.config); return this; };
  P.setFullscreen = function () {
    if (document.fullscreenElement) document.exitFullscreen();
    else if (this.box.requestFullscreen) this.box.requestFullscreen();
    return this;
  };
  P.on = function (name, fn) { (this._ev[name] = this._ev[name] || []).push(fn); return this; };
  P.off = function (name, fn) { this._ev[name] = (this._ev[name] || []).filter(function (f) { return f !== fn; }); return this; };
  P.trigger = function (name, data) { (this._ev[name] || []).forEach(function (f) { try { f(data); } catch (e) { console.error(e); } }); return this; };
  P.remove = function () {
    clearTimeout(this._idleT);
    if (this.hls) this.hls.destroy();
    this.video.pause(); this.video.removeAttribute("src"); this.video.load();
    this.root.innerHTML = "";
  };

  global.stylishplayer = function (target) { return new Player(target); };
})(window);
