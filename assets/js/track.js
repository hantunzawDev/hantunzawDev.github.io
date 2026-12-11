// Visitor analytics: PostHog Cloud (posthog.com).
// What it records: pages, referrer and UTM tags, device, browser, rough location from IP,
// clicks, time on page, visit count, and session replays with inputs masked.
// The project key below is a public write-only key. It is safe to ship.
//
// Opt a browser out (do this on your own devices): open any page with ?notrack
// Opt it back in: open any page with ?track
// Other pages call window.hzTrack(event, props). It is always defined, so a blocked
// or disabled tracker never breaks the site.
(function () {
  var KEY = "phc_wBScg3piq7CFSSUU4W8wxC2mmouVo7xxsvVQGDFuoWft";
  var HOST = "https://us.i.posthog.com"; // EU projects: https://eu.i.posthog.com

  var w = window, l = location, ls = null;
  w.hzTrack = function () {};
  try { ls = w.localStorage; } catch (e) {}

  if (/[?&]notrack\b/.test(l.search)) { try { ls.setItem("hz.notrack", "1"); } catch (e) {} }
  else if (/[?&]track\b/.test(l.search)) { try { ls.removeItem("hz.notrack"); } catch (e) {} }

  var optedOut = false;
  try { optedOut = ls.getItem("hz.notrack") === "1"; } catch (e) {}
  var local = l.protocol === "file:" || /^(localhost|127\.|\[::1\]|0\.0\.0\.0)/.test(l.hostname);
  if (optedOut || local || !/^phc_\w{20,}$/.test(KEY)) return;

  // official PostHog loader stub: queues calls until /static/array.js arrives
  !function (t, e) { var o, n, p, r; e.__SV || (w.posthog = e, e._i = [], e.init = function (i, s, a) { function g(t, e) { var o = e.split("."); 2 == o.length && (t = t[o[0]], e = o[1]), t[e] = function () { t.push([e].concat(Array.prototype.slice.call(arguments, 0))) } } (p = t.createElement("script")).type = "text/javascript", p.crossOrigin = "anonymous", p.async = !0, p.src = s.api_host.replace(".i.posthog.com", "-assets.i.posthog.com") + "/static/array.js", (r = t.getElementsByTagName("script")[0]).parentNode.insertBefore(p, r); var u = e; for (void 0 !== a ? u = e[a] = [] : a = "posthog", u.people = u.people || [], u.toString = function (t) { var e = "posthog"; return "posthog" !== a && (e += "." + a), t || (e += " (stub)"), e }, u.people.toString = function () { return u.toString(1) + ".people (stub)" }, o = "init capture register register_once register_for_session unregister unregister_for_session identify setPersonProperties reset get_distinct_id get_session_id get_session_replay_url startSessionRecording stopSessionRecording opt_in_capturing opt_out_capturing has_opted_out_capturing captureException".split(" "), n = 0; n < o.length; n++) g(u, o[n]); e._i.push([i, s, a]) }, e.__SV = 1) }(document, w.posthog || []);

  // hzOS is also a personal start page with notes and todos: no replays there
  var isHome = /^\/home\//.test(l.pathname);

  w.posthog.init(KEY, {
    api_host: HOST,
    defaults: "2026-08-30",
    person_profiles: "always",          // a profile for every visitor, so return visits add up
    capture_pageleave: true,            // time on page
    disable_session_recording: isHome,
    session_recording: { maskAllInputs: true },
  });
  w.posthog.register({ app: isHome ? "hzos" : l.pathname === "/" || l.pathname === "/index.html" ? "hzsh" : "other" });

  w.hzTrack = function (event, props) {
    try { w.posthog.capture(event, props); } catch (e) {}
  };
})();
