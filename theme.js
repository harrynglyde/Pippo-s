"use strict";

(() => {
  const key = "pippo-site-theme";
  const system = window.matchMedia("(prefers-color-scheme: dark)");
  const offline = location.protocol === "file:";
  const valid = value => value === "dark" || value === "light" ? value : null;
  const readPreference = () => {
    try { return valid(localStorage.getItem(key)); }
    catch { return null; }
  };

  // File URLs can have separate storage for each page. Carry the choice in local navigation.
  const linkedTheme = offline ? valid(new URLSearchParams(location.search).get("theme")) : null;
  let preference = linkedTheme ?? readPreference();
  let toggle;

  function apply() {
    const theme = preference ?? (system.matches ? "dark" : "light");
    document.documentElement.dataset.theme = theme;
    if (!toggle) return;
    const dark = theme === "dark";
    toggle.setAttribute("aria-pressed", String(dark));
    toggle.title = dark ? "Switch to light mode" : "Switch to dark mode";
  }

  apply();
  system.addEventListener("change", apply);
  window.addEventListener("storage", event => {
    if (event.key === key) {
      preference = valid(event.newValue);
      apply();
    }
  });

  document.addEventListener("DOMContentLoaded", () => {
    toggle = document.querySelector(".theme-toggle");
    if (!toggle) return;
    toggle.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path class="theme-moon" d="M20.9 13.2A9 9 0 0 1 10.8 3.1 9 9 0 1 0 20.9 13.2Z"/><g class="theme-sun"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19m0-14-1.5 1.5m-11 11L5 19"/></g></svg>';
    toggle.hidden = false;
    apply();

    if (offline) {
      document.addEventListener("click", event => {
        const link = event.target.closest("a[href]");
        if (!link || !preference || !/^(?:index|try|privacy|safety|support)\.html(?:[?#]|$)/.test(link.getAttribute("href"))) return;
        const destination = new URL(link.href);
        destination.searchParams.set("theme", preference);
        link.href = destination.pathname.split("/").at(-1) + destination.search + destination.hash;
      });
    }

    toggle.addEventListener("click", () => {
      preference = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
      try { localStorage.setItem(key, preference); } catch { /* The page can still switch themes. */ }
      if (offline && new URLSearchParams(location.search).has("theme")) {
        const url = new URL(location.href);
        url.searchParams.set("theme", preference);
        try { history.replaceState(null, "", url); } catch { /* File URL history support varies. */ }
      }
      apply();
    });
  });
})();
