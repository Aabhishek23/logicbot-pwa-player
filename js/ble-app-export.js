(function (root) {
    "use strict";

    /**
     * Generates a standalone, installable Mobile PWA bundle for a Bluetooth App Builder project
     * and packages it into a downloadable .zip using zip.js (js/zip.min.js).
     */

    function escapeHtml(text) {
        return String(text || "").replace(/[&<>"']/g, (ch) => ({
            "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;"
        }[ch]));
    }

    function slugify(name) {
        return String(name || "logicbot-app")
            .trim()
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-+|-+$/g, "") || "logicbot-app";
    }

    function buildIconSvg(project) {
        const accent = (project.theme && project.theme.accent) || "#3b82f6";
        const bg = (project.theme && project.theme.background) || "#0f172a";
        return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <rect width="512" height="512" rx="112" fill="${escapeHtml(bg)}"/>
  <rect x="24" y="24" width="464" height="464" rx="96" fill="none" stroke="${escapeHtml(accent)}" stroke-width="18"/>
  <path d="M244 108v122l-62-56-28 30 82 74-82 74 28 30 62-56v122l116-102-74-68 74-68L244 108zm40 76l42 38-42 38v-76zm0 148l42 38-42 38v-76z" fill="${escapeHtml(accent)}"/>
</svg>
`;
    }

    function buildManifestJson(project) {
        const appName = project.name || project.appName || "LogicBot Controller";
        const shortName = appName.slice(0, 12);
        const bg = (project.theme && project.theme.background) || "#0f172a";
        const accent = (project.theme && project.theme.accent) || "#3b82f6";

        return JSON.stringify({
            name: appName,
            short_name: shortName,
            description: `${appName} — Custom BLE & Wi-Fi controller built with microBlock-IDE.`,
            start_url: "./index.html",
            scope: "./",
            display: "standalone",
            orientation: "portrait",
            background_color: bg,
            theme_color: accent,
            icons: [
                {
                    src: "./icon-192.png",
                    sizes: "192x192",
                    type: "image/png",
                    purpose: "any maskable"
                },
                {
                    src: "./icon-512.png",
                    sizes: "512x512",
                    type: "image/png",
                    purpose: "any maskable"
                },
                {
                    src: "./icon.svg",
                    sizes: "any",
                    type: "image/svg+xml",
                    purpose: "any"
                }
            ]
        }, null, 2);
    }

    function buildServiceWorkerJs(project) {
        const slug = slugify(project.name || project.appName);
        const ts = Date.now();
        return `const CACHE_NAME = "microblock-pwa-${slug}-${ts}";
const ASSETS = [
  "./",
  "./index.html",
  "./app.js",
  "./manifest.json",
  "./icon-192.png",
  "./icon-512.png",
  "./icon.svg"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  event.respondWith(
    caches.match(event.request).then((cached) => cached || fetch(event.request))
  );
});
`;
    }

    function buildIndexHtml(project, options) {
        const opts = options || {};
        const includeManifest = opts.includeManifest !== false;
        const enablePlayerDownload = opts.enablePlayerDownload === true;
        const enablePlayerInstall = opts.enablePlayerInstall === true;
        const appName = project.name || project.appName || "LogicBot Controller";
        const accent = (project.theme && project.theme.accent) || "#3b82f6";
        const bg = (project.theme && project.theme.background) || "#0f172a";
        const manifestTag = includeManifest ? '\n  <link rel="manifest" href="./manifest.json">' : "";
        const iconTag = includeManifest
            ? '\n  <link rel="icon" href="./icon-192.png" type="image/png">\n  <link rel="apple-touch-icon" href="./icon-192.png">'
            : '\n  <link rel="icon" href="favicon.ico" sizes="64x64">';
        const installBtnStyle = enablePlayerInstall ? "" : ' style="display:none;"';
        const downloadBtnHtml = enablePlayerDownload
            ? '\n        <button type="button" id="download-pwa-btn" class="pill-btn" title="Download standalone PWA (.zip)">PWA .zip</button>'
            : "";

        return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
  <meta name="theme-color" content="${escapeHtml(accent)}">
  <meta name="apple-mobile-web-app-capable" content="yes">
  <title>${escapeHtml(appName)}</title>${manifestTag}${iconTag}
  <style>
    :root { --accent: ${escapeHtml(accent)}; --bg: ${escapeHtml(bg)}; }
    * { box-sizing: border-box; margin: 0; padding: 0; -webkit-tap-highlight-color: transparent; }
    html, body { height: 100%; background: #020617; color: #f8fafc; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; overflow: hidden; }
    .app-shell { display: flex; flex-direction: column; height: 100%; max-width: 520px; margin: 0 auto; background: var(--bg); }
    .topbar { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 12px 14px; background: rgba(15,23,42,0.92); border-bottom: 1px solid rgba(148,163,184,0.12); flex-shrink: 0; }
    .topbar-left { display: flex; align-items: center; gap: 9px; min-width: 0; }
    .app-badge { width: 28px; height: 28px; border-radius: 8px; background: rgba(56,189,248,0.16); border: 1px solid rgba(56,189,248,0.35); color: #38bdf8; display: inline-flex; align-items: center; justify-content: center; font-size: 14px; flex-shrink: 0; }
    .app-title { font-size: 16px; font-weight: 800; color: #38bdf8; letter-spacing: 0.01em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .topbar-actions { display: flex; align-items: center; gap: 6px; flex-shrink: 0; }
    .pill-btn { border: 1px solid rgba(148,163,184,0.32); background: rgba(30,41,59,0.9); color: #e2e8f0; border-radius: 999px; padding: 6px 12px; font-size: 12px; font-weight: 700; cursor: pointer; display: inline-flex; align-items: center; gap: 5px; transition: filter 0.15s, transform 0.1s; }
    .pill-btn:hover { filter: brightness(1.12); }
    .pill-btn:active { transform: scale(0.97); }
    .pill-btn.primary { background: var(--accent); border-color: var(--accent); color: #fff; }
    .status-bar { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin: 10px 12px 6px; padding: 10px 14px; background: rgba(30,41,59,0.78); border: 1px solid rgba(148,163,184,0.18); border-radius: 14px; flex-shrink: 0; }
    .status-info { display: flex; align-items: center; gap: 9px; min-width: 0; }
    .status-dot { width: 11px; height: 11px; border-radius: 50%; background: #f43f5e; box-shadow: 0 0 0 4px rgba(244,63,94,0.18); flex-shrink: 0; transition: background 0.2s, box-shadow 0.2s; }
    .status-dot.connected { background: #10b981; box-shadow: 0 0 0 4px rgba(16,185,129,0.22), 0 0 10px #10b981; }
    .status-text { font-size: 13px; font-weight: 700; color: #f1f5f9; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .connect-cta { border: none; border-radius: 999px; padding: 8px 16px; font-size: 12.5px; font-weight: 800; cursor: pointer; background: linear-gradient(135deg, #22d3ee, #0ea5e9); color: #04131c; box-shadow: 0 4px 14px rgba(14,165,233,0.35); flex-shrink: 0; transition: filter 0.15s, transform 0.1s; }
    .connect-cta:hover { filter: brightness(1.08); }
    .connect-cta:active { transform: scale(0.97); }
    .connect-cta.connected { background: rgba(16,185,129,0.2); border: 1px solid rgba(16,185,129,0.55); color: #6ee7b7; box-shadow: none; }
    .screen-tabs { display: flex; gap: 6px; padding: 6px 12px; background: rgba(15,23,42,0.85); border-bottom: 1px solid rgba(255,255,255,0.06); overflow-x: auto; flex-shrink: 0; }
    .screen-tab { border: 1px solid #334155; background: #1e293b; color: #cbd5e1; border-radius: 999px; padding: 4px 10px; font-size: 11px; font-weight: 600; cursor: pointer; white-space: nowrap; }
    .screen-tab.active { background: var(--accent); border-color: var(--accent); color: #fff; }
    .stage { flex: 1; position: relative; overflow-y: auto; overflow-x: hidden; display: flex; align-items: flex-start; justify-content: center; scrollbar-width: thin; scrollbar-color: rgba(148,163,184,0.3) transparent; }
    .stage::-webkit-scrollbar { width: 6px; }
    .stage::-webkit-scrollbar-thumb { background: rgba(148,163,184,0.3); border-radius: 999px; }
    .canvas-wrap { position: relative; flex-shrink: 0; }
    .canvas { position: relative; transform-origin: top left; touch-action: manipulation; }
    .widget { position: absolute; }
    .widget.widget-alert { border-radius: 12px; box-shadow: 0 0 0 2px #ef4444, 0 0 18px rgba(239,68,68,0.65); }
    .widget.widget-active { border-radius: 12px; box-shadow: 0 0 0 2px #38bdf8, 0 0 16px rgba(56,189,248,0.55); }
    .alert-banner { position: fixed; top: 14px; left: 50%; transform: translateX(-50%); z-index: 60; max-width: 90%; background: rgba(220,38,38,0.95); color: #fff; border: 1px solid rgba(254,202,202,0.5); border-radius: 10px; padding: 9px 14px; font-size: 13px; font-weight: 700; box-shadow: 0 10px 25px rgba(0,0,0,0.45); display: none; }
    .w-btn { width: 100%; height: 100%; border: none; border-radius: 10px; color: #fff; font-weight: 700; display: flex; align-items: center; justify-content: center; gap: 7px; cursor: pointer; box-shadow: 0 4px 12px rgba(0,0,0,0.3); user-select: none; touch-action: manipulation; }
    .w-btn:active, .w-btn.pressed { transform: scale(0.96); filter: brightness(1.12); }
    .w-card { width: 100%; height: 100%; background: rgba(30,41,59,0.92); border: 1px solid rgba(148,163,184,0.22); border-radius: 10px; padding: 8px 12px; display: flex; }
    .w-switch { align-items: center; justify-content: space-between; gap: 10px; }
    .w-switch-pill { width: 48px; height: 26px; border-radius: 999px; border: none; position: relative; cursor: pointer; flex-shrink: 0; transition: background 0.18s; }
    .w-switch-knob { position: absolute; top: 3px; left: 3px; width: 20px; height: 20px; border-radius: 50%; background: #fff; transition: transform 0.18s; }
    .w-switch-pill.on .w-switch-knob { transform: translateX(22px); }
    .w-slider { flex-direction: column; justify-content: center; gap: 6px; }
    .w-slider-top { display: flex; justify-content: space-between; font-weight: 600; }
    .w-slider-val { font-family: ui-monospace, monospace; color: #93c5fd; }
    .w-slider input { width: 100%; }
    .w-dpad { width: 100%; height: 100%; display: grid; grid-template-columns: repeat(3,1fr); grid-template-rows: repeat(3,1fr); gap: 6px; background: rgba(15,23,42,0.65); padding: 6px; border-radius: 14px; border: 1px solid rgba(148,163,184,0.2); }
    .dpad-btn { border: none; border-radius: 8px; background: #1e293b; color: #f8fafc; font-weight: 700; cursor: pointer; display: flex; align-items: center; justify-content: center; user-select: none; touch-action: manipulation; }
    .dpad-btn:active, .dpad-btn.pressed { background: var(--accent); transform: scale(0.95); }
    .dpad-up { grid-column: 2; grid-row: 1; } .dpad-left { grid-column: 1; grid-row: 2; } .dpad-stop { grid-column: 2; grid-row: 2; background: #b91c1c; } .dpad-right { grid-column: 3; grid-row: 2; } .dpad-down { grid-column: 2; grid-row: 3; }
    .w-display { flex-direction: column; justify-content: space-between; }
    .w-display-lbl { color: #94a3b8; font-weight: 600; text-transform: uppercase; letter-spacing: 0.04em; }
    .w-display-read { display: flex; align-items: baseline; gap: 5px; }
    .w-display-val { font-weight: 800; font-family: ui-monospace, monospace; }
    .w-display-unit { color: #94a3b8; }
    .w-led { align-items: center; gap: 10px; }
    .w-led-bulb { width: 22px; height: 22px; border-radius: 50%; background: #334155; border: 2px solid rgba(255,255,255,0.2); flex-shrink: 0; }
    .w-label { width: 100%; height: 100%; display: flex; align-items: center; padding: 4px 8px; font-weight: 700; }
    .log-drawer { background: #070b14; border-top: 1px solid rgba(148,163,184,0.16); flex-shrink: 0; }
    .log-header { display: flex; align-items: center; justify-content: space-between; background: #0f172a; padding: 6px 12px; }
    .log-toggle { border: none; background: transparent; color: #94a3b8; font-size: 11px; font-weight: 700; letter-spacing: 0.05em; text-transform: uppercase; display: inline-flex; align-items: center; gap: 6px; cursor: pointer; }
    .log-clear { border: none; background: transparent; color: #64748b; font-size: 11px; font-weight: 600; cursor: pointer; }
    .log-clear:hover { color: #cbd5e1; }
    .log-body { height: 92px; overflow-y: auto; padding: 6px 12px; font-family: ui-monospace, monospace; font-size: 11px; line-height: 1.45; display: none; }
    .log-drawer.open .log-body { display: block; }
    .log-line.tx { color: #38bdf8; } .log-line.rx { color: #34d399; } .log-line.err { color: #f87171; } .log-line.sys { color: #4ade80; }
    .modal-bg { position: fixed; inset: 0; background: rgba(2,6,23,0.78); display: none; align-items: center; justify-content: center; padding: 16px; z-index: 50; }
    .modal-bg.open { display: flex; }
    .modal { width: 100%; max-width: 360px; background: #111827; border: 1px solid #334155; border-radius: 14px; padding: 16px; display: flex; flex-direction: column; gap: 12px; }
    .modal h3 { font-size: 15px; }
    .modal label { display: flex; flex-direction: column; gap: 4px; font-size: 12px; color: #94a3b8; }
    .modal input, .modal select { background: #1e293b; border: 1px solid #334155; color: #f8fafc; border-radius: 6px; padding: 8px; font-size: 13px; }
    .modal-actions { display: flex; gap: 8px; justify-content: flex-end; }
  </style>
</head>
<body>
  <div class="alert-banner" id="alert-banner" role="alert"></div>
  <div class="app-shell">
    <header class="topbar">
      <div class="topbar-left">
        <span class="app-badge" aria-hidden="true">🤖</span>
        <span class="app-title" id="app-title">${escapeHtml(appName)}</span>
      </div>
      <div class="topbar-actions">
        <button type="button" id="install-btn" class="pill-btn"${installBtnStyle}>Install App</button>${downloadBtnHtml}
      </div>
    </header>
    <div class="status-bar">
      <div class="status-info">
        <span class="status-dot" id="status-dot"></span>
        <span class="status-text" id="status-text">Status: Disconnected</span>
      </div>
      <button type="button" id="connect-btn" class="connect-cta">
        <span id="connect-label">Connect to Robot</span>
      </button>
    </div>
    <div class="screen-tabs" id="screen-tabs" style="display:none;"></div>
    <main class="stage" id="stage">
      <div class="canvas-wrap" id="canvas-wrap">
        <div class="canvas" id="canvas"></div>
      </div>
    </main>
    <section class="log-drawer open" id="log-drawer">
      <div class="log-header">
        <button type="button" class="log-toggle" id="log-toggle">
          <span>Terminal Console</span>
          <span id="log-arrow">▼</span>
        </button>
        <button type="button" class="log-clear" id="log-clear">Clear</button>
      </div>
      <div class="log-body" id="log-body"></div>
    </section>
  </div>

  <div class="modal-bg" id="connect-modal">
    <div class="modal">
      <h3>Connect to Board</h3>
      <button type="button" id="btn-connect-ble" class="pill-btn primary" style="justify-content:center; padding:10px;">Bluetooth (BLE)</button>
      <div style="border-top:1px solid #1f2937; padding-top:10px; display:flex; flex-direction:column; gap:8px;">
        <label>Wi-Fi Protocol
          <select id="wifi-proto">
            <option value="ws">WebSocket (ws://)</option>
            <option value="http">HTTP (http://)</option>
          </select>
        </label>
        <label>Board IP / Host
          <input type="text" id="wifi-host" placeholder="192.168.4.1">
        </label>
        <label>Port &amp; Path
          <div style="display:flex; gap:6px;">
            <input type="number" id="wifi-port" style="width:90px;">
            <input type="text" id="wifi-path" style="flex:1;">
          </div>
        </label>
      </div>
      <div class="modal-actions">
        <button type="button" id="btn-modal-cancel" class="pill-btn">Cancel</button>
        <button type="button" id="btn-connect-wifi" class="pill-btn primary">Connect Wi-Fi</button>
      </div>
    </div>
  </div>

  <div class="modal-bg" id="install-help-modal">
    <div class="modal">
      <h3>Install Mobile App (PWA)</h3>
      <p style="font-size:12px; color:#cbd5e1; line-height:1.5;">
        <strong>Android (Chrome / Edge):</strong> Tap the browser menu (<strong>⋮</strong>) at the top-right and choose <strong>Add to Home screen</strong> or <strong>Install app</strong>.<br><br>
        <strong>iPhone / iPad (Safari):</strong> Tap <strong>Share</strong> and choose <strong>Add to Home Screen</strong>.
      </p>
      <div class="modal-actions" style="justify-content:space-between;">
        <button type="button" id="btn-install-help-zip" class="pill-btn">Download PWA (.zip)</button>
        <button type="button" id="btn-install-help-close" class="pill-btn primary">Done</button>
      </div>
    </div>
  </div>

  <script src="./app.js"></script>
</body>
</html>
`;
    }

    function buildRuntimeAppJs(project, options) {
        const opts = options || {};
        const registerServiceWorker = opts.registerServiceWorker !== false;
        const serviceWorkerPath = opts.serviceWorkerPath || (registerServiceWorker ? "./sw.js" : "");
        const enablePlayerInstall = opts.enablePlayerInstall === true;
        const cleanConfig = JSON.stringify({
            appName: project.name || project.appName || "LogicBot Controller",
            ble: project.ble,
            wifi: project.wifi,
            screen: project.screen,
            theme: project.theme,
            activeScreenId: project.activeScreenId || (project.screens[0] && project.screens[0].id),
            screens: project.screens,
            logicRules: Array.isArray(project.logicRules) ? project.logicRules : []
        }).replace(/<\//g, "<\\/");
        const swBlock = serviceWorkerPath
            ? `\n  if ("serviceWorker" in navigator) {\n    navigator.serviceWorker.register(${JSON.stringify(serviceWorkerPath)}).catch(() => {});\n  }\n`
            : "";

        return `(function () {
  "use strict";
  const PROJECT = ${cleanConfig};
  const ENABLE_PLAYER_INSTALL = ${enablePlayerInstall ? "true" : "false"};
  const DEFAULT_FONTS = { button: 14, switch: 13, slider: 12, dpad: 15, display: 24, led: 13, label: 16 };
  const ICONS = {
    "fa-bolt": "⚡", "fa-power-off": "⏻", "fa-lightbulb": "💡",
    "fa-play": "▶", "fa-stop": "■", "fa-rocket": "🚀"
  };
${swBlock}

  let activeScreenId = PROJECT.activeScreenId || PROJECT.screens[0].id;
  let deferredInstall = (typeof window !== "undefined" && window.__deferredInstallPrompt) || null;
  const ble = { device: null, rxChar: null, txChar: null, connected: false, rxBuf: "", queue: Promise.resolve(), timers: new Map() };
  const wifi = { connected: false, proto: "ws", socket: null, baseUrl: "" };

  const elStage = document.getElementById("stage");
  const elCanvasWrap = document.getElementById("canvas-wrap");
  const elCanvas = document.getElementById("canvas");
  const elTabs = document.getElementById("screen-tabs");
  const elConnectBtn = document.getElementById("connect-btn");
  const elConnectLbl = document.getElementById("connect-label");
  const elStatusDot = document.getElementById("status-dot");
  const elStatusText = document.getElementById("status-text");
  const elInstallBtn = document.getElementById("install-btn");
  const elLogDrawer = document.getElementById("log-drawer");
  const elLogBody = document.getElementById("log-body");
  const elLogClear = document.getElementById("log-clear");
  const elAlertBanner = document.getElementById("alert-banner");
  let alertTimer = null;
  const holdRuleTimers = new Map();

  function showAlert(msg) {
    if (elAlertBanner) {
      elAlertBanner.textContent = String(msg || "Alert");
      elAlertBanner.style.display = "block";
      if (alertTimer) clearTimeout(alertTimer);
      alertTimer = setTimeout(() => { elAlertBanner.style.display = "none"; alertTimer = null; }, 3500);
    }
    log("ALERT: " + msg, "err");
  }

  function interpRule(tpl, ctx) {
    const v = ctx && ctx.value !== undefined && ctx.value !== null ? String(ctx.value) : "";
    const k = ctx && ctx.key !== undefined && ctx.key !== null ? String(ctx.key) : "";
    const m = ctx && ctx.message !== undefined && ctx.message !== null ? String(ctx.message) : v;
    return String(tpl || "").replace(/<value>/gi, v).replace(/<key>/gi, k).replace(/<message>/gi, m);
  }

  function evalConds(conds, raw) {
    if (!Array.isArray(conds) || !conds.length) return true;
    return conds.every((c) => {
      if (!c || !c.op) return true;
      const a = Number(raw), b = Number(c.value);
      const num = raw !== "" && raw !== null && raw !== undefined && c.value !== "" && c.value !== null && c.value !== undefined && !Number.isNaN(a) && !Number.isNaN(b);
      if (c.op === ">") return num ? a > b : String(raw) > String(c.value);
      if (c.op === "<") return num ? a < b : String(raw) < String(c.value);
      if (c.op === ">=") return num ? a >= b : String(raw) >= String(c.value);
      if (c.op === "<=") return num ? a <= b : String(raw) <= String(c.value);
      if (c.op === "==") return num ? a === b : String(raw || "").trim().toLowerCase() === String(c.value || "").trim().toLowerCase();
      if (c.op === "!=") return num ? a !== b : String(raw || "").trim().toLowerCase() !== String(c.value || "").trim().toLowerCase();
      if (c.op === "contains") return String(raw || "").toLowerCase().includes(String(c.value || "").toLowerCase());
      return true;
    });
  }

  function runRuleActions(rule, ctx) {
    let dirty = false;
    const allW = PROJECT.screens.reduce((acc, s) => acc.concat(s.widgets || []), []);
    (rule.actions || []).forEach((act) => {
      if (!act || !act.type) return;
      if (act.type === "ble_send") {
        const p = interpRule(act.payload, ctx).trim();
        if (p) sendCommand(p);
      } else if (act.type === "show_alert") {
        showAlert(interpRule(act.message || rule.name, ctx));
      } else if (act.type === "widget_set" || act.type === "widget_toggle_style") {
        const tw = allW.find((x) => x.id === act.widgetId);
        if (!tw) return;
        if (!tw.props) tw.props = {};
        const pr = act.prop || "alert";
        if (act.type === "widget_toggle_style") {
          tw.props[pr] = !tw.props[pr];
        } else {
          const val = typeof act.value === "string" ? interpRule(act.value, ctx) : act.value;
          if (pr === "label") tw.label = String(val);
          else if (pr === "color") tw.color = String(val || tw.color);
          else if (pr === "isOn" || pr === "state" || pr === "alert" || pr === "active") tw.props[pr] = (val === true || String(val).toLowerCase() === "true" || String(val) === "1" || String(val).toLowerCase() === "on");
          else tw.props[pr] = val;
        }
        dirty = true;
      }
    });
    if (dirty) renderWidgets();
  }

  function fireWidgetRules(widgetId, evName, value) {
    (PROJECT.logicRules || []).forEach((r) => {
      if (!r || r.enabled === false || !r.trigger || r.trigger.type !== "widget_event") return;
      if (r.trigger.widgetId !== widgetId || r.trigger.event !== evName) return;
      if (!evalConds(r.conditions, value)) return;
      runRuleActions(r, { widgetId, event: evName, value });
    });
  }

  function stopHoldRules(widgetId) {
    const arr = holdRuleTimers.get(widgetId);
    if (arr) arr.forEach((id) => clearInterval(id));
    holdRuleTimers.delete(widgetId);
  }

  function startHoldRules(widgetId, value) {
    stopHoldRules(widgetId);
    const ids = [];
    (PROJECT.logicRules || []).forEach((r) => {
      if (!r || r.enabled === false || !r.trigger || r.trigger.type !== "widget_event") return;
      if (r.trigger.widgetId !== widgetId || r.trigger.event !== "hold-repeat") return;
      const ms = clamp(Number(r.trigger.intervalMs) || 300, 50, 5000);
      ids.push(setInterval(() => { if (evalConds(r.conditions, value)) runRuleActions(r, { widgetId, event: "hold-repeat", value }); }, ms));
    });
    if (ids.length) holdRuleTimers.set(widgetId, ids);
  }

  function fireBleRules(line) {
    const idx = line.indexOf(":");
    const hasKey = idx > 0;
    const key = hasKey ? line.slice(0, idx).trim() : "";
    const val = hasKey ? line.slice(idx + 1).trim() : line;
    (PROJECT.logicRules || []).forEach((r) => {
      if (!r || r.enabled === false || !r.trigger) return;
      if (r.trigger.type === "ble_key" && hasKey) {
        if (!r.trigger.key || r.trigger.key.toLowerCase() !== key.toLowerCase()) return;
        if (!evalConds(r.conditions, val)) return;
        runRuleActions(r, { key, value: val, message: line });
      } else if (r.trigger.type === "ble_message") {
        if (r.trigger.message && !line.toLowerCase().includes(r.trigger.message.toLowerCase())) return;
        if (!evalConds(r.conditions, line)) return;
        runRuleActions(r, { key, value: val, message: line });
      }
    });
  }
  const elModal = document.getElementById("connect-modal");
  const elWifiProto = document.getElementById("wifi-proto");
  const elWifiHost = document.getElementById("wifi-host");
  const elWifiPort = document.getElementById("wifi-port");
  const elWifiPath = document.getElementById("wifi-path");

  function log(msg, cls = "sys") {
    const div = document.createElement("div");
    div.className = "log-line " + cls;
    div.textContent = "[" + new Date().toLocaleTimeString([], { hour12: false }) + "] " + msg;
    elLogBody.appendChild(div);
    elLogBody.scrollTop = elLogBody.scrollHeight;
  }

  function clamp(v, min, max) { return Math.max(min, Math.min(max, v)); }

  function getActiveScreen() {
    return PROJECT.screens.find((s) => s.id === activeScreenId) || PROJECT.screens[0];
  }

  function getFontSize(w) {
    return clamp(Number(w.fontSize ?? (w.props && w.props.fontSize) ?? DEFAULT_FONTS[w.type] ?? 14), 8, 48);
  }

  function fitCanvas() {
    const cw = (PROJECT.screen && PROJECT.screen.width) || 393;
    const ch = (PROJECT.screen && PROJECT.screen.height) || 852;
    const scr = getActiveScreen();
    let maxBottom = 0;
    if (scr && Array.isArray(scr.widgets)) {
      scr.widgets.forEach((w) => {
        const bottom = (Number(w.y) || 0) + (Number(w.h) || 0);
        if (bottom > maxBottom) maxBottom = bottom;
      });
    }
    const scale = Math.min(elStage.clientWidth / cw, 1);
    const minStageH = scale > 0 ? Math.floor(elStage.clientHeight / scale) : ch;
    const effectiveH = maxBottom > 0 ? Math.min(ch, Math.max(maxBottom + 36, Math.min(ch, minStageH))) : Math.min(ch, minStageH);
    elCanvas.style.width = cw + "px";
    elCanvas.style.height = effectiveH + "px";
    elCanvas.style.transform = "scale(" + scale + ")";
    if (elCanvasWrap) {
      elCanvasWrap.style.width = Math.round(cw * scale) + "px";
      elCanvasWrap.style.height = Math.round(effectiveH * scale) + "px";
    }
  }

  function renderTabs() {
    if (PROJECT.screens.length <= 1) {
      elTabs.style.display = "none";
      return;
    }
    elTabs.style.display = "flex";
    elTabs.innerHTML = "";
    PROJECT.screens.forEach((s) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "screen-tab" + (s.id === activeScreenId ? " active" : "");
      b.textContent = s.name;
      b.onclick = () => { activeScreenId = s.id; renderTabs(); renderWidgets(); };
      elTabs.appendChild(b);
    });
  }

  function renderWidgets() {
    const scr = getActiveScreen();
    elStage.style.background = scr.background || (PROJECT.theme && PROJECT.theme.background) || "#0f172a";
    elCanvas.innerHTML = "";

    scr.widgets.forEach((w) => {
      const wrap = document.createElement("div");
      wrap.className = "widget" + (w.props && w.props.alert ? " widget-alert" : "") + (w.props && w.props.active ? " widget-active" : "");
      wrap.style.left = w.x + "px";
      wrap.style.top = w.y + "px";
      wrap.style.width = w.w + "px";
      wrap.style.height = w.h + "px";
      wrap.appendChild(buildWidgetNode(w));
      elCanvas.appendChild(wrap);
    });
  }

  function buildWidgetNode(w) {
    const p = w.props || {};
    const fs = getFontSize(w);

    if (w.type === "button") {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "w-btn";
      b.style.background = w.color || "#2563eb";
      b.style.fontSize = fs + "px";
      b.textContent = (p.icon && ICONS[p.icon] ? ICONS[p.icon] + " " : "") + w.label;
      let down = false;
      const up = () => {
        if (!down) return;
        down = false;
        b.classList.remove("pressed");
        stopHoldRules(w.id);
        fireWidgetRules(w.id, "release", 0);
        if (p.onReleaseCmd) sendCommand(p.onReleaseCmd);
      };
      b.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        down = true;
        b.classList.add("pressed");
        if (p.onPressCmd) sendCommand(p.onPressCmd);
        fireWidgetRules(w.id, "press", 1);
        startHoldRules(w.id, 1);
      });
      b.addEventListener("pointerup", () => {
        up();
        if (p.targetScreenId) {
          activeScreenId = p.targetScreenId;
          renderTabs();
          renderWidgets();
        }
      });
      b.addEventListener("pointerleave", up);
      b.addEventListener("pointercancel", up);
      return b;
    }

    if (w.type === "switch") {
      const card = document.createElement("div");
      card.className = "w-card w-switch";
      const lbl = document.createElement("span");
      lbl.style.fontSize = fs + "px";
      lbl.style.fontWeight = "600";
      lbl.textContent = w.label;
      const pill = document.createElement("button");
      pill.type = "button";
      pill.className = "w-switch-pill" + (p.state ? " on" : "");
      pill.style.background = p.state ? (w.color || "#10b981") : "#475569";
      const knob = document.createElement("span");
      knob.className = "w-switch-knob";
      pill.appendChild(knob);
      pill.addEventListener("click", () => {
        p.state = !p.state;
        pill.classList.toggle("on", p.state);
        pill.style.background = p.state ? (w.color || "#10b981") : "#475569";
        const cmd = p.state ? p.onCmd : p.offCmd;
        if (cmd) sendCommand(cmd);
        fireWidgetRules(w.id, "change", p.state ? 1 : 0);
      });
      card.appendChild(lbl);
      card.appendChild(pill);
      return card;
    }

    if (w.type === "slider") {
      const card = document.createElement("div");
      card.className = "w-card w-slider";
      const top = document.createElement("div");
      top.className = "w-slider-top";
      top.style.fontSize = fs + "px";
      const lbl = document.createElement("span");
      lbl.textContent = w.label;
      const valEl = document.createElement("span");
      valEl.className = "w-slider-val";
      valEl.textContent = String(p.value ?? 50);
      top.appendChild(lbl);
      top.appendChild(valEl);
      const rng = document.createElement("input");
      rng.type = "range";
      rng.min = p.min ?? 0;
      rng.max = p.max ?? 100;
      rng.step = p.step ?? 1;
      rng.value = p.value ?? 50;
      rng.style.accentColor = w.color || "#3b82f6";
      rng.addEventListener("input", () => {
        p.value = Number(rng.value);
        valEl.textContent = rng.value;
        sendThrottled(w);
      });
      rng.addEventListener("change", () => {
        p.value = Number(rng.value);
        valEl.textContent = rng.value;
        sendCommand((p.key || "VAL") + ":" + p.value);
        fireWidgetRules(w.id, "change", p.value);
      });
      card.appendChild(top);
      card.appendChild(rng);
      return card;
    }

    if (w.type === "dpad") {
      const pad = document.createElement("div");
      pad.className = "w-dpad";
      [
        { cls: "dpad-up", txt: "▲", key: "upCmd", stop: false },
        { cls: "dpad-left", txt: "◀", key: "leftCmd", stop: false },
        { cls: "dpad-stop", txt: "STOP", key: "stopCmd", stop: true },
        { cls: "dpad-right", txt: "▶", key: "rightCmd", stop: false },
        { cls: "dpad-down", txt: "▼", key: "downCmd", stop: false }
      ].forEach((d) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "dpad-btn " + d.cls;
        b.style.fontSize = d.stop ? Math.max(9, Math.round(fs * 0.72)) + "px" : fs + "px";
        b.textContent = d.txt;
        let down = false;
        const up = () => {
          if (!down) return;
          down = false;
          b.classList.remove("pressed");
          stopHoldRules(w.id);
          fireWidgetRules(w.id, "release", p.stopCmd || "STOP");
          if (!d.stop && p.sendStopOnRelease && p.stopCmd) sendCommand(p.stopCmd);
        };
        b.addEventListener("pointerdown", (e) => {
          e.preventDefault();
          down = true;
          b.classList.add("pressed");
          const dv = p[d.key] || d.key;
          if (p[d.key]) sendCommand(p[d.key]);
          fireWidgetRules(w.id, "press", dv);
          startHoldRules(w.id, dv);
        });
        b.addEventListener("pointerup", up);
        b.addEventListener("pointerleave", up);
        b.addEventListener("pointercancel", up);
        pad.appendChild(b);
      });
      return pad;
    }

    if (w.type === "display") {
      const card = document.createElement("div");
      card.className = "w-card w-display";
      const lbl = document.createElement("div");
      lbl.className = "w-display-lbl";
      lbl.style.fontSize = Math.max(10, Math.round(fs * 0.5)) + "px";
      lbl.textContent = w.label;
      const rd = document.createElement("div");
      rd.className = "w-display-read";
      const val = document.createElement("span");
      val.className = "w-display-val";
      val.style.color = w.color || "#06b6d4";
      val.style.fontSize = fs + "px";
      val.textContent = p.value ?? p.defaultValue ?? "--";
      const unit = document.createElement("span");
      unit.className = "w-display-unit";
      unit.style.fontSize = Math.max(11, Math.round(fs * 0.55)) + "px";
      unit.textContent = p.unit || "";
      rd.appendChild(val);
      rd.appendChild(unit);
      card.appendChild(lbl);
      card.appendChild(rd);
      return card;
    }

    if (w.type === "led") {
      const card = document.createElement("div");
      card.className = "w-card w-led";
      const bulb = document.createElement("span");
      bulb.className = "w-led-bulb";
      if (p.isOn) {
        const c = w.color || "#22c55e";
        bulb.style.background = c;
        bulb.style.boxShadow = "0 0 14px " + c;
      }
      const lbl = document.createElement("span");
      lbl.style.fontSize = fs + "px";
      lbl.style.fontWeight = "600";
      lbl.textContent = w.label;
      card.appendChild(bulb);
      card.appendChild(lbl);
      return card;
    }

    const box = document.createElement("div");
    box.className = "w-label";
    box.style.color = w.color || "#f8fafc";
    box.style.fontSize = fs + "px";
    box.style.justifyContent = p.align === "center" ? "center" : p.align === "right" ? "flex-end" : "flex-start";
    box.textContent = w.label;
    return box;
  }

  function applyTelemetry(line) {
    const idx = line.indexOf(":");
    const key = idx > 0 ? line.slice(0, idx).trim() : line;
    const val = idx > 0 ? line.slice(idx + 1).trim() : line;
    let dirty = false;
    PROJECT.screens.forEach((s) => {
      s.widgets.forEach((w) => {
        if (w.type === "display" && w.props && w.props.bindKey === key) {
          w.props.value = val;
          dirty = true;
        } else if (w.type === "led" && w.props && w.props.bindKey === key) {
          const target = String(w.props.onValue || "ON").toLowerCase();
          const norm = val.toLowerCase();
          w.props.isOn = norm === target || norm === "1" || norm === "true" || norm === "on";
          dirty = true;
        }
      });
    });
    if (dirty) renderWidgets();
    fireBleRules(line);
  }

  function setConnUi(connected, label) {
    elConnectBtn.classList.toggle("connected", connected);
    elConnectLbl.textContent = connected ? "Disconnect" : "Connect to Robot";
    if (elStatusDot) elStatusDot.classList.toggle("connected", connected);
    if (elStatusText) elStatusText.textContent = connected ? ("Status: " + (label || "Connected")) : "Status: Disconnected";
  }

  async function connectBle() {
    elModal.classList.remove("open");
    if (!navigator.bluetooth) {
      log("Web Bluetooth requires Android Chrome/Edge over HTTPS.", "err");
      return;
    }
    const cfg = PROJECT.ble || {};
    const svc = (cfg.serviceUuid || "6e400001-b5a3-f393-e0a9-e50e24dcca9e").toLowerCase();
    const rx = (cfg.rxCharUuid || "6e400002-b5a3-f393-e0a9-e50e24dcca9e").toLowerCase();
    const tx = (cfg.txCharUuid || "6e400003-b5a3-f393-e0a9-e50e24dcca9e").toLowerCase();
    try {
      const filter = { services: [svc] };
      if (cfg.filterByPrefix && cfg.deviceNamePrefix) filter.namePrefix = cfg.deviceNamePrefix;
      const dev = await navigator.bluetooth.requestDevice({ filters: [filter], optionalServices: [svc] });
      ble.device = dev;
      dev.addEventListener("gattserverdisconnected", () => {
        ble.connected = false;
        ble.rxChar = null;
        ble.txChar = null;
        if (!wifi.connected) setConnUi(false);
        log("BLE disconnected.", "err");
      });
      const srv = await dev.gatt.connect();
      const service = await srv.getPrimaryService(svc);
      ble.rxChar = await service.getCharacteristic(rx);
      try {
        ble.txChar = await service.getCharacteristic(tx);
        await ble.txChar.startNotifications();
        ble.txChar.addEventListener("characteristicvaluechanged", (e) => {
          ble.rxBuf += new TextDecoder().decode(e.target.value);
          const lines = ble.rxBuf.split(/\\r?\\n/);
          ble.rxBuf = lines.pop() || "";
          lines.forEach((l) => {
            const c = l.trim();
            if (!c) return;
            log("RX <- " + c, "rx");
            applyTelemetry(c);
          });
        });
      } catch (_e) {}
      ble.connected = true;
      setConnUi(true, "BLE: " + (dev.name || "Device"));
      log("BLE connected to " + (dev.name || "Device"), "sys");
    } catch (err) {
      log("BLE error: " + err.message, "err");
    }
  }

  function connectWifi() {
    elModal.classList.remove("open");
    const proto = elWifiProto.value === "http" ? "http" : "ws";
    const host = elWifiHost.value.trim() || "192.168.4.1";
    const port = Number(elWifiPort.value) || (proto === "http" ? 80 : 81);
    const rawPath = elWifiPath.value.trim() || "/";
    const path = rawPath.startsWith("/") ? rawPath : "/" + rawPath;
    const url = proto + "://" + host + ":" + port + path;
    wifi.proto = proto;
    wifi.baseUrl = url;

    if (proto === "ws") {
      try {
        const ws = new WebSocket(url);
        wifi.socket = ws;
        ws.onopen = () => { wifi.connected = true; setConnUi(true, "Wi-Fi: " + host); log("Wi-Fi connected: " + url, "sys"); };
        ws.onmessage = (ev) => {
          String(ev.data || "").split(/\\r?\\n/).forEach((l) => {
            const c = l.trim();
            if (c) { log("RX <- " + c, "rx"); applyTelemetry(c); }
          });
        };
        ws.onerror = () => log("Wi-Fi WebSocket error.", "err");
        ws.onclose = () => { wifi.connected = false; wifi.socket = null; if (!ble.connected) setConnUi(false); log("Wi-Fi disconnected.", "err"); };
      } catch (err) {
        log("Wi-Fi error: " + err.message, "err");
      }
      return;
    }

    fetch(url, { mode: "no-cors" })
      .then(() => { wifi.connected = true; setConnUi(true, "Wi-Fi: " + host); log("Wi-Fi HTTP ready: " + url, "sys"); })
      .catch((err) => log("Wi-Fi HTTP failed: " + err.message, "err"));
  }

  function sendCommand(raw) {
    const text = String(raw || "").trim();
    if (!text) return;
    const payload = text.endsWith("\\n") ? text : text + "\\n";
    log("TX -> " + text, "tx");

    if (ble.connected && ble.rxChar) {
      const bytes = new TextEncoder().encode(payload);
      ble.queue = ble.queue.then(async () => {
        if (!ble.rxChar) return;
        if (ble.rxChar.properties && ble.rxChar.properties.writeWithoutResponse && ble.rxChar.writeValueWithoutResponse) {
          await ble.rxChar.writeValueWithoutResponse(bytes);
        } else {
          await ble.rxChar.writeValue(bytes);
        }
      }).catch((err) => log("BLE write error: " + err.message, "err"));
      return;
    }

    if (wifi.connected) {
      if (wifi.proto === "ws" && wifi.socket && wifi.socket.readyState === 1) {
        wifi.socket.send(payload);
      } else if (wifi.proto === "http") {
        const u = wifi.baseUrl + (wifi.baseUrl.includes("?") ? "&" : "?") + "cmd=" + encodeURIComponent(text);
        fetch(u).then((r) => r.text()).then((b) => {
          b.split(/\\r?\\n/).forEach((l) => { const c = l.trim(); if (c) { log("RX <- " + c, "rx"); applyTelemetry(c); } });
        }).catch(() => fetch(u, { mode: "no-cors" }).catch(() => {}));
      }
    }
  }

  function sendThrottled(w) {
    const p = w.props || {};
    const ms = clamp(Number(p.throttleMs) || 80, 50, 500);
    const st = ble.timers.get(w.id) || { last: 0, t: null };
    const now = Date.now();
    const go = () => { st.last = Date.now(); st.t = null; sendCommand((p.key || "VAL") + ":" + p.value); };
    if (now - st.last >= ms) { if (st.t) clearTimeout(st.t); go(); }
    else if (!st.t) { st.t = setTimeout(go, ms - (now - st.last)); }
    ble.timers.set(w.id, st);
  }

  elConnectBtn.addEventListener("click", () => {
    if (ble.connected && ble.device && ble.device.gatt.connected) { ble.device.gatt.disconnect(); return; }
    if (wifi.connected) { if (wifi.socket) wifi.socket.close(); wifi.connected = false; setConnUi(false); return; }
    const w = PROJECT.wifi || {};
    elWifiProto.value = w.protocol || "ws";
    elWifiHost.value = w.host || "192.168.4.1";
    elWifiPort.value = w.port || (elWifiProto.value === "http" ? 80 : 81);
    elWifiPath.value = w.path || "/";
    elModal.classList.add("open");
  });

  document.getElementById("btn-modal-cancel").addEventListener("click", () => elModal.classList.remove("open"));
  document.getElementById("btn-connect-ble").addEventListener("click", connectBle);
  document.getElementById("btn-connect-wifi").addEventListener("click", connectWifi);
  document.getElementById("log-toggle").addEventListener("click", () => {
    const open = elLogDrawer.classList.toggle("open");
    document.getElementById("log-arrow").textContent = open ? "▼" : "▲";
    fitCanvas();
  });
  if (elLogClear) {
    elLogClear.addEventListener("click", () => { elLogBody.innerHTML = ""; });
  }

  const isStandalone = (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) || window.navigator.standalone === true;
  if (isStandalone && elInstallBtn) {
    elInstallBtn.style.display = "none";
  }

  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferredInstall = e;
    if (typeof window !== "undefined") window.__deferredInstallPrompt = e;
    if (!isStandalone) elInstallBtn.style.display = "inline-flex";
    log("App is ready to be installed as PWA!", "sys");
  });

  window.addEventListener("appinstalled", () => {
    deferredInstall = null;
    if (typeof window !== "undefined") window.__deferredInstallPrompt = null;
    elInstallBtn.style.display = "none";
    log("App installed to Home Screen!", "sys");
  });

  const elInstallHelpModal = document.getElementById("install-help-modal");
  const elInstallHelpClose = document.getElementById("btn-install-help-close");
  const elInstallHelpZip = document.getElementById("btn-install-help-zip");
  if (elInstallHelpClose && elInstallHelpModal) {
    elInstallHelpClose.addEventListener("click", () => elInstallHelpModal.classList.remove("open"));
  }

  async function downloadPwaZipFromPlayer() {
    if (!window.BleAppPwaExporter || !window.BleAppPwaExporter.exportProjectAsPwaZip) {
      log("PWA exporter unavailable.", "err");
      return;
    }
    try {
      const { blob, fileName } = await window.BleAppPwaExporter.exportProjectAsPwaZip(PROJECT);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      log("Downloaded " + fileName + ".", "sys");
    } catch (err) {
      log("PWA download failed: " + err.message, "err");
    }
  }

  if (elInstallHelpZip) {
    elInstallHelpZip.addEventListener("click", () => {
      if (elInstallHelpModal) elInstallHelpModal.classList.remove("open");
      downloadPwaZipFromPlayer();
    });
  }

  elInstallBtn.addEventListener("click", async () => {
    const promptEvt = deferredInstall || (typeof window !== "undefined" && window.__deferredInstallPrompt);
    if (promptEvt) {
      promptEvt.prompt();
      await promptEvt.userChoice;
      deferredInstall = null;
      if (typeof window !== "undefined") window.__deferredInstallPrompt = null;
      return;
    }
    if (ENABLE_PLAYER_INSTALL && elInstallHelpModal) {
      elInstallHelpModal.classList.add("open");
    }
  });

  const elDownloadPwaBtn = document.getElementById("download-pwa-btn");
  if (elDownloadPwaBtn) {
    elDownloadPwaBtn.addEventListener("click", downloadPwaZipFromPlayer);
  }

  // Keyboard shortcuts (WASD / Arrows / Space) when a D-Pad widget is on the active screen
  document.addEventListener("keydown", (e) => {
    if (e.target && (e.target.tagName === "INPUT" || e.target.tagName === "SELECT" || e.target.tagName === "TEXTAREA")) return;
    const scr = getActiveScreen();
    const dpad = scr && (scr.widgets || []).find((w) => w.type === "dpad");
    if (!dpad) return;
    const p = dpad.props || {};
    const k = e.key.toLowerCase();
    const map = {
      w: p.upCmd || "FWD", arrowup: p.upCmd || "FWD",
      s: p.downCmd || "BACK", arrowdown: p.downCmd || "BACK",
      a: p.leftCmd || "LEFT", arrowleft: p.leftCmd || "LEFT",
      d: p.rightCmd || "RIGHT", arrowright: p.rightCmd || "RIGHT",
      " ": p.stopCmd || "STOP", x: p.stopCmd || "STOP"
    };
    if (!map[k]) return;
    e.preventDefault();
    if (!e.repeat) sendCommand(map[k]);
  });

  window.addEventListener("resize", fitCanvas);
  renderTabs();
  renderWidgets();
  fitCanvas();
  log("App initialized. Web Bluetooth ready.", "sys");
  if (deferredInstall) {
    if (!isStandalone && elInstallBtn) elInstallBtn.style.display = "inline-flex";
    log("App is ready to be installed as PWA!", "sys");
  }
})();
`;
    }

    function bytesToBase64Url(bytes) {
        let bin = "";
        for (let i = 0; i < bytes.length; i += 1) {
            bin += String.fromCharCode(bytes[i]);
        }
        return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    }

    function base64UrlToBytes(token) {
        const base64 = token.replace(/-/g, "+").replace(/_/g, "/");
        const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
        const bin = atob(padded);
        const bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i += 1) {
            bytes[i] = bin.charCodeAt(i);
        }
        return bytes;
    }

    const WIDGET_TYPES = ["button", "switch", "slider", "dpad", "display", "led", "label"];
    const DEF_BLE = {
        deviceNamePrefix: "LogicBot",
        filterByPrefix: true,
        serviceUuid: "6e400001-b5a3-f393-e0a9-e50e24dcca9e",
        rxUuid: "6e400002-b5a3-f393-e0a9-e50e24dcca9e",
        txUuid: "6e400003-b5a3-f393-e0a9-e50e24dcca9e"
    };
    const DEF_WIFI = { protocol: "ws", host: "192.168.4.1", port: 81, path: "/", httpMethod: "GET" };

    function packCompactProject(project) {
        const b = project.ble || {};
        const w = project.wifi || {};
        const s = project.screen || {};
        const t = project.theme || {};
        const bleDiff = {};
        Object.keys(DEF_BLE).forEach((k) => {
            if (b[k] !== undefined && b[k] !== DEF_BLE[k]) bleDiff[k] = b[k];
        });
        const wifiDiff = {};
        Object.keys(DEF_WIFI).forEach((k) => {
            if (w[k] !== undefined && w[k] !== DEF_WIFI[k]) wifiDiff[k] = w[k];
        });
        const rawScreens = project.screens || [];
        const screenIdMap = {};
        rawScreens.forEach((scr, idx) => {
            if (scr && scr.id) screenIdMap[scr.id] = "s" + (idx + 1);
        });
        const screens = rawScreens.map((scr) => [
            scr.name || "Screen1",
            (scr.widgets || []).map((wg) => {
                const ti = WIDGET_TYPES.indexOf(wg.type);
                const props = {};
                if (wg.props) {
                    Object.keys(wg.props).forEach((pk) => {
                        let val = wg.props[pk];
                        if (pk === "targetScreenId" && val && screenIdMap[val]) {
                            val = screenIdMap[val];
                        }
                        if (val !== undefined && val !== "" && val !== null) {
                            props[pk] = val;
                        }
                    });
                }
                const fs = wg.fontSize !== undefined && wg.fontSize !== null ? Number(wg.fontSize) : null;
                return [
                    ti >= 0 ? ti : wg.type,
                    Math.round(wg.x || 0),
                    Math.round(wg.y || 0),
                    Math.round(wg.w || 100),
                    Math.round(wg.h || 50),
                    wg.label !== undefined && wg.label !== null ? String(wg.label) : "",
                    wg.color || "",
                    fs,
                    props
                ];
            }),
            scr.background || ""
        ]);
        const meta = [];
        meta.push(project.name || project.appName || "LogicBot Controller");
        meta.push(Math.round(s.width || 393));
        meta.push(Math.round(s.height || 852));
        meta.push(t.accent && t.accent !== "#3b82f6" ? t.accent : "");
        meta.push(t.background && t.background !== "#0f172a" ? t.background : "");
        meta.push(Object.keys(bleDiff).length ? bleDiff : 0);
        meta.push(Object.keys(wifiDiff).length ? wifiDiff : 0);
        return [meta, screens];
    }

    function unpackCompactProject(arr) {
        if (!Array.isArray(arr) || arr.length < 2) throw new Error("Invalid compact app payload.");
        const [meta, rawScreens] = arr;
        const ble = { ...DEF_BLE, ...(meta[5] && typeof meta[5] === "object" ? meta[5] : {}) };
        const wifi = { ...DEF_WIFI, ...(meta[6] && typeof meta[6] === "object" ? meta[6] : {}) };
        let wCounter = 1;
        const screens = (rawScreens || []).map((scr, idx) => {
            const outScr = {
                id: "s" + (idx + 1),
                name: scr[0] || ("Screen" + (idx + 1)),
                widgets: (scr[1] || []).map((w) => {
                    const type = typeof w[0] === "number" ? (WIDGET_TYPES[w[0]] || "button") : w[0];
                    // Support both v2 9-element tuples (with label/color) and earlier 7-element tuples
                    const hasLabelColor = w.length >= 9;
                    const defLabels = { button: "Button", switch: "Switch", slider: "Slider", dpad: "D-Pad", display: "Sensor", led: "Status", label: "Label" };
                    const label = hasLabelColor ? (w[5] || "") : (defLabels[type] || "Control");
                    const color = hasLabelColor ? (w[6] || "") : "";
                    const fs = hasLabelColor ? w[7] : w[5];
                    const props = hasLabelColor ? (w[8] || {}) : (w[6] || {});
                    const out = {
                        id: "w" + (wCounter++),
                        type,
                        x: w[1],
                        y: w[2],
                        w: w[3],
                        h: w[4],
                        label,
                        props
                    };
                    if (color) out.color = color;
                    if (fs !== null && fs !== undefined) out.fontSize = fs;
                    return out;
                })
            };
            if (scr[2]) outScr.background = scr[2];
            return outScr;
        });
        return {
            name: meta[0] || "LogicBot Controller",
            ble,
            wifi,
            screen: { preset: "responsive", width: meta[1] || 393, height: meta[2] || 852 },
            theme: { accent: meta[3] || "#3b82f6", background: meta[4] || "#0f172a" },
            activeScreenId: screens[0] ? screens[0].id : "s1",
            screens
        };
    }

    function encodeProjectToHash(project) {
        const packed = packCompactProject(project);
        const rawBytes = new TextEncoder().encode(JSON.stringify(packed));
        if (root.pako && typeof root.pako.deflateRaw === "function") {
            const compressed = root.pako.deflateRaw(rawBytes, { level: 9 });
            return "c:" + bytesToBase64Url(compressed);
        }
        return "u:" + bytesToBase64Url(rawBytes);
    }

    function decodeProjectFromHash(hashValue) {
        const raw = String(hashValue || "").replace(/^#/, "");
        const token = raw.startsWith("app=") ? raw.slice(4) : raw;
        if (!token) return null;
        if (token.startsWith("c:") || token.startsWith("u:")) {
            const bytes = token.startsWith("c:")
                ? (function () {
                    if (!root.pako || typeof root.pako.inflateRaw !== "function") {
                        throw new Error("Compression runtime (pako) not loaded.");
                    }
                    return root.pako.inflateRaw(base64UrlToBytes(token.slice(2)));
                })()
                : base64UrlToBytes(token.slice(2));
            return unpackCompactProject(JSON.parse(new TextDecoder().decode(bytes)));
        }
        let jsonBytes;
        if (token.startsWith("z:")) {
            if (!root.pako || typeof root.pako.inflateRaw !== "function") {
                throw new Error("Compression runtime (pako) not loaded.");
            }
            jsonBytes = root.pako.inflateRaw(base64UrlToBytes(token.slice(2)));
        } else {
            jsonBytes = base64UrlToBytes(token);
        }
        const parsed = JSON.parse(new TextDecoder().decode(jsonBytes));
        if (!parsed || !Array.isArray(parsed.screens) || parsed.screens.length === 0) {
            throw new Error("Invalid app payload.");
        }
        return parsed;
    }

    function buildStandaloneHtml(project, options) {
        const opts = options || {};
        const enablePlayerPwa = opts.enablePlayerPwa === true;
        const html = buildIndexHtml(project, {
            includeManifest: false,
            enablePlayerDownload: enablePlayerPwa,
            enablePlayerInstall: enablePlayerPwa
        });
        const runtimeJs = buildRuntimeAppJs(project, {
            registerServiceWorker: false,
            serviceWorkerPath: enablePlayerPwa ? "./player-sw.js" : "",
            enablePlayerInstall: enablePlayerPwa
        }).replace(/<\/script>/gi, "<\\/script>");
        const extraScripts = enablePlayerPwa
            ? '<script src="./js/zip.min.js"></script>\n  <script src="./js/ble-app-export.js"></script>\n  '
            : "";
        return html.replace('<script src="./app.js"></script>', `${extraScripts}<script>\n${runtimeJs}\n  </script>`);
    }

    function mountStandalonePlayer(project) {
        const html = buildIndexHtml(project, {
            includeManifest: false,
            enablePlayerDownload: true,
            enablePlayerInstall: true
        });
        const styleMatch = html.match(/<style>([\s\S]*?)<\/style>/i);
        const bodyMatch = html.match(/<body>([\s\S]*?)<script src="\.\/app\.js"><\/script>/i);
        if (!styleMatch || !bodyMatch) {
            throw new Error("Could not construct player view.");
        }
        document.title = project.name || project.appName || "LogicBot Controller";
        document.querySelectorAll("style[data-player-style], style").forEach((s) => s.remove());
        const styleEl = document.createElement("style");
        styleEl.setAttribute("data-player-style", "1");
        styleEl.textContent = styleMatch[1];
        document.head.appendChild(styleEl);

        document.body.innerHTML = bodyMatch[1];
        const runtimeJs = buildRuntimeAppJs(project, {
            registerServiceWorker: false,
            serviceWorkerPath: "./player-sw.js",
            enablePlayerInstall: true
        });
        const scriptEl = document.createElement("script");
        scriptEl.textContent = runtimeJs;
        document.body.appendChild(scriptEl);
    }

    function buildReadmeTxt(project) {
        const appName = project.name || project.appName || "LogicBot Controller";
        return `${appName} — Mobile PWA Export (microBlock-IDE)
================================================

Files included:
- index.html     Controller UI
- app.js         Web Bluetooth (NUS) + Wi-Fi runtime
- manifest.json  PWA app manifest
- sw.js          Offline service worker cache
- icon.svg       App icon
- .nojekyll      Ensures GitHub Pages serves all files as-is

How to host on GitHub Pages (Free HTTPS, No Server Needed):
1. Extract this ZIP folder.
2. Create a new GitHub repository (or a subfolder in an existing repo) and upload all extracted files.
3. Open Repo Settings -> Pages -> Source: "Deploy from a branch" -> select your branch & "/ (root)" -> Save.
4. Open the generated https://<username>.github.io/<repo>/ link in Chrome/Edge on your phone.
5. Tap "Install App" (or browser menu -> Add to Home screen) to install it as an offline-capable mobile app!
   * Note: Android Chrome requires HTTPS for PWA Install and Web Bluetooth.
`;
    }

    function buildPwaFiles(project) {
        return {
            "index.html": buildIndexHtml(project),
            "app.js": buildRuntimeAppJs(project),
            "manifest.json": buildManifestJson(project),
            "sw.js": buildServiceWorkerJs(project),
            "icon.svg": buildIconSvg(project),
            "README.txt": buildReadmeTxt(project)
        };
    }

    function renderPngIconBlob(project, size) {
        return new Promise((resolve) => {
            try {
                if (typeof document === "undefined") {
                    resolve(null);
                    return;
                }
                const canvas = document.createElement("canvas");
                canvas.width = size;
                canvas.height = size;
                const ctx = canvas.getContext("2d");
                if (!ctx) {
                    resolve(null);
                    return;
                }
                const accent = (project.theme && project.theme.accent) || "#3b82f6";
                const bg = (project.theme && project.theme.background) || "#0f172a";
                const s = size / 512;

                // Rounded background
                const r = 112 * s;
                ctx.beginPath();
                ctx.moveTo(r, 0);
                ctx.lineTo(size - r, 0);
                ctx.quadraticCurveTo(size, 0, size, r);
                ctx.lineTo(size, size - r);
                ctx.quadraticCurveTo(size, size, size - r, size);
                ctx.lineTo(r, size);
                ctx.quadraticCurveTo(0, size, 0, size - r);
                ctx.lineTo(0, r);
                ctx.quadraticCurveTo(0, 0, r, 0);
                ctx.closePath();
                ctx.fillStyle = bg;
                ctx.fill();

                // Inner accent border
                const pad = 24 * s;
                const br = 96 * s;
                ctx.beginPath();
                ctx.moveTo(pad + br, pad);
                ctx.lineTo(size - pad - br, pad);
                ctx.quadraticCurveTo(size - pad, pad, size - pad, pad + br);
                ctx.lineTo(size - pad, size - pad - br);
                ctx.quadraticCurveTo(size - pad, size - pad, size - pad - br, size - pad);
                ctx.lineTo(pad + br, size - pad);
                ctx.quadraticCurveTo(pad, size - pad, pad, size - pad - br);
                ctx.lineTo(pad, pad + br);
                ctx.quadraticCurveTo(pad, pad, pad + br, pad);
                ctx.closePath();
                ctx.strokeStyle = accent;
                ctx.lineWidth = Math.max(2, 18 * s);
                ctx.stroke();

                // Bluetooth glyph
                ctx.strokeStyle = accent;
                ctx.lineWidth = Math.max(4, 28 * s);
                ctx.lineCap = "round";
                ctx.lineJoin = "round";
                ctx.beginPath();
                ctx.moveTo(182 * s, 182 * s);
                ctx.lineTo(336 * s, 324 * s);
                ctx.lineTo(256 * s, 396 * s);
                ctx.lineTo(256 * s, 116 * s);
                ctx.lineTo(336 * s, 188 * s);
                ctx.lineTo(182 * s, 330 * s);
                ctx.stroke();

                canvas.toBlob((blob) => resolve(blob || null), "image/png");
            } catch (_err) {
                resolve(null);
            }
        });
    }

    async function exportProjectAsPwaZip(project, zipLib) {
        const z = zipLib || root.zip;
        if (!z || !z.ZipWriter || !z.BlobWriter || !z.TextReader) {
            throw new Error("ZIP library (js/zip.min.js) is not loaded.");
        }
        const files = { ...buildPwaFiles(project), ".nojekyll": "" };
        const blobWriter = new z.BlobWriter("application/zip");
        const zipWriter = new z.ZipWriter(blobWriter, { level: 0, useWebWorkers: false });

        for (const [filename, content] of Object.entries(files)) {
            await zipWriter.add(filename, new z.TextReader(content));
        }

        if (z.BlobReader) {
            const [icon192, icon512] = await Promise.all([
                renderPngIconBlob(project, 192),
                renderPngIconBlob(project, 512)
            ]);
            if (icon192) await zipWriter.add("icon-192.png", new z.BlobReader(icon192));
            if (icon512) await zipWriter.add("icon-512.png", new z.BlobReader(icon512));
        }

        const blob = await zipWriter.close();
        const fileName = `${slugify(project.name || project.appName)}-pwa.zip`;
        return { blob, fileName, files };
    }

    root.BleAppPwaExporter = {
        buildPwaFiles,
        buildStandaloneHtml,
        mountStandalonePlayer,
        encodeProjectToHash,
        decodeProjectFromHash,
        exportProjectAsPwaZip,
        slugify
    };
})(typeof globalThis !== "undefined" ? globalThis : window);
