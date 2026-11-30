(async () => {
  const menu = document.getElementById("profileMenu");
  if (!menu) {
    document.body.innerText = "ERROR: profileMenu not found in this page.";
    return;
  }

  menu.classList.add("open");

  const ids = [
    "profileMenuPlan",
    "upgradePlanButton",
    "personalizationButton",
    "profileButton",
    "profileSettingsButton",
    "helpMenuButton",
    "profileLogoutButton"
  ];

  const report = ids.map(id => {
    const el = document.getElementById(id);
    if (!el) return { id, found: false };
    const s = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    return {
      id,
      found: true,
      display: s.display,
      visibility: s.visibility,
      height: Math.round(r.height),
      top: Math.round(r.top),
      bottom: Math.round(r.bottom)
    };
  });

  document.body.innerHTML =
    '<pre style="white-space:pre-wrap;background:#171923;color:#eee;padding:24px;font:14px monospace"></pre>';
  document.querySelector("pre").textContent =
    "LORVYA MENU DIAGNOSTIC\n\n" + JSON.stringify({
      menuDisplay: getComputedStyle(menu).display,
      menuVisibility: getComputedStyle(menu).visibility,
      menuHeight: Math.round(menu.getBoundingClientRect().height),
      menuScrollHeight: menu.scrollHeight,
      viewportHeight: innerHeight,
      items: report
    }, null, 2);
})();