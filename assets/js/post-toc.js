(function () {
  "use strict";

  var TEX_SYMBOLS = {
    alpha: "α",
    beta: "β",
    gamma: "γ",
    delta: "δ",
    epsilon: "ε",
    varepsilon: "ε",
    eta: "η",
    theta: "θ",
    Theta: "Θ",
    lambda: "λ",
    Lambda: "Λ",
    mu: "μ",
    pi: "π",
    rho: "ρ",
    sigma: "σ",
    Sigma: "Σ",
    tau: "τ",
    phi: "φ",
    omega: "ω",
    Omega: "Ω",
    chi: "χ",
    Delta: "Δ"
  };

  function formatTex(tex) {
    return tex
      .replace(/\\[,;:!> ]/g, " ")
      .replace(/\\left|\\right/g, "")
      .replace(/\\frac\{([^{}]*)\}\{([^{}]*)\}/g, "$1/$2")
      .replace(/\\mathrm\{([^{}]*)\}/g, "$1")
      .replace(/\\text\{([^{}]*)\}/g, "$1")
      .replace(/\\([A-Za-z]+)/g, function (_, name) {
        return Object.prototype.hasOwnProperty.call(TEX_SYMBOLS, name) ? TEX_SYMBOLS[name] : name;
      })
      .replace(/\^\{([^{}]*)\}/g, "^$1")
      .replace(/[{}]/g, "")
      .replace(/\s+/g, " ")
      .trim();
  }

  function formatHeadingText(text) {
    return text
      .replace(/\$([^$]+)\$/g, function (_, tex) {
        return formatTex(tex);
      })
      .replace(/\u00a0/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function getHeadingText(heading) {
    var clone = heading.cloneNode(true);
    var junk = clone.querySelectorAll(
      ".MJX_Assistive_MathML, .MathJax_Preview, .MathJax_Processing, script, style"
    );
    for (var i = junk.length - 1; i >= 0; i--) {
      junk[i].parentNode.removeChild(junk[i]);
    }
    return formatHeadingText(clone.textContent || "");
  }

  function slugify(text) {
    return (
      text
        .toLowerCase()
        .replace(/[^\w\u4e00-\u9fff-]+/g, "-")
        .replace(/^-+|-+$/g, "") || "section"
    );
  }

  function initPostToc() {
    var article = document.querySelector(".blog-post");
    var toc = document.getElementById("post-toc");
    var layout = document.getElementById("note-page-layout");
    var list = document.getElementById("post-toc-list");
    var toggle = document.getElementById("post-toc-toggle");
    if (!article || !toc || !layout || !list || !toggle) {
      return;
    }

    var headingNodes = article.querySelectorAll("h2, h3");
    var headings = [];
    for (var i = 0; i < headingNodes.length; i++) {
      if (!headingNodes[i].closest(".post-toc")) {
        headings.push(headingNodes[i]);
      }
    }
    if (!headings.length) {
      return;
    }

    var links = [];
    var lastTopItem = null;
    var lastSublist = null;

    headings.forEach(function (heading) {
      var level = heading.tagName === "H2" ? 2 : 3;
      var label = getHeadingText(heading);
      if (!label) {
        return;
      }

      var id = heading.id;
      if (!id) {
        var base = slugify(label);
        id = base;
        var suffix = 2;
        while (document.getElementById(id)) {
          id = base + "-" + suffix;
          suffix += 1;
        }
        heading.id = id;
      }

      var item = document.createElement("li");
      item.className = "post-toc-item level-" + level;

      var link = document.createElement("a");
      link.className = "post-toc-link";
      link.href = "#" + id;
      link.textContent = label;
      link.title = label;
      item.appendChild(link);

      if (level === 2) {
        list.appendChild(item);
        lastTopItem = item;
        lastSublist = null;
      } else if (lastTopItem) {
        if (!lastSublist) {
          lastSublist = document.createElement("ol");
          lastSublist.className = "post-toc-list post-toc-sublist";
          lastTopItem.appendChild(lastSublist);
        }
        lastSublist.appendChild(item);
      } else {
        list.appendChild(item);
      }

      links.push({ link: link, heading: heading });
    });

    if (!links.length) {
      return;
    }

    toc.hidden = false;
    layout.classList.add("has-toc");

    var desktop = window.matchMedia("(min-width: 1200px)");
    var lastDesktop = desktop.matches;

    function applyViewportState() {
      lastDesktop = desktop.matches;
      if (desktop.matches) {
        toc.classList.add("is-open");
        toggle.setAttribute("aria-expanded", "true");
        toggle.setAttribute("tabindex", "-1");
      } else {
        toc.classList.remove("is-open");
        toggle.setAttribute("aria-expanded", "false");
        toggle.removeAttribute("tabindex");
      }
    }

    function handleViewportResize() {
      if (desktop.matches !== lastDesktop) {
        applyViewportState();
      }
    }

    applyViewportState();
    if (desktop.addEventListener) {
      desktop.addEventListener("change", applyViewportState);
    } else if (desktop.addListener) {
      desktop.addListener(applyViewportState);
    }

    toggle.addEventListener("click", function () {
      if (desktop.matches) {
        return;
      }
      var isOpen = toc.classList.toggle("is-open");
      toggle.setAttribute("aria-expanded", isOpen ? "true" : "false");
    });

    var activeLink = null;
    function setActive(entry) {
      if (activeLink === entry) {
        return;
      }
      if (activeLink) {
        activeLink.link.classList.remove("is-active");
        activeLink.link.removeAttribute("aria-current");
      }
      activeLink = entry;
      if (entry) {
        entry.link.classList.add("is-active");
        entry.link.setAttribute("aria-current", "location");
      }
    }

    var ticking = false;
    function updateActive() {
      ticking = false;
      var current = links[0];
      for (var j = 0; j < links.length; j++) {
        if (links[j].heading.getBoundingClientRect().top <= 170) {
          current = links[j];
        } else {
          break;
        }
      }
      var doc = document.documentElement;
      if (window.innerHeight + window.pageYOffset >= doc.scrollHeight - 4) {
        current = links[links.length - 1];
      }
      setActive(current);
    }

    function requestActiveUpdate() {
      if (ticking) {
        return;
      }
      ticking = true;
      window.requestAnimationFrame(updateActive);
    }

    window.addEventListener("scroll", requestActiveUpdate, { passive: true });
    window.addEventListener("resize", function () {
      handleViewportResize();
      requestActiveUpdate();
    });
    window.addEventListener("load", requestActiveUpdate);
    updateActive();

    links.forEach(function (entry) {
      entry.link.addEventListener("click", function (event) {
        if (
          event.defaultPrevented ||
          event.button !== 0 ||
          event.metaKey ||
          event.ctrlKey ||
          event.shiftKey ||
          event.altKey
        ) {
          return;
        }
        event.preventDefault();
        var reduceMotion =
          window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        entry.heading.scrollIntoView({
          behavior: reduceMotion ? "auto" : "smooth",
          block: "start"
        });
        if (window.history && window.history.pushState) {
          window.history.pushState(null, "", "#" + entry.heading.id);
        } else {
          window.location.hash = entry.heading.id;
        }
        setActive(entry);
      });
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initPostToc);
  } else {
    initPostToc();
  }
})();
