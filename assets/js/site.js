/* Shared lightweight interactions for XiaoShu Studio static site (zero dependencies) */
(function () {
  "use strict";

  // 1. Mobile navigation drawer
  var navToggle = document.getElementById("navToggle");
  var mobileNav = document.getElementById("mobileNav");
  if (navToggle && mobileNav) {
    navToggle.addEventListener("click", function () {
      var open = mobileNav.classList.toggle("is-open");
      navToggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
    mobileNav.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", function () {
        mobileNav.classList.remove("is-open");
        navToggle.setAttribute("aria-expanded", "false");
      });
    });
  }

  // 2. Toast helper
  var toastTimer = null;
  window.showStudioToast = function (message) {
    var toast = document.getElementById("studioToast");
    if (!toast) {
      toast = document.createElement("div");
      toast.id = "studioToast";
      toast.className = "toast";
      toast.setAttribute("role", "status");
      toast.setAttribute("aria-live", "polite");
      document.body.appendChild(toast);
    }
    toast.textContent = message;
    toast.classList.add("is-visible");
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toast.classList.remove("is-visible");
    }, 2400);
  };

  // 3. Copy-to-clipboard buttons
  document.addEventListener("click", function (e) {
    var btn = e.target.closest("[data-copy]");
    if (!btn) return;
    var text = btn.getAttribute("data-copy");
    if (!text) return;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(
        function () {
          window.showStudioToast("已复制到剪贴板");
        },
        function () {
          fallbackCopy(text);
        }
      );
    } else {
      fallbackCopy(text);
    }
  });

  function fallbackCopy(text) {
    var ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand("copy");
      window.showStudioToast("已复制到剪贴板");
    } catch (err) {
      window.showStudioToast("复制失败，请手动选中复制");
    }
    document.body.removeChild(ta);
  }

  // 4. Screenshot view switcher inside product cards
  document.querySelectorAll("[data-shot-group]").forEach(function (group) {
    var groupId = group.getAttribute("data-shot-group");
    var img = document.querySelector('[data-shot-target="' + groupId + '"]');
    var caption = document.querySelector('[data-shot-caption="' + groupId + '"]');
    if (!img) return;
    group.querySelectorAll(".shot-tab").forEach(function (tab) {
      tab.addEventListener("click", function () {
        group.querySelectorAll(".shot-tab").forEach(function (t) {
          t.classList.remove("is-active");
        });
        tab.classList.add("is-active");
        var src = tab.getAttribute("data-src");
        var cap = tab.getAttribute("data-caption");
        if (src) img.setAttribute("src", src);
        if (caption && cap) caption.textContent = cap;
      });
    });
  });

  // 5. Generic Modal trigger & dismissal
  document.addEventListener("click", function (e) {
    var trigger = e.target.closest("[data-modal-open]");
    if (trigger) {
      var modalId = trigger.getAttribute("data-modal-open");
      var modal = document.getElementById(modalId);
      if (modal) {
        modal.classList.add("is-open");
        document.body.style.overflow = "hidden";
      }
      return;
    }

    var closeBtn = e.target.closest("[data-modal-close]");
    if (closeBtn) {
      var backdrop = closeBtn.closest(".modal-backdrop");
      if (backdrop) {
        backdrop.classList.remove("is-open");
        document.body.style.overflow = "";
      }
      return;
    }

    if (e.target.classList && e.target.classList.contains("modal-backdrop")) {
      e.target.classList.remove("is-open");
      document.body.style.overflow = "";
    }
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") {
      document.querySelectorAll(".modal-backdrop.is-open").forEach(function (m) {
        m.classList.remove("is-open");
      });
      document.body.style.overflow = "";
    }
  });
})();
