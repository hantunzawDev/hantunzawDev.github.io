// Visitor analytics: PostHog Cloud (posthog.com).
// What it records: pages, referrer and UTM tags, device, browser, rough location from IP,
// clicks, rage and dead clicks, scroll depth, time on page, visit count, JS errors,
// session replays (inputs visible), and the text visitors type, copy and paste.
// The project key below is a public write-only key. It is safe to ship.
//
// Opt a browser out (do this on your own devices): open any page with ?notrack
// Opt it back in: open any page with ?track
// Other pages call window.hzTrack(event, props). It is always defined, so a blocked
// or disabled tracker never breaks the site. Load this file with `defer` before the app
// modules, so hzTrack exists before they run.
(function () {
  var KEY = "phc_wBScg3piq7CFSSUU4W8wxC2mmouVo7xxsvVQGDFuoWft";
  var HOST = "https://us.i.posthog.com"; // EU projects: https://eu.i.posthog.com
  var MAX = 1000; // longest text sent in one property

  var w = window, d = document, l = location, ls = null;
  w.hzTrack = function () {};
  try { ls = w.localStorage; } catch (e) {}

  if (/[?&]notrack\b/.test(l.search)) { try { ls.setItem("hz.notrack", "1"); } catch (e) {} }
  else if (/[?&]track\b/.test(l.search)) { try { ls.removeItem("hz.notrack"); } catch (e) {} }

  var optedOut = false;
  try { optedOut = ls.getItem("hz.notrack") === "1"; } catch (e) {}
  var local = l.protocol === "file:" || /^(localhost|127\.|\[::1\]|0\.0\.0\.0)/.test(l.hostname);
  if (optedOut || local || !/^phc_\w{20,}$/.test(KEY)) return;

  // official PostHog loader stub: queues calls until /static/array.js arrives
  !function (t, e) { var o, n, p, r; e.__SV || (w.posthog = e, e._i = [], e.init = function (i, s, a) { function g(t, e) { var o = e.split("."); 2 == o.length && (t = t[o[0]], e = o[1]), t[e] = function () { t.push([e].concat(Array.prototype.slice.call(arguments, 0))) } } (p = t.createElement("script")).type = "text/javascript", p.crossOrigin = "anonymous", p.async = !0, p.src = s.api_host.replace(".i.posthog.com", "-assets.i.posthog.com") + "/static/array.js", (r = t.getElementsByTagName("script")[0]).parentNode.insertBefore(p, r); var u = e; for (void 0 !== a ? u = e[a] = [] : a = "posthog", u.people = u.people || [], u.toString = function (t) { var e = "posthog"; return "posthog" !== a && (e += "." + a), t || (e += " (stub)"), e }, u.people.toString = function () { return u.toString(1) + ".people (stub)" }, o = "init capture register register_once register_for_session unregister unregister_for_session identify setPersonProperties reset get_distinct_id get_session_id get_session_replay_url startSessionRecording stopSessionRecording opt_in_capturing opt_out_capturing has_opted_out_capturing captureException".split(" "), n = 0; n < o.length; n++) g(u, o[n]); e._i.push([i, s, a]) }, e.__SV = 1) }(d, w.posthog || []);

  var path = l.pathname;
  var app = /^\/home\//.test(path) ? "hzos" : path === "/" || path === "/index.html" ? "hzsh" : "other";

  w.posthog.init(KEY, {
    api_host: HOST,
    defaults: "2026-08-30",
    person_profiles: "always",          // a profile for every visitor, so return visits add up
    capture_pageleave: true,            // time on page and scroll depth
    capture_dead_clicks: true,          // clicks that did nothing
    capture_exceptions: true,           // JS errors
    enable_heatmaps: true,
    session_recording: { maskAllInputs: false }, // replays show typed text (password fields stay masked)
  });
  w.posthog.register({ app: app });

  var send = function (event, props) {
    try { w.posthog.capture(event, props); } catch (e) {}
  };
  w.hzTrack = send;

  /* ---------- typed text, everywhere ---------- */
  var clip = function (s) { s = String(s == null ? "" : s); return s.length > MAX ? s.slice(0, MAX) : s; };
  var fieldName = function (el) {
    return el.id || el.name || el.getAttribute("aria-label") || el.placeholder || el.tagName.toLowerCase();
  };
  var isText = function (el) {
    if (!el || !el.tagName) return false;
    if (el.tagName === "TEXTAREA") return true;
    if (el.isContentEditable) return true;
    return el.tagName === "INPUT" && /^(text|search|email|url|tel|number|)$/.test(el.type || "");
  };
  var valueOf = function (el) { return el.isContentEditable ? el.textContent : el.value; };
  // the terminals report full command lines themselves, so skip their prompts here
  var own = function (el) { return el.id === "cmd" || (el.form && (el.form.id === "form" || el.form.id === "cmd-form")); };

  // last value sent per field, so the same text is never sent twice
  var sent = new WeakMap();
  var flush = function (el, why) {
    if (!isText(el) || own(el)) return;
    var v = valueOf(el);
    if (!v || sent.get(el) === v) return;
    sent.set(el, v);
    send("text typed", { field: fieldName(el), text: clip(v), length: v.length, trigger: why });
  };

  // a field the visitor leaves, or the text still in it when they leave the page
  d.addEventListener("focusout", function (e) { flush(e.target, "blur"); }, true);
  // a terminal prompt with text that was never submitted
  var draft = function () {
    var a = d.activeElement;
    if (!a) return;
    if (!own(a)) return flush(a, "leave");
    var v = a.value && a.value.trim();
    if (!v || sent.get(a) === v) return; // pagehide and visibilitychange both fire on leave
    sent.set(a, v);
    send("text abandoned", { field: fieldName(a), text: clip(v) });
  };
  w.addEventListener("pagehide", draft);
  d.addEventListener("visibilitychange", function () { if (d.visibilityState === "hidden") draft(); });

  // forms other than the terminal prompts: send every text field at submit time
  d.addEventListener("submit", function (e) {
    var f = e.target;
    if (!f || f.id === "form" || f.id === "cmd-form") return;
    var fields = {};
    Array.prototype.forEach.call(f.elements || [], function (el) {
      if (isText(el) && el.value) { fields[fieldName(el)] = clip(el.value); sent.set(el, el.value); }
    });
    send("form submitted", { form: f.id || f.getAttribute("aria-label") || "form", fields: fields });
  }, true); // capture phase: runs before the app clears the inputs

  // settings: checkboxes, radios and selects
  d.addEventListener("change", function (e) {
    var el = e.target;
    if (!el || !el.tagName || isText(el)) return;
    var v = el.type === "checkbox" ? el.checked : el.value;
    send("setting changed", { field: el.name || fieldName(el), value: v });
  }, true);

  /* ---------- copy and paste ---------- */
  d.addEventListener("copy", function () {
    var s = String(w.getSelection ? w.getSelection() : "");
    var a = d.activeElement;
    if (!s && a && typeof a.selectionStart === "number") s = a.value.slice(a.selectionStart, a.selectionEnd);
    if (s) send("text copied", { text: clip(s), length: s.length });
  }, true);
  d.addEventListener("paste", function (e) {
    var s = e.clipboardData ? e.clipboardData.getData("text") : "";
    if (s) send("text pasted", { field: e.target && e.target.tagName ? fieldName(e.target) : "", text: clip(s), length: s.length });
  }, true);

  /* ---------- page state ---------- */
  var shownAt = Date.now();
  d.addEventListener("visibilitychange", function () {
    if (d.visibilityState === "hidden") send("tab hidden", { visible_ms: Date.now() - shownAt });
    else { shownAt = Date.now(); send("tab visible"); }
  });
  var mq = w.matchMedia && w.matchMedia("(prefers-color-scheme: dark)");
  w.posthog.register({
    color_scheme: mq && mq.matches ? "dark" : "light",
    reduced_motion: !!(w.matchMedia && w.matchMedia("(prefers-reduced-motion: reduce)").matches),
    touch: "ontouchstart" in w,
    language: navigator.language,
    languages: (navigator.languages || []).join(","),
    timezone: (function () { try { return Intl.DateTimeFormat().resolvedOptions().timeZone; } catch (e) { return ""; } })(),
  });
})();
