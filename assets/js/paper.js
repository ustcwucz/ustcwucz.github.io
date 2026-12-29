(function () {
  "use strict";

  function normalizePath(value) {
    var path = value || "/";
    path = path.replace(/\/index\.html?$/i, "/").replace(/\.html?$/i, "");
    if (path.length > 1) {
      path = path.replace(/\/+$/, "");
    }
    return path || "/";
  }

  function markActiveNav() {
    var isPost = document.body.classList.contains("layout-post");
    var current = normalizePath(window.location.pathname);
    var links = document.querySelectorAll(".paper-nav .nav-link[href]");

    Array.prototype.forEach.call(links, function (link) {
      var href = link.getAttribute("href") || "";
      if (!href || href.charAt(0) === "#" || link.id === "nav-search-link") {
        return;
      }
      var target = normalizePath(href);
      var active = current === target || (isPost && target === "/notes");
      if (active) {
        link.classList.add("is-active");
        link.setAttribute("aria-current", "page");
      } else {
        link.classList.remove("is-active");
        link.removeAttribute("aria-current");
      }
    });
  }

  function wrapTables() {
    var tables = document.querySelectorAll(".blog-post table");
    Array.prototype.forEach.call(tables, function (table) {
      var parent = table.parentElement;
      if (!parent || parent.classList.contains("table-scroll")) {
        return;
      }
      var wrapper = document.createElement("div");
      wrapper.className = "table-scroll";
      wrapper.setAttribute("role", "region");
      wrapper.setAttribute("aria-label", "表格（可横向滚动）");
      wrapper.setAttribute("tabindex", "0");
      parent.insertBefore(wrapper, table);
      wrapper.appendChild(table);
    });
  }

  function initPaper() {
    markActiveNav();
    wrapTables();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initPaper);
  } else {
    initPaper();
  }
})();
