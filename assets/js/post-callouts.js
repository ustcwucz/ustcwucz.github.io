(function () {
  "use strict";

  var TYPE_INFO = {
    note: { title: "说明", icon: "pencil" },
    tip: { title: "提示", icon: "flame" },
    warning: { title: "注意", icon: "triangle" },
    important: { title: "重要", icon: "circle-alert" },
    info: { title: "信息", icon: "info" },
    todo: { title: "待办", icon: "check" },
    success: { title: "完成", icon: "check" },
    question: { title: "思考", icon: "help" },
    danger: { title: "危险", icon: "x" },
    failure: { title: "失败", icon: "x" },
    bug: { title: "问题", icon: "circle-alert" },
    example: { title: "示例", icon: "info" },
    quote: { title: "引用", icon: "quote" },
    cite: { title: "出处", icon: "quote" }
  };

  var ICONS = {
    pencil:
      "<svg viewBox='0 0 24 24' aria-hidden='true' focusable='false'><path d='M12 20h9'/><path d='M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z'/></svg>",
    flame:
      "<svg viewBox='0 0 24 24' aria-hidden='true' focusable='false'><path d='M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z'/></svg>",
    triangle:
      "<svg viewBox='0 0 24 24' aria-hidden='true' focusable='false'><path d='m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z'/><path d='M12 9v4'/><path d='M12 17h.01'/></svg>",
    "circle-alert":
      "<svg viewBox='0 0 24 24' aria-hidden='true' focusable='false'><circle cx='12' cy='12' r='10'/><line x1='12' x2='12' y1='8' y2='12'/><line x1='12' x2='12.01' y1='16' y2='16'/></svg>",
    info:
      "<svg viewBox='0 0 24 24' aria-hidden='true' focusable='false'><circle cx='12' cy='12' r='10'/><path d='M12 16v-4'/><path d='M12 8h.01'/></svg>",
    check:
      "<svg viewBox='0 0 24 24' aria-hidden='true' focusable='false'><circle cx='12' cy='12' r='10'/><path d='m9 12 2 2 4-4'/></svg>",
    help:
      "<svg viewBox='0 0 24 24' aria-hidden='true' focusable='false'><circle cx='12' cy='12' r='10'/><path d='M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3'/><path d='M12 17h.01'/></svg>",
    x:
      "<svg viewBox='0 0 24 24' aria-hidden='true' focusable='false'><circle cx='12' cy='12' r='10'/><path d='m15 9-6 6'/><path d='m9 9 6 6'/></svg>",
    quote:
      "<svg viewBox='0 0 24 24' aria-hidden='true' focusable='false'><path d='M3 21c3 0 7-1 7-8V5c0-1.25-.756-2.017-2-2H4c-1.25 0-2 .75-2 1.972V11c0 1.25.75 2 2 2 1 0 1 0 1 1v1c0 1-1 2-2 2s-1 .008-1 1.031V20c0 1 0 1 1 1z'/><path d='M15 21c3 0 7-1 7-8V5c0-1.25-.757-2.017-2-2h-4c-1.25 0-2 .75-2 1.972V11c0 1.25.75 2 2 2h.75c0 2.25.25 4-2.75 4v3c0 1 0 1 1 1z'/></svg>"
  };

  function cleanHeading(text) {
    return (text || "").replace(/\s+/g, " ").trim().replace(/[：:]\s*$/, "").trim();
  }

  function enhanceCallouts() {
    var blockquotes = document.querySelectorAll(".blog-post blockquote");

    Array.prototype.forEach.call(blockquotes, function (blockquote) {
      if (blockquote.classList.contains("callout")) {
        return;
      }

      var first = blockquote.firstElementChild;
      if (!first || first.tagName !== "P") {
        return;
      }

      var source = (first.textContent || "").trim();
      var match = source.match(/^\[!([A-Za-z0-9_-]+)\]([+-]?)(?:\s+([\s\S]*))?$/);
      if (!match) {
        return;
      }

      var type = match[1].toLowerCase();
      var info = TYPE_INFO[type] || {
        title: type.charAt(0).toUpperCase() + type.slice(1),
        icon: "info"
      };
      var customTitle = (match[3] || "").trim();
      var next = first.nextElementSibling;
      var headingTitle = "";

      // Obsidian custom callout titles like "> [!NOTE]" followed by "###### 说明："
      if (next && /^H[1-6]$/.test(next.tagName)) {
        var candidate = cleanHeading(next.textContent);
        if (candidate && candidate.length <= 40) {
          headingTitle = candidate;
          blockquote.removeChild(next);
        }
      }

      var title = document.createElement("div");
      title.className = "callout-title";

      var icon = document.createElement("span");
      icon.className = "callout-icon";
      icon.setAttribute("aria-hidden", "true");
      icon.innerHTML = ICONS[info.icon] || ICONS.info;

      var label = document.createElement("span");
      label.className = "callout-title-text";
      label.textContent = customTitle || headingTitle || info.title;

      title.appendChild(icon);
      title.appendChild(label);
      blockquote.classList.add("callout", "callout-" + type);
      blockquote.setAttribute("data-callout", type);
      blockquote.insertBefore(title, first);
      blockquote.removeChild(first);
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", enhanceCallouts);
  } else {
    enhanceCallouts();
  }
})();
