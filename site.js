/* Expand/collapse helpers for the bio pages. Pages work without this file. */
(function () {
  var all = function () { return document.querySelectorAll("details"); };
  var tools = document.querySelectorAll(".toolbar");
  tools.forEach(function (t) { t.hidden = false; });
  document.querySelectorAll("[data-expand-toggle]").forEach(function (b) {
    var expanded = function () {
      var items = Array.prototype.slice.call(all());
      return items.length > 0 && items.every(function (d) { return d.open; });
    };
    var sync = function () {
      var open = expanded();
      b.textContent = open ? "Collapse all" : "Expand all";
      b.setAttribute("aria-expanded", open ? "true" : "false");
    };
    b.addEventListener("click", function () {
      var open = !expanded();
      all().forEach(function (d) { d.open = open; });
      sync();
    });
    document.addEventListener("toggle", sync, true);
    sync();
  });
  var was = [];
  window.addEventListener("beforeprint", function () {
    was = [];
    all().forEach(function (d) { was.push(d.open); d.open = true; });
  });
  window.addEventListener("afterprint", function () {
    all().forEach(function (d, i) { d.open = was[i]; });
  });
  function reveal() {
    var h = location.hash && document.getElementById(decodeURIComponent(location.hash.slice(1)));
    for (var e = h; e; e = e.parentElement) if (e.tagName === "DETAILS") e.open = true;
    if (h) h.scrollIntoView();
  }
  window.addEventListener("hashchange", reveal);
  reveal();
})();

/* Progressive Web App: service worker registration, update checks and the discreet Install App button. */
(function () {
  var script = document.querySelector('script[src$="site.js"]');
  var base = script ? script.src.replace(/site\.js.*$/, "") : "./" ;

  if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1")) {
    window.addEventListener("load", function () {
      navigator.serviceWorker.register(base + "sw.js", { scope: base, updateViaCache: "none" }).then(function (reg) {
        reg.update().catch(function () {});
        document.addEventListener("visibilitychange", function () {
          if (document.visibilityState === "visible") reg.update().catch(function () {});
        });
      }).catch(function () {});
    });
    // When an updated worker takes control, do not reload the page under the reader;
    // the new version is used from the next navigation.
    navigator.serviceWorker.addEventListener("controllerchange", function () {
      document.documentElement.setAttribute("data-sw-updated", "true");
    });
  }

  var buttons = document.querySelectorAll("[data-install]");
  if (!buttons.length) return;
  var deferredPrompt = null;
  var standalone = (window.matchMedia && (window.matchMedia("(display-mode: standalone)").matches || window.matchMedia("(display-mode: fullscreen)").matches || window.matchMedia("(display-mode: minimal-ui)").matches)) || navigator.standalone === true;
  function show(on) { buttons.forEach(function (b) { b.hidden = !on; }); }
  window.addEventListener("beforeinstallprompt", function (e) {
    e.preventDefault();
    deferredPrompt = e;
    if (!standalone) show(true);
  });
  buttons.forEach(function (b) {
    b.addEventListener("click", function () {
      if (!deferredPrompt) return;
      var p = deferredPrompt;
      deferredPrompt = null;
      show(false);
      p.prompt();
      if (p.userChoice && p.userChoice.then) p.userChoice.then(function () {}, function () {});
    });
  });
  window.addEventListener("appinstalled", function () { deferredPrompt = null; show(false); });
})();
