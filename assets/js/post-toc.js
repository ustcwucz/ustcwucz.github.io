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
    prime: "′",
    quad: " ",
    qquad: " ",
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
    Delta: "Δ",
    to: "→",
    rightarrow: "→",
    leftarrow: "←",
    Rightarrow: "⇒",
    times: "×",
    cdot: "·",
    pm: "±",
    mp: "∓",
    le: "≤",
    leq: "≤",
    ge: "≥",
    geq: "≥",
    ne: "≠",
    neq: "≠",
    approx: "≈",
    equiv: "≡",
    in: "∈",
    notin: "∉",
    subset: "⊂",
    subseteq: "⊆",
    cup: "∪",
    cap: "∩",
    forall: "∀",
    exists: "∃",
    partial: "∂",
    nabla: "∇",
    sum: "∑",
    prod: "∏",
    int: "∫",
    infty: "∞",
    lim: "lim",
    sin: "sin",
    cos: "cos",
    tan: "tan",
    log: "log",
    ln: "ln",
    exp: "exp",
    det: "det",
    max: "max",
    min: "min"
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

  /* 只给真正超出正文宽度的公式加横向滚动容器，
     普通行内公式保持原生排版，不出现多余滚动条 */
  function fitMathFormulas() {
    var article = document.querySelector(".blog-post");
    if (!article) {
      return;
    }
    var containers = article.querySelectorAll("mjx-container");
    if (!containers.length) {
      return;
    }
    for (var i = 0; i < containers.length; i++) {
      var el = containers[i];
      el.classList.remove("mjx-overflow");
      /* 按公式所在的块级容器计算可用宽度：列表、提示块和表格单元格
         都有内边距，不能统一按正文宽度判断 */
      var parent = el.parentElement;
      while (parent && parent !== article) {
        var parentDisplay = window.getComputedStyle(parent).display;
        if (parentDisplay !== "inline" && parentDisplay !== "contents") {
          break;
        }
        parent = parent.parentElement;
      }
      if (!parent) {
        parent = article;
      }
      var parentStyle = window.getComputedStyle(parent);
      var padLeft = parseFloat(parentStyle.paddingLeft) || 0;
      var padRight = parseFloat(parentStyle.paddingRight) || 0;
      var available = parent.clientWidth - padLeft - padRight;
      var parentRight = parent.getBoundingClientRect().right - padRight;
      var math = el.querySelector("mjx-math");
      var natural = math
        ? math.getBoundingClientRect().width
        : el.getBoundingClientRect().width;
      var rect = el.getBoundingClientRect();
      if (natural > available + 1 || rect.right > parentRight + 2) {
        el.classList.add("mjx-overflow");
      }
    }
  }

  function fitMathWhenReady(attempt) {
    var tries = attempt || 0;
    if (document.querySelector(".blog-post mjx-container") && window.MathJax && window.MathJax.startup && window.MathJax.startup.promise) {
      window.MathJax.startup.promise.then(fitMathFormulas).catch(function () { fitMathFormulas(); });
      return;
    }
    if (!window.MathJax && tries >= 60) {
      return;
    }
    if (tries < 100) {
      window.setTimeout(function () { fitMathWhenReady(tries + 1); }, 150);
    }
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
    var activeParentItem = null;
    function setActive(entry) {
      if (activeLink === entry) {
        return;
      }
      if (activeLink) {
        activeLink.link.classList.remove("is-active");
        activeLink.link.removeAttribute("aria-current");
      }
      if (activeParentItem) {
        activeParentItem.classList.remove("is-ancestor");
        activeParentItem = null;
      }
      activeLink = entry;
      if (entry) {
        entry.link.classList.add("is-active");
        entry.link.setAttribute("aria-current", "location");
        var item = entry.link.parentElement;
        if (item && item.classList.contains("level-3")) {
          var parentItem = item.parentElement && item.parentElement.closest(".post-toc-item.level-2");
          if (parentItem) {
            parentItem.classList.add("is-ancestor");
            activeParentItem = parentItem;
          }
        }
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
      fitMathFormulas();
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
  if (document.getElementById("MathJax-script")) {
    fitMathWhenReady(0);
  }
})();
