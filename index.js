// Robust navigation script — works with buttons (ids), <li data-section>, nav button, or nav a
document.addEventListener("DOMContentLoaded", () => {
  // ---------- helpers ----------
  const log = (...args) => console.log("[nav]", ...args);
  const warn = (...args) => console.warn("[nav]", ...args);
  const capitalize = s => (s ? s[0].toUpperCase() + s.slice(1) : s);

  // try to find a main content node (many possible selectors)
  const mainSelectors = ["#main-content", "#content", "main#main-content", "main", "body"];
  let main = mainSelectors.map(s => document.querySelector(s)).find(Boolean);
  if (!main) {
    // fallback: create a main element
    main = document.createElement("main");
    main.id = "main-content";
    document.body.appendChild(main);
    log("Created fallback <main id=\"main-content\">");
  }

  // ensure fade transition exists for dynamic content
  if (!main.style.transition) main.style.transition = "opacity 0.25s ease";

  // ---------- find nav items (many patterns supported) ----------
  const navCandidates = [];

  // 1) specific ids (common from examples)
  const idMap = {
    dashboard: "dashboard-btn",
    wellness: "wellness-btn",
    learning: "learning-btn",
    community: "community-btn",
  };
  Object.entries(idMap).forEach(([section, id]) => {
    const el = document.getElementById(id);
    if (el) navCandidates.push({ el, section });
  });

  // 2) elements with data-section inside any <nav>
  document.querySelectorAll("nav [data-section]").forEach(el => {
    const section = (el.getAttribute("data-section") || "").trim().toLowerCase();
    if (section) navCandidates.push({ el, section });
  });

  // 3) generic nav buttons <nav button>
  document.querySelectorAll("nav button").forEach(el => {
    if (navCandidates.some(n => n.el === el)) return;
    let section = (el.getAttribute("data-section") || el.id || el.textContent || "").trim();
    section = section.toLowerCase().replace(/\s+/g, "-").replace(/-btn$/, "").replace(/[^a-z0-9-]/g, "");
    if (section) navCandidates.push({ el, section });
  });

  // 4) nav list items <nav li>
  document.querySelectorAll("nav li").forEach(el => {
    if (navCandidates.some(n => n.el === el)) return;
    let section = (el.getAttribute("data-section") || el.id || el.textContent || "").trim();
    section = section.toLowerCase().replace(/\s+/g, "-").replace(/-btn$/, "").replace(/[^a-z0-9-]/g, "");
    if (section) navCandidates.push({ el, section });
  });

  // 5) nav anchors <nav a href="#section">
  document.querySelectorAll("nav a").forEach(el => {
    if (navCandidates.some(n => n.el === el)) return;
    const href = el.getAttribute("href") || "";
    let section = el.getAttribute("data-section") || (href.startsWith("#") ? href.slice(1) : "");
    if (!section) section = (el.id || el.textContent || "").trim();
    section = section.toLowerCase().replace(/\s+/g, "-").replace(/-btn$/, "").replace(/[^a-z0-9-]/g, "");
    if (section) navCandidates.push({ el, section });
  });

  // normalize & dedupe (prefer first discovered element for a section)
  const navMap = new Map();
  navCandidates.forEach(({ el, section }) => {
    const key = section.trim().toLowerCase();
    if (!key) return;
    if (!navMap.has(key)) navMap.set(key, el);
  });

  const navItems = Array.from(navMap.entries()).map(([section, el]) => ({ section, el }));

  if (navItems.length === 0) {
    warn("No navigation items found in <nav>. Make sure you have buttons/links/li with ids or data-section attributes.");
    // visible hint for debugging (non-blocking)
    const banner = document.createElement("div");
    banner.style.position = "fixed";
    banner.style.right = "12px";
    banner.style.bottom = "12px";
    banner.style.zIndex = "99999";
    banner.style.background = "#ff6b6b";
    banner.style.color = "#fff";
    banner.style.padding = "10px 12px";
    banner.style.borderRadius = "8px";
    banner.style.fontSize = "13px";
    banner.textContent = "Nav items not found. Check console for details.";
    document.body.appendChild(banner);
    setTimeout(() => banner.remove(), 7000);
    return;
  }

  log("Navigation items detected:", navItems.map(n => n.section).join(", "));

  // ---------- find content sections by id (if they exist) ----------
  const availableSections = {};
  ["dashboard", "wellness", "learning", "community"].forEach(name => {
    const el = document.getElementById(name);
    if (el) availableSections[name] = el;
  });
  if (Object.keys(availableSections).length > 0) {
    log("Found content sections in DOM:", Object.keys(availableSections).join(", "));
  } else {
    log("No section elements by id (dashboard/wellness/learning/community) — will use dynamic main content updates.");
  }

  // ---------- content fallback (used if no section elements) ----------
  const contentMap = {
    dashboard: `
      <h2>📊 Dashboard</h2>
      <p>Welcome to your dashboard — view your latest progress, activity summaries, and key insights here.</p>
      <ul>
        <li><strong>Mood:</strong> 😊 Happy</li>
        <li><strong>Sleep:</strong> 7 hrs</li>
        <li><strong>Hydration:</strong> 6 glasses</li>
      </ul>
    `,
    wellness: `
      <h2>💪 Wellness</h2>
      <p>Track your sleep, hydration, mindfulness and guided routines to stay balanced.</p>
    `,
    learning: `
      <h2>📘 Learning</h2>
      <p>Access personalized lessons, quizzes, and revision suggestions to learn smarter.</p>
    `,
    community: `
      <h2>🌐 Community</h2>
      <p>Connect with other learners, share progress, and join group challenges.</p>
    `
  };

  // ---------- active state helper ----------
  function setActive(sectionName) {
    navItems.forEach(({ section, el }) => {
      if (section === sectionName) {
        el.classList.add("active");
        try { el.setAttribute("aria-pressed", "true"); } catch (e) {}
      } else {
        el.classList.remove("active");
        try { el.setAttribute("aria-pressed", "false"); } catch (e) {}
      }
    });
  }

  // ---------- show section logic ----------
  function showSection(sectionName, pushState = true) {
    if (!sectionName) return;
    sectionName = sectionName.toLowerCase();

    setActive(sectionName);

    // If there are real section nodes, show/hide them
    if (Object.keys(availableSections).length > 0 && availableSections[sectionName]) {
      // hide others and show requested
      Object.entries(availableSections).forEach(([name, el]) => {
        if (name === sectionName) {
          el.classList.remove("hidden");
          el.style.opacity = 1;
          // scroll it into view
          el.scrollIntoView({ behavior: "smooth", block: "start" });
        } else {
          el.classList.add("hidden");
          el.style.opacity = 0;
        }
      });
    } else {
      // dynamic update of main content area
      try {
        main.style.opacity = 0;
      } catch (e) {}
      setTimeout(() => {
        const html = contentMap[sectionName] || `<h2>${capitalize(sectionName)}</h2><p>Content not available yet.</p>`;
        main.innerHTML = html;
        try { main.style.opacity = 1; } catch (e) {}
        main.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 180);
    }

    // update URL hash + history so back button works
    if (pushState) {
      try {
        history.pushState({ section: sectionName }, "", `#${sectionName}`);
      } catch (e) {
        // ignore pushState errors in some environments
      }
    }

    log("Navigated to:", sectionName);
  }

  // ---------- attach events to nav items ----------
  navItems.forEach(({ section, el }) => {
    el.addEventListener("click", ev => {
      ev.preventDefault();
      showSection(section, true);
    });

    // keyboard support (Enter / Space)
    el.addEventListener("keydown", ev => {
      if (ev.key === "Enter" || ev.key === " ") {
        ev.preventDefault();
        el.click();
      }
    });
  });

  // ---------- handle back/forward ----------
  window.addEventListener("popstate", ev => {
    const sec = (ev.state && ev.state.section) || location.hash.replace("#", "") || navItems[0].section;
    showSection(sec, false);
  });

  // ---------- initial load: prefer hash, then first nav item ----------
  const initial = (location.hash && location.hash.replace("#", "")) || navItems[0].section || "dashboard";
  // small delay so page finishes painting
  setTimeout(() => showSection(initial, false), 50);
});
