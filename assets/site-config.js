/* ==========================================================================
   XiaoShu Lab · Site Configuration (Edit this single file before deploying!)
   ========================================================================== */
window.XIAOSHU_LAB_CONFIG = {
  // Displayed on generated receipts, fortune cards, and firework postcards.
  // Replace with your own domain once live, e.g. "lab.yourdomain.com"
  domainLabel: "LR-SHUR.GITHUB.IO",
  siteSubtitle: "数字治愈与效率实验室",

  // Relative base URL for the 7 zero-upload practical browser utilities.
  // - Local workspace preview: "../StudioWebsite_CloudflarePages/tools/"
  // - Unified own-server deployment (via deploy/nginx.conf): "/tools/"
  // Leave as "auto" to automatically detect local file:// vs server http(s)://
  toolsBaseUrl: "auto",

  // Optional link to the Studio desktop software showcase page
  studioHomeUrl: "auto",

  // Optional link to the 25-page pSEO evergreen reference guides hub
  guidesHomeUrl: "auto"
};

(function initLabConfig() {
  var cfg = window.XIAOSHU_LAB_CONFIG;
  var isFile = window.location.protocol === "file:";
  var isLocalMerged =
    window.location.hostname === "127.0.0.1" ||
    window.location.hostname === "localhost";

  if (cfg.toolsBaseUrl === "auto") {
    // When running via file:// or local workspace parent server, point to sibling folder;
    // when deployed on a real domain with deploy/nginx.conf, point to /tools/
    if (isFile) {
      cfg.resolvedToolsBase = "../StudioWebsite_CloudflarePages/tools/";
      cfg.resolvedStudioHome = "../StudioWebsite_CloudflarePages/index.html";
      cfg.resolvedGuidesHome = "../十路深水区研究与资产/05_自有域名SEO与程序化长尾流量站实战全案/generated_guides/index.html";
    } else if (isLocalMerged && window.location.pathname.indexOf("/apps/") === -1) {
      cfg.resolvedToolsBase = "/tools/";
      cfg.resolvedStudioHome = "/studio/";
      cfg.resolvedGuidesHome = "/guides/";
    } else {
      cfg.resolvedToolsBase = "/tools/";
      cfg.resolvedStudioHome = "/studio/";
      cfg.resolvedGuidesHome = "/guides/";
    }
  } else {
    cfg.resolvedToolsBase = cfg.toolsBaseUrl;
    cfg.resolvedStudioHome =
      cfg.studioHomeUrl === "auto" ? "/studio/" : cfg.studioHomeUrl;
    cfg.resolvedGuidesHome =
      cfg.guidesHomeUrl === "auto" ? "/guides/" : cfg.guidesHomeUrl;
  }

  // If hosted on a real custom domain, show the clean hostname on receipts automatically
  if (
    cfg.domainLabel === "XIAOSHU LAB" &&
    window.location.hostname &&
    window.location.hostname !== "localhost" &&
    window.location.hostname !== "127.0.0.1"
  ) {
    cfg.domainLabel = window.location.hostname.toUpperCase();
  }
})();
