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

    // data-tags is the single source of truth for a card's tags
    function cardTags(card) {
      return (card.getAttribute("data-tags") || "").split(",").map(norm).filter(Boolean);
    }
    // true if the term matches the start of the tag or of any word inside it ("nine inch" -> "nine inch nails")
    function wordStarts(tag, term) {
      var t = " " + tag.replace(/-/g, " "), q = " " + term.replace(/-/g, " ");
      return t.indexOf(q) !== -1;
    }

    if (searchInput && cards.length) {
      // tag frequency, used for the suggestion chips
      var freq = {};
      cards.forEach(function (c) { cardTags(c).forEach(function (t) { freq[t] = (freq[t] || 0) + 1; }); });
      var allTags = Object.keys(freq).sort(function (a, b) { return freq[b] - freq[a] || (a < b ? -1 : 1); });

      // suggestion chips (real buttons, replaces the native <datalist> popup)
      var bar = searchInput.closest(".search-filter-bar");
      var chips = document.createElement("div");
      chips.className = "tag-suggestions";
      chips.setAttribute("role", "group");
      chips.setAttribute("aria-label", "Suggested tags");
      if (bar) bar.insertAdjacentElement("afterend", chips);

      var terms = function () {
        return searchInput.value.split(",").map(norm).filter(Boolean);
      };

      var renderChips = function () {
        var raw = searchInput.value;
        var parts = raw.split(",");
        var current = norm(parts[parts.length - 1]);
        var chosen = terms();
        var list = allTags.filter(function (t) {
          return chosen.indexOf(t) === -1 && (current === "" || wordStarts(t, current));
        }).slice(0, current === "" ? 10 : 8);
        chips.textContent = "";
        chips.hidden = list.length === 0;
        if (!list.length) return;
        var lead = document.createElement("span");
        lead.className = "filter-label";
        lead.textContent = current === "" ? "Popular tags:" : "Matching tags:";
        chips.appendChild(lead);
        list.forEach(function (t) {
          var b = document.createElement("button");
          b.type = "button"; b.className = "suggest-chip"; b.textContent = t;
          b.addEventListener("click", function () {
            parts[parts.length - 1] = t;
            var chosenTerms = parts.map(norm).filter(Boolean);
            searchInput.value = chosenTerms.join(", ");
            filterByTags(searchInput.value);
            searchInput.focus();
          });
          chips.appendChild(b);
        });
      };

      var filterByTags = function (raw) {
        var ts = raw.split(",").map(norm).filter(Boolean);
        var visible = 0;
        cards.forEach(function (card) {
          var tags = cardTags(card);
          var title = ((card.querySelector(".card-title") || {}).textContent || "").toLowerCase();
          var match = ts.every(function (term) {
            return tags.some(function (t) { return wordStarts(t, term); }) ||
                   (term.length >= 2 && title.indexOf(term) !== -1);
          });
          card.hidden = !match;
          if (match) visible++;
        });
        document.querySelectorAll("[data-searchable]").forEach(function (sec) {
          var inSec = sec.querySelectorAll(".post-card");
          if (inSec.length && sec.tagName === "SECTION") {
            sec.hidden = !Array.prototype.some.call(inSec, function (c) { return !c.hidden; });
          }
        });
        if (status) {
          status.textContent = ts.length === 0 ? "" :
            visible === 0 ? "No matching articles or artists found." :
            "Showing " + visible + " matching " + (visible === 1 ? "result" : "results") + ".";
        }
        renderChips();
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
          var q = new URLSearchParams((a.getAttribute("href") || "").split("?")[1] || "");
          var t = (q.get("tag") || a.textContent).trim();
          searchInput.value = t; filterByTags(t);
          searchInput.scrollIntoView({ behavior: "smooth", block: "center" });
          searchInput.focus({ preventScroll: true });
        });
      });
      var params = new URLSearchParams(window.location.search);
      var initial = params.get("tag") || params.get("q");
      if (initial) { searchInput.value = initial; filterByTags(initial); } else { renderChips(); }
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
