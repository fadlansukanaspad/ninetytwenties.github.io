/* 9020s — shared behaviour (nav, tag search, discography filter, suggest form) */
(function () {
  "use strict";

  /* ---------- Mobile nav ---------- */
  var burger = document.getElementById("nav-toggle");
  var navList = document.getElementById("primary-nav");

  function setMenu(open) {
    if (!burger || !navList) return;
    navList.classList.toggle("is-open", open);
    burger.setAttribute("aria-expanded", String(open));
    burger.textContent = open ? "\u2715" : "\u2261";
    burger.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  }
  if (burger && navList) {
    burger.addEventListener("click", function () {
      setMenu(burger.getAttribute("aria-expanded") !== "true");
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && burger.getAttribute("aria-expanded") === "true") {
        setMenu(false);
        burger.focus();
      }
    });
    window.addEventListener("resize", function () {
      if (window.innerWidth > 760) setMenu(false);
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    var norm = function (s) { return s.trim().toLowerCase().replace(/^#/, ""); };

    /* ---------- Keyword / tag search (list pages) ---------- */
    var searchInput = document.getElementById("keyword-search");
    var clearBtn = document.getElementById("clear-search");
    var status = document.getElementById("search-status");
    var cards = document.querySelectorAll("[data-searchable] .post-card");

    function cardTags(card) {
      var attr = (card.getAttribute("data-tags") || "").split(",").map(norm).filter(Boolean);
      var pills = Array.prototype.map.call(card.querySelectorAll(".tag"), function (el) { return norm(el.textContent); });
      return Array.from(new Set(attr.concat(pills)));
    }

    if (searchInput && cards.length) {
      // build <datalist> of real tags
      var all = new Set();
      cards.forEach(function (c) { cardTags(c).forEach(function (t) { all.add(t); }); });
      var dl = document.createElement("datalist");
      dl.id = "existing-tags-list";
      Array.from(all).sort().forEach(function (t) {
        var o = document.createElement("option"); o.value = t; dl.appendChild(o);
      });
      document.body.appendChild(dl);
      searchInput.setAttribute("list", dl.id);

      var filterByTags = function (raw) {
        var terms = raw.split(",").map(norm).filter(Boolean);
        var visible = 0;
        cards.forEach(function (card) {
          var tags = cardTags(card);
          var title = (card.querySelector("h3") || {}).textContent || "";
          var match = terms.every(function (term) {
            return tags.some(function (t) { return t === term || (term.length >= 3 && t.indexOf(term) === 0); }) ||
                   (term.length >= 3 && title.toLowerCase().indexOf(term) !== -1);
          });
          card.hidden = !match;
          if (match) visible++;
        });
        document.querySelectorAll("[data-searchable]").forEach(function (sec) {
          var inSec = sec.querySelectorAll(".post-card");
          if (inSec.length) {
            sec.hidden = !Array.prototype.some.call(inSec, function (c) { return !c.hidden; });
          }
        });
        if (status) {
          status.textContent = terms.length === 0 ? "" :
            visible === 0 ? "No matching articles or artists found." :
            "Showing " + visible + " matching " + (visible === 1 ? "result" : "results") + ".";
        }
      };

      searchInput.addEventListener("input", function (e) { filterByTags(e.target.value); });
      if (clearBtn) {
        clearBtn.addEventListener("click", function () {
          searchInput.value = ""; filterByTags(""); searchInput.focus();
        });
      }
      // tag links filter in place on pages that have a search bar
      document.querySelectorAll("a.tag").forEach(function (a) {
        a.addEventListener("click", function (e) {
          e.preventDefault();
          var t = a.textContent.replace(/^#/, "").trim();
          searchInput.value = t; filterByTags(t);
          searchInput.scrollIntoView({ behavior: "smooth", block: "center" });
          searchInput.focus({ preventScroll: true });
        });
      });
      var params = new URLSearchParams(window.location.search);
      var initial = params.get("tag") || params.get("q");
      if (initial) { searchInput.value = initial; filterByTags(initial); }
    }
    // pages without a search bar: tag links already point at index.html?tag=…

    /* ---------- Discography filter buttons (artist profiles) ---------- */
    var filterBtns = document.querySelectorAll(".tag-btn");
    var albums = document.querySelectorAll("[data-discography] .post-card");
    if (filterBtns.length && albums.length) {
      var fstatus = document.getElementById("filter-status");
      filterBtns.forEach(function (btn) {
        btn.addEventListener("click", function () {
          filterBtns.forEach(function (b) { b.setAttribute("aria-pressed", "false"); });
          btn.setAttribute("aria-pressed", "true");
          var sel = btn.getAttribute("data-filter").toLowerCase();
          var n = 0;
          albums.forEach(function (card) {
            var tags = (card.getAttribute("data-tags") || "").toLowerCase().split(",").map(norm);
            var show = sel === "all" || tags.indexOf(sel) !== -1;
            card.hidden = !show; if (show) n++;
          });
          document.querySelectorAll("[data-discography] .subgroup").forEach(function (g) {
            g.hidden = !Array.prototype.some.call(g.querySelectorAll(".post-card"), function (c) { return !c.hidden; });
          });
          if (fstatus) fstatus.textContent = "Showing " + n + (n === 1 ? " release" : " releases") + (sel === "all" ? "." : " tagged " + sel + ".");
        });
      });
    }

    /* ---------- Suggest form ---------- */
    var form = document.getElementById("suggestForm");
    var feedback = document.getElementById("form-feedback");
    if (form && feedback) {
      form.addEventListener("submit", function (e) {
        e.preventDefault();
        feedback.textContent = "Thanks! Your suggestion has been logged for our next issue.";
        feedback.classList.add("is-visible");
        form.reset();
        feedback.setAttribute("tabindex", "-1");
        feedback.focus();
      });
    }
  });
})();
