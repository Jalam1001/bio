/* Expand/collapse helpers for the bio pages. Pages work without this file. */
(function () {
  var all = function () { return document.querySelectorAll("details"); };
  var tools = document.querySelectorAll(".toolbar");
  tools.forEach(function (t) { t.hidden = false; });
  document.querySelectorAll("[data-expand]").forEach(function (b) {
    b.addEventListener("click", function () {
      var open = b.getAttribute("data-expand") === "all";
      all().forEach(function (d) { d.open = open; });
    });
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
