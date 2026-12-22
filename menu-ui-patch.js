(function () {
  "use strict";

  const MENU_UI_ICONS = {
    "stat-attack": `<svg class="menu-icon-svg" viewBox="0 0 16 16" width="32" height="32" shape-rendering="crispEdges" aria-hidden="true"><rect x="2" y="11" width="3" height="3" fill="#d49686"/><rect x="4" y="9" width="3" height="3" fill="#f6d5c3"/><rect x="6" y="7" width="6" height="2" fill="#ff7eb6"/><rect x="11" y="5" width="3" height="3" fill="#fff3c4"/><rect x="11" y="2" width="3" height="2" fill="#d9387a"/></svg>`,
    "stat-monster": `<svg class="menu-icon-svg" viewBox="0 0 16 16" width="32" height="32" shape-rendering="crispEdges" aria-hidden="true"><rect x="3" y="2" width="2" height="2" fill="#f4c16d"/><rect x="11" y="2" width="2" height="2" fill="#f4c16d"/><rect x="3" y="4" width="10" height="8" fill="#d9387a"/><rect x="5" y="6" width="2" height="2" fill="#fff2f7"/><rect x="9" y="6" width="2" height="2" fill="#fff2f7"/><rect x="6" y="10" width="4" height="1" fill="#240b1b"/><rect x="4" y="12" width="8" height="2" fill="#9c1f54"/></svg>`,
    "stat-special": `<svg class="menu-icon-svg" viewBox="0 0 16 16" width="32" height="32" shape-rendering="crispEdges" aria-hidden="true"><path d="M8 1 10 6 15 8 10 10 8 15 6 10 1 8 6 6Z" fill="#f4c16d"/><rect x="7" y="6" width="2" height="4" fill="#fff3c4"/></svg>`,
    "stat-wearable": `<svg class="menu-icon-svg" viewBox="0 0 16 16" width="32" height="32" shape-rendering="crispEdges" aria-hidden="true"><rect x="4" y="2" width="8" height="12" fill="#d9387a"/><rect x="6" y="1" width="4" height="2" fill="#f6d5c3"/><rect x="6" y="5" width="4" height="6" fill="#fff3c4"/><rect x="7" y="6" width="2" height="4" fill="#d49686"/></svg>`,
    "stat-skill": `<svg class="menu-icon-svg" viewBox="0 0 16 16" width="32" height="32" shape-rendering="crispEdges" aria-hidden="true"><path d="M8 1 14 4 13 12 8 15 3 12 2 4Z" fill="#d187ff"/><path d="M8 4 10 7 13 8 10 10 8 13 6 10 3 8 6 7Z" fill="#fff3c4"/></svg>`,
    "shop-chest": `<svg class="menu-icon-svg" viewBox="0 0 16 16" width="32" height="32" shape-rendering="crispEdges" aria-hidden="true"><rect x="2" y="4" width="12" height="9" fill="#5d1f42"/><rect x="2" y="4" width="12" height="3" fill="#d9387a"/><rect x="7" y="6" width="2" height="4" fill="#fff3c4"/><rect x="2" y="3" width="12" height="1" fill="#f6d5c3"/></svg>`,
    "voucher": `<svg class="menu-icon-svg" viewBox="0 0 16 16" width="32" height="32" shape-rendering="crispEdges" aria-hidden="true"><rect x="2" y="4" width="12" height="8" fill="#fff3c4"/><rect x="3" y="5" width="10" height="6" fill="#ff7eb6"/><rect x="7" y="5" width="2" height="6" fill="#f4c16d"/></svg>`,
    "coin": `<svg class="menu-icon-svg" viewBox="0 0 16 16" width="24" height="24" shape-rendering="crispEdges" aria-hidden="true"><rect x="4" y="2" width="8" height="12" fill="#f4c16d"/><rect x="2" y="4" width="12" height="8" fill="#f4c16d"/><rect x="5" y="4" width="6" height="8" fill="#fff3c4"/><rect x="7" y="5" width="2" height="6" fill="#b97729"/></svg>`,
    "trophy": `<svg class="menu-icon-svg" viewBox="0 0 16 16" width="28" height="28" shape-rendering="crispEdges" aria-hidden="true"><rect x="4" y="2" width="8" height="6" fill="#f4c16d"/><rect x="2" y="3" width="2" height="3" fill="#d49686"/><rect x="12" y="3" width="2" height="3" fill="#d49686"/><rect x="6" y="8" width="4" height="3" fill="#fff3c4"/><rect x="4" y="11" width="8" height="3" fill="#b97729"/></svg>`,
    "lock": `<svg class="menu-icon-svg" viewBox="0 0 16 16" width="20" height="20" shape-rendering="crispEdges" aria-hidden="true"><rect x="5" y="2" width="6" height="5" fill="#d49686"/><rect x="6" y="3" width="4" height="4" fill="#240b1b"/><rect x="3" y="7" width="10" height="7" fill="#d9387a"/><rect x="7" y="9" width="2" height="3" fill="#fff3c4"/></svg>`,
    "crown": `<svg class="menu-icon-svg" viewBox="0 0 16 16" width="24" height="24" shape-rendering="crispEdges" aria-hidden="true"><path d="M2 12V5l3 3 3-5 3 5 3-3v7H2Z" fill="#f4c16d"/><rect x="2" y="12" width="12" height="2" fill="#b97729"/><rect x="7" y="8" width="2" height="2" fill="#ff7eb6"/></svg>`,
    "map": `<svg class="menu-icon-svg" viewBox="0 0 16 16" width="24" height="24" shape-rendering="crispEdges" aria-hidden="true"><rect x="2" y="3" width="4" height="10" fill="#f6d5c3"/><rect x="6" y="4" width="4" height="10" fill="#d49686"/><rect x="10" y="2" width="4" height="10" fill="#f6d5c3"/><rect x="7" y="6" width="2" height="2" fill="#d9387a"/></svg>`
  };

  // Os 10 ícones pixel-art faltantes em renderItemIcon() no game.js
  const MISSING_ENEMY_ICONS = {
    bananinhaBoss: `<svg viewBox="0 0 64 64" shape-rendering="crispEdges"><rect x="22" y="6" width="20" height="10" fill="#b97729"/><rect x="20" y="16" width="24" height="40" fill="#f4c16d"/><rect x="24" y="24" width="16" height="18" fill="#fff3c4"/><rect x="26" y="28" width="4" height="4" fill="#240b1b"/><rect x="34" y="28" width="4" height="4" fill="#240b1b"/><rect x="26" y="36" width="12" height="3" fill="#d9387a"/></svg>`,
    handBoss: `<svg viewBox="0 0 64 64" shape-rendering="crispEdges"><rect x="12" y="24" width="38" height="30" fill="#c98f7e"/><rect x="14" y="8" width="7" height="18" fill="#f6d5c3"/><rect x="24" y="4" width="7" height="22" fill="#f6d5c3"/><rect x="34" y="6" width="7" height="20" fill="#f6d5c3"/><rect x="44" y="14" width="7" height="16" fill="#f6d5c3"/><rect x="20" y="34" width="6" height="6" fill="#240b1b"/><rect x="36" y="34" width="6" height="6" fill="#240b1b"/><rect x="24" y="44" width="14" height="4" fill="#9c1f54"/></svg>`,
    tsukiBoss: `<svg viewBox="0 0 64 64" shape-rendering="crispEdges"><path d="M12 24 14 8 26 18 38 18 50 8 52 24 52 46 12 46Z" fill="#5d4c66"/><rect x="16" y="24" width="32" height="18" fill="#f6eef8"/><rect x="20" y="28" width="6" height="6" fill="#d9387a"/><rect x="38" y="28" width="6" height="6" fill="#d9387a"/><rect x="28" y="36" width="8" height="3" fill="#240b1b"/></svg>`,
    snakeQueenBoss: `<svg viewBox="0 0 64 64" shape-rendering="crispEdges"><path d="M20 14 26 4 32 10 38 4 44 14Z" fill="#f4c16d"/><rect x="18" y="14" width="28" height="24" fill="#5fa168"/><rect x="14" y="36" width="36" height="18" fill="#3e7249"/><rect x="22" y="22" width="6" height="6" fill="#fff3c4"/><rect x="36" y="22" width="6" height="6" fill="#fff3c4"/><rect x="30" y="34" width="4" height="10" fill="#ff5c77"/></svg>`,
    claustrophobiaBoss: `<svg viewBox="0 0 64 64" shape-rendering="crispEdges"><rect x="6" y="6" width="52" height="52" fill="#240b1b"/><rect x="12" y="12" width="40" height="40" fill="#4c1836"/><rect x="18" y="18" width="28" height="28" fill="#2f0e23"/><rect x="22" y="26" width="6" height="6" fill="#ff7eb6"/><rect x="36" y="26" width="6" height="6" fill="#ff7eb6"/><rect x="24" y="38" width="16" height="4" fill="#f4c16d"/></svg>`,
    ignoradorBoss: `<svg viewBox="0 0 64 64" shape-rendering="crispEdges"><rect x="16" y="10" width="32" height="38" fill="#6d6480"/><rect x="20" y="18" width="24" height="10" fill="#240b1b"/><rect x="22" y="20" width="8" height="6" fill="#b8b0c9"/><rect x="34" y="20" width="8" height="6" fill="#b8b0c9"/><rect x="26" y="36" width="12" height="3" fill="#240b1b"/></svg>`,
    zooLion: `<svg viewBox="0 0 64 64" shape-rendering="crispEdges"><rect x="10" y="10" width="44" height="44" fill="#b97729"/><rect x="18" y="18" width="28" height="28" fill="#f4c16d"/><rect x="22" y="26" width="5" height="5" fill="#240b1b"/><rect x="37" y="26" width="5" height="5" fill="#240b1b"/><rect x="28" y="34" width="8" height="4" fill="#6e3a20"/></svg>`,
    zooMonkey: `<svg viewBox="0 0 64 64" shape-rendering="crispEdges"><rect x="8" y="22" width="10" height="14" fill="#8b5a3c"/><rect x="46" y="22" width="10" height="14" fill="#8b5a3c"/><rect x="16" y="14" width="32" height="34" fill="#6f432b"/><rect x="20" y="22" width="24" height="22" fill="#e6c39c"/><rect x="24" y="26" width="5" height="5" fill="#240b1b"/><rect x="35" y="26" width="5" height="5" fill="#240b1b"/></svg>`,
    zooElephant: `<svg viewBox="0 0 64 64" shape-rendering="crispEdges"><rect x="6" y="18" width="12" height="24" fill="#8c8d9e"/><rect x="46" y="18" width="12" height="24" fill="#8c8d9e"/><rect x="16" y="14" width="32" height="30" fill="#a8a9ba"/><rect x="28" y="36" width="8" height="20" fill="#a8a9ba"/><rect x="22" y="24" width="5" height="5" fill="#240b1b"/><rect x="37" y="24" width="5" height="5" fill="#240b1b"/></svg>`,
    bodybuilder: `<svg viewBox="0 0 64 64" shape-rendering="crispEdges"><rect x="10" y="22" width="14" height="20" fill="#d49686"/><rect x="40" y="22" width="14" height="20" fill="#d49686"/><rect x="20" y="12" width="24" height="40" fill="#f6d5c3"/><rect x="24" y="18" width="6" height="4" fill="#240b1b"/><rect x="34" y="18" width="6" height="4" fill="#240b1b"/><rect x="20" y="36" width="24" height="16" fill="#d9387a"/></svg>`
  };

  function renderMenuIcon(key, fallbackEmoji = "♥") {
    return MENU_UI_ICONS[key] || `<span class="menu-emoji">${fallbackEmoji}</span>`;
  }

  function normalizeStatsIcons(rows) {
    return (rows || []).map((row) => {
      if (row.label === "Ataques básicos" && !row.icon) return { ...row, icon: "stat-attack" };
      if (row.label === "Monstros" && !row.icon) return { ...row, icon: "stat-monster" };
      return row;
    });
  }

  const PREP_UPGRADE_COPY = {
    damage: "Dano (+3% por nível)",
    magnet: "Atração (+10 por nível)"
  };

  const MAP_BANNER_IMAGES = {
    beach: "./assets/maps/beach.jpg",
    snow: "./assets/maps/snow.jpg",
    farm: "./assets/maps/farm.jpg",
    restaurant: "./assets/maps/restaurant.jpg",
    zoo: "./assets/maps/zoo.jpg",
    gym: "./assets/maps/gym.jpg"
  };

  function buildShopLayoutHtml({ categoriesHtml = "", cardsHtml = "", detailHtml = "" } = {}) {
    return `<div class="shop-layout"><aside class="shop-sidebar" aria-label="Categorias">${categoriesHtml}</aside><div class="shop-main"><div class="shop-grid">${cardsHtml}</div>${detailHtml ? `<div class="shop-detail menu-panel">${detailHtml}</div>` : ""}</div></div>`;
  }

  window.MenuUiPatch = Object.freeze({
    MENU_UI_ICONS,
    MISSING_ENEMY_ICONS,
    MAP_BANNER_IMAGES,
    renderMenuIcon,
    normalizeStatsIcons,
    PREP_UPGRADE_COPY,
    buildShopLayoutHtml
  });
})();
