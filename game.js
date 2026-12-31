"use strict";

(function () {
  const SAVE_KEY = "aventuraLetilcaSaveV1";
  const mainView = document.getElementById("mainView");
  const modalRoot = document.getElementById("modalRoot");
  const coinBalance = document.getElementById("coinBalance");
  const MENU_UI_PATCH = window.MenuUiPatch;
  if (!MENU_UI_PATCH) throw new Error("menu-ui-patch.js não foi carregado antes de game.js.");
  const MENU_UI_ICONS = MENU_UI_PATCH.MENU_UI_ICONS;
  const renderMenuIcon = MENU_UI_PATCH.renderMenuIcon;
  const normalizeStatsIcons = MENU_UI_PATCH.normalizeStatsIcons;
  const PREP_UPGRADE_COPY = MENU_UI_PATCH.PREP_UPGRADE_COPY;
  const buildShopLayoutHtml = MENU_UI_PATCH.buildShopLayoutHtml;

  // Atlas original do mapa da praia: 6 colunas x 4 linhas, sem redimensionar a origem.
  const BEACH_ATLAS_CELL_W = 192;
  const BEACH_ATLAS_CELL_H = 216;
  const BEACH_ATLAS_CROPS = [
    [47,30,97,130], [29,32,133,128], [28,31,136,129], [46,36,100,124],
    [50,40,92,120], [34,68,124,92], [14,68,163,92], [26,45,139,115],
    [13,50,165,110], [13,64,166,96], [22,66,148,94], [30,49,131,111],
    null, [27,44,138,116], [33,59,125,101], [42,71,108,89],
    [20,62,152,98], [34,34,124,126], [21,83,150,77], [29,78,133,82],
    [19,90,154,70], [38,92,116,68], [27,48,138,112], [55,51,81,109]
  ];
  const BEACH_ATLAS_IMAGE = new Image();
  let BEACH_ATLAS_READY = false;
  let BEACH_ATLAS_REQUESTED = false;
  BEACH_ATLAS_IMAGE.onload = function(){
    BEACH_ATLAS_READY = BEACH_ATLAS_IMAGE.naturalWidth === 1152 && BEACH_ATLAS_IMAGE.naturalHeight === 864;
  };
  BEACH_ATLAS_IMAGE.onerror = function(){ BEACH_ATLAS_READY = false; };
  function loadBeachAtlas() {
    if (BEACH_ATLAS_REQUESTED) return;
    BEACH_ATLAS_REQUESTED = true;
    BEACH_ATLAS_IMAGE.src = "./assets/beach-objects-atlas.png?v=20261228-atlas-original-v1";
  }

  // A interface usa sprites rasterizados em baixa resolução, na linguagem pixel-art da capa.
  function pixelateGlyph(host){
    if(!host||host.dataset.pixelArtDone==="1")return;
    const glyph=(host.textContent||"").trim();
    if(!glyph)return;
    host.dataset.pixelArtDone="1";
    host.classList.add("pixel-glyph-host");
    const style=window.getComputedStyle(host);
    const canvas=document.createElement("canvas");
    canvas.width=32;canvas.height=32;
    const ctx=canvas.getContext("2d");
    if(!ctx)return;
    const fontSize=Math.max(13,Math.min(25,parseFloat(style.fontSize)||22));
    ctx.clearRect(0,0,32,32);
    ctx.font=fontSize+'px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
    ctx.textAlign="center";ctx.textBaseline="middle";
    ctx.fillStyle=style.color||"#fff0d0";
    ctx.fillText(glyph,16,16,31);
    canvas.className="pixel-glyph-canvas";
    host.replaceChildren(canvas);
  }
  function pixelateSkillSvg(svg){
    if(!svg||svg.dataset.pixelArtDone==="1")return;
    svg.dataset.pixelArtDone="1";
    let markup=new XMLSerializer().serializeToString(svg);
    if(!/xmlns=/.test(markup))markup=markup.replace("<svg","<svg xmlns=\"http://www.w3.org/2000/svg\"");
    const source=new Image();
    source.onload=function(){
      if(!svg.isConnected)return;
      const canvas=document.createElement("canvas");
      canvas.width=64;canvas.height=40;
      const ctx=canvas.getContext("2d");
      if(!ctx)return;
      ctx.imageSmoothingEnabled=false;
      ctx.clearRect(0,0,64,40);
      ctx.drawImage(source,0,0,64,40);
      canvas.className="pixel-skill-canvas";
      svg.parentNode.insertBefore(canvas,svg);
      svg.remove();
    };
    source.onerror=function(){delete svg.dataset.pixelArtDone;};
    source.src="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(markup);
  }
  function applyPixelArtUI(root){
    if(!root||!root.querySelectorAll)return;
    root.querySelectorAll([
      ".home-menu-icon",".home-menu-arrow",".coin-glyph",".quick-card .icon",
      ".loadout-art>span",".shop-card-art>span",".catalog-art",
      ".wearable-item-icon",".wearable-hud-slot>span",".wearable-drop-icon",
      ".special-button>span:first-child",".stats-score-icon",".stats-progress-label>span",
      ".prep-control-icon",".wearable-mystery-mark",".collection-tab-symbol",
      ".shop-coin-stamp",
      ".option-icon",".card-emoji",".shop-card-icon"
    ].join(",")).forEach(pixelateGlyph);
    root.querySelectorAll(".skill-art svg").forEach(pixelateSkillSvg);
    root.querySelectorAll(".skill-art-stat>span").forEach(pixelateGlyph);
  }
  if(window.MutationObserver){
    let pixelUiQueued=false;
    const pixelUiObserver=new MutationObserver(function(){
      if(pixelUiQueued)return;
      pixelUiQueued=true;
      window.requestAnimationFrame(function(){
        pixelUiQueued=false;
        applyPixelArtUI(mainView);
        applyPixelArtUI(modalRoot);
      });
    });
    pixelUiObserver.observe(mainView,{childList:true,subtree:true});
    pixelUiObserver.observe(modalRoot,{childList:true,subtree:true});
    window.requestAnimationFrame(function(){applyPixelArtUI(mainView);applyPixelArtUI(modalRoot);});
  }

  const attackDefs = {
    taylor: { name: "Poder da Taylor", icon: "♫", desc: "Notas musicais em linha reta. Mira manual, disparo rápido e dano baixo.", price: 0, mode: "manual" },
    pingpong: { name: "Pingue-Pongue", icon:"", desc: "Uma bolinha veloz causa pouco dano, mas ricocheteia entre muitos monstros.", price: 1500, mode: "manual" },
    zoltraak: { name: "Zoltraak", icon: "✧", desc: "Magia arcana de longo alcance: cada toque dispara um selo rúnico pesado, com impacto explosivo.", price: 5200, mode: "manual" },
    water: { name: "Respiração da Água", icon:"", desc: "Cortes circulares automáticos que protegem quem chega perto.", price: 3800, mode: "area" },
    clones: { name: "Kage Bunshin", icon: "影", desc: "Letilça executa os selos de mão do Jutsu e invoca clones que disparam contra os inimigos.", price: 2600, mode: "auto" },
    hairShotgun: { name: "Cabeleira — Rajada Selvagem", icon:"", desc: "Dispara fios de cabelo visíveis em um cone curto: dano muito alto de perto e queda rápida de dano à distância.", price: 8500, mode: "manual" },
    paintOrbit: { name: "Órbitas de Tinta", icon:"", desc: "Dois pincéis orbitam Letilça, deixam rastros coloridos e ferem inimigos.", price: 6800, mode: "area" }
  };


  const ATTACK_ICON_SHEET = "./Gemini_Generated_Image_921ff2496b6422b3.jpeg";
  const ATTACK_ICON_ORDER = ["taylor","pingpong","zoltraak","water","clones","hairShotgun","paintOrbit"];
  const ATTACK_ICON_GRID_INDEX = [0,1,2,3,4,5,8];
  const attackIconSprites = Object.create(null);
  let attackIconSheetRequested = false;

  const SPECIAL_ICON_SHEET = "./Gemini_Generated_Image_9f4afa0b9923100d.jpeg";
  const SPECIAL_ICON_ORDER = ["bench","barbie","fiat500","letisla","badu","pasta","ciciSkates","invisibility"];
  const specialIconSprites = Object.create(null);
  let specialIconSheetRequested = false;

  const MONSTER_ICON_SHEET = "./Gemini_Generated_Image_2bdf95fa764ae45b.jpeg";
  const ZOO_LION_ICON = "./Gemini_Generated_Image_404b5f66a2bcfa36.jpeg?v=20261223-zoo-lion-icon-v1";
  const MONSTER_ICON_ORDER = [
    "hand","onion","pickle","crowd","snake","soap","migraine",
    "milk","fart","mosquito","mathematician","uber","astigmatismo","professor"
  ];
  const monsterIconSprites = Object.create(null);
  let monsterIconSheetRequested = false;
  let zooLionIconRequested = false;

  const ELITE_ENEMY_ICON_SHEET = "./Gemini_Generated_Image_260530c2dd5f2458.jpeg";
  const ELITE_ENEMY_ICON_ORDER = [
    "zooMonkey","zooElephant","bodybuilder",
    "bananinhaBoss","handBoss","tsukiBoss",
    "snakeQueenBoss","claustrophobiaBoss","ignoradorBoss"
  ];
  const eliteEnemyIconSprites = Object.create(null);
  let eliteEnemyIconSheetRequested = false;
  const WEARABLE_ICON_SHEET = "./Gemini_Generated_Image_06da2439a23fe473.jpeg";
  const PERMANENT_UPGRADE_ICON_SHEET = "./Gemini_Generated_Image_acc252242796831d.jpeg";
  const PERMANENT_UPGRADE_ICON_ORDER = ["hp", "speed", "damage", "magnet"];
  // Recortes medidos no arquivo original 2048×2048: remove a borda externa e a cruz central.
  const PERMANENT_UPGRADE_ICON_CELLS = {
    hp: { x: 38, y: 38 },
    speed: { x: 1043, y: 38 },
    damage: { x: 38, y: 1043 },
    magnet: { x: 1043, y: 1043 }
  };
  const permanentUpgradeIconSprites = Object.create(null);
  let permanentUpgradeIconSheetRequested = false;
  const WEARABLE_ICON_ORDER = [
    "giant-pen","iphone","snow-globe","owala","olivia-pillow","xiaomi-watch","one-dollar",
    "tennis-shoes","havaianas-farm","wakeboard","dirty-foot","high-heels","orthopedic-sandal",
    "army-camo","inter-shirt","batman-cape","diego-coat","pajamas","flamengo-shirt","autism-lanyard",
    "fringe-cut","makeup","earring","bune-cap","glasses","night-vision-glasses"
  ];
  // Índices da grade 7×4: pula as duas células de cadeado (linha 2/coluna 7 e linha 4/coluna 7).
  const WEARABLE_ICON_GRID_INDEX = [
    0,1,2,3,4,5,6,
    7,8,9,10,11,12,
    14,15,16,17,18,19,20,
    21,22,23,24,25,26
  ];
  const wearableIconSprites = Object.create(null);
  let wearableIconSheetRequested = false;

  function findAttackGridBand(pixels, width, height, axis, target, radius) {
    const limit = axis === "x" ? width : height;
    const lineLength = axis === "x" ? height : width;
    const from = Math.max(0, Math.floor(target - radius));
    const to = Math.min(limit - 1, Math.ceil(target + radius));
    const stride = 2;
    const scores = new Array(to - from + 1).fill(0);
    let bestIndex = -1;
    let bestScore = 0;

    for (let index = from; index <= to; index++) {
      let neutralPixels = 0;
      let totalPixels = 0;
      for (let pos = 1; pos < lineLength - 1; pos += stride) {
        const offset = axis === "x" ? ((pos * width + index) * 4) : ((index * width + pos) * 4);
        const red = pixels[offset], green = pixels[offset + 1], blue = pixels[offset + 2];
        const darkest = Math.min(red, green, blue);
        const brightest = Math.max(red, green, blue);
        const average = (red + green + blue) / 3;
        if (brightest - darkest <= 28 && average >= 3 && average <= 138) neutralPixels++;
        totalPixels++;
      }
      const score = totalPixels ? neutralPixels / totalPixels : 0;
      scores[index - from] = score;
      if (score > bestScore) { bestScore = score; bestIndex = index; }
    }

    if (bestIndex < 0 || bestScore < 0.58) return null;
    const threshold = Math.max(0.38, bestScore * 0.7);
    let start = bestIndex, end = bestIndex;
    while (start > from && scores[start - 1 - from] >= threshold) start--;
    while (end < to && scores[end + 1 - from] >= threshold) end++;
    return { start: start, end: end, score: bestScore };
  }

  function cropAttackIconSheet(image) {
    const width = image.naturalWidth || image.width;
    const height = image.naturalHeight || image.height;
    if (!width || !height) throw new Error("A grade de ícones não possui dimensões válidas.");

    const scanCanvas = document.createElement("canvas");
    scanCanvas.width = width;
    scanCanvas.height = height;
    const scanContext = scanCanvas.getContext("2d", { willReadFrequently: true });
    if (!scanContext) throw new Error("Não foi possível analisar a grade de ícones.");
    scanContext.drawImage(image, 0, 0, width, height);
    const pixels = scanContext.getImageData(0, 0, width, height).data;

    const edgeRadiusX = Math.max(28, Math.round(width * 0.025));
    const edgeRadiusY = Math.max(28, Math.round(height * 0.025));
    const dividerRadiusX = Math.round(width * 0.035);
    const dividerRadiusY = Math.round(height * 0.035);

    const leftBand = findAttackGridBand(pixels, width, height, "x", Math.round(width * 0.012), edgeRadiusX)
      || { start: 0, end: Math.round(width * 0.007) };
    const middleXBand = findAttackGridBand(pixels, width, height, "x", width / 3, dividerRadiusX)
      || { start: Math.round(width / 3) - 4, end: Math.round(width / 3) + 4 };
    const rightXBand = findAttackGridBand(pixels, width, height, "x", (width * 2) / 3, dividerRadiusX)
      || { start: Math.round((width * 2) / 3) - 4, end: Math.round((width * 2) / 3) + 4 };
    const rightBand = findAttackGridBand(pixels, width, height, "x", Math.round(width * 0.988), edgeRadiusX)
      || { start: width - Math.round(width * 0.007), end: width - 1 };

    const topBand = findAttackGridBand(pixels, width, height, "y", Math.round(height * 0.012), edgeRadiusY)
      || { start: 0, end: Math.round(height * 0.007) };
    const middleYBand = findAttackGridBand(pixels, width, height, "y", height / 3, dividerRadiusY)
      || { start: Math.round(height / 3) - 4, end: Math.round(height / 3) + 4 };
    const bottomYBand = findAttackGridBand(pixels, width, height, "y", (height * 2) / 3, dividerRadiusY)
      || { start: Math.round((height * 2) / 3) - 4, end: Math.round((height * 2) / 3) + 4 };
    const bottomBand = findAttackGridBand(pixels, width, height, "y", Math.round(height * 0.988), edgeRadiusY)
      || { start: height - Math.round(height * 0.007), end: height - 1 };

    const safetyInset = Math.max(2, Math.round(Math.min(width, height) / 1024));
    const columns = [
      [leftBand.end + 1 + safetyInset, middleXBand.start - safetyInset],
      [middleXBand.end + 1 + safetyInset, rightXBand.start - safetyInset],
      [rightXBand.end + 1 + safetyInset, rightBand.start - safetyInset]
    ];
    const rows = [
      [topBand.end + 1 + safetyInset, middleYBand.start - safetyInset],
      [middleYBand.end + 1 + safetyInset, bottomYBand.start - safetyInset],
      [bottomYBand.end + 1 + safetyInset, bottomBand.start - safetyInset]
    ];

    const cellSizes = [];
    rows.forEach(function(row) {
      columns.forEach(function(column) {
        cellSizes.push(Math.min(column[1] - column[0], row[1] - row[0]));
      });
    });
    const cropSize = Math.floor(Math.min.apply(null, cellSizes));
    if (!Number.isFinite(cropSize) || cropSize < 180) {
      throw new Error("Não foi possível localizar com segurança as nove células da grade.");
    }

    ATTACK_ICON_ORDER.forEach(function(id, index) {
      const gridIndex = ATTACK_ICON_GRID_INDEX[index];
      const column = columns[gridIndex % 3];
      const row = rows[Math.floor(gridIndex / 3)];
      const sourceX = Math.round(column[0] + ((column[1] - column[0]) - cropSize) / 2);
      const sourceY = Math.round(row[0] + ((row[1] - row[0]) - cropSize) / 2);
      const tileCanvas = document.createElement("canvas");
      tileCanvas.width = 512;
      tileCanvas.height = 512;
      const tileContext = tileCanvas.getContext("2d");
      if (!tileContext) throw new Error("Não foi possível criar um recorte de ícone.");
      tileContext.imageSmoothingEnabled = true;
      tileContext.imageSmoothingQuality = "high";
      tileContext.drawImage(image, sourceX, sourceY, cropSize, cropSize, 0, 0, 512, 512);
      let dataUrl = tileCanvas.toDataURL("image/webp", 0.95);
      if (!dataUrl.startsWith("data:image/webp")) dataUrl = tileCanvas.toDataURL("image/png");
      attackIconSprites[id] = dataUrl;
    });
  }

  function fillAttackIconNodes() {
    document.querySelectorAll("[data-attack-icon]").forEach(function(node) {
      const source = attackIconSprites[node.getAttribute("data-attack-icon")];
      if (!source) return;
      const image = document.createElement("img");
      image.src = source;
      image.alt = "";
      image.setAttribute("aria-hidden", "true");
      image.decoding = "async";
      image.draggable = false;
      node.replaceChildren(image);
    });
  }

  function renderAttackSprite(id, large) {
    const tag = large ? "div" : "span";
    const sizeClass = large ? "attack-icon-crop-large" : "attack-icon-crop-small";
    const source = attackIconSprites[id];
    const image = source
      ? '<img src="' + source + '" alt="" aria-hidden="true" decoding="async" draggable="false">'
      : '<span class="attack-icon-placeholder" aria-hidden="true"></span>';
    const shapeClass = id === "cuteGaze" ? " attack-icon-crop-cute-gaze" : "";
    return '<' + tag + ' class="attack-icon-crop ' + sizeClass + shapeClass + '" data-attack-icon="' + id + '">' + image + '</' + tag + '>';
  }

  function preloadAttackIconSheet() {
    if (attackIconSheetRequested) return;
    attackIconSheetRequested = true;
    const image = new Image();
    image.decoding = "async";
    image.fetchPriority = "high";
    image.onload = function() {
      try {
        cropAttackIconSheet(image);
        fillAttackIconNodes();
      } catch (error) {
        console.warn("Não foi possível fatiar a grade de ícones dos ataques.", error);
      }
    };
    image.onerror = function() {
      console.warn("Não foi possível carregar a grade de ícones:", ATTACK_ICON_SHEET);
    };
    image.src = ATTACK_ICON_SHEET;
  }


  function cropSpecialIconSheet(image) {
    const width = image.naturalWidth || image.width;
    const height = image.naturalHeight || image.height;
    if (!width || !height) throw new Error("A grade dos poderes especiais não possui dimensões válidas.");

    const scanCanvas = document.createElement("canvas");
    scanCanvas.width = width;
    scanCanvas.height = height;
    const scanContext = scanCanvas.getContext("2d", { willReadFrequently: true });
    if (!scanContext) throw new Error("Não foi possível analisar a grade dos poderes especiais.");
    scanContext.drawImage(image, 0, 0, width, height);
    const pixels = scanContext.getImageData(0, 0, width, height).data;

    const edgeRadiusX = Math.max(24, Math.round(width * 0.025));
    const edgeRadiusY = Math.max(24, Math.round(height * 0.025));
    const dividerRadiusX = Math.round(width * 0.035);
    const dividerRadiusY = Math.round(height * 0.035);

    const leftBand = findAttackGridBand(pixels, width, height, "x", Math.round(width * 0.012), edgeRadiusX);
    const divider1 = findAttackGridBand(pixels, width, height, "x", Math.round(width * 0.25), dividerRadiusX);
    const divider2 = findAttackGridBand(pixels, width, height, "x", Math.round(width * 0.50), dividerRadiusX);
    const divider3 = findAttackGridBand(pixels, width, height, "x", Math.round(width * 0.75), dividerRadiusX);
    const rightBand = findAttackGridBand(pixels, width, height, "x", Math.round(width * 0.988), edgeRadiusX);
    const topBand = findAttackGridBand(pixels, width, height, "y", Math.round(height * 0.012), edgeRadiusY);
    const middleYBand = findAttackGridBand(pixels, width, height, "y", Math.round(height * 0.50), dividerRadiusY);
    const bottomBand = findAttackGridBand(pixels, width, height, "y", Math.round(height * 0.988), edgeRadiusY);

    const requiredBands = [leftBand, divider1, divider2, divider3, rightBand, topBand, middleYBand, bottomBand];
    if (requiredBands.some(function(band) { return !band; })) {
      throw new Error("Não foi possível localizar com segurança as bordas e divisórias da grade 4×2.");
    }

    const safetyInset = Math.max(2, Math.round(Math.min(width, height) / 1024));
    const columns = [
      [leftBand.end + 1 + safetyInset, divider1.start - safetyInset],
      [divider1.end + 1 + safetyInset, divider2.start - safetyInset],
      [divider2.end + 1 + safetyInset, divider3.start - safetyInset],
      [divider3.end + 1 + safetyInset, rightBand.start - safetyInset]
    ];
    const rows = [
      [topBand.end + 1 + safetyInset, middleYBand.start - safetyInset],
      [middleYBand.end + 1 + safetyInset, bottomBand.start - safetyInset]
    ];

    const cellSizes = [];
    rows.forEach(function(row) {
      columns.forEach(function(column) {
        cellSizes.push(Math.min(column[1] - column[0], row[1] - row[0]));
      });
    });
    const cropSize = Math.floor(Math.min.apply(null, cellSizes));
    if (!Number.isFinite(cropSize) || cropSize < 100) {
      throw new Error("Os recortes da grade dos poderes especiais ficaram menores que o esperado.");
    }

    SPECIAL_ICON_ORDER.forEach(function(id, index) {
      const column = columns[index % 4];
      const row = rows[Math.floor(index / 4)];
      const sourceX = Math.round(column[0] + ((column[1] - column[0]) - cropSize) / 2);
      const sourceY = Math.round(row[0] + ((row[1] - row[0]) - cropSize) / 2);
      const tileCanvas = document.createElement("canvas");
      tileCanvas.width = 512;
      tileCanvas.height = 512;
      const tileContext = tileCanvas.getContext("2d");
      if (!tileContext) throw new Error("Não foi possível criar um recorte de poder especial.");
      tileContext.imageSmoothingEnabled = true;
      tileContext.imageSmoothingQuality = "high";
      tileContext.drawImage(image, sourceX, sourceY, cropSize, cropSize, 0, 0, 512, 512);
      let dataUrl = tileCanvas.toDataURL("image/webp", 0.95);
      if (!dataUrl.startsWith("data:image/webp")) dataUrl = tileCanvas.toDataURL("image/png");
      specialIconSprites[id] = dataUrl;
    });
  }

  function fillSpecialIconNodes() {
    document.querySelectorAll("[data-special-icon]").forEach(function(node) {
      const source = specialIconSprites[node.getAttribute("data-special-icon")];
      if (!source) return;
      const image = document.createElement("img");
      image.src = source;
      image.alt = "";
      image.setAttribute("aria-hidden", "true");
      image.decoding = "async";
      image.draggable = false;
      node.replaceChildren(image);
    });
  }

  function renderSpecialSprite(id, large) {
    const tag = large ? "div" : "span";
    const sizeClass = large ? "special-icon-crop-large" : "special-icon-crop-small";
    const source = specialIconSprites[id];
    const image = source
      ? '<img src="' + source + '" alt="" aria-hidden="true" decoding="async" draggable="false">'
      : '<span class="special-icon-placeholder" aria-hidden="true"></span>';
    return '<' + tag + ' class="special-icon-crop ' + sizeClass + '" data-special-icon="' + id + '">' + image + '</' + tag + '>';
  }

  function preloadSpecialIconSheet() {
    if (specialIconSheetRequested) return;
    specialIconSheetRequested = true;
    const image = new Image();
    image.decoding = "async";
    image.fetchPriority = "high";
    image.onload = function() {
      try {
        cropSpecialIconSheet(image);
        fillSpecialIconNodes();
      } catch (error) {
        console.warn("Não foi possível fatiar a grade 4×2 dos poderes especiais.", error);
      }
    };
    image.onerror = function() {
      console.warn("Não foi possível carregar a grade dos poderes especiais:", SPECIAL_ICON_SHEET);
    };
    image.src = SPECIAL_ICON_SHEET;
  }


  function cropMonsterIconSheet(image) {
    const width = image.naturalWidth || image.width;
    const height = image.naturalHeight || image.height;
    if (!width || !height) throw new Error("A grade dos monstros não possui dimensões válidas.");

    const scanCanvas = document.createElement("canvas");
    scanCanvas.width = width;
    scanCanvas.height = height;
    const scanContext = scanCanvas.getContext("2d", { willReadFrequently: true });
    if (!scanContext) throw new Error("Não foi possível analisar a grade dos monstros.");
    scanContext.drawImage(image, 0, 0, width, height);
    const pixels = scanContext.getImageData(0, 0, width, height).data;

    const edgeRadiusX = Math.max(24, Math.round(width * 0.025));
    const edgeRadiusY = Math.max(24, Math.round(height * 0.025));
    const dividerRadiusX = Math.round(width * 0.035);
    const dividerRadiusY = Math.round(height * 0.035);

    const leftBand = findAttackGridBand(pixels, width, height, "x", Math.round(width * 0.012), edgeRadiusX);
    const rightBand = findAttackGridBand(pixels, width, height, "x", Math.round(width * 0.988), edgeRadiusX);
    const topBand = findAttackGridBand(pixels, width, height, "y", Math.round(height * 0.012), edgeRadiusY);
    const middleYBand = findAttackGridBand(pixels, width, height, "y", Math.round(height * 0.50), dividerRadiusY);
    const bottomBand = findAttackGridBand(pixels, width, height, "y", Math.round(height * 0.988), edgeRadiusY);
    const dividerBands = [];
    for (let column = 1; column < 7; column++) {
      dividerBands.push(findAttackGridBand(pixels, width, height, "x", Math.round(width * column / 7), dividerRadiusX));
    }

    const requiredBands = [leftBand].concat(dividerBands, [rightBand, topBand, middleYBand, bottomBand]);
    if (requiredBands.some(function(band) { return !band; })) {
      throw new Error("Não foi possível localizar todas as bordas e divisórias da grade 7×2.");
    }

    const safetyInset = Math.max(2, Math.round(Math.min(width, height) / 1024));
    const verticalBands = [leftBand].concat(dividerBands, [rightBand]);
    const columns = [];
    for (let column = 0; column < 7; column++) {
      columns.push([
        verticalBands[column].end + 1 + safetyInset,
        verticalBands[column + 1].start - safetyInset
      ]);
    }
    const rows = [
      [topBand.end + 1 + safetyInset, middleYBand.start - safetyInset],
      [middleYBand.end + 1 + safetyInset, bottomBand.start - safetyInset]
    ];

    const cellSizes = [];
    rows.forEach(function(row) {
      columns.forEach(function(column) {
        cellSizes.push(Math.min(column[1] - column[0], row[1] - row[0]));
      });
    });
    const cropSize = Math.floor(Math.min.apply(null, cellSizes));
    if (!Number.isFinite(cropSize) || cropSize < 100) {
      throw new Error("Os recortes da grade 7×2 ficaram menores que o esperado.");
    }

    MONSTER_ICON_ORDER.forEach(function(id, index) {
      const column = columns[index % 7];
      const row = rows[Math.floor(index / 7)];
      const sourceX = Math.round(column[0] + ((column[1] - column[0]) - cropSize) / 2);
      const sourceY = Math.round(row[0] + ((row[1] - row[0]) - cropSize) / 2);
      const tileCanvas = document.createElement("canvas");
      tileCanvas.width = 512;
      tileCanvas.height = 512;
      const tileContext = tileCanvas.getContext("2d");
      if (!tileContext) throw new Error("Não foi possível criar um recorte de monstro.");
      tileContext.imageSmoothingEnabled = true;
      tileContext.imageSmoothingQuality = "high";
      tileContext.drawImage(image, sourceX, sourceY, cropSize, cropSize, 0, 0, 512, 512);
      let dataUrl = tileCanvas.toDataURL("image/webp", 0.95);
      if (!dataUrl.startsWith("data:image/webp")) dataUrl = tileCanvas.toDataURL("image/png");
      monsterIconSprites[id] = dataUrl;
    });
  }

  function fillMonsterIconNodes() {
    document.querySelectorAll("[data-monster-icon]").forEach(function(node) {
      const source = monsterIconSprites[node.getAttribute("data-monster-icon")];
      if (!source) return;
      const iconImage = document.createElement("img");
      iconImage.src = source;
      iconImage.alt = "";
      iconImage.setAttribute("aria-hidden", "true");
      iconImage.decoding = "async";
      iconImage.draggable = false;
      node.replaceChildren(iconImage);
    });
  }

  function renderMonsterSprite(id, large) {
    const tag = large ? "div" : "span";
    const sizeClass = large ? "monster-icon-crop-large" : "monster-icon-crop-small";
    const source = monsterIconSprites[id];
    const imageMarkup = source
      ? '<img src="' + source + '" alt="" aria-hidden="true" decoding="async" draggable="false">'
      : '<span class="monster-icon-placeholder" aria-hidden="true"></span>';
    return '<' + tag + ' class="' + (large ? 'catalog-art ' : '') + 'pixel-item-art monster-icon-crop ' + sizeClass + '" data-monster-icon="' + id + '">' + imageMarkup + '</' + tag + '>';
  }

  function preloadMonsterIconSheet() {
    if (monsterIconSheetRequested) return;
    monsterIconSheetRequested = true;
    const image = new Image();
    image.decoding = "async";
    image.fetchPriority = "high";
    image.onload = function() {
      try {
        cropMonsterIconSheet(image);
        fillMonsterIconNodes();
      } catch (error) {
        console.warn("Não foi possível fatiar a grade 7×2 dos monstros.", error);
      }
    };
    image.onerror = function() {
      console.warn("Não foi possível carregar a grade de ícones dos monstros:", MONSTER_ICON_SHEET);
    };
    image.src = MONSTER_ICON_SHEET;
  }


  function preloadZooLionIcon() {
    if (zooLionIconRequested) return;
    zooLionIconRequested = true;
    const image = new Image();
    image.decoding = "async";
    image.fetchPriority = "high";
    image.onload = function() {
      try {
        const tileCanvas = document.createElement("canvas");
        tileCanvas.width = 512;
        tileCanvas.height = 512;
        const tileContext = tileCanvas.getContext("2d");
        if (!tileContext) throw new Error("Não foi possível preparar o retrato do leão.");
        tileContext.imageSmoothingEnabled = true;
        tileContext.imageSmoothingQuality = "high";
        tileContext.drawImage(image, 0, 0, 512, 512);
        let dataUrl = tileCanvas.toDataURL("image/webp", 0.95);
        if (!dataUrl.startsWith("data:image/webp")) dataUrl = tileCanvas.toDataURL("image/png");
        monsterIconSprites.zooLion = dataUrl;
        fillMonsterIconNodes();
      } catch (error) {
        console.warn("Não foi possível preparar a arte do leão:", error);
      }
    };
    image.onerror = function() {
      console.warn("Não foi possível carregar a arte do leão:", ZOO_LION_ICON);
    };
    image.src = ZOO_LION_ICON;
  }


  function cropEliteEnemyIconSheet(image) {
    const width = image.naturalWidth || image.width;
    const height = image.naturalHeight || image.height;
    if (!width || !height) throw new Error("A grade dos inimigos especiais não possui dimensões válidas.");

    // Cada célula da grade 3×3 é retangular; o ícone final usa um recorte quadrado central,
    // sem esticar pixels, duplicar bordas ou criar preenchimentos artificiais.
    const cellWidth = width / 3;
    const cellHeight = height / 3;
    const insetX = Math.max(5, Math.round(cellWidth * 0.012));
    const insetY = Math.max(5, Math.round(cellHeight * 0.018));
    const tileWidth = Math.floor(cellWidth - insetX * 2);
    const tileHeight = Math.floor(cellHeight - insetY * 2);
    const squareSize = Math.floor(Math.min(tileWidth, tileHeight));
    if (!Number.isFinite(squareSize) || squareSize < 80) {
      throw new Error("Os recortes quadrados da grade 3×3 ficaram menores que o esperado.");
    }

    ELITE_ENEMY_ICON_ORDER.forEach(function(id, index) {
      const column = index % 3;
      const row = Math.floor(index / 3);
      const sourceX = Math.round(column * cellWidth + insetX + (tileWidth - squareSize) / 2);
      const sourceY = Math.round(row * cellHeight + insetY + (tileHeight - squareSize) / 2);
      const iconCanvas = document.createElement("canvas");
      iconCanvas.width = 512;
      iconCanvas.height = 512;
      const iconContext = iconCanvas.getContext("2d");
      if (!iconContext) throw new Error("Não foi possível preparar o ícone quadrado do inimigo especial.");
      iconContext.imageSmoothingEnabled = true;
      iconContext.imageSmoothingQuality = "high";
      iconContext.drawImage(image, sourceX, sourceY, squareSize, squareSize, 0, 0, 512, 512);
      let iconDataUrl = iconCanvas.toDataURL("image/webp", 0.95);
      if (!iconDataUrl.startsWith("data:image/webp")) iconDataUrl = iconCanvas.toDataURL("image/png");
      eliteEnemyIconSprites[id] = iconDataUrl;
    });
  }

  function fillEliteEnemyIconNodes() {
    document.querySelectorAll("[data-elite-enemy-icon]").forEach(function(node) {
      const source = eliteEnemyIconSprites[node.getAttribute("data-elite-enemy-icon")];
      if (!source) return;
      const iconImage = document.createElement("img");
      iconImage.src = source;
      iconImage.alt = "";
      iconImage.setAttribute("aria-hidden", "true");
      iconImage.decoding = "async";
      iconImage.draggable = false;
      node.replaceChildren(iconImage);
    });
  }

  function renderEliteEnemySprite(id, large) {
    const tag = large ? "div" : "span";
    const sizeClass = large ? "monster-icon-crop-large" : "monster-icon-crop-small";
    const source = eliteEnemyIconSprites[id];
    const imageMarkup = source
      ? '<img src="' + source + '" alt="" aria-hidden="true" decoding="async" draggable="false">'
      : '<span class="monster-icon-placeholder" aria-hidden="true"></span>';
    return '<' + tag + ' class="' + (large ? 'catalog-art ' : '') + 'pixel-item-art monster-icon-crop ' + sizeClass + '" data-elite-enemy-icon="' + id + '">' + imageMarkup + '</' + tag + '>';
  }

  function preloadEliteEnemyIconSheet() {
    if (eliteEnemyIconSheetRequested) return;
    eliteEnemyIconSheetRequested = true;
    const image = new Image();
    image.decoding = "async";
    image.fetchPriority = "high";
    image.onload = function() {
      try {
        cropEliteEnemyIconSheet(image);
        fillEliteEnemyIconNodes();
      } catch (error) {
        console.warn("Não foi possível fatiar a grade 3×3 dos inimigos especiais.", error);
      }
    };
    image.onerror = function() {
      console.warn("Não foi possível carregar a grade de ícones dos inimigos especiais:", ELITE_ENEMY_ICON_SHEET);
    };
    image.src = ELITE_ENEMY_ICON_SHEET + "?v=20261223-square-collection-v1";
  }


  const specialDefs = {
    bench: { name: "Banquinho da Superioridade", icon:"", desc: "Letilça fica imóvel por alguns segundos e libera ondas de impacto ao redor.", price: 0, cooldown: 30 },
    badu: { name: "Badu — Preguiça Contagiante", icon:"", desc: "Badu se deita e deixa todos os monstros 35% mais lentos por 15 segundos.", price: 5200, cooldown: 58 },
    letisla: { name: "Fúria da Letilsa", icon:"", desc: "A indignação aumenta muito o dano e a velocidade dos ataques.", price: 3600, cooldown: 28 },
    pasta: { name: "Macarronada da Família", icon:"", desc: "Uma travessa aparece na areia e atrai os monstros por alguns segundos.", price: 7800, cooldown: 42 },
    barbie: { name: "Desfile da Barbie", icon:"", desc: "Letilça desfila por uma passarela móvel e pisa nos inimigos pelo caminho.", price: 1020, cooldown: 42 },
    fiat500: { name: "Fiat 500 — Atropelo de Luxo", icon:"", desc: "Um Fiat 500 atravessa a arena, volta e cruza novamente, atropelando os monstros três vezes.", price: 2040, cooldown: 42 },
    invisibility: { name: "Capa da Invisibilidade", icon:"", desc: "Fica invisível e atravessa monstros por 6 segundos. Recarga de 50 segundos.", price: 12000, cooldown: 50 },
    ciciSkates: { name: "Patins da Cici", icon:"", desc: "Patins de alta velocidade com dois ioiôs orbitais que atingem monstros próximos.", price: 9800, cooldown: 48 }
  };

  const skillDefs = {
    peony: { name: "Peônia — Dança das Pétalas", icon:"", desc: "Pétalas giram ao redor de Letilça. A cada nível, causam mais dano e atingem cada inimigo com o dobro da frequência original.", rarity: "Rara", color: "#f39bc5", max: 5 },
    sunflower: { name: "Girassol — Chuva Solar", icon:"", desc: "Um raio atinge um ponto aleatório da arena e explode em uma grande área. O dano é dobrado e o intervalo entre raios é reduzido pela metade.", rarity: "Épica", color: "#ffd36d", max: 5 },
    lily: { name: "Lírio — Serenidade", icon:"", desc: "Uma onda de serenidade desacelera os inimigos próximos e recupera parte da vida de Letilça.", rarity: "Rara", color: "#c6e8ed", max: 5 },
    rose: { name: "Rosa — Jardim de Espinhos", icon:"", desc: "Espinhos emergem da areia, causam dano e prendem os inimigos por alguns instantes.", rarity: "Épica", color: "#ed829c", max: 5 },
    igual: { name: "IGUAL TU!", icon:"", desc: "Copia a aparência de um inimigo e aumenta a velocidade dos ataques em 30% enquanto o efeito estiver ativo.", rarity: "Épica", color: "#bd9bea", max: 4 },
    fofoca: { name: "Fofoca — Língua Afiada", icon:"", desc: "Marca um inimigo; a fofoca se espalha para os próximos e causa dano leve em grupo.", rarity: "Rara", color: "#c6a8c4", max: 5 },
    sushi: { name: "Festival de Sushi", icon:"", desc: "Peças de sushi procuram inimigos próximos, atravessam mais adversários a cada nível e aumentam o dano-base em 25% por nível. A perfuração aumenta por nível: 7 inimigos no nível 1, 11 no nível 2, 15 no nível 3, 18 no nível 4 e até 22 no nível 5.", rarity: "Comum", color: "#f5a77d", max: 5 },
    espresso: { name: "Espresso — Sabrina", icon:"", desc: "Cada nível concede +10% de velocidade de movimento durante toda a partida.", rarity: "Rara", color: "#cfa77d", max: 5 },
    fairy: { name: "Pó de Fada — Tinker Bell", icon:"", desc: "Envia pó mágico contra vários inimigos e reduz bastante a velocidade deles. Os níveis aumentam a lentidão e o número de alvos.", rarity: "Rara", color: "#b9d88b", max: 5 },
    perfume: { name: "Perfume da Destruição", icon:"", desc: "Deixa uma névoa perfumada no caminho. O dano por aplicação é dobrado e os inimigos ficam 70% mais lentos pelo mesmo tempo.", rarity: "Rara", color: "#e6a4cf", max: 5 },
    rhinitis: { name: "Ataque de Rinite", icon:"", desc: "Um espirro infecta os inimigos próximos. A infecção se espalha e causa 25% mais dano contínuo a cada nível.", rarity: "Épica", color: "#b6d88f", max: 5 },
    dryer: { name: "Secador Supersônico", icon:"", desc: "Dispara uma rajada de ar quente em cone. O dano é reduzido pela metade, mas a habilidade recarrega em metade do tempo.", rarity: "Comum", color: "#b7dce5", max: 5 },
    skateboard: { name: "Skate da Velocidade", icon:"", desc: "Letilça ganha velocidade sobre o skate e avança em arrancadas que derrubam os inimigos no caminho.", rarity: "Épica", color: "#e7bd77", max: 5 },
    tennis: { name: "Bolinhas de Tênis", icon:"", desc: "Bolinhas quicam pela arena, atingem vários inimigos e liberam energia a cada impacto.", rarity: "Rara", color: "#c9d879", max: 5 },
    sal: { name: "Sal — Ataque Cardíaco", icon:"", desc: "Uma pitada de sal pode causar um ataque cardíaco e provocar dano crítico nos inimigos.", rarity: "Épica", color: "#e7d7b4", max: 5 },
    piercing: { name: "Fura-Fila", icon:"", desc: "Cada nível aumenta em 5% o dano dos projéteis e permite atravessar mais inimigos antes de desaparecer.", rarity: "Rara", color: "#9fc5e5", max: 5 },
    tears: { name: "Lágrimas Explosivas", icon:"", desc: "Quando um ataque básico derrota um inimigo, ele explode em lágrimas e fere os adversários próximos.", rarity: "Épica", color: "#8fc9e8", max: 5 },
    impactWave: { name: "Onda de Impacto", icon:"", desc: "Os ataques básicos liberam uma onda de impacto que também atinge inimigos alinhados atrás do alvo.", rarity: "Rara", color: "#e8b97a", max: 5 },
    boomerang: { name: "Bumerangue Veloz", icon:"", desc: "Arremessa um bumerangue que atravessa os inimigos e retorna para Letilça. O dano sobe de 40 no nível 1 para 80 no nível 5.", rarity: "Rara", color: "#d6ad6c", max: 5 },
    stillWater: { name: "Beber Água", icon:"", desc: "Enquanto Letilça fica parada, os ataques básicos causam 2x de dano no nível 1, chegando a 4x no nível 5, e ficam 30% mais rápidos.", rarity: "Épica", color: "#9bd9e7", max: 5 },
    pepper: { name: "Spray de Pimenta", icon:"", desc: "Os ataques básicos deixam uma faixa de pimenta no chão. O alcance dos rastros e arcos aumenta em 25%; cada nível também melhora o dano e a extensão.", rarity: "Rara", color: "#e88e71", max: 5 },
    tsukiClaws: { name: "Tsuki — Arranhões", icon:"", desc: "Arranhões de Tsuki atravessam a arena e ferem todos os inimigos no caminho.", rarity: "Épica", color: "#b8b0c9", max: 5 },
    mirrorMakeup: { name: "Espelho de Maquiagem", icon:"", desc: "Tem 25% de chance no nível 1 de duplicar ataques direcionais na direção oposta, chegando a 80% no nível 5. Ataques circulares e orbitais já atingem ao redor.", rarity: "Rara", color: "#d8b5e8", max: 5 },
    bite: { name: "Mordida", icon:"", desc: "Uma boca aparece em qualquer ponto visível da tela para morder um inimigo. O intervalo cai de 3,5 segundos no nível 1 para 1,8 segundo no nível 5.", rarity: "Comum", color: "#e6b0a6", max: 5 },
    pequi: { name: "Molho de Pequi", icon:"", desc: "Arremessa um pote de molho de pequi. Ao quebrar, ele deixa uma poça venenosa na areia.", rarity: "Rara", color: "#d5bf68", max: 5 },
    dipirona: { name: "Dipirona", icon:"", desc: "Cria um escudo por alguns instantes, bloqueando golpes automaticamente em intervalos regulares.", rarity: "Comum", color: "#b8d8e4", max: 5 },
    guardianSpirit: { name: "Proteção Espiritual", icon:"", desc: "Reflete projéteis inimigos: 25% de chance no nível 1, aumentando até 73% no nível 5.", rarity: "Épica", color: "#b5a8ec", max: 5 },
    guacamole: { name: "Guacamole", icon:"", desc: "Um abacate é atraído até Letilça e causa dano nos inimigos que atravessa.", rarity: "Rara", color: "#9bc779", max: 5 },
    calmPatience: { name: "Calma e Paciência", icon:"", desc: "Uma aura 25% maior desacelera os inimigos próximos em 30% no nível 1 até 60% no nível 5. Cada nível amplia o alcance.", rarity: "Rara", color: "#a9cfc4", max: 5 },
    batmanCape: { name: "Capa do Batman", icon:"", desc: "Teletransporta Letilça imediatamente ao ser adquirida e, depois, a cada 45 segundos para um ponto seguro e aleatório, longe da multidão.", rarity: "Lendária", color: "#e7c36f", max: 1 },
    ansiedade: { name: "Ansiedade", icon:"", desc: "Acelera a recarga da habilidade especial: redução de 20% no nível 1, aumentando 10% por nível até 60% no nível 5.", rarity: "Rara", color: "#d9b4e8", max: 5 },
    cuteGaze: { name: "Olhar Fofo", icon:"", desc: "Dispara um feixe rosa contínuo na direção do olhar. O dano aumenta bastante a cada nível.", rarity: "Épica", color: "#f0a3c7", max: 5 },
    rivotril: { name: "Rivotril", icon:"", desc: "A cada 30 segundos, reduz em 50% a velocidade de todos os monstros por 5 segundos.", rarity: "Lendária", color: "#d9c1f0", max: 1 }
  };

  // Atlas horizontal das 31 cartas de habilidade; os cinco cadeados são descartados.
  const SKILL_ICON_SHEET_URL = "./Gemini_Generated_Image_77f7e83803f91677.jpeg?v=20261223-skill-card-icons-v1";
  const SKILL_ICON_X_RANGES = [[10,394],[410,793],[810,1193],[1210,1592],[1610,1992],[2010,2391]];
  const SKILL_ICON_Y_RANGES = [[10,174],[187,351],[365,529],[542,706],[720,883],[896,1060]];
  const SKILL_ICON_GRID_POSITION = Object.freeze({
    sushi:[0,0], dryer:[1,0], bite:[2,0], dipirona:[3,0], peony:[4,0], lily:[5,0],
    fofoca:[0,1], espresso:[1,1], fairy:[2,1], perfume:[3,1], tennis:[4,1], piercing:[5,1],
    impactWave:[0,2], boomerang:[1,2], pepper:[2,2], mirrorMakeup:[3,2], pequi:[4,2], guacamole:[5,2],
    calmPatience:[0,3], sunflower:[1,3], rose:[2,3], igual:[3,3], rhinitis:[4,3], skateboard:[5,3],
    sal:[0,4], tears:[1,4], stillWater:[2,4], tsukiClaws:[3,4], guardianSpirit:[4,4], batmanCape:[5,4],
    rivotril:[0,5]
  });
  const SKILL_ICON_SPRITES = Object.create(null);
  const SHARED_GEMINI_ART_URL = "./Gemini_Generated_Image%20(1).jpeg?v=20261229-letilca-hero-reference-v1";
  const LETILCA_HERO_ARTWORK_URL = "./assets/letilca-hero-character.webp?v=20261229-hero-alpha-cutout-v1";
  const LETILCA_SPRITE_SHEET_URL = "./assets/letilca-spritesheet.png?v=20261230-walk-frames-margin-12-v1";
  const LETILCA_WALK_SPRITE_SHEET_URL = "./assets/letilca-walk-7frames.webp?v=20261230-walk-7frames-art-v1";
  const LETILCA_SPRITE_GRID = Object.freeze({
    sourceFrameWidth:80,sourceFrameHeight:107,framePadding:12,frameWidth:104,frameHeight:131,columns:7,rows:5,
    animations:Object.freeze({
      idle:Object.freeze({row:0,frames:6,fps:6,loop:true}),
      walk:Object.freeze({row:1,frames:7,fps:10,loop:true}),
      cast:Object.freeze({row:2,frames:4,fps:12,loop:false}),
      action:Object.freeze({row:2,frames:4,fps:12,loop:false}),
      damage:Object.freeze({row:3,frames:3,fps:13,loop:false}),
      victory:Object.freeze({row:4,frames:4,fps:8,loop:false})
    })
  });

  // Âncora única para o pé: todos os frames usam a dimensão integral da célula
  // com margem transparente, sem reduzir a arte uma segunda vez.
  const PLAYER_VISUAL_SCALE = 0.9;
  const PLAYER_SPRITE_BOTTOM_INSET = 3;
  const PLAYER_SPRITE_ART_BOTTOM_Y =
    LETILCA_SPRITE_GRID.framePadding +
    LETILCA_SPRITE_GRID.sourceFrameHeight -
    PLAYER_SPRITE_BOTTOM_INSET;
  const PLAYER_SPRITE_DESTINATION = Object.freeze({
    x:-LETILCA_SPRITE_GRID.frameWidth/2,
    y:-PLAYER_SPRITE_ART_BOTTOM_Y,
    width:LETILCA_SPRITE_GRID.frameWidth,
    height:LETILCA_SPRITE_GRID.frameHeight
  });
  function playerSpriteAnchorOffsetY(sourceY){
    const grid=LETILCA_SPRITE_GRID;
    const destination=PLAYER_SPRITE_DESTINATION;
    return PLAYER_VISUAL_SCALE*(
      27+destination.y+
      ((sourceY+grid.framePadding)/grid.frameHeight)*destination.height
    );
  }
  const PLAYER_BODY_CENTER_OFFSET_Y = playerSpriteAnchorOffsetY(47);
  const PLAYER_HAND_ORIGIN_OFFSET_Y = playerSpriteAnchorOffsetY(54);
  const PLAYER_EYE_ORIGIN_OFFSET_Y = playerSpriteAnchorOffsetY(31);
  function getPlayerVisualPoint(angle,distance,offsetY){
    const p=game&&game.player;
    if(!p)return null;
    const a=Number.isFinite(angle)?angle:0;
    const reach=Number.isFinite(distance)?distance:0;
    const baseY=Number.isFinite(offsetY)?offsetY:PLAYER_HAND_ORIGIN_OFFSET_Y;
    return {x:p.x+Math.cos(a)*reach,y:p.y+baseY+Math.sin(a)*reach};
  }

  // A mesma arte de referência é usada na gameplay e no vestiário.
  // O fundo preto é removido por flood-fill a partir das bordas, preservando
  // o contorno escuro que não está conectado ao fundo.
  let letilcaHeroArtwork = null;
  let letilcaHeroArtworkLoading = false;
  let letilcaSpriteSheetImage = null;
  let letilcaSpriteSheetLoading = null;
  let letilcaWalkSpriteSheetImage = null;
  let letilcaWalkSpriteSheetLoading = null;
  let wardrobeCharacterPreviewRaf = 0;

  function createLetilcaAlphaArtwork(sourceImage){
    const width=sourceImage.naturalWidth||sourceImage.width;
    const height=sourceImage.naturalHeight||sourceImage.height;
    if(!width||!height)throw new Error("A arte de Letilça não possui dimensões válidas.");
    const sourceCanvas=document.createElement("canvas");
    sourceCanvas.width=width;sourceCanvas.height=height;
    const sourceContext=sourceCanvas.getContext("2d",{willReadFrequently:true});
    if(!sourceContext)throw new Error("Canvas indisponível para remover o fundo da personagem.");
    sourceContext.drawImage(sourceImage,0,0,width,height);
    const imageData=sourceContext.getImageData(0,0,width,height);
    const pixels=imageData.data;
    const count=width*height;
    const background=new Uint8Array(count);
    const queue=new Int32Array(count);
    let head=0,tail=0;

    function isConnectedBlackBackground(index){
      const offset=index*4;
      const red=pixels[offset],green=pixels[offset+1],blue=pixels[offset+2];
      const maximum=Math.max(red,green,blue);
      return maximum<=27&&maximum-Math.min(red,green,blue)<=19;
    }
    function seed(index){
      if(index<0||index>=count||background[index]||!isConnectedBlackBackground(index))return;
      background[index]=1;queue[tail++]=index;
    }
    for(let x=0;x<width;x++){seed(x);seed((height-1)*width+x);}
    for(let y=1;y<height-1;y++){seed(y*width);seed(y*width+width-1);}
    while(head<tail){
      const index=queue[head++];
      const x=index%width;
      if(x>0)seed(index-1);
      if(x<width-1)seed(index+1);
      if(index>=width)seed(index-width);
      if(index<count-width)seed(index+width);
    }

    let minX=width,minY=height,maxX=-1,maxY=-1;
    for(let y=0;y<height;y++){
      for(let x=0;x<width;x++){
        const index=y*width+x,offset=index*4;
        if(background[index]){
          pixels[offset+3]=0;
          continue;
        }
        const red=pixels[offset],green=pixels[offset+1],blue=pixels[offset+2];
        const maximum=Math.max(red,green,blue);
        let touchesBackground=false;
        for(let oy=-1;oy<=1&&!touchesBackground;oy++){
          for(let ox=-1;ox<=1;ox++){
            if(!ox&&!oy)continue;
            const nx=x+ox,ny=y+oy;
            if(nx>=0&&nx<width&&ny>=0&&ny<height&&background[ny*width+nx]){
              touchesBackground=true;break;
            }
          }
        }
        // Descontamina a franja antialias escura sem apagar a linha marrom.
        if(touchesBackground&&maximum<70){
          const alpha=Math.max(.26,Math.min(1,(maximum-7)/52));
          pixels[offset]=Math.min(255,Math.round(red/alpha));
          pixels[offset+1]=Math.min(255,Math.round(green/alpha));
          pixels[offset+2]=Math.min(255,Math.round(blue/alpha));
          pixels[offset+3]=Math.round(pixels[offset+3]*alpha);
        }
        if(pixels[offset+3]>8){
          if(x<minX)minX=x;if(x>maxX)maxX=x;
          if(y<minY)minY=y;if(y>maxY)maxY=y;
        }
      }
    }
    if(maxX<minX||maxY<minY)throw new Error("Não foi possível localizar a silhueta da personagem.");
    const padding=5;
    minX=Math.max(0,minX-padding);minY=Math.max(0,minY-padding);
    maxX=Math.min(width-1,maxX+padding);maxY=Math.min(height-1,maxY+padding);
    const cutCanvas=document.createElement("canvas");
    cutCanvas.width=maxX-minX+1;cutCanvas.height=maxY-minY+1;
    const cutContext=cutCanvas.getContext("2d");
    if(!cutContext)throw new Error("Canvas indisponível para concluir o recorte transparente.");
    cutContext.putImageData(imageData,-minX,-minY);
    let output=cutCanvas.toDataURL("image/webp",.96);
    if(!output.startsWith("data:image/webp"))output=cutCanvas.toDataURL("image/png");
    return output;
  }

  function preloadLetilcaHeroArtwork(){
    if(letilcaHeroArtwork||letilcaHeroArtworkLoading)return;
    letilcaHeroArtworkLoading=true;
    function activate(image){
      letilcaHeroArtwork=image;
      letilcaHeroArtworkLoading=false;
      renderWearableCharacterPreview();
      if(game&&game.ctx)drawGame();
    }
    function useReferenceFallback(){
      const source=new Image();
      source.decoding="async";
      source.onload=function(){
        try{
          const alphaDataUrl=createLetilcaAlphaArtwork(source);
          const processed=new Image();
          processed.decoding="async";
          processed.onload=function(){activate(processed);};
          processed.onerror=function(){
            letilcaHeroArtworkLoading=false;
            console.error("Não foi possível abrir a versão transparente da arte de Letilça.");
          };
          processed.src=alphaDataUrl;
        }catch(error){
          letilcaHeroArtworkLoading=false;
          console.error("Falha ao recortar o fundo preto da arte de Letilça:",error);
        }
      };
      source.onerror=function(){
        letilcaHeroArtworkLoading=false;
        console.error("Não foi possível carregar a arte de referência de Letilça:",SHARED_GEMINI_ART_URL);
      };
      source.src=SHARED_GEMINI_ART_URL;
    }
    const processed=new Image();
    processed.decoding="async";
    processed.onload=function(){activate(processed);};
    processed.onerror=useReferenceFallback;
    processed.src=LETILCA_HERO_ARTWORK_URL;
  }

  // Sequência de caminhada redesenhada em sete quadros completos e alinhados.
  // Mantém a capa e os calcanhares presentes em todas as poses, sem remendos sobrepostos.
  function preloadLetilcaWalkSpriteSheet(){
    if(letilcaWalkSpriteSheetImage)return Promise.resolve(letilcaWalkSpriteSheetImage);
    if(!letilcaWalkSpriteSheetLoading){
      letilcaWalkSpriteSheetLoading=new Promise(function(resolve){
        const sheet=new Image();
        sheet.decoding="async";
        sheet.onload=function(){
          if(sheet.naturalWidth!==560||sheet.naturalHeight!==107){
            console.error("Spritesheet de caminhada inválida. Esperado 560×107 px; recebido "+sheet.naturalWidth+"×"+sheet.naturalHeight+" px.");
            resolve(null);return;
          }
          letilcaWalkSpriteSheetImage=sheet;
          if(game&&game.ctx)drawGame();
          resolve(sheet);
        };
        sheet.onerror=function(){
          console.error("Não foi possível carregar a nova sequência de caminhada de Letilça.");
          resolve(null);
        };
        sheet.src=LETILCA_WALK_SPRITE_SHEET_URL;
      });
    }
    return letilcaWalkSpriteSheetLoading;
  }

  // Cada quadro recebe uma margem transparente de 12 px nas bordas.
  // Isso evita que capas e mãos encostadas no limite da célula pareçam serradas.
  function padLetilcaSpriteSheet(sourceSheet){
    const sourceWidth=LETILCA_SPRITE_GRID.sourceFrameWidth;
    const sourceHeight=LETILCA_SPRITE_GRID.sourceFrameHeight;
    const padding=LETILCA_SPRITE_GRID.framePadding;
    const frameWidth=LETILCA_SPRITE_GRID.frameWidth;
    const frameHeight=LETILCA_SPRITE_GRID.frameHeight;
    const sourceCanvas=document.createElement("canvas");
    sourceCanvas.width=sourceWidth;sourceCanvas.height=sourceHeight;
    const sourceContext=sourceCanvas.getContext("2d",{willReadFrequently:true});
    const output=document.createElement("canvas");
    output.width=frameWidth*LETILCA_SPRITE_GRID.columns;
    output.height=frameHeight*LETILCA_SPRITE_GRID.rows;
    const outputContext=output.getContext("2d");
    if(!sourceContext||!outputContext)throw new Error("Não foi possível preparar as margens dos sprites.");
    for(let row=0;row<LETILCA_SPRITE_GRID.rows;row++){
      for(let column=0;column<LETILCA_SPRITE_GRID.columns;column++){
        sourceContext.clearRect(0,0,sourceWidth,sourceHeight);
        sourceContext.drawImage(sourceSheet,column*sourceWidth,row*sourceHeight,sourceWidth,sourceHeight,0,0,sourceWidth,sourceHeight);
        const source=sourceContext.getImageData(0,0,sourceWidth,sourceHeight).data;
        const padded=outputContext.createImageData(frameWidth,frameHeight);
        // Mantém a margem externa realmente transparente.
        // Replicar o pixel da borda esticava a última coluna/linha da capa,
        // deixando a ponta com aparência de recortada durante a animação.
        for(let y=0;y<sourceHeight;y++){
          for(let x=0;x<sourceWidth;x++){
            const sourceOffset=(y*sourceWidth+x)*4;
            const targetOffset=((y+padding)*frameWidth+(x+padding))*4;
            padded.data[targetOffset]=source[sourceOffset];
            padded.data[targetOffset+1]=source[sourceOffset+1];
            padded.data[targetOffset+2]=source[sourceOffset+2];
            padded.data[targetOffset+3]=source[sourceOffset+3];
          }
        }
        outputContext.putImageData(padded,column*frameWidth,row*frameHeight);
      }
    }
    return output;
  }

  // Spritesheet real em grade 7×5; os quadros ganham margem externa ampla
  // sem alterar a escala visual pretendida nem a âncora inferior dos pés.
  function loadLetilcaSpriteSheet(url){
    return new Promise(function(resolve,reject){
      const sheet=new Image();
      sheet.decoding="async";
      sheet.onload=function(){
        const expectedWidth=LETILCA_SPRITE_GRID.sourceFrameWidth*LETILCA_SPRITE_GRID.columns;
        const expectedHeight=LETILCA_SPRITE_GRID.sourceFrameHeight*LETILCA_SPRITE_GRID.rows;
        if(sheet.naturalWidth!==expectedWidth||sheet.naturalHeight!==expectedHeight){
          reject(new Error("Spritesheet inválida. Esperado "+expectedWidth+"×"+expectedHeight+" px; recebido "+sheet.naturalWidth+"×"+sheet.naturalHeight+" px."));
          return;
        }
        letilcaSpriteSheetImage=padLetilcaSpriteSheet(sheet);
        renderWearableCharacterPreview();
        if(game&&game.ctx)drawGame();
        resolve(sheet);
      };
      sheet.onerror=function(){reject(new Error("Não foi possível carregar a spritesheet opcional de Letilça."));};
      sheet.src=url||LETILCA_SPRITE_SHEET_URL;
    });
  }

  function preloadLetilcaSpriteSheet(){
    preloadLetilcaWalkSpriteSheet();
    if(letilcaSpriteSheetImage)return Promise.resolve(letilcaSpriteSheetImage);
    if(!letilcaSpriteSheetLoading){
      letilcaSpriteSheetLoading=loadLetilcaSpriteSheet().catch(function(error){
        console.error("Falha ao carregar a folha de animações de Letilça:",error);
        letilcaSpriteSheetLoading=null;
        preloadLetilcaHeroArtwork();
        return null;
      });
    }
    return letilcaSpriteSheetLoading;
  }

  function drawLetilcaSpriteSheetFrame(ctx,state,elapsedInState,destination,actionType,actionDuration){
    if(!letilcaSpriteSheetImage)return false;
    const baseAnimation=LETILCA_SPRITE_GRID.animations[state];
    if(!baseAnimation)return false;
    const spellGestures=["arcaneShot","jutsu","jutsuRelease","fairyPoint","sunflowerCast","igualCast","perfumeCast","special_barbie","special_letisla","special_xoxo","special_invisibility","batTeleport","rivotril","special_badu","special_pasta","special_fiat500"];
    const weaponGestures=["waterSlashSwing","waterSpin","tsukiSlash","singShot","tennisServe","sushiToss","pequiToss","boomerangThrow","skatePush"];
    const isExtendedCast=state==="action"&&spellGestures.includes(actionType);
    const isExtendedWeapon=state==="action"&&weaponGestures.includes(actionType);
    const frameCount=(isExtendedCast||isExtendedWeapon)?4:2;
    const frameRate=isExtendedCast?10:(isExtendedWeapon?4/Math.max(.12,actionDuration||.35):12);
    const animation=state==="action"
      ?{row:2,frames:frameCount,fps:frameRate,loop:false}
      :baseAnimation;
    let frame=Math.floor(Math.max(0,elapsedInState)*animation.fps);
    frame=animation.loop?frame%animation.frames:Math.min(animation.frames-1,frame);
    const animationRow=animation.row;
    ctx.drawImage(
      letilcaSpriteSheetImage,
      frame*LETILCA_SPRITE_GRID.frameWidth,
      animationRow*LETILCA_SPRITE_GRID.frameHeight,
      LETILCA_SPRITE_GRID.frameWidth,
      LETILCA_SPRITE_GRID.frameHeight,
      destination.x,destination.y,destination.width,destination.height
    );
    return true;
  }

  function drawLetilcaActionPropRaw(ctx,motion,aimX,aimY,progress){
    if(!motion)return;
    const type=motion.type;
    const selected=save.selectedAttack||"taylor";
    const handX=18,handY=-22;
    const side=(aimX||0)>=0?1:-1;
    const localAngle=Math.atan2(aimY||0,Math.max(.18,Math.abs(aimX||1)));
    const p=Math.max(0,Math.min(1,progress||0));
    const pulse=Math.sin(Math.PI*p);
    function drawMicrophone(){
      const windup=p<.24?1-p/.24:0;
      const hit=p<.24?0:(p<.72?Math.sin(Math.PI*(p-.24)/.48):0);
      const swing=p<.24?-.18+(p/.24)*.08:(p<.72?-.1+((p-.24)/.48)*.42:.32-((p-.72)/.28)*.13);
      ctx.save();
      ctx.translate(handX+windup*1.6-hit*.8,handY+windup*1.2-hit*1.1);
      ctx.rotate(localAngle+swing);

      // Cabo curto com punho de couro, fivela e anel de latão.
      ctx.fillStyle="#2d2836";ctx.fillRect(-12,4,16,6);
      ctx.fillStyle="#76465a";ctx.fillRect(-11,4,13,4);
      ctx.fillStyle="#d6aa70";ctx.fillRect(-9,4,2,4);ctx.fillRect(-3,4,2,4);
      ctx.fillStyle="#f6d6a0";ctx.fillRect(2,3,3,8);

      // Corpo do microfone em vinho escuro, com ombro e ponta em degraus.
      ctx.fillStyle="#30263a";ctx.strokeStyle="#292332";ctx.lineWidth=1.3;
      ctx.beginPath();ctx.moveTo(3,-2);ctx.lineTo(5,-7);ctx.lineTo(8,-10);
      ctx.lineTo(17,-10);ctx.lineTo(21,-7);ctx.lineTo(22,-2);
      ctx.lineTo(20,5);ctx.lineTo(6,5);ctx.lineTo(3,1);ctx.closePath();ctx.fill();ctx.stroke();
      ctx.fillStyle="#8f4d70";
      ctx.fillRect(6,-7,12,10);ctx.fillRect(9,-9,8,2);ctx.fillRect(4,-3,2,6);
      ctx.fillStyle="#d8799c";ctx.fillRect(8,-6,8,2);ctx.fillRect(18,-4,2,5);
      ctx.fillStyle="#f1b3c8";ctx.fillRect(9,-5,2,2);ctx.fillRect(14,1,3,1);

      // Grade metálica facetada, com pequenas aberturas claras.
      ctx.fillStyle="#b87895";ctx.fillRect(9,-13,8,4);
      ctx.fillStyle="#51394f";ctx.fillRect(7,-12,12,2);ctx.fillRect(8,-14,10,2);
      ctx.fillStyle="#e8c5d1";ctx.fillRect(9,-12,2,1);ctx.fillRect(13,-12,2,1);ctx.fillRect(17,-12,1,1);
      ctx.fillStyle="#fff0dc";ctx.fillRect(11,-14,2,1);ctx.fillRect(16,-10,2,1);
      ctx.fillStyle="#d8ad77";ctx.fillRect(6,3,13,2);ctx.fillRect(7,5,11,1);

      if(hit>.16){
        ctx.globalAlpha=.35+.45*hit;
        ctx.fillStyle="#ffd7e5";ctx.fillRect(22,-12,2,2);ctx.fillRect(26,-4,2,2);
        ctx.fillStyle="#ed9fbe";ctx.fillRect(23,7,2,2);
      }
      ctx.restore();
    }
    function drawRacket(pingPong){
      const windup=p<.25?1-p/.25:0;
      const impact=p<.25?0:(p<.72?Math.sin(Math.PI*(p-.25)/.47):0);
      const swing=p<.25?-.58+(p/.25)*.16:(p<.7?-.42+((p-.25)/.45)*1.08:.66-((p-.7)/.3)*.24);
      ctx.save();
      ctx.translate(handX,handY+windup*1.5-impact*1.2);
      ctx.rotate(localAngle+swing+(pingPong?-.14:0));
      ctx.scale(1+impact*.08,1-impact*.035);

      // Cabo em madeira escura, faixa de couro vinho e arremate dourado.
      ctx.fillStyle="#382b3a";ctx.fillRect(-19,1,16,8);
      ctx.fillStyle="#9c684f";ctx.fillRect(-18,2,13,5);
      ctx.fillStyle="#e2bd7e";ctx.fillRect(-7,0,3,10);
      ctx.fillStyle="#553849";
      for(let i=0;i<4;i++)ctx.fillRect(-16+i*3,2+(i%2),2,2);
      ctx.fillStyle="#f6d8a0";ctx.fillRect(-19,3,2,4);

      // A cabeça tem contorno em degraus, não uma elipse lisa.
      ctx.fillStyle=pingPong?"#4a2d42":"#344c4d";
      ctx.strokeStyle="#302638";ctx.lineWidth=1.8;
      ctx.beginPath();
      ctx.moveTo(-3,-2);ctx.lineTo(0,-8);ctx.lineTo(6,-12);ctx.lineTo(14,-12);
      ctx.lineTo(21,-7);ctx.lineTo(24,0);ctx.lineTo(21,7);ctx.lineTo(15,12);
      ctx.lineTo(7,12);ctx.lineTo(1,8);ctx.lineTo(-3,3);ctx.closePath();
      ctx.fill();ctx.stroke();

      if(pingPong){
        ctx.fillStyle="#b94f75";ctx.beginPath();
        ctx.moveTo(-1,-2);ctx.lineTo(2,-7);ctx.lineTo(7,-10);ctx.lineTo(14,-10);
        ctx.lineTo(20,-6);ctx.lineTo(22,0);ctx.lineTo(19,6);ctx.lineTo(14,10);
        ctx.lineTo(7,10);ctx.lineTo(2,7);ctx.closePath();ctx.fill();
        ctx.fillStyle="#e77f9d";ctx.fillRect(5,-7,9,2);ctx.fillRect(16,-5,3,2);
        ctx.fillStyle="#f4b5c6";ctx.fillRect(7,-4,10,2);ctx.fillRect(4,1,3,3);
        // Pequeno brasão floral em pixels no centro da borracha.
        ctx.fillStyle="#fff0dc";
        ctx.fillRect(10,-3,3,3);ctx.fillRect(7,-1,3,3);ctx.fillRect(13,-1,3,3);ctx.fillRect(10,2,3,2);
        ctx.fillStyle="#d99663";ctx.fillRect(11,-1,2,2);
        ctx.fillStyle="#ffdce4";ctx.fillRect(3,-6,2,2);ctx.fillRect(18,3,2,2);
      }else{
        ctx.fillStyle="#b8d9cc";ctx.beginPath();
        ctx.moveTo(0,-2);ctx.lineTo(3,-7);ctx.lineTo(8,-10);ctx.lineTo(14,-10);
        ctx.lineTo(20,-6);ctx.lineTo(22,0);ctx.lineTo(19,6);ctx.lineTo(14,10);
        ctx.lineTo(7,10);ctx.lineTo(2,6);ctx.closePath();ctx.fill();
        ctx.strokeStyle="#e8f3df";ctx.lineWidth=.9;
        for(let i=0;i<4;i++){ctx.beginPath();ctx.moveTo(4+i*4,-8);ctx.lineTo(16+i,-5);ctx.moveTo(3+i*4,7);ctx.lineTo(16+i,5);ctx.stroke();}
        for(let i=0;i<4;i++){ctx.beginPath();ctx.moveTo(5+i*4,-8);ctx.lineTo(5+i*4,8);ctx.stroke();}
        ctx.fillStyle="#f8e9c6";ctx.fillRect(5,-8,2,2);ctx.fillRect(17,4,2,2);
      }

      // Rastro curto e quente acompanha o impacto sem virar um borrão de luz.
      if(impact>.08){
        ctx.globalAlpha=.22+.35*impact;
        ctx.strokeStyle=pingPong?"#f5a6bd":"#bce8d9";ctx.lineWidth=2;ctx.lineCap="square";
        ctx.beginPath();ctx.moveTo(1,-14);ctx.quadraticCurveTo(19,-19,28,-4);ctx.stroke();
        ctx.fillStyle=pingPong?"#ffe3e8":"#ecfff4";
        ctx.fillRect(25,-9,2,2);ctx.fillRect(29,-3,2,2);
      }
      ctx.restore();
    }
    if(type==="waterSlashSwing"||type==="waterSpin"){
      const isSpin=type==="waterSpin";
      const windup=p<.24?1-p/.24:0;
      const impact=p<.24?0:(p<.72?Math.sin(Math.PI*(p-.24)/.48):0);
      let swingAngle;
      if(isSpin)swingAngle=localAngle-Math.PI+p*(Math.PI*2);
      else if(p<.24)swingAngle=localAngle-1.24+(p/.24)*.18;
      else if(p<.68){const t=(p-.24)/.44;const eased=t*t*(3-2*t);swingAngle=localAngle-1.06+eased*2.08;}
      else swingAngle=localAngle+1.02-((p-.68)/.32)*.28;

      ctx.save();
      ctx.translate(handX,handY+windup*2.1-impact*1.5);
      ctx.rotate(swingAngle);

      // Fita de água desenhada atrás da lâmina: aparece no arranque e cresce no corte.
      if(impact>.03||isSpin){
        ctx.save();ctx.globalAlpha=isSpin?.34:.16+.56*impact;
        ctx.lineCap="square";ctx.strokeStyle="#3abed4";ctx.lineWidth=4;
        ctx.beginPath();ctx.moveTo(4,-8);ctx.quadraticCurveTo(20,-25,40,-15);ctx.stroke();
        ctx.strokeStyle="#d6fbff";ctx.lineWidth=1.2;
        ctx.beginPath();ctx.moveTo(8,-9);ctx.quadraticCurveTo(23,-22,39,-14);ctx.stroke();
        ctx.fillStyle="#a8edf3";ctx.fillRect(18,-22,3,2);ctx.fillRect(35,-18,2,2);ctx.fillRect(43,-10,2,2);
        ctx.restore();
      }

      // Tsuka: cabo escuro com faixa de couro e pequenas amarrações.
      ctx.fillStyle="#30283a";ctx.fillRect(-17,-3,18,7);
      ctx.fillStyle="#765043";ctx.fillRect(-15,-2,14,5);
      ctx.fillStyle="#c28a65";
      ctx.fillRect(-13,-2,2,2);ctx.fillRect(-9,0,2,2);ctx.fillRect(-5,-2,2,2);
      ctx.fillStyle="#f0d49b";ctx.fillRect(-19,-2,3,5);

      // Tsuba dourada, com perfil de guarda de katana.
      ctx.fillStyle="#4b3444";ctx.fillRect(0,-7,5,14);
      ctx.fillStyle="#d5ae70";ctx.fillRect(1,-6,3,12);
      ctx.fillStyle="#fff0bd";ctx.fillRect(2,-5,1,3);ctx.fillRect(2,3,1,2);

      // Lâmina curva em três tons de azul, com dorso escuro e fio branco.
      ctx.fillStyle="#263f58";ctx.strokeStyle="#203347";ctx.lineWidth=1.3;
      ctx.beginPath();ctx.moveTo(4,-4);ctx.lineTo(31,-4);ctx.lineTo(42,-2);ctx.lineTo(49,0);
      ctx.lineTo(42,2);ctx.lineTo(31,4);ctx.lineTo(4,3);ctx.closePath();ctx.fill();ctx.stroke();
      ctx.fillStyle="#4e98b0";
      ctx.beginPath();ctx.moveTo(5,-2.8);ctx.lineTo(31,-3);ctx.lineTo(43,-1.3);ctx.lineTo(47,0);
      ctx.lineTo(39,1.1);ctx.lineTo(30,2.3);ctx.lineTo(5,2);ctx.closePath();ctx.fill();
      ctx.fillStyle="#9ae5ec";
      ctx.beginPath();ctx.moveTo(7,-1.7);ctx.lineTo(32,-1.8);ctx.lineTo(44,0);ctx.lineTo(32,1.4);ctx.lineTo(7,1.2);ctx.closePath();ctx.fill();
      ctx.fillStyle="#f3ffff";ctx.fillRect(10,1,29,1);ctx.fillRect(40,0,5,1);
      ctx.fillStyle="#d8faff";ctx.fillRect(12,-2,15,1);ctx.fillRect(32,-2,5,1);

      if(impact>.18||isSpin){
        ctx.globalAlpha=isSpin?.72:.35+.55*impact;
        ctx.fillStyle="#c9f7fa";ctx.fillRect(27,-8,3,2);ctx.fillRect(39,-5,2,2);
        ctx.fillStyle="#fff7ed";ctx.fillRect(33,-7,2,2);
      }
      ctx.restore();
      return;
    }
    if(type==="singShot"&&selected==="taylor"){drawMicrophone();return;}
    if(type==="singShot"&&selected==="pingpong"){drawRacket(true);return;}
    if(type==="singShot"&&selected==="hairShotgun"){
      // Letilça puxa um pequeno feixe de mechas próprias e o solta em leque.
      ctx.save();ctx.translate(10,-47);ctx.rotate(localAngle*.12);
      const locks=[{y:-5,dy:-3,len:19},{y:0,dy:-1,len:23},{y:5,dy:2,len:18}];
      locks.forEach(function(lock,i){
        ctx.strokeStyle="#30252a";ctx.lineCap="round";ctx.lineWidth=2.25;
        ctx.beginPath();ctx.moveTo(-5,lock.y);ctx.quadraticCurveTo(3,lock.y+lock.dy,lock.len,lock.y+2);ctx.stroke();
        ctx.strokeStyle=i===1?"#c49a7b":"#8d5d4a";ctx.lineWidth=.8;
        ctx.beginPath();ctx.moveTo(-1,lock.y-1);ctx.quadraticCurveTo(7,lock.y+lock.dy-1,lock.len-2,lock.y+1);ctx.stroke();
      });
      ctx.fillStyle="#30252a";ctx.beginPath();ctx.ellipse(-3,0,4.2,5.4,-.18,0,Math.PI*2);ctx.fill();
      ctx.fillStyle="#a77b61";ctx.fillRect(-4,-3,2,2);ctx.fillRect(-2,2,2,1);
      ctx.restore();return;
    }
    if(type==="arcaneShot"){
      const cast=Math.sin(Math.PI*p);
      ctx.save();ctx.translate(handX+Math.cos(localAngle)*5,handY+Math.sin(localAngle)*5);ctx.rotate(p*1.15);
      // Aro quebrado em oito segmentos: aparência de selo, não uma esfera desfocada.
      ctx.strokeStyle="#8f7ac5";ctx.lineWidth=1.4;
      for(let i=0;i<8;i++){
        const a=i*Math.PI/4;ctx.save();ctx.rotate(a);
        ctx.beginPath();ctx.moveTo(10,-2);ctx.lineTo(13,-2);ctx.lineTo(13,2);ctx.stroke();
        ctx.restore();
      }
      // Cristal central de quatro faces, com contorno ameixa e facetas lilás.
      ctx.fillStyle="#3c3154";ctx.strokeStyle="#29243e";ctx.lineWidth=1.2;
      ctx.beginPath();ctx.moveTo(0,-11);ctx.lineTo(8,-3);ctx.lineTo(6,7);ctx.lineTo(0,11);ctx.lineTo(-7,5);ctx.lineTo(-8,-4);ctx.closePath();ctx.fill();ctx.stroke();
      ctx.fillStyle="#8f79c9";ctx.beginPath();ctx.moveTo(0,-9);ctx.lineTo(5,-3);ctx.lineTo(1,1);ctx.lineTo(-5,-3);ctx.closePath();ctx.fill();
      ctx.fillStyle="#cdbdf3";ctx.beginPath();ctx.moveTo(-5,-2);ctx.lineTo(0,2);ctx.lineTo(-1,8);ctx.lineTo(-6,4);ctx.closePath();ctx.fill();
      ctx.fillStyle="#f7f0ff";ctx.beginPath();ctx.moveTo(1,2);ctx.lineTo(6,-1);ctx.lineTo(4,6);ctx.lineTo(0,9);ctx.closePath();ctx.fill();
      ctx.fillStyle="#fff7ef";ctx.fillRect(-1,-5,2,3);ctx.fillRect(2,2,2,2);
      ctx.fillStyle="#e4d9ff";ctx.fillRect(-14,-2,2,2);ctx.fillRect(12,5,2,2);ctx.fillRect(-4,13,2,2);
      ctx.restore();return;
    }
    if(type==="sushiToss"){
      const windup=p<.28?1-p/.28:0;
      const release=p<.28?0:(p<.78?Math.sin(Math.PI*(p-.28)/.5):0);
      ctx.save();
      ctx.translate(handX+windup*1.4-release*.9,handY+windup*1.2-release*1.5);
      ctx.rotate(localAngle-.54+Math.min(1,p*1.35)*.82);
      ctx.fillStyle="#1f302c";ctx.strokeStyle="#202a2b";ctx.lineWidth=1.4;
      ctx.beginPath();ctx.moveTo(-9,-5);ctx.lineTo(-6,-8);ctx.lineTo(7,-8);ctx.lineTo(10,-5);
      ctx.lineTo(10,5);ctx.lineTo(7,8);ctx.lineTo(-6,8);ctx.lineTo(-9,5);ctx.closePath();ctx.fill();ctx.stroke();
      ctx.fillStyle="#efe8d7";ctx.fillRect(-6,-6,12,12);
      ctx.fillStyle="#fff7e8";ctx.fillRect(-4,-5,7,2);ctx.fillRect(3,3,2,2);
      ctx.fillStyle="#9e5361";ctx.fillRect(-3,-5,10,8);
      ctx.fillStyle="#d98783";ctx.fillRect(-2,-5,8,2);ctx.fillRect(0,-1,7,2);
      ctx.fillStyle="#f0b4a0";ctx.fillRect(2,-4,2,1);ctx.fillRect(5,0,2,1);
      ctx.fillStyle="#6b8b54";ctx.fillRect(-5,-2,3,4);
      ctx.fillStyle="#b8c77b";ctx.fillRect(-4,-1,1,2);
      ctx.fillStyle="#f6e9c8";ctx.fillRect(-6,-6,1,1);ctx.fillRect(7,5,1,1);
      if(release>.15){ctx.globalAlpha=.35+.45*release;ctx.fillStyle="#ffe3ca";ctx.fillRect(12,-8,2,2);ctx.fillRect(15,-1,2,2);}
      ctx.restore();return;
    }
    if(type==="pequiToss"){
      const windup=p<.26?1-p/.26:0;
      const release=p<.26?0:(p<.78?Math.sin(Math.PI*(p-.26)/.52):0);
      ctx.save();ctx.translate(handX+windup*1.1-release,handY+windup-release*1.6);
      ctx.rotate(localAngle-.3+Math.min(1,p*1.2)*.56);
      ctx.fillStyle="#40372e";ctx.strokeStyle="#292a29";ctx.lineWidth=1.25;
      ctx.beginPath();ctx.moveTo(-7,-9);ctx.lineTo(-5,-12);ctx.lineTo(5,-12);ctx.lineTo(7,-9);
      ctx.lineTo(8,8);ctx.lineTo(5,11);ctx.lineTo(-5,11);ctx.lineTo(-8,8);ctx.closePath();ctx.fill();ctx.stroke();
      ctx.fillStyle="#bc8d43";ctx.fillRect(-5,-7,10,15);
      ctx.fillStyle="#e6b958";ctx.fillRect(-4,-6,8,12);
      ctx.fillStyle="#f5d47d";ctx.fillRect(-4,-5,2,7);ctx.fillRect(2,3,2,3);
      ctx.fillStyle="#f6d6a0";ctx.fillRect(-6,-15,12,4);
      ctx.fillStyle="#59462d";ctx.fillRect(-6,-15,12,2);ctx.fillRect(-4,-17,8,2);
      ctx.fillStyle="#49603b";ctx.fillRect(-5,-1,10,6);
      ctx.fillStyle="#e9dca2";ctx.fillRect(-3,0,6,1);ctx.fillRect(-2,2,4,2);
      ctx.fillStyle="#fff0c7";ctx.fillRect(-3,-4,2,2);
      if(release>.16){ctx.globalAlpha=.4+.4*release;ctx.fillStyle="#f9df9b";ctx.fillRect(10,-9,2,2);ctx.fillRect(12,0,2,2);}
      ctx.restore();return;
    }
    if(type==="fairyPoint"){
      ctx.save();ctx.translate(handX,handY);ctx.rotate(localAngle-.12);
      ctx.strokeStyle="#5d493c";ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(-7,5);ctx.lineTo(11,-5);ctx.stroke();
      ctx.strokeStyle="#d6b87a";ctx.lineWidth=1.6;ctx.beginPath();ctx.moveTo(-7,4);ctx.lineTo(11,-5);ctx.stroke();
      ctx.fillStyle="#e5e9a7";ctx.strokeStyle="#748254";ctx.lineWidth=1;
      ctx.beginPath();ctx.moveTo(12,-12);ctx.lineTo(15,-7);ctx.lineTo(21,-6);ctx.lineTo(16,-2);ctx.lineTo(17,4);ctx.lineTo(12,1);ctx.lineTo(7,4);ctx.lineTo(8,-2);ctx.lineTo(4,-6);ctx.lineTo(10,-7);ctx.closePath();ctx.fill();ctx.stroke();
      ctx.restore();return;
    }
    if(type==="sunflowerCast"){
      ctx.save();ctx.translate(handX,handY);ctx.rotate(p*1.5);
      ctx.strokeStyle="#b68a4d";ctx.fillStyle="#f5d77f";ctx.lineWidth=1.2;
      for(let i=0;i<8;i++){ctx.save();ctx.rotate(i*Math.PI/4);ctx.beginPath();ctx.ellipse(0,-9,2.5,5,0,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.restore();}
      ctx.fillStyle="#8f663c";ctx.beginPath();ctx.arc(0,0,4.4,0,Math.PI*2);ctx.fill();
      ctx.fillStyle="#fff1bd";ctx.fillRect(-1,-1,2,2);
      ctx.restore();return;
    }
    if(type==="dryerCast"){
      ctx.save();ctx.translate(handX,handY);ctx.rotate(localAngle);
      ctx.fillStyle="#9bc8d2";ctx.strokeStyle="#527e8b";ctx.lineWidth=1.4;
      ctx.beginPath();ctx.roundRect(-7,-5,12,10,3);ctx.fill();ctx.stroke();
      ctx.fillStyle="#e9f6f4";ctx.beginPath();ctx.roundRect(3,-4,9,8,3);ctx.fill();ctx.stroke();
      ctx.fillStyle="#6e909b";ctx.fillRect(-3,5,5,9);
      ctx.fillStyle="#f7e8cc";ctx.fillRect(5,-2,3,4);
      ctx.restore();return;
    }
    if(type==="rhinitisCast"){
      ctx.save();ctx.translate(0,-39);
      ctx.globalAlpha=.35+.5*pulse;ctx.fillStyle="#e4f0d7";
      ctx.beginPath();ctx.arc(0,-4,5+pulse*2,0,Math.PI*2);ctx.arc(7,-7,3+pulse,0,Math.PI*2);ctx.arc(-6,-8,3+pulse,0,Math.PI*2);ctx.fill();
      ctx.restore();return;
    }
    if(type==="skatePush"){
      const kick=Math.sin(Math.PI*p);
      ctx.save();ctx.globalAlpha=.45+.45*kick;
      ctx.fillStyle="#9f6474";ctx.fillRect(-27,8,9,2);ctx.fillRect(-33,3,6,2);
      ctx.fillStyle="#eac67e";ctx.fillRect(-24,6,7,2);ctx.fillRect(-31,1,4,2);
      ctx.fillStyle="#fff0bd";ctx.fillRect(-18,8,3,2);ctx.fillRect(-27,-2,2,2);
      ctx.fillStyle="#dca96c";ctx.fillRect(22,7,4,2);ctx.fillRect(28,2,3,2);
      ctx.restore();return;
    }
    if(type==="perfumeCast"){
      ctx.save();ctx.translate(handX,handY);ctx.rotate(localAngle-.14);
      ctx.fillStyle="#d7c5dc";ctx.strokeStyle="#7d617b";ctx.lineWidth=1.4;
      ctx.beginPath();ctx.roundRect(-5,-7,11,16,3);ctx.fill();ctx.stroke();
      ctx.fillStyle="#d98cbd";ctx.beginPath();ctx.roundRect(-4,-4,9,9,2);ctx.fill();
      ctx.fillStyle="#c5b3cc";ctx.fillRect(-2,-11,5,4);ctx.fillRect(-1,-13,6,2);
      ctx.fillStyle="#fff1dc";ctx.fillRect(-2,-2,2,3);
      ctx.globalAlpha=.6;ctx.fillStyle="#efc5e7";ctx.fillRect(9,-10,2,2);ctx.fillRect(13,-6,2,2);
      ctx.restore();return;
    }
    if(type==="igualCast"){
      ctx.save();ctx.translate(handX,handY-3);ctx.rotate(localAngle-.18);
      ctx.strokeStyle="#6d5786";ctx.lineWidth=2.4;ctx.beginPath();ctx.roundRect(-6,-12,16,22,4);ctx.stroke();
      ctx.fillStyle="#cbb8e7";ctx.beginPath();ctx.roundRect(-4,-10,12,18,3);ctx.fill();
      ctx.strokeStyle="#f5e6ff";ctx.lineWidth=1;ctx.beginPath();ctx.arc(2,-1,4,0,Math.PI*2);ctx.stroke();
      ctx.fillStyle="#f4d2eb";ctx.fillRect(0,-3,4,1);ctx.fillRect(1,0,2,1);
      ctx.restore();return;
    }
    if(type==="bite"){
      ctx.save();ctx.translate(4,-48);ctx.globalAlpha=.8+.2*pulse;
      ctx.fillStyle="#8f3e5a";ctx.strokeStyle="#542b42";ctx.lineWidth=1.5;
      ctx.beginPath();ctx.ellipse(0,0,5,3.5+2*pulse,0,0,Math.PI*2);ctx.fill();ctx.stroke();
      ctx.fillStyle="#fff2e7";ctx.beginPath();ctx.moveTo(-3,-2);ctx.lineTo(-1,-2);ctx.lineTo(-2,1);ctx.closePath();ctx.moveTo(2,-2);ctx.lineTo(4,-2);ctx.lineTo(3,1);ctx.closePath();ctx.fill();
      ctx.restore();return;
    }
    if(type==="rageScream"){
      ctx.save();ctx.translate(4,-46);ctx.globalAlpha=1-p;
      ctx.strokeStyle="#f1acc5";ctx.lineWidth=2;ctx.shadowColor="#ffd9e8";ctx.shadowBlur=6;
      for(let i=0;i<3;i++){ctx.beginPath();ctx.arc(0,0,6+i*5+p*7,-.9,.9);ctx.stroke();}
      ctx.restore();return;
    }
    if(type==="lilyBloom"){
      ctx.save();ctx.translate(0,-22);ctx.rotate(p*1.3);
      for(let i=0;i<6;i++){
        ctx.save();ctx.rotate(i*Math.PI/3);
        ctx.fillStyle=i%2?"#d8eef0":"#fff0d1";ctx.strokeStyle="#8cb9b2";ctx.lineWidth=1;
        ctx.beginPath();ctx.ellipse(0,-9,3.2,7,0,0,Math.PI*2);ctx.fill();ctx.stroke();
        ctx.restore();
      }
      ctx.fillStyle="#e7c66f";ctx.beginPath();ctx.arc(0,0,3.5,0,Math.PI*2);ctx.fill();
      ctx.restore();return;
    }
    if(type==="roseStomp"){
      ctx.save();ctx.translate(side*10,22+Math.sin(p*Math.PI)*5);ctx.rotate(side*.32);
      ctx.fillStyle="#5c3b46";ctx.strokeStyle="#2f2935";ctx.lineWidth=1.4;
      ctx.beginPath();ctx.roundRect(-4,-3,13,6,2);ctx.fill();ctx.stroke();
      ctx.fillStyle="#ed9db4";ctx.fillRect(5,-2,3,2);
      ctx.globalAlpha=.8*pulse;ctx.strokeStyle="#e98ca8";ctx.lineWidth=1.6;
      for(let i=0;i<3;i++){ctx.beginPath();ctx.moveTo(7+i*3,1);ctx.lineTo(12+i*3,5+i);ctx.stroke();}
      ctx.restore();return;
    }
    if(type==="special_badu"){
      ctx.save();ctx.translate(-19,-29);ctx.rotate(-.18);
      ctx.fillStyle="#d6bed0";ctx.strokeStyle="#866c85";ctx.lineWidth=1.4;
      ctx.beginPath();ctx.roundRect(-7,-5,19,11,5);ctx.fill();ctx.stroke();
      ctx.fillStyle="#f5e6ec";ctx.fillRect(-3,-2,10,2);
      ctx.globalAlpha=.6;ctx.fillStyle="#d9c9ea";ctx.font="bold 9px Georgia,serif";ctx.fillText("Z",13,-10);ctx.fillText("z",20,-17);
      ctx.restore();return;
    }
    if(type==="special_pasta"){
      ctx.save();ctx.translate(handX,handY);ctx.rotate(localAngle-.2);
      ctx.strokeStyle="#a8794e";ctx.lineWidth=2.2;ctx.beginPath();ctx.moveTo(-8,7);ctx.lineTo(2,-2);ctx.stroke();
      ctx.fillStyle="#d9b36a";ctx.strokeStyle="#70543b";ctx.lineWidth=1.2;
      ctx.beginPath();ctx.ellipse(6,-5,5,7,-.5,0,Math.PI*2);ctx.fill();ctx.stroke();
      ctx.strokeStyle="#f4dfaa";ctx.lineWidth=1.2;
      for(let i=0;i<3;i++){ctx.beginPath();ctx.moveTo(3+i*2,-10);ctx.quadraticCurveTo(12+i*2,-17,9+i*2,-19);ctx.stroke();}
      ctx.restore();return;
    }
    if(type==="special_barbie"){
      const twinkle=.5+.5*Math.sin(p*Math.PI*2);
      ctx.save();ctx.translate(handX,handY-2);ctx.rotate(localAngle-.12+pulse*.16);
      ctx.fillStyle="#403046";ctx.fillRect(-11,4,19,3);
      ctx.fillStyle="#d5a35f";ctx.fillRect(-10,3,17,2);ctx.fillRect(-8,2,2,4);
      ctx.fillStyle="#f6dba2";ctx.fillRect(5,2,3,4);
      ctx.fillStyle="#5b3856";ctx.strokeStyle="#35243c";ctx.lineWidth=1.2;
      ctx.beginPath();ctx.moveTo(7,-12);ctx.lineTo(10,-8);ctx.lineTo(15,-7);
      ctx.lineTo(11,-3);ctx.lineTo(12,2);ctx.lineTo(7,0);ctx.lineTo(3,3);
      ctx.lineTo(3,-2);ctx.lineTo(-1,-7);ctx.lineTo(4,-8);ctx.closePath();ctx.fill();ctx.stroke();
      ctx.fillStyle="#ef8fc2";ctx.beginPath();ctx.moveTo(7,-10);ctx.lineTo(9,-7);ctx.lineTo(12,-7);
      ctx.lineTo(10,-4);ctx.lineTo(10,-1);ctx.lineTo(7,-3);ctx.lineTo(4,-1);
      ctx.lineTo(5,-5);ctx.lineTo(3,-7);ctx.lineTo(6,-8);ctx.closePath();ctx.fill();
      ctx.fillStyle="#ffe6f4";ctx.fillRect(6,-8,2,2);ctx.fillRect(8,-4,2,2);
      ctx.globalAlpha=.45+.5*twinkle;ctx.fillStyle="#fff1f8";
      ctx.fillRect(17,-13,2,2);ctx.fillRect(20,-5,2,2);ctx.fillRect(-1,-15,2,2);
      ctx.restore();return;
    }
        if(type==="special_letisla"){
      const flare=.55+.45*Math.sin(p*Math.PI*2);
      ctx.save();ctx.translate(side*19,-18);ctx.rotate(side*-.08);
      ctx.fillStyle="#4a282f";ctx.strokeStyle="#351f2a";ctx.lineWidth=1.2;
      ctx.beginPath();ctx.moveTo(-7,-3);ctx.lineTo(-10,-9);ctx.lineTo(-3,-8);ctx.lineTo(0,-13);
      ctx.lineTo(4,-8);ctx.lineTo(10,-9);ctx.lineTo(8,-2);ctx.lineTo(11,4);
      ctx.lineTo(3,5);ctx.lineTo(0,10);ctx.lineTo(-4,5);ctx.lineTo(-10,4);ctx.closePath();ctx.fill();ctx.stroke();
      ctx.fillStyle="#d94f58";ctx.fillRect(-6,-5,12,8);ctx.fillRect(-3,-8,6,3);
      ctx.fillStyle="#ffc16e";ctx.fillRect(-1,-7,3,7);ctx.fillRect(-1,2,3,2);
      ctx.fillStyle="#fff0c8";ctx.fillRect(0,-6,1,4);
      ctx.globalAlpha=.35+.5*flare;ctx.fillStyle="#f7a06b";
      ctx.fillRect(-14,-13,3,2);ctx.fillRect(11,-13,3,2);ctx.fillRect(-14,8,3,2);ctx.fillRect(12,8,3,2);
      ctx.restore();return;
    }
        if(type==="special_xoxo"){
      const beat=1+.05*Math.sin(p*Math.PI*2);
      ctx.save();ctx.translate(handX,handY-5);ctx.rotate(localAngle-.2);ctx.scale(beat,beat);
      ctx.fillStyle="#542742";ctx.strokeStyle="#51233f";ctx.lineWidth=1;
      ctx.beginPath();ctx.moveTo(0,7);ctx.lineTo(-4,3);ctx.lineTo(-10,-2);ctx.lineTo(-11,-7);
      ctx.lineTo(-8,-11);ctx.lineTo(-3,-11);ctx.lineTo(0,-7);ctx.lineTo(3,-11);
      ctx.lineTo(8,-11);ctx.lineTo(11,-7);ctx.lineTo(10,-2);ctx.lineTo(4,4);ctx.closePath();ctx.fill();ctx.stroke();
      ctx.fillStyle="#eb82b8";ctx.beginPath();ctx.moveTo(0,4);ctx.lineTo(-4,0);ctx.lineTo(-8,-3);
      ctx.lineTo(-8,-7);ctx.lineTo(-5,-9);ctx.lineTo(-2,-8);ctx.lineTo(0,-5);
      ctx.lineTo(3,-8);ctx.lineTo(6,-9);ctx.lineTo(8,-6);ctx.lineTo(7,-3);ctx.lineTo(0,4);ctx.closePath();ctx.fill();
      ctx.fillStyle="#ffd7eb";ctx.fillRect(-5,-7,2,2);ctx.fillRect(2,-6,2,2);ctx.fillRect(0,-1,2,2);
      ctx.globalAlpha=.6;ctx.fillStyle="#fff2f8";ctx.fillRect(13,-13,2,2);ctx.fillRect(17,-6,2,2);
      ctx.restore();return;
    }
        if(type==="tsukiSlash"){
      const clawImpact=p<.18?0:(p<.75?Math.sin(Math.PI*(p-.18)/.57):0);
      ctx.save();ctx.translate(handX,handY);
      ctx.rotate(localAngle-.42+p*.92);
      ctx.fillStyle="#382c43";ctx.strokeStyle="#241f34";ctx.lineWidth=1.2;
      ctx.beginPath();ctx.moveTo(-8,-5);ctx.lineTo(-1,-7);ctx.lineTo(5,-3);ctx.lineTo(4,5);ctx.lineTo(-3,8);ctx.lineTo(-9,3);ctx.closePath();ctx.fill();ctx.stroke();
      const claws=[{y:-5,dy:-8},{y:0,dy:-2},{y:5,dy:4}];
      claws.forEach(function(claw,i){
        ctx.strokeStyle="#43334f";ctx.lineWidth=4.1;ctx.lineCap="square";
        ctx.beginPath();ctx.moveTo(0,claw.y);ctx.quadraticCurveTo(13,claw.dy-2,28,claw.dy-4);ctx.stroke();
        ctx.strokeStyle=i===1?"#d8c6f2":"#b7a5dc";ctx.lineWidth=2.2;
        ctx.beginPath();ctx.moveTo(1,claw.y-1);ctx.quadraticCurveTo(14,claw.dy-3,27,claw.dy-5);ctx.stroke();
        ctx.strokeStyle="#f4eaff";ctx.lineWidth=.9;
        ctx.beginPath();ctx.moveTo(5,claw.y-2);ctx.lineTo(23,claw.dy-5);ctx.stroke();
      });
      if(clawImpact>.12){ctx.globalAlpha=.45+.4*clawImpact;ctx.fillStyle="#f5d9ff";ctx.fillRect(24,-13,2,2);ctx.fillRect(30,-2,2,2);ctx.fillRect(18,9,2,2);}
      ctx.restore();return;
    }
    if(type==="special_invisibility"){
      ctx.save();ctx.globalAlpha=.62*(1-p*.48);
      ctx.fillStyle="rgba(145,180,216,.12)";ctx.strokeStyle="#b9cde8";ctx.lineWidth=1.6;
      ctx.beginPath();ctx.moveTo(-9,-39);ctx.lineTo(-16,-27);ctx.lineTo(-20,-9);ctx.lineTo(-25,9);
      ctx.lineTo(-24,25);ctx.lineTo(-14,31);ctx.lineTo(0,35);ctx.lineTo(14,31);
      ctx.lineTo(24,25);ctx.lineTo(25,9);ctx.lineTo(20,-9);ctx.lineTo(16,-27);ctx.lineTo(9,-39);
      ctx.closePath();ctx.fill();ctx.stroke();
      ctx.strokeStyle="#e4efff";ctx.lineWidth=1.1;
      ctx.beginPath();ctx.moveTo(-9,-32);ctx.lineTo(-15,-8);ctx.lineTo(-17,14);ctx.moveTo(9,-32);ctx.lineTo(15,-8);ctx.lineTo(17,14);ctx.stroke();
      ctx.fillStyle="#e7f0ff";ctx.fillRect(-23,-17,2,2);ctx.fillRect(21,-3,2,2);ctx.fillRect(13,25,2,2);
      ctx.fillStyle="#9db9dd";ctx.fillRect(-18,28,4,2);ctx.fillRect(15,28,4,2);
      ctx.restore();return;
    }
        if(type==="batTeleport"){
      ctx.save();ctx.translate(0,-18);ctx.globalAlpha=.78*(1-p*.35);
      for(let i=0;i<3;i++){
        ctx.save();ctx.rotate(p*Math.PI*2/3+i*Math.PI*2/3);
        ctx.fillStyle="#2c2c4b";ctx.strokeStyle="#aebfe1";ctx.lineWidth=1.1;
        ctx.beginPath();ctx.moveTo(0,-31);ctx.lineTo(-5,-26);ctx.lineTo(-12,-29);
        ctx.lineTo(-10,-20);ctx.lineTo(-15,-15);ctx.lineTo(-4,-16);ctx.lineTo(0,-10);
        ctx.lineTo(4,-16);ctx.lineTo(15,-15);ctx.lineTo(10,-20);ctx.lineTo(12,-29);
        ctx.lineTo(5,-26);ctx.closePath();ctx.fill();ctx.stroke();
        ctx.fillStyle="#e1e9fb";ctx.fillRect(-1,-26,2,9);ctx.fillRect(-8,-21,2,2);ctx.fillRect(7,-21,2,2);
        ctx.restore();
      }
      ctx.fillStyle="#f1f3ff";ctx.fillRect(-2,-28,4,4);ctx.fillRect(13,-7,2,2);ctx.fillRect(-15,5,2,2);
      ctx.restore();return;
    }
        if(type==="rivotril"){
      ctx.save();ctx.translate(handX,handY);ctx.rotate(localAngle-.16+pulse*.035);
      ctx.fillStyle="#34283f";ctx.strokeStyle="#27202f";ctx.lineWidth=1.3;
      ctx.beginPath();ctx.moveTo(-8,-3);ctx.lineTo(-5,-7);ctx.lineTo(5,-7);ctx.lineTo(9,-3);
      ctx.lineTo(9,3);ctx.lineTo(5,7);ctx.lineTo(-5,7);ctx.lineTo(-8,3);ctx.closePath();ctx.fill();ctx.stroke();
      ctx.fillStyle="#d8c4e9";ctx.beginPath();ctx.moveTo(-5,-5);ctx.lineTo(0,-5);ctx.lineTo(0,5);ctx.lineTo(-5,5);ctx.lineTo(-7,2);ctx.lineTo(-7,-2);ctx.closePath();ctx.fill();
      ctx.fillStyle="#84699f";ctx.beginPath();ctx.moveTo(0,-5);ctx.lineTo(5,-5);ctx.lineTo(7,-2);ctx.lineTo(7,2);ctx.lineTo(5,5);ctx.lineTo(0,5);ctx.closePath();ctx.fill();
      ctx.strokeStyle="#fff5e9";ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(0,-5);ctx.lineTo(0,5);ctx.stroke();
      ctx.fillStyle="#fff8ee";ctx.fillRect(-5,-3,2,2);ctx.fillRect(3,1,2,2);
      ctx.restore();return;
    }
        if(type==="special_fiat500"){
      ctx.save();ctx.translate(side*18,-24);ctx.rotate(localAngle-.18+pulse*.03);
      ctx.fillStyle="#292533";ctx.strokeStyle="#211c2a";ctx.lineWidth=1.2;
      ctx.beginPath();ctx.moveTo(-8,2);ctx.lineTo(-7,-5);ctx.lineTo(-3,-8);ctx.lineTo(5,-8);
      ctx.lineTo(9,-4);ctx.lineTo(10,3);ctx.lineTo(7,6);ctx.lineTo(-6,6);ctx.closePath();ctx.fill();ctx.stroke();
      ctx.fillStyle="#f1d17b";ctx.fillRect(-6,-4,12,7);ctx.fillRect(-4,-7,7,3);
      ctx.fillStyle="#8fb9c2";ctx.fillRect(-3,-6,3,3);ctx.fillRect(1,-6,4,3);
      ctx.fillStyle="#fff2c8";ctx.fillRect(-5,-3,2,2);ctx.fillRect(6,-2,2,2);
      ctx.fillStyle="#40364a";ctx.fillRect(-6,4,3,4);ctx.fillRect(5,4,3,4);
      ctx.fillStyle="#b9c5ce";ctx.fillRect(-5,5,2,2);ctx.fillRect(6,5,2,2);
      ctx.fillStyle="#b84b50";ctx.fillRect(-8,0,2,2);ctx.fillRect(9,0,2,2);
      ctx.restore();return;
    }
        if(type==="tennisServe"){drawRacket(false);return;}
    if(type==="boomerangThrow"){
      const windup=p<.25?1-p/.25:0;
      const release=p<.25?0:(p<.74?Math.sin(Math.PI*(p-.25)/.49):0);
      ctx.save();ctx.translate(handX+windup*1.1-release,handY+windup*1.4-release*1.5);
      ctx.rotate(localAngle-.45+Math.min(1,p*1.25)*.72);
      ctx.fillStyle="#302a32";ctx.strokeStyle="#211f2a";ctx.lineWidth=1.5;
      ctx.beginPath();ctx.moveTo(-11,9);ctx.lineTo(-13,5);ctx.lineTo(-7,-1);ctx.lineTo(5,-14);
      ctx.lineTo(10,-16);ctx.lineTo(15,-12);ctx.lineTo(12,-7);ctx.lineTo(3,3);
      ctx.lineTo(-3,12);ctx.lineTo(-7,14);ctx.closePath();ctx.fill();ctx.stroke();
      ctx.fillStyle="#97613e";
      ctx.beginPath();ctx.moveTo(-8,8);ctx.lineTo(-9,5);ctx.lineTo(-4,0);ctx.lineTo(7,-12);
      ctx.lineTo(10,-13);ctx.lineTo(12,-11);ctx.lineTo(8,-6);ctx.lineTo(0,3);
      ctx.lineTo(-5,10);ctx.closePath();ctx.fill();
      ctx.fillStyle="#dfb875";ctx.fillRect(-7,5,5,2);ctx.fillRect(-2,-1,6,2);ctx.fillRect(5,-9,5,2);
      ctx.fillStyle="#f6dfad";ctx.fillRect(7,-12,2,2);ctx.fillRect(-9,8,2,2);
      ctx.restore();return;
    }
    if(type==="jutsu"||type==="jutsuRelease"){
      const release=type==="jutsuRelease";
      const sealPulse=release?1-p:Math.sin(Math.PI*p);
      ctx.save();ctx.translate(0,-23+(release?pulse*2:0));ctx.rotate((p-.5)*.24);
      // Mangas curtas e punhos em ameixa/dourado.
      ctx.fillStyle="#392b49";ctx.fillRect(-19,-4,8,12);ctx.fillRect(11,-4,8,12);
      ctx.fillStyle="#a85d7b";ctx.fillRect(-17,-2,5,8);ctx.fillRect(12,-2,5,8);
      ctx.fillStyle="#e4bf82";ctx.fillRect(-18,5,7,2);ctx.fillRect(11,5,7,2);
      // Mãos cruzadas em pixels claros para sugerir os selos tradicionais.
      ctx.strokeStyle="#e9d6c9";ctx.lineWidth=3.2;ctx.lineCap="square";
      ctx.beginPath();ctx.moveTo(-13,5);ctx.lineTo(-5,-3);ctx.lineTo(0,1);ctx.lineTo(7,-7);
      ctx.moveTo(13,5);ctx.lineTo(5,-3);ctx.lineTo(0,2);ctx.lineTo(-7,-7);ctx.stroke();
      ctx.strokeStyle="#fff0df";ctx.lineWidth=1.2;
      ctx.beginPath();ctx.moveTo(-8,1);ctx.lineTo(-2,-4);ctx.moveTo(8,1);ctx.lineTo(2,-4);ctx.stroke();
      // Selo central em forma de diamante segmentado.
      ctx.fillStyle="#3d3158";ctx.strokeStyle="#cbb8ef";ctx.lineWidth=1.2;
      ctx.beginPath();ctx.moveTo(0,-9);ctx.lineTo(7,-1);ctx.lineTo(0,8);ctx.lineTo(-7,-1);ctx.closePath();ctx.fill();ctx.stroke();
      ctx.fillStyle="#f8edff";ctx.fillRect(-1,-4,2,6);ctx.fillRect(-3,-1,6,2);
      if(release){
        ctx.globalAlpha=.35+.45*sealPulse;
        ctx.fillStyle="#e6cfff";ctx.fillRect(-20,-11,2,2);ctx.fillRect(18,-9,2,2);ctx.fillRect(-13,12,2,2);ctx.fillRect(12,12,2,2);
      }else{
        ctx.globalAlpha=.3+.3*sealPulse;ctx.strokeStyle="#cbb8ef";ctx.lineWidth=1;
        ctx.beginPath();ctx.moveTo(-22,-10);ctx.lineTo(-17,-10);ctx.moveTo(17,-10);ctx.lineTo(22,-10);ctx.stroke();
      }
      ctx.restore();
    }
  }


  // Renderiza os objetos das mãos em resolução reduzida e amplia por nearest-neighbour.
  // Assim, microfone, espada, raquete e objetos mágicos usam blocos compatíveis
  // com os pixels do spritesheet, sem alterar escala ou posição final.
  const LETILCA_ACTION_PROP_CANVAS=document.createElement("canvas");
  LETILCA_ACTION_PROP_CANVAS.width=128;
  LETILCA_ACTION_PROP_CANVAS.height=128;
  function drawLetilcaActionProp(ctx,motion,aimX,aimY,progress){
    if(!motion)return;
    const actionCtx=LETILCA_ACTION_PROP_CANVAS.getContext("2d");
    actionCtx.setTransform(1,0,0,1,0,0);
    actionCtx.globalAlpha=1;
    actionCtx.clearRect(0,0,LETILCA_ACTION_PROP_CANVAS.width,LETILCA_ACTION_PROP_CANVAS.height);
    actionCtx.imageSmoothingEnabled=false;
    actionCtx.setTransform(.75,0,0,.75,64,64);
    drawLetilcaActionPropRaw(actionCtx,motion,aimX,aimY,progress);
    ctx.save();
    ctx.imageSmoothingEnabled=false;
    ctx.drawImage(LETILCA_ACTION_PROP_CANVAS,-64/.75,-64/.75,128/.75,128/.75);
    ctx.restore();
  }

  function drawLetilcaBenchSeat(ctx){
    // Assento alto de madeira e vinho atravessando as coxas; as pernas e botas
    // permanecem aparentes abaixo do banco para sugerir a postura sentada.
    ctx.save();
    ctx.fillStyle="rgba(28,24,31,.22)";
    ctx.beginPath();ctx.ellipse(0,15,27,4,0,0,Math.PI*2);ctx.fill();
    ctx.fillStyle="#4d342f";ctx.strokeStyle="#2e2932";ctx.lineWidth=1.6;
    ctx.beginPath();ctx.roundRect(-25,-19,50,8,2);ctx.fill();ctx.stroke();
    ctx.fillStyle="#8f5262";ctx.fillRect(-21,-17,42,4);
    ctx.fillStyle="#d9b773";ctx.fillRect(-23,-18,46,1);
    ctx.strokeStyle="#754d3c";ctx.lineWidth=2.7;
    ctx.beginPath();
    ctx.moveTo(-19,-11);ctx.lineTo(-21,13);
    ctx.moveTo(19,-11);ctx.lineTo(21,13);
    ctx.moveTo(-19,5);ctx.lineTo(19,5);
    ctx.stroke();
    ctx.fillStyle="#d9b773";ctx.fillRect(-22,12,4,1);ctx.fillRect(18,12,4,1);
    ctx.restore();
  }

  function drawLetilcaRollerSkates(ctx){
    const active=game&&game.specialActive&&game.specialActive.id==="ciciSkates"&&game.elapsed<game.specialActive.until;
    if(!active)return;
    ctx.save();ctx.strokeStyle="#a864a6";ctx.fillStyle="#f1d8e9";ctx.lineWidth=1.4;
    [-10,10].forEach(function(x){
      // A base do patim encosta na sola; os rodízios ficam logo abaixo.
      ctx.beginPath();ctx.roundRect(x-5,1,10,4,2);ctx.fill();ctx.stroke();
      ctx.fillStyle="#2e3440";
      for(let i=0;i<2;i++){ctx.beginPath();ctx.arc(x-3+i*6,7,2,0,Math.PI*2);ctx.fill();}
      ctx.fillStyle="#f1d8e9";
    });
    ctx.restore();
  }

  function drawLetilcaSkateboard(ctx){
    if(!game||!(game.skills.skateboard||0))return;
    if(game.specialActive&&game.specialActive.id==="ciciSkates"&&game.elapsed<game.specialActive.until)return;
    const p=game.player;
    const boost=game.elapsed<(game.skateBoostUntil||0);
    const roll=p.walking?Math.sin(p.walkTime*1.3):Math.sin(game.elapsed*4)*.03;
    const push=game.playerAction&&game.playerAction.type==="skatePush";
    const pushPulse=push?Math.sin(Math.PI*Math.max(0,Math.min(1,game.playerAction.progress||0))):0;
    const lift=boost?Math.sin(game.elapsed*22)*.7:0;
    ctx.save();ctx.translate(0,3+lift);ctx.rotate(roll*.045-(pushPulse*.045));
    ctx.fillStyle="rgba(32,25,29,.22)";
    ctx.beginPath();ctx.moveTo(-24,8);ctx.lineTo(-19,6);ctx.lineTo(19,6);ctx.lineTo(24,8);
    ctx.lineTo(20,12);ctx.lineTo(-20,12);ctx.closePath();ctx.fill();
    [-14,14].forEach(function(x){
      ctx.fillStyle="#272a34";ctx.fillRect(x-5,3,10,4);
      ctx.fillStyle="#1f252d";ctx.fillRect(x-4,5,8,6);
      ctx.fillStyle="#d7d0c1";ctx.fillRect(x-3,6,6,4);
      ctx.fillStyle="#8d7c70";ctx.fillRect(x-1,7,2,2);
      ctx.fillStyle="#e7c58c";ctx.fillRect(x-2,3,4,1);
    });
    ctx.fillStyle="#241f2d";ctx.strokeStyle="#171a24";ctx.lineWidth=1.5;
    ctx.beginPath();ctx.moveTo(-25,-1);ctx.lineTo(-22,-5);ctx.lineTo(-16,-7);
    ctx.lineTo(16,-7);ctx.lineTo(22,-5);ctx.lineTo(25,-1);
    ctx.lineTo(22,4);ctx.lineTo(16,6);ctx.lineTo(-16,6);ctx.lineTo(-22,4);ctx.closePath();
    ctx.fill();ctx.stroke();
    ctx.fillStyle="#853c60";
    ctx.beginPath();ctx.moveTo(-21,-2);ctx.lineTo(-18,-5);ctx.lineTo(18,-5);
    ctx.lineTo(21,-2);ctx.lineTo(18,3);ctx.lineTo(-18,3);ctx.closePath();ctx.fill();
    ctx.fillStyle="#bd6b86";ctx.fillRect(-16,-4,32,2);
    ctx.fillStyle="#e6c17d";ctx.fillRect(-19,-5,38,1);ctx.fillRect(-18,4,36,1);
    ctx.fillStyle="#332d3b";
    for(let i=0;i<8;i++)ctx.fillRect(-14+i*4,-1+(i%2),2,2);
    for(let i=0;i<6;i++)ctx.fillRect(-10+i*4,1,1,1);
    ctx.fillStyle="#f0c5d4";ctx.fillRect(-2,-3,4,6);ctx.fillRect(-4,-1,8,2);
    ctx.fillStyle="#e6c17d";ctx.fillRect(-1,-2,2,4);
    ctx.fillStyle="#fff0dc";ctx.fillRect(-1,-4,2,1);
    ctx.fillStyle="#d4a66d";ctx.fillRect(-11,6,22,1);
    if(boost){
      ctx.globalAlpha=.78;ctx.fillStyle="#eac67e";
      ctx.fillRect(-31,5,5,2);ctx.fillRect(-37,1,3,2);ctx.fillRect(-43,7,2,2);
      ctx.fillStyle="#fff0bd";ctx.fillRect(-26,1,2,2);ctx.fillRect(29,-1,3,2);
      ctx.fillStyle="#f4d89a";ctx.fillRect(33,4,4,2);
    }else if(p.walking){
      ctx.globalAlpha=.3;ctx.fillStyle="#e6bd82";ctx.fillRect(-29,5,3,1);ctx.fillRect(28,5,2,1);
    }
    ctx.restore();
  }

  function drawLetilcaHeroArtwork(ctx,ghost,actionType,actionPulse,actionProgress,aimX){
    if(!letilcaSpriteSheetImage){
      preloadLetilcaSpriteSheet();
      if(!letilcaHeroArtwork)preloadLetilcaHeroArtwork();
      // Aguarda os quadros reais da boneca; nunca desenha a personagem genérica.
      if(!letilcaHeroArtwork)return true;
    }
    const p=game.player;
    const now=game.elapsed;
    const motion=!ghost&&p.actionMotion&&now-p.actionMotion.started<p.actionMotion.duration?p.actionMotion:null;
    let state="idle",stateElapsed=now;
    if(!ghost&&((motion&&motion.type==="hurt")||now<(p.hurtUntil||0))){
      state="damage";
      stateElapsed=motion&&motion.type==="hurt"?now-motion.started:Math.max(0,now-(p.hurtUntil-.82));
    }else if(!ghost&&now<(p.levelUpUntil||0)){
      state="victory";
      stateElapsed=now-(p.levelUpStarted||now);
    }else if(!ghost&&actionType==="special_bench"){
      // O banquinho usa repouso; a antiga pose de conjuração não representa o gesto sentado.
      state="idle";stateElapsed=now;
    }else if(!ghost&&motion&&(motion.type==="special_ciciSkates"||(motion.type==="skatePush"&&p.walking))){
      // Patins e arrancada usam os quadros de caminhada, não a pose de conjuração.
      state=p.walking?"walk":"idle";stateElapsed=p.walking?p.walkTime/12.5:now;
    }else if(!ghost&&motion){
      // Ação ativa tem prioridade sobre o ciclo de caminhada, para que o golpe
      // e o arremesso não sejam substituídos por um quadro neutro.
      state="action";stateElapsed=now-motion.started;
    }else if(p.walking){
      state="walk";stateElapsed=p.walkTime/12.5;
    }

    const facing=motion?(aimX||p.facingX||1):(p.walking?(p.facingX||1):(aimX||p.facingX||1));
    const flip=facing<-.08;
    const walkWave=p.walking?Math.sin(p.walkTime):0;
    const isMoving=state==="walk";
    const isDamage=state==="damage";
    const isVictory=state==="victory";
    const castPulse=motion?Math.sin(Math.PI*Math.max(0,Math.min(1,(now-motion.started)/Math.max(.12,motion.duration)))):0;
    const bob=isMoving?-Math.abs(walkWave)*.8:(!isDamage?Math.sin(now*1.7)*.12:0)-castPulse*.8;
    const recoil=isDamage?-2.2:0;
    const celebration=isVictory?Math.sin(Math.min(1,stateElapsed*4)*Math.PI)*1.6:0;
    const tilt=(isMoving?(p.facingX||0)*.028:0)+(isDamage?-.035:0)+(motion?(aimX>=0?-1:1)*castPulse*.025:0);

    ctx.save();
    ctx.imageSmoothingEnabled=false;
    ctx.translate((isMoving?walkWave*.45:0)+recoil,27+bob+celebration);
    ctx.rotate(tilt);
    ctx.scale(flip?-1:1,1);

    // A capa é desenhada somente pelos quadros originais do spritesheet.

    // Desenha a célula completa na proporção original; só a escala global de 90% reduz a arte.
    // A ponta da capa e os calcanhares ficam afastados do limite efetivo de desenho.
    const destination=PLAYER_SPRITE_DESTINATION;
    let drewSprite=false;
    if(!ghost){
      drawLetilcaSkateboard(ctx);
      drawLetilcaRollerSkates(ctx);
    }
    if(state==="walk"&&letilcaWalkSpriteSheetImage){
      const walkFrame=Math.floor(Math.max(0,stateElapsed)*10)%7;
      // A célula original é 80×107; o deslocamento interno preserva a margem
      // transparente e mantém a sola na âncora comum usada pelo restante da boneca.
      ctx.drawImage(letilcaWalkSpriteSheetImage,walkFrame*80,0,80,107,
        destination.x+12,destination.y+10,80,107);
      drewSprite=true;
    }else{
      drewSprite=drawLetilcaSpriteSheetFrame(ctx,state,stateElapsed,destination,actionType,motion?motion.duration:null);
    }
    if(!drewSprite&&letilcaHeroArtwork){
      // Fallback apenas para falha de rede: mantém a arte aprovada, sem boneco genérico.
      const ratio=letilcaHeroArtwork.naturalWidth/letilcaHeroArtwork.naturalHeight;
      const height=82.8,width=height*ratio;
      ctx.drawImage(letilcaHeroArtwork,-width/2,-height,width,height);
    }
    if(!ghost&&actionType==="special_bench")drawLetilcaBenchSeat(ctx);
    if(!ghost&&game.skills.cuteGaze){
      // Brilho rosa de foco nos olhos enquanto o feixe contínuo está ativo.
      const gazePulse=.6+.4*Math.sin(now*13);
      ctx.save();ctx.globalAlpha=gazePulse;ctx.fillStyle="#f6b5d1";
      ctx.fillRect(13,-71,3,2);ctx.fillRect(17,-69,2,2);
      ctx.fillStyle="#fff2f7";ctx.fillRect(14,-72,1,1);
      ctx.restore();
    }
    if(!ghost&&motion&&!isDamage&&!isVictory){
      drawLetilcaActionProp(ctx,motion,aimX,motion.aimY||0,(now-motion.started)/Math.max(.12,motion.duration));
    }
    if(isVictory){
      ctx.save();
      ctx.globalAlpha=.9;
      ctx.fillStyle="#f6d58f";
      ctx.font="bold 9px Georgia,serif";
      ctx.textAlign="center";
      ctx.fillText("✦",flip?-31:31,-70-Math.sin(now*12)*2);
      ctx.restore();
    }
    ctx.restore();
    return true;
  }

  preloadLetilcaSpriteSheet();

  let skillIconSheetReady = null;
  function loadSkillIconSheet() {
    if (skillIconSheetReady) return skillIconSheetReady;
    skillIconSheetReady = new Promise(function(resolve){
    const sheet = new Image();
    sheet.decoding = "async";
    sheet.onload = function(){
      try {
        if(sheet.naturalWidth !== 2400 || sheet.naturalHeight !== 1068) {
          throw new Error("Dimensão inesperada na grade de cartas: "+sheet.naturalWidth+"×"+sheet.naturalHeight+".");
        }
        const skillIds = Object.keys(skillDefs);
        const atlasSkillIds = skillIds.filter(function(id){return id !== "ansiedade" && id !== "cuteGaze";});
        const mappedIds = Object.keys(SKILL_ICON_GRID_POSITION);
        if(atlasSkillIds.length !== 31 || mappedIds.length !== 31 || atlasSkillIds.some(function(id){return !SKILL_ICON_GRID_POSITION[id];})) {
          throw new Error("O mapeamento do atlas não corresponde às 31 cartas com sprites em grade.");
        }
        mappedIds.forEach(function(id){
          const position = SKILL_ICON_GRID_POSITION[id];
          const xRange = SKILL_ICON_X_RANGES[position[0]];
          const yRange = SKILL_ICON_Y_RANGES[position[1]];
          const cropWidth = xRange[1] - xRange[0];
          const cropHeight = yRange[1] - yRange[0];
          const crop = document.createElement("canvas");
          crop.width = cropWidth;
          crop.height = cropHeight;
          const context = crop.getContext("2d");
          if(!context) throw new Error("Não foi possível preparar o recorte da carta "+id+".");
          context.imageSmoothingEnabled = false;
          context.drawImage(sheet,xRange[0],yRange[0],cropWidth,cropHeight,0,0,cropWidth,cropHeight);
          SKILL_ICON_SPRITES[id] = crop.toDataURL("image/webp",0.94);
        });
        refreshSkillArtwork(mainView);
        refreshSkillArtwork(modalRoot);
        resolve(true);
      } catch(error) {
        console.error("Falha ao preparar as artes das cartas de habilidade:",error);
        resolve(false);
      }
    };
    sheet.onerror = function(){
      console.warn("Não foi possível carregar a grade de cartas de habilidade.");
      resolve(false);
    };
    sheet.src = SKILL_ICON_SHEET_URL;
    });
    return skillIconSheetReady;
  }


  // Grade 3×3 das artes das melhorias e cartas de uso único.
  // Cada recorte é carregado apenas para as escolhas de evolução da partida.
  const CHOICE_ARTWORK_SHEET_URL = "./Gemini_Generated_Image_53efcf3c1ae818db%20(1).jpeg?v=20261223-choice-card-art-v1";
  const CHOICE_ARTWORK_X_RANGES = [[10,790],[810,1590],[1610,2390]];
  const CHOICE_ARTWORK_Y_RANGES = [[10,348],[365,703],[720,1058]];
  const CHOICE_ARTWORK_GRID_POSITION = Object.freeze({
    damage:[0,0], attackSpeed:[1,0], area:[2,0],
    hp:[0,1], resistance:[1,1], magnet:[2,1],
    chilique:[0,2], fortune:[1,2], medkit:[2,2]
  });
  const CHOICE_ARTWORK_SPRITES = Object.create(null);
  let choiceArtworkSheetReady = null;
  function loadChoiceArtworkSheet() {
    if (choiceArtworkSheetReady) return choiceArtworkSheetReady;
    choiceArtworkSheetReady = new Promise(function(resolve){
    const sheet = new Image();
    sheet.decoding = "async";
    sheet.onload = function(){
      try {
        if(sheet.naturalWidth !== 2400 || sheet.naturalHeight !== 1068) {
          throw new Error("Dimensão inesperada na grade de melhorias: "+sheet.naturalWidth+"×"+sheet.naturalHeight+".");
        }
        Object.keys(CHOICE_ARTWORK_GRID_POSITION).forEach(function(id){
          const position = CHOICE_ARTWORK_GRID_POSITION[id];
          const xRange = CHOICE_ARTWORK_X_RANGES[position[0]];
          const yRange = CHOICE_ARTWORK_Y_RANGES[position[1]];
          const cropWidth = xRange[1] - xRange[0];
          const cropHeight = yRange[1] - yRange[0];
          const crop = document.createElement("canvas");
          crop.width = cropWidth;
          crop.height = cropHeight;
          const context = crop.getContext("2d");
          if(!context) throw new Error("Não foi possível preparar a arte da carta "+id+".");
          context.imageSmoothingEnabled = false;
          context.drawImage(sheet,xRange[0],yRange[0],cropWidth,cropHeight,0,0,cropWidth,cropHeight);
          CHOICE_ARTWORK_SPRITES[id] = crop.toDataURL("image/webp",0.94);
        });
        resolve(true);
      } catch(error) {
        console.error("Falha ao preparar as artes das cartas de melhoria:",error);
        resolve(false);
      }
    };
    sheet.onerror = function(){
      console.warn("Não foi possível carregar a grade de artes das cartas de melhoria.");
      resolve(false);
    };
    sheet.src = CHOICE_ARTWORK_SHEET_URL;
    });
    return choiceArtworkSheetReady;
  }

  function skillDamageScale(id,level){
    const skill=skillDefs[id],max=skill&&Number(skill.max)||5;
    if(!level||max<=1)return 1;
    const current=Math.max(1,Math.min(max,Number(level)||1));
    return .7+.3*((current-1)/(max-1));
  }

  const enemyDefs = {
    hand: { name: "Mão da Cosquinha", hp: 28, speed: 46, damage: 8, coins: 1, coinChance: 0.2625, coinMin: 1, coinMax: 2, xp: 8, r: 19 },
    onion: { name: "Cebola Mutante", hp: 35, speed: 39, damage: 10, coins: 1, coinChance: 0.2625, coinMin: 1, coinMax: 2, xp: 10, r: 19 },
    pickle: { name: "Picles Mutante", hp: 22, speed: 65, damage: 7, coins: 1, coinChance: 0.2625, coinMin: 1, coinMax: 2, xp: 7, r: 15 },
    crowd: { name: "Multidão Invasora", hp: 33.6, speed: 43, damage: 7, coins: 1, coinChance: 0.2625, coinMin: 1, coinMax: 2, xp: 13, r: 22 },
    snake: { name: "Cobra do Pavor", hp: 62, speed: 75, damage: 15, coins: 20, coinChance: 0.53, coinMin: 15, coinMax: 25, xp: 25, r: 20, zooAnimal:true },
    soap: { name: "Sabonete Escorregadio", hp: 94.875, speed: 75.9, damage: 9, coins: 26, coinChance: 0.6, coinMin: 20, coinMax: 32, xp: 24, r: 19 },
    migraine: { name: "Enxaqueca", hp: 96, speed: 64.5, damage: 7.8, coins: 52, coinChance: 0.7, coinMin: 40, coinMax: 64, xp: 30, r: 24 },
    milk: { name: "Leite Azedo", hp: 72, speed: 53, damage: 13, coins: 20, coinChance: 0.53, coinMin: 15, coinMax: 24, xp: 23, r: 20 },
    fart: { name: "Pum", hp: 1, speed: 82.8, damage: 5.6, coins: 0, coinChance: 0, coinMin: 0, coinMax: 0, xp: 8, r: 15 },
    mosquito: { name: "Pernilongo", hp: 16.25, speed: 106, damage: 7, coins: 7, coinChance: 0.43, coinMin: 5, coinMax: 8, xp: 12, r: 9 },
    mathematician: { name: "Matemático", hp: 2880, speed: 74, damage: 18, coins: 163, coinChance: 1, coinMin: 125, coinMax: 200, xp: 70, r: 25 },
    bananinhaBoss: { name: "Cachaça Bananinha", hp: 2730, speed: 46, damage: 30.6, coins: 325, coinChance: 1, coinMin: 275, coinMax: 375, xp: 280, r: 54, boss: true },
    handBoss: { name: "Mão Gigante da Cosquinha", hp: 2100, speed: 58, damage: 16.8, coins: 238, coinChance: 1, coinMin: 200, coinMax: 275, xp: 150, r: 57, boss: true },
    tsukiBoss: { name: "Tsuki Furiosa", hp: 3400, speed: 58, damage: 27, coins: 288, coinChance: 1, coinMin: 250, coinMax: 325, xp: 190, r: 46, boss: true, zooAnimal:true },
    snakeQueenBoss: { name: "Rainha das Cobras", hp: 4400, speed: 68, damage: 30.6, coins: 350, coinChance: 1, coinMin: 300, coinMax: 400, xp: 230, r: 58, boss: true, zooAnimal:true },
    claustrophobiaBoss: { name: "Claustrofobia", hp: 3552.5, speed: 23.5, damage: 25, coins: 413, coinChance: 1, coinMin: 350, coinMax: 475, xp: 250, r: 58, boss: true },
    ignoradorBoss: { name: "O Ignorador", hp: 1645, speed: 52, damage: 10.15, coins: 375, coinChance: 1, coinMin: 325, coinMax: 425, xp: 270, r: 60, boss: true },
    uber: { name: "Uber", hp: 100, speed: 0, damage: 24, coins: 33, coinChance: 0.6, coinMin: 26, coinMax: 40, xp: 28, r: 34 },
    astigmatismo: { name: "Astigmatismo", hp: 118, speed: 47, damage: 16, coins: 83, coinChance: 0.8, coinMin: 65, coinMax: 100, xp: 36, r: 25 },
    professor: { name: "Professor — Aspectos Biológicos", hp: 87, speed: 28, damage: 22, coins: 245, coinChance: 1, coinMin: 190, coinMax: 300, xp: 48, r: 28 },
    zooLion: { name:"Leão",hp:115,speed:55,damage:17,coins:41,coinChance:0.65,coinMin:32,coinMax:50,xp:38,r:27,zooAnimal:true },
    zooMonkey: { name:"Macaco",hp:67.6,speed:66.95,damage:11,coins:11,coinChance:0.47,coinMin:8,coinMax:13,xp:23,r:18,zooAnimal:true },
    zooElephant: { name:"Elefante",hp:450,speed:34,damage:24,coins:113,coinChance:0.9,coinMin:85,coinMax:140,xp:68,r:42,zooAnimal:true },
    bodybuilder: { name:"Bodybuilder",hp:192.5,speed:51,damage:25,coins:65,coinChance:0.8,coinMin:50,coinMax:80,xp:55,r:29 }
  };


  const wearableSlotLabels={hand:"Mão / pulso",footwear:"Calçado",clothing:"Roupa",head:"Cabeça"};
  const wearableRarityChances=[{rarity:"Comum",chance:55},{rarity:"Raro",chance:25},{rarity:"Épico",chance:15},{rarity:"Lendário",chance:5}];
  const wearableDefs=[
    {id:"giant-pen",slot:"hand",name:"Caneta gigante",icon:"",rarity:"Comum",description:"Aumenta a velocidade de ataque em 6%.",modifiers:{attackSpeed:1.06}},
    {id:"iphone",slot:"hand",name:"iPhone",icon:"",rarity:"Comum",description:"Aumenta a velocidade de ataque em 8%.",modifiers:{attackSpeed:1.08}},
    {id:"snow-globe",slot:"hand",name:"Globinho de neve",icon:"",rarity:"Raro",description:"Aumenta a velocidade de movimento no frio em 15%.",effectId:"coldMove"},
    {id:"owala",slot:"hand",name:"Garrafinha Owala",icon:"",rarity:"Épico",description:"Aumenta o dano em 50% quando o personagem está parado.",effectId:"stationaryDamage"},
    {id:"olivia-pillow",slot:"hand",name:"Almofada Olivia",icon:"",rarity:"Lendário",description:"Aumenta a chance de aparecerem cartas épicas e lendárias.",effectId:"rareCards"},
    {id:"xiaomi-watch",slot:"hand",name:"Relógio Xiaomi",icon:"",rarity:"Lendário",description:"Permite trocar as cartas sem precisar acertar o horário no relógio de ponteiro.",effectId:"freeReroll"},
    {id:"one-dollar",slot:"hand",name:"1 dólar",icon:"",rarity:"Épico",description:"Aumenta a atração de moedas em 60%.",effectId:"coinMagnet"},
    {id:"tennis-shoes",slot:"footwear",name:"Tênis de tênis",icon:"",rarity:"Comum",description:"Aumenta a velocidade de movimento em 5% e o dano da bolinha de tênis em 5%.",modifiers:{move:1.05},effectId:"tennisDamage"},
    {id:"havaianas-farm",slot:"footwear",name:"Chinelo da Havaianas e Farm",icon:"",rarity:"Raro",description:"Aumenta em 25% o alcance e a distância dos ataques básicos.",modifiers:{range:1.25}},
    {id:"wakeboard",slot:"footwear",name:"Prancha de wakeboard",icon:"",rarity:"Raro",description:"Aumenta em 30% a velocidade de movimento na água e nas nascentes.",effectId:"waterMove"},
    {id:"dirty-foot",slot:"footwear",name:"Pé preto de sujeira",icon:"",rarity:"Épico",description:"Deixa um rastro de sujeira no chão que causa dano nos monstros.",effectId:"dirtyTrail"},
    {id:"high-heels",slot:"footwear",name:"Salto alto",icon:"",rarity:"Épico",description:"Diminui a velocidade de movimento em 25% e aumenta o dano em 45%.",modifiers:{move:.75,damage:1.45}},
    {id:"orthopedic-sandal",slot:"footwear",name:"Sandália ortopédica horrível",icon:"",rarity:"Épico",description:"Aumenta a vida máxima em 25%.",modifiers:{maxHp:1.25}},
    {id:"army-camo",slot:"clothing",name:"Roupa do exército camuflada",icon:"",rarity:"Raro",description:"Animais do zoológico não enxergam você e deixam de perseguir ou atacar.",effectId:"zooCamouflage"},
    {id:"inter-shirt",slot:"clothing",name:"Camisa do Internacional",icon:"",rarity:"Raro",description:"Item troll: deixa o personagem 25% mais lento.",modifiers:{move:.75}},
    {id:"batman-cape",slot:"clothing",name:"Capa do Batman",icon:"",rarity:"Épico",description:"Concede 20% de probabilidade de absorver projéteis inimigos.",effectId:"projectileAbsorb"},
    {id:"diego-coat",slot:"clothing",name:"Casaco do Diego",icon:"",rarity:"Épico",description:"O personagem não toma dano causado pelo frio.",effectId:"coldImmunity"},
    {id:"pajamas",slot:"clothing",name:"Pijaminha",icon:"",rarity:"Comum",description:"Aumenta o dano em 25% durante a noite.",effectId:"nightDamage"},
    {id:"flamengo-shirt",slot:"clothing",name:"Camisa do Flamengo",icon:"",rarity:"Lendário",description:"Aumenta o dano em 35% e a velocidade de ataque em 35%.",modifiers:{damage:1.35,attackSpeed:1.35}},
    {id:"autism-lanyard",slot:"clothing",name:"Cordão de autismo",icon:"",rarity:"Lendário",description:"Invoca dinossauros que aparecem periodicamente e causam dano nos monstros.",effectId:"dinosaurSummon"},
    {id:"fringe-cut",slot:"head",name:"Corte franjinha",icon:"",rarity:"Comum",description:"Aumenta a velocidade de movimento em 7%.",modifiers:{move:1.07}},
    {id:"makeup",slot:"head",name:"Maquiagem",icon:"",rarity:"Comum",description:"Aumenta a velocidade de ataque em 8%.",modifiers:{attackSpeed:1.08}},
    {id:"earring",slot:"head",name:"Brinco",icon:"",rarity:"Comum",description:"Aumenta o dano em 10%.",modifiers:{damage:1.1}},
    {id:"bune-cap",slot:"head",name:"Buné (boné)",icon:"",rarity:"Raro",description:"Anula a penalidade de velocidade causada pelo calor.",effectId:"heatImmunity"},
    {id:"glasses",slot:"head",name:"Óculos de grau",icon:"",rarity:"Raro",description:"Aumenta em 30% a distância percorrida pelos ataques básicos.",modifiers:{range:1.3}},
    {id:"night-vision-glasses",slot:"head",name:"Óculos de visão noturna do Edenilson",icon:"",rarity:"Raro",description:"Permite enxergar com clareza durante a noite.",effectId:"nightVision"}
  ];
  const wearableById={};
  wearableDefs.forEach(function(item){wearableById[item.id]=item;});

  function cropWearableIconSheet(image) {
    const width = image.naturalWidth || image.width;
    const height = image.naturalHeight || image.height;
    if (!width || !height) throw new Error("A grade dos itens vestíveis não possui dimensões válidas.");

    const scanCanvas = document.createElement("canvas");
    scanCanvas.width = width;
    scanCanvas.height = height;
    const scanContext = scanCanvas.getContext("2d", { willReadFrequently: true });
    if (!scanContext) throw new Error("Não foi possível analisar a grade dos itens vestíveis.");
    scanContext.drawImage(image, 0, 0, width, height);
    const pixels = scanContext.getImageData(0, 0, width, height).data;

    const edgeRadiusX = Math.max(24, Math.round(width * 0.025));
    const edgeRadiusY = Math.max(24, Math.round(height * 0.025));
    const dividerRadiusX = Math.round(width * 0.035);
    const dividerRadiusY = Math.round(height * 0.035);

    const leftBand = findAttackGridBand(pixels, width, height, "x", Math.round(width * 0.012), edgeRadiusX);
    const rightBand = findAttackGridBand(pixels, width, height, "x", Math.round(width * 0.988), edgeRadiusX);
    const topBand = findAttackGridBand(pixels, width, height, "y", Math.round(height * 0.012), edgeRadiusY);
    const bottomBand = findAttackGridBand(pixels, width, height, "y", Math.round(height * 0.988), edgeRadiusY);
    const verticalDividers = [];
    for (let column = 1; column < 7; column++) {
      verticalDividers.push(findAttackGridBand(pixels, width, height, "x", Math.round(width * column / 7), dividerRadiusX));
    }
    const horizontalDividers = [];
    for (let row = 1; row < 4; row++) {
      horizontalDividers.push(findAttackGridBand(pixels, width, height, "y", Math.round(height * row / 4), dividerRadiusY));
    }

    const requiredBands = [leftBand].concat(verticalDividers, [rightBand, topBand], horizontalDividers, [bottomBand]);
    if (requiredBands.some(function(band) { return !band; })) {
      throw new Error("Não foi possível localizar a borda externa e as nove divisórias da grade 7×4.");
    }

    const safetyInset = Math.max(2, Math.round(Math.min(width, height) / 1024));
    const verticalBands = [leftBand].concat(verticalDividers, [rightBand]);
    const horizontalBands = [topBand].concat(horizontalDividers, [bottomBand]);
    const columns = [];
    const rows = [];

    for (let column = 0; column < 7; column++) {
      columns.push([
        verticalBands[column].end + 1 + safetyInset,
        verticalBands[column + 1].start - safetyInset
      ]);
    }
    for (let row = 0; row < 4; row++) {
      rows.push([
        horizontalBands[row].end + 1 + safetyInset,
        horizontalBands[row + 1].start - safetyInset
      ]);
    }

    const cellSizes = [];
    rows.forEach(function(row) {
      columns.forEach(function(column) {
        cellSizes.push(Math.min(column[1] - column[0], row[1] - row[0]));
      });
    });
    const cropSize = Math.floor(Math.min.apply(null, cellSizes));
    if (!Number.isFinite(cropSize) || cropSize < 100) {
      throw new Error("Os recortes da grade 7×4 ficaram menores que o esperado.");
    }

    WEARABLE_ICON_ORDER.forEach(function(id, index) {
      const gridIndex = WEARABLE_ICON_GRID_INDEX[index];
      const column = columns[gridIndex % 7];
      const row = rows[Math.floor(gridIndex / 7)];
      const sourceX = Math.round(column[0] + ((column[1] - column[0]) - cropSize) / 2);
      const sourceY = Math.round(row[0] + ((row[1] - row[0]) - cropSize) / 2);
      const tileCanvas = document.createElement("canvas");
      tileCanvas.width = 512;
      tileCanvas.height = 512;
      const tileContext = tileCanvas.getContext("2d");
      if (!tileContext) throw new Error("Não foi possível criar um recorte de item vestível.");
      tileContext.imageSmoothingEnabled = true;
      tileContext.imageSmoothingQuality = "high";
      tileContext.drawImage(image, sourceX, sourceY, cropSize, cropSize, 0, 0, 512, 512);
      let dataUrl = tileCanvas.toDataURL("image/webp", 0.95);
      if (!dataUrl.startsWith("data:image/webp")) dataUrl = tileCanvas.toDataURL("image/png");
      wearableIconSprites[id] = dataUrl;
    });
  }

  function fillWearableIconNodes() {
    document.querySelectorAll("[data-wearable-icon]").forEach(function(node) {
      const source = wearableIconSprites[node.getAttribute("data-wearable-icon")];
      if (!source) return;
      const iconImage = document.createElement("img");
      iconImage.src = source;
      iconImage.alt = "";
      iconImage.setAttribute("aria-hidden", "true");
      iconImage.decoding = "async";
      iconImage.draggable = false;
      node.replaceChildren(iconImage);
    });
  }

  function renderWearableSprite(id, large) {
    const tag = large ? "div" : "span";
    const sizeClass = large ? "wearable-icon-crop-large" : "wearable-icon-crop-small";
    const source = wearableIconSprites[id];
    const imageMarkup = source
      ? '<img src="' + source + '" alt="" aria-hidden="true" decoding="async" draggable="false">'
      : '<span class="wearable-icon-placeholder" aria-hidden="true"></span>';
    return '<' + tag + ' class="' + (large ? 'catalog-art ' : '') + 'pixel-item-art wearable-icon-crop ' + sizeClass + '" data-wearable-icon="' + id + '">' + imageMarkup + '</' + tag + '>';
  }

  function preloadWearableIconSheet() {
    if (wearableIconSheetRequested) return;
    wearableIconSheetRequested = true;
    const image = new Image();
    image.decoding = "async";
    image.fetchPriority = "high";
    image.onload = function() {
      try {
        cropWearableIconSheet(image);
        fillWearableIconNodes();
      } catch (error) {
        wearableIconSheetRequested = false;
        console.warn("Não foi possível fatiar a grade 7×4 dos itens vestíveis.", error);
      }
    };
    image.onerror = function() {
      wearableIconSheetRequested = false;
      console.warn("Não foi possível carregar a grade de ícones dos itens vestíveis:", WEARABLE_ICON_SHEET);
    };
    image.src = WEARABLE_ICON_SHEET + "?v=20261223-wearable-icons-v1";
  }


function cropPermanentUpgradeIconSheet(image) {
    const width = image.naturalWidth || image.width;
    const height = image.naturalHeight || image.height;
    if (!width || !height || Math.abs(width / height - 1) > 0.001) {
      throw new Error("A grade 2×2 das melhorias permanentes possui dimensões inválidas.");
    }

    const scaleX = width / 2048;
    const scaleY = height / 2048;
    const sourceSize = Math.round(967 * Math.min(scaleX, scaleY));
    const outputSize = 512;

    PERMANENT_UPGRADE_ICON_ORDER.forEach(function(id) {
      const cell = PERMANENT_UPGRADE_ICON_CELLS[id];
      const sx = Math.round(cell.x * scaleX);
      const sy = Math.round(cell.y * scaleY);
      const sw = Math.min(sourceSize, width - sx);
      const sh = Math.min(sourceSize, height - sy);
      const canvas = document.createElement("canvas");
      canvas.width = outputSize;
      canvas.height = outputSize;
      const context = canvas.getContext("2d");
      if (!context) throw new Error("Não foi possível criar os ícones das melhorias permanentes.");
      context.imageSmoothingEnabled = false;
      context.clearRect(0, 0, outputSize, outputSize);
      context.drawImage(image, sx, sy, sw, sh, 0, 0, outputSize, outputSize);
      let sprite = canvas.toDataURL("image/webp", 0.95);
      if (!sprite.startsWith("data:image/webp")) sprite = canvas.toDataURL("image/png");
      permanentUpgradeIconSprites[id] = sprite;
    });
  }

  function fillPermanentUpgradeIconNodes() {
    document.querySelectorAll("[data-permanent-upgrade-icon]").forEach(function(node) {
      const source = permanentUpgradeIconSprites[node.getAttribute("data-permanent-upgrade-icon")];
      if (!source) return;
      const iconImage = document.createElement("img");
      iconImage.src = source;
      iconImage.alt = "";
      iconImage.setAttribute("aria-hidden", "true");
      iconImage.decoding = "async";
      iconImage.draggable = false;
      node.replaceChildren(iconImage);
    });
  }

  function renderPermanentUpgradeSprite(id, large) {
    const tag = large ? "div" : "span";
    const sizeClass = large ? "wearable-icon-crop-large" : "wearable-icon-crop-small";
    const source = permanentUpgradeIconSprites[id];
    const imageMarkup = source
      ? '<img src="' + source + '" alt="" aria-hidden="true" decoding="async" draggable="false">'
      : '<span class="wearable-icon-placeholder" aria-hidden="true"></span>';
    return '<' + tag + ' class="' + (large ? "catalog-art " : "") +
      'pixel-item-art permanent-upgrade-icon wearable-icon-crop ' + sizeClass +
      '" data-permanent-upgrade-icon="' + id + '">' + imageMarkup + '</' + tag + '>';
  }

  function preloadPermanentUpgradeIconSheet() {
    if (permanentUpgradeIconSheetRequested) return;
    permanentUpgradeIconSheetRequested = true;
    const image = new Image();
    image.decoding = "async";
    image.fetchPriority = "high";
    image.onload = function() {
      try {
        cropPermanentUpgradeIconSheet(image);
        fillPermanentUpgradeIconNodes();
      } catch (error) {
        console.warn("Não foi possível fatiar a grade 2×2 das melhorias permanentes.", error);
      }
    };
    image.onerror = function() {
      console.warn("Não foi possível carregar a grade de melhorias permanentes:", PERMANENT_UPGRADE_ICON_SHEET);
    };
    image.src = PERMANENT_UPGRADE_ICON_SHEET + "?v=20261223-permanent-upgrade-icons-v1";
  }


  const monsterShopDefs = {
    snake:{price:810,icon:"",desc:"Cobra veloz que cospe veneno. Pode aparecer a partir de 1 minuto e 20 segundos."},
    soap:{price:1620,icon:"",desc:"Desliza pela areia, deixa espuma e reduz temporariamente o controle de movimento."},
    migraine:{price:3510,icon:"",desc:"Persegue Letilça em zigue-zague. Ao encostar, causa dano e provoca distorção visual e enjoo."},
    milk:{price:1170,icon:"",desc:"Ao encostar, provoca enjoo e reduz a velocidade de Letilça."},
    fart:{price:585,icon:"",desc:"Nuvem veloz impossível de derrotar; desaparece sozinha após alguns segundos."},
    mosquito:{price:2160,icon:"",desc:"Pequeno e difícil de acertar: desvia dos projéteis com arrancadas laterais."},
    mathematician:{price:3240,icon:"",desc:"Inimigo raro e resistente. Ao encostar, exige resolver uma conta sob pressão."},
    uber:{price:2790,icon:"",desc:"Carros atravessam uma faixa da arena em alta velocidade. A faixa é sinalizada antes da passagem."},
    astigmatismo:{price:4320,icon:"",desc:"Uma criatura visualmente distorcida e difícil de distinguir."},
    professor:{price:3888,icon:"",desc:"Professor raro de jaleco e rabo de cavalo branco. Dispara projéteis REPROVADA."}
  };

  const mapDefs=[
    {id:"beach",name:"Praia do Sossego",short:"Praia",tag:"MAPA 01 · INICIAL",description:"O calor reduz a velocidade em 15%. Explore a praia entre quiosques, coqueiros e objetos espalhados pela areia.",climate:"CALOR",difficulty:1},
    {id:"snow",name:"Globo de Neve",short:"Globo de Neve",tag:"MAPA 02 · FRIO",description:"Trilhas congeladas, lagoas de gelo e pinheiros cercam o vale. O frio intenso causa 1 ponto de dano a cada 2,5 segundos.",climate:"FRIO INTENSO",difficulty:1.1},
    {id:"farm",name:"Chácara",short:"Chácara",tag:"MAPA 03 · CAMPO",description:"Caminhos de terra cruzam plantações, celeiros e árvores. A água reduz a velocidade enquanto Letilça estiver dentro dela.",climate:"CAMPO ABERTO",difficulty:1.2},
    {id:"restaurant",name:"Restaurante",short:"Restaurante",tag:"MAPA 04 · INTERIOR",description:"Salão com mesas, cabines, balcão de atendimento e corredores entre as áreas. Comidas aparecem pelo salão e recuperam 3 pontos de vida.",climate:"SALÃO",difficulty:1.3},
    {id:"zoo",name:"Zoológico",short:"Zoológico",tag:"MAPA 05 · ANIMAIS",description:"Trilhas conectam quatro áreas cercadas, com lagos, bancos e vegetação. Leões, macacos e elefantes perseguem Letilça pelo zoológico.",climate:"VIDA SELVAGEM",difficulty:1.4},
    {id:"gym",name:"Academia",short:"Academia",tag:"MAPA 06 · FINAL",description:"Uma academia completa com estações de musculação, colchonetes, armários e pistas demarcadas. Zonas de calor reduzem a velocidade e o ar-condicionado causa dano de frio.",climate:"TREINO PESADO",difficulty:1.5}
  ];

  const BOSS_TYPE_IDS=["handBoss","tsukiBoss","snakeQueenBoss","bananinhaBoss","claustrophobiaBoss","ignoradorBoss"];
  const voucherDefinitions=[
    {id:"bombom",name:"Bombom",icon:"🍫",description:"Direito a um bombom para comemorar a estreia no jogo.",mission:"Jogar a primeira partida.",complete:function(){return save.matchesPlayed>=1;}},
    {id:"carinho",name:"Sessão de Carinho",icon:"💕",description:"Vale carinho e atenção total, sem pressa.",mission:"Sobreviver por 5 minutos em uma partida.",complete:function(){return voucherBestSurvival()>=300;}},
    {id:"cosquinha-picles",name:"Vale-Cosquinha (Pegadinha!)",icon:"😈",description:"Parabéns! Você desbloqueou... uma sessão de cosquinha em VOCÊ! Sem direito a devolução.",mission:"Encontrar a Camisa do Internacional.",complete:function(){return save.discoveredWearables.includes("inter-shirt");}},
    {id:"cosquinha-bestiario",name:"Vale-Cosquinha (Bestiário)",icon:"📖",description:"Você descobriu todos os monstros do jogo... e ganhou uma sessão de cosquinha!",mission:"Descobrir todos os tipos de monstros existentes no jogo.",complete:function(){return Object.keys(enemyDefs).every(function(id){return save.encounteredMonsters.includes(id);});}},
    {id:"cosquinha-furia",name:"Vale-Cosquinha (Fúria)",icon:"💥",description:"Pelo estrago feito em uma única partida, ganhou uma sessão de cosquinha!",mission:"Matar 2.000 inimigos em uma única partida.",complete:function(){return Math.max(save.bestRunKills||0,game&&game.kills||0)>=2000;}},
    {id:"cosquinha-viciada",name:"Vale-Cosquinha (Viciada!)",icon:"🎮",description:"50 partidas jogadas! A recompensa pela dedicação é uma sessão de cosquinha!",mission:"Jogar 50 partidas no total.",complete:function(){return save.matchesPlayed>=50;}},
    {id:"chocolate",name:"Chocolate",icon:"🍫",description:"Direito a um chocolate favorito.",mission:"Acumular 2.500 moedas ao longo das partidas.",complete:function(){return save.totalCoins>=2500;}},
    {id:"filme",name:"Escolher o Filme",icon:"🎬",description:"Direito a escolher o filme ou série da noite sem reclamação.",mission:"Derrotar o primeiro chefe.",complete:function(){return save.defeatedBossTypes.length>=1;}},
    {id:"acai",name:"Açaí",icon:"🍧",description:"Um açaí caprichado do jeito que você gosta.",mission:"Equipar qualquer item Raro ou Épico em uma partida.",complete:function(){return save.voucherFlags.rareOrEpicEquipped===true;}},
    {id:"massagem-pes",name:"Vale Massagem nos Pés",icon:"🦶",description:"Uma massagem caprichada nos pés.",mission:"Equipar o Salto Alto em uma partida.",complete:function(){return save.voucherFlags.highHeelsEquipped===true;}},
    {id:"sanduiche",name:"Sanduíche",icon:"🥪",description:"Um sanduíche gostoso garantido.",mission:"Sobreviver por 12 minutos em uma partida.",complete:function(){return voucherBestSurvival()>=720;}},
    {id:"preguica",name:"Dia da Preguiça",icon:"🛌",description:"Um dia inteirinho de folga, descanso e zero obrigação.",mission:"Sobreviver por 20 minutos em uma partida.",complete:function(){return voucherBestSurvival()>=1200;}},
    {id:"massagem-completa",name:"Vale Massagem Completa",icon:"🌸",description:"Uma massagem completa nas costas e ombros para relaxar de verdade.",mission:"Derrotar 5 tipos diferentes de chefes.",complete:function(){return save.defeatedBossTypes.length>=5;}},
    {id:"cinema",name:"Cinema",icon:"🍿",description:"Um vale cinema completo com direito ao filme que você escolher.",mission:"Matar 20.000 inimigos no total, acumulados entre as partidas.",complete:function(){return save.totalKills>=20000;}},
    {id:"princesa",name:"Dia de Princesa em Casa",icon:"👑",description:"Um dia inteiro de mimos em casa, cuidados, comida pronta e zero estresse.",mission:"Chegar à última fase: desbloquear a Academia.",complete:function(){return save.unlockedMaps.includes("gym");}},
    {id:"pedido",name:"Peça Qualquer Coisa",icon:"💝",description:"Prêmio máximo! Direito a fazer um pedido à sua escolha.",mission:"Zerar o jogo: sobreviver por pelo menos 10 minutos em cada mapa e derrotar os 6 tipos de chefes.",complete:function(){return mapDefs.every(function(map){return (Number(save.mapBestTimes[map.id])||0)>=600;})&&BOSS_TYPE_IDS.every(function(id){return save.defeatedBossTypes.includes(id);});}}
  ];
  function getMapDef(id){return mapDefs.find(function(item){return item.id===id;})||mapDefs[0];}
  function getMapIndex(id){const index=mapDefs.findIndex(function(item){return item.id===id;});return Math.max(0,index);}
  function mapEnemyHpMultiplier(id){
    const values={beach:1,snow:1,farm:1.05,restaurant:1.10,zoo:1.15,gym:1.20};
    return (values[id]||1)*.9;
  }
  function mapEnemyDamageMultiplier(id){
    const values={beach:1,snow:1.05,farm:1.05,restaurant:1.10,zoo:1.10,gym:1.15};
    return values[id]||1;
  }
  function mapEnemySpawnMultiplier(id){return 1+getMapIndex(id)*.05;}
  function mapCoinRewardMultiplier(id){return 1+getMapIndex(id)*.20;}
  function mapXpRewardMultiplier(id){return 1+getMapIndex(id)*.10;}
  const FARM_RIVER_POINTS=[[-2050,-520],[-1760,-470],[-1510,-250],[-1230,-70],[-950,-110],[-700,-310],[-420,-270],[-160,-30],[120,190],[410,330],[700,270],[980,65],[1240,90],[1510,340],[1780,500],[2040,480]];
  function getFarmRiverFlow(x,y){
    if(!game||game.mapId!=="farm")return null;
    let closestDistance=Infinity,flow=null;
    for(let i=0;i<FARM_RIVER_POINTS.length-1;i++){
      const a=FARM_RIVER_POINTS[i],b=FARM_RIVER_POINTS[i+1],dx=b[0]-a[0],dy=b[1]-a[1],length=Math.hypot(dx,dy);
      const t=Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/(length*length)));
      const distance=Math.hypot(x-(a[0]+dx*t),y-(a[1]+dy*t));
      if(distance<closestDistance){closestDistance=distance;flow={x:dx/length,y:dy/length};}
    }
    return closestDistance<=78?flow:null;
  }
  function isNearFarmRiver(x,y){return !!getFarmRiverFlow(x,y);}
  function makeMapWaterZones(id){
    if(id==="farm")return [
      {x:-1450,y:-980,r:166,angle:-.24},{x:-390,y:-1080,r:158,angle:.16},
      {x:1360,y:-1010,r:172,angle:-.2},{x:-1530,y:820,r:162,angle:.28},
      {x:330,y:1080,r:174,angle:-.18},{x:1510,y:900,r:164,angle:.22}
    ];
    if(id==="beach")return [];
    return [];
  }
  function makeMapClimateZones(id){
    if(id==="gym")return [{type:"hot",x:-620,y:-380,r:370,label:"CALOR"},{type:"hot",x:570,y:470,r:340,label:"CALOR"},{type:"cold",x:590,y:-430,r:310,label:"AR-CONDICIONADO"},{type:"cold",x:-560,y:490,r:290,label:"AR-CONDICIONADO"}];
    return [];
  }
  function makeMapProps(id){
    if(id==="beach"){
      const props=makeBeachProps();
      props.push(
        makeBeachAtlasProp(19,-1780,300,58,{rot:.18,blockR:31,shadow:true}),
        makeBeachAtlasProp(19,1780,-260,58,{rot:-.22,blockR:30,shadow:true}),
        makeBeachAtlasProp(17,-1640,1030,146,{rot:.12,blockR:10,shadow:true}),
        makeBeachAtlasProp(17,1650,-1080,146,{rot:-.2,blockR:10,shadow:true}),
        makeBeachAtlasProp(1,1510,1110,100,{rot:.04,blockR:37,shadow:true}),

      );
      return props;
    }
    if(id==="snow")return [
      {type:"snow-pine",x:-680,y:-500,blockR:35},{type:"snow-pine",x:570,y:-560,blockR:35},
      {type:"snow-pine",x:-1030,y:170,blockR:36},{type:"snow-pine",x:960,y:300,blockR:36},
      {type:"snow-pine",x:-360,y:770,blockR:34},{type:"snow-pine",x:430,y:790,blockR:34},
      {type:"snow-pine",x:1330,y:690,blockR:34},{type:"snow-pine",x:-1460,y:-760,blockR:36},
      {type:"snow-pine",x:1470,y:-820,blockR:36},{type:"snow-pine",x:-1450,y:850,blockR:35},
      {type:"snow-pine",x:1450,y:1110,blockR:35},{type:"snow-pine",x:780,y:1170,blockR:34},
      {type:"ice-rock",x:240,y:-720,blockR:30},{type:"ice-rock",x:-760,y:680,blockR:29},
      {type:"ice-rock",x:1050,y:-180,blockR:28},{type:"ice-rock",x:-1330,y:480,blockR:29},
      {type:"ice-rock",x:1420,y:470,blockR:30},{type:"ice-rock",x:40,y:1120,blockR:28},
      {type:"snowman",x:-1120,y:-900,blockR:17},{type:"snowman",x:1120,y:900,blockR:17},
      {type:"snowman",x:420,y:-1050,blockR:17},{type:"frozen-log",x:-320,y:1110,rot:.28,blockR:28},
      {type:"frozen-log",x:1220,y:-350,rot:-.32,blockR:28},{type:"snow-cabin",x:-1510,y:70,blockR:42}
    ];
    if(id==="farm")return [
      {type:"tree",x:-720,y:-540,blockR:34},{type:"tree",x:720,y:-610,blockR:34},
      {type:"tree",x:-1110,y:60,blockR:34},{type:"tree",x:1120,y:120,blockR:34},
      {type:"tree",x:-760,y:750,blockR:34},{type:"tree",x:650,y:780,blockR:34},
      {type:"tree",x:1380,y:-470,blockR:34},{type:"tree",x:-1390,y:-560,blockR:34},
      {type:"tree",x:190,y:-930,blockR:34},{type:"tree",x:170,y:1120,blockR:34},
      {type:"tree",x:-1530,y:920,blockR:35},{type:"tree",x:1510,y:920,blockR:35},
      {type:"rock",x:-420,y:-920,blockR:26},{type:"rock",x:1030,y:-1030,blockR:28},
      {type:"rock",x:-1270,y:480,blockR:27},{type:"rock",x:1350,y:520,blockR:28},
      {type:"rock",x:460,y:1190,blockR:25},
      {type:"rock",x:-1580,y:-970,blockR:24},{type:"rock",x:-930,y:1040,blockR:25},
      {type:"rock",x:240,y:-1190,blockR:23},{type:"rock",x:1580,y:-700,blockR:25},
      {type:"rock",x:1680,y:760,blockR:24},{type:"rock",x:-1650,y:620,blockR:24},
      {type:"farm-log",x:-1400,y:-1120,rot:.34,blockR:29},{type:"farm-log",x:-920,y:870,rot:-.48,blockR:29},
      {type:"farm-log",x:-90,y:-1150,rot:.18,blockR:29},{type:"farm-log",x:850,y:-690,rot:-.62,blockR:29},
      {type:"farm-log",x:1510,y:690,rot:.42,blockR:29},{type:"farm-log",x:1660,y:-1130,rot:-.26,blockR:29},
      {type:"hay-bale",x:-520,y:520,blockR:23},
      {type:"hay-bale",x:520,y:-820,blockR:23},{type:"hay-bale",x:1190,y:780,blockR:23},
      {type:"hay-bale",x:-1450,y:-100,blockR:23},{type:"hay-bale",x:70,y:1320,blockR:23},
      {type:"barn",x:1510,y:-990,blockR:48},{type:"barn",x:-1560,y:1150,blockR:48},
      {type:"windmill",x:0,y:-1330,blockR:36},{type:"farm-cart",x:950,y:1030,blockR:30},
      {type:"flower-bed",x:-280,y:-1060},{type:"flower-bed",x:890,y:430},
      {type:"flower-bed",x:-1080,y:900},{type:"flower-bed",x:1370,y:-180}
    ];
    if(id==="restaurant"){
      const props=[
        {type:"table",x:-650,y:-460,rot:.08,blockR:43},{type:"table",x:-170,y:-570,rot:-.08,blockR:43},
        {type:"table",x:390,y:-450,rot:.12,blockR:43},{type:"table",x:850,y:-80,rot:-.12,blockR:43},
        {type:"table",x:-690,y:250,rot:-.1,blockR:43},{type:"table",x:-230,y:460,rot:.08,blockR:43},
        {type:"table",x:370,y:520,rot:-.1,blockR:43},{type:"table",x:950,y:590,rot:.12,blockR:43},
        {type:"table",x:-1130,y:-750,rot:.06,blockR:43},{type:"table",x:1180,y:-680,rot:-.1,blockR:43},
        {type:"table",x:-1450,y:150,rot:.05,blockR:43},{type:"table",x:1470,y:230,rot:-.08,blockR:43},
        {type:"table",x:-1050,y:930,rot:.1,blockR:43},{type:"table",x:620,y:1080,rot:-.08,blockR:43},
        {type:"table",x:-970,y:-210,rot:.05,blockR:43},{type:"table",x:-350,y:900,rot:-.1,blockR:43},
        {type:"table",x:10,y:860,rot:.08,blockR:43},{type:"table",x:1450,y:-930,rot:-.08,blockR:43},
        {type:"counter",x:0,y:-1160,blockW:430,blockH:34},{type:"counter",x:-1450,y:-430,blockW:210,blockH:34},
        {type:"counter",x:1450,y:-420,blockW:210,blockH:34},
        {type:"booth",x:-390,y:-900,rot:.04,blockR:32},{type:"booth",x:410,y:-880,rot:-.04,blockR:32},
        {type:"booth",x:-1330,y:650,rot:.03,blockR:32},{type:"booth",x:1320,y:850,rot:-.03,blockR:32},
        {type:"booth",x:-1600,y:-920,rot:.02,blockR:32},{type:"booth",x:1600,y:950,rot:-.02,blockR:32},
        {type:"plant-pot",x:-890,y:-1050,blockR:15},{type:"plant-pot",x:900,y:-1060,blockR:15},
        {type:"plant-pot",x:-1510,y:1050,blockR:15},{type:"plant-pot",x:1510,y:-1000,blockR:15},
        {type:"plant-pot",x:-1720,y:380,blockR:15},{type:"plant-pot",x:1720,y:-360,blockR:15},
        {type:"plant-pot",x:-650,y:-1190,blockR:15},{type:"plant-pot",x:650,y:-1190,blockR:15},
        {type:"flower-bed",x:-1550,y:-40},{type:"flower-bed",x:1550,y:-30},
        {type:"flower-bed",x:-850,y:1180},{type:"flower-bed",x:850,y:1190},
        {type:"menu-board",x:-520,y:-1250,blockR:12},{type:"menu-board",x:520,y:-1250,blockR:12},
        {type:"menu-board",x:-1720,y:-650,blockR:12},{type:"menu-board",x:1720,y:620,blockR:12},
        {type:"restaurant-lamp",x:-1750,y:-1130,blockR:14},{type:"restaurant-lamp",x:1750,y:-1110,blockR:14},
        {type:"restaurant-lamp",x:-1740,y:1120,blockR:14},{type:"restaurant-lamp",x:1740,y:1120,blockR:14}
      ];
      props.filter(function(item){return item.type==="table";}).forEach(function(table){
        const angle=table.rot||0,dx=Math.sin(angle)*64,dy=Math.cos(angle)*64;
        props.push({type:"dining-chair",x:table.x-dx,y:table.y+dy,rot:angle,blockR:15});
        props.push({type:"dining-chair",x:table.x+dx,y:table.y-dy,rot:angle+Math.PI,blockR:15});
      });
      return props;
    }
    if(id==="zoo"){
      const props=[
        {type:"tree",x:-680,y:-560,blockR:35},{type:"tree",x:700,y:-520,blockR:35},
        {type:"tree",x:-1100,y:90,blockR:35},{type:"tree",x:1120,y:210,blockR:35},
        {type:"tree",x:-620,y:740,blockR:35},{type:"tree",x:690,y:760,blockR:35},
        {type:"tree",x:190,y:-880,blockR:34},{type:"tree",x:-1510,y:-760,blockR:36},
        {type:"tree",x:1510,y:-800,blockR:36},{type:"tree",x:-1510,y:950,blockR:36},
        {type:"tree",x:1500,y:1060,blockR:36},{type:"tree",x:100,y:1280,blockR:35},
        {type:"tree",x:-1420,y:-390,blockR:36},{type:"tree",x:1410,y:-390,blockR:36},
        {type:"tree",x:-1410,y:390,blockR:36},{type:"tree",x:1410,y:390,blockR:36},
        {type:"tree",x:-1160,y:-1110,blockR:35},{type:"tree",x:1160,y:-1120,blockR:35},
        {type:"tree",x:-1160,y:1160,blockR:35},{type:"tree",x:1170,y:1190,blockR:35},
        {type:"tree",x:-370,y:-1320,blockR:34},{type:"tree",x:410,y:-1320,blockR:34},
        {type:"tree",x:-390,y:1370,blockR:34},{type:"tree",x:430,y:1370,blockR:34},
        {type:"rock",x:-1260,y:-930,blockR:30},{type:"rock",x:1270,y:-1030,blockR:30},
        {type:"rock",x:-1350,y:540,blockR:29},{type:"rock",x:1370,y:500,blockR:29},
        {type:"rock",x:-260,y:1160,blockR:27},{type:"rock",x:340,y:-1230,blockR:28},
        {type:"shrub",x:-520,y:-970,blockR:18},{type:"shrub",x:520,y:-1010,blockR:18},
        {type:"shrub",x:-1320,y:-220,blockR:18},{type:"shrub",x:1330,y:-180,blockR:18},
        {type:"shrub",x:-1260,y:1000,blockR:18},{type:"shrub",x:1260,y:1120,blockR:18},
        {type:"zoo-pond",x:-930,y:-650,blockR:20},{type:"zoo-pond",x:950,y:-650,blockR:20},
        {type:"zoo-pond",x:-930,y:700,blockR:20},{type:"zoo-pond",x:950,y:700,blockR:20},
        {type:"zoo-sign",x:0,y:-1180,blockR:16},{type:"zoo-bench",x:-240,y:0,rot:.12,blockR:27},
        {type:"zoo-bench",x:280,y:40,rot:-.12,blockR:27}
      ];
      function fence(x,y,w,h){props.push({type:"zoo-fence",x:x,y:y,blockW:w,blockH:h});}
      function pen(cx,cy,w,h){
        const gap=104,halfW=w/2,halfH=h/2,seg=(w-gap)/2;
        fence(cx,cy-halfH,w,18);
        fence(cx-halfW,cy,18,h);
        fence(cx+halfW,cy,18,h);
        fence(cx-gap/2-seg/2,cy+halfH,seg,18);
        fence(cx+gap/2+seg/2,cy+halfH,seg,18);
      }
      pen(-930,-650,560,410);
      pen(950,-650,580,420);
      pen(-930,700,580,420);
      pen(950,700,600,430);
      return props;
    }
    return [
      {type:"gym-rack",x:-650,y:-420,rot:.02,blockR:48},{type:"gym-rack",x:610,y:-470,rot:-.03,blockR:48},
      {type:"gym-rack",x:-930,y:310,rot:.02,blockR:48},{type:"gym-rack",x:910,y:380,rot:-.02,blockR:48},
      {type:"gym-rack",x:-300,y:790,rot:.03,blockR:48},{type:"gym-rack",x:350,y:820,rot:-.02,blockR:48},
      {type:"gym-rack",x:1200,y:-180,rot:.02,blockR:48},{type:"gym-rack",x:-1270,y:-650,rot:-.02,blockR:48},
      {type:"bench-press",x:-1120,y:-1040,rot:.03,blockR:44},{type:"bench-press",x:1100,y:-1030,rot:-.03,blockR:44},
      {type:"bench-press",x:-1450,y:740,rot:.02,blockR:44},{type:"bench-press",x:1440,y:780,rot:-.02,blockR:44},
      {type:"locker",x:-1700,y:-240,blockR:32},{type:"locker",x:1700,y:-270,blockR:32},
      {type:"locker",x:-1680,y:980,blockR:32},{type:"locker",x:1680,y:1000,blockR:32},
      {type:"gym-mat",x:-400,y:-1080,rot:.12},{type:"gym-mat",x:420,y:-1080,rot:-.12},
      {type:"dumbbell",x:-150,y:-1260,rot:.25,blockR:13},{type:"dumbbell",x:150,y:-1260,rot:-.25,blockR:13},
      {type:"dumbbell",x:-150,y:1280,rot:-.25,blockR:13},{type:"dumbbell",x:150,y:1280,rot:.25,blockR:13},
      {type:"water-cooler",x:0,y:-1420,blockR:20},{type:"water-cooler",x:0,y:1540,blockR:20},
      {type:"plant-pot",x:-1500,y:0,blockR:15},{type:"plant-pot",x:1500,y:0,blockR:15},
      {type:"treadmill",x:-1240,y:-350,rot:-.04,blockR:44},{type:"treadmill",x:1240,y:-350,rot:.04,blockR:44},
      {type:"treadmill",x:-1240,y:-520,rot:-.04,blockR:44},{type:"treadmill",x:1240,y:-520,rot:.04,blockR:44},
      {type:"exercise-bike",x:-980,y:-830,rot:-.08,blockR:39},{type:"exercise-bike",x:980,y:-830,rot:.08,blockR:39},
      {type:"elliptical",x:-1480,y:210,rot:-.04,blockR:42},{type:"elliptical",x:1480,y:210,rot:.04,blockR:42},
      {type:"rowing-machine",x:-830,y:850,rot:-.03,blockR:44},{type:"rowing-machine",x:830,y:850,rot:.03,blockR:44},
      {type:"cable-machine",x:-1450,y:-890,rot:-.02,blockR:48},{type:"cable-machine",x:1450,y:-890,rot:.02,blockR:48},
      {type:"jump-trampoline",x:-330,y:1110,rot:0,blockR:34},{type:"jump-trampoline",x:0,y:1110,rot:0,blockR:34},{type:"jump-trampoline",x:330,y:1110,rot:0,blockR:34}
    ];
  }

  function recordMapSurvival(mapId,time){
    if(!mapId)return false;
    if(!save.mapBestTimes||typeof save.mapBestTimes!=="object")save.mapBestTimes={};
    save.mapBestTimes[mapId]=Math.max(Number(save.mapBestTimes[mapId])||0,Number(time)||0);
    const next=mapDefs[getMapIndex(mapId)+1];
    if(next&&time>=600&&!save.allMapsMode&&!save.unlockedMaps.includes(next.id)){
      save.unlockedMaps.push(next.id);persist();checkVoucherUnlocks();
      if(game&&game.mapId===mapId)toast("Novo mapa desbloqueado: "+next.name+"!");
      return true;
    }
    persist();checkVoucherUnlocks();return false;
  }
  function updateMapUnlockProgress(){
    if(!game||game.mapUnlockRecorded||game.elapsed<600)return;
    game.mapUnlockRecorded=true;recordMapSurvival(game.mapId,game.elapsed);
  }


  const defaults = {
    coins: 0, totalCoins: 0, totalKills: 0, bestTime: 0, runs: 0,
    unlockedAttacks: ["taylor"], unlockedSpecials: ["bench"], unlockedMonsters: [],
    selectedAttack: "taylor", selectedSpecial: "bench",
    upgrades: { hp: 0, speed: 0, damage: 0, magnet: 0, xp: 0 },
    activeUpgrades: { hp: true, speed: true, damage: true, magnet: true, xp: true },
    infiniteCoins: false, allWearablesMode: false, allMapsMode:false, testMode:false,
    giantPenDropMigration:true,
    discoveries: [], nextBonusRunAt: null,
    selectedMapId:"beach",unlockedMaps:["beach"],mapBestTimes:{},
    selectedStartingWearableId:null,selectedStartingWearables:{hand:null,footwear:null,clothing:null,head:null},discoveredWearables:[],
    matchesPlayed:0,bestRunKills:0,encounteredMonsters:[],defeatedBossTypes:[],unlockedVouchers:[],redeemedVouchers:[],
    voucherFlags:{rareOrEpicEquipped:false,highHeelsEquipped:false}
  };

  function clone(value) { return JSON.parse(JSON.stringify(value)); }
  function loadSave() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return clone(defaults);
      const data = JSON.parse(raw);
      const testMode = data.testMode === true || data.infiniteCoins === true || data.allWearablesMode === true || data.allMapsMode === true;
      const giantPenDropMigration = data.giantPenDropMigration === true;
      let discoveredWearables = Array.isArray(data.discoveredWearables)
        ? Array.from(new Set(data.discoveredWearables.filter(function(id){return !!wearableById[id];})))
        : [];
      if (!giantPenDropMigration) discoveredWearables = discoveredWearables.filter(function(id){return id !== "giant-pen";});
      const selectedStartingWearables = Object.assign({}, defaults.selectedStartingWearables, data.selectedStartingWearables || {});
      if (!data.selectedStartingWearables) {
        const legacySelection = wearableById[data.selectedStartingWearableId];
        if (legacySelection && (legacySelection.id !== "giant-pen" || giantPenDropMigration)) {
          selectedStartingWearables[legacySelection.slot] = legacySelection.id;
        }
      }
      if (!giantPenDropMigration && selectedStartingWearables.hand === "giant-pen") {
        selectedStartingWearables.hand = null;
      }
      Object.keys(wearableSlotLabels).forEach(function(slot){
        const item = wearableById[selectedStartingWearables[slot]];
        if (!item || item.slot !== slot) {
          selectedStartingWearables[slot] = null;
        } else if (!testMode && !discoveredWearables.includes(item.id)) {
          // Um item já salvo como equipado é evidência suficiente de que foi desbloqueado.
          // Recupera a descoberta ausente em vez de apagar uma seleção válida.
          discoveredWearables.push(item.id);
        }
      });
      const unlockedAttacks = Array.isArray(data.unlockedAttacks)
        ? Array.from(new Set(data.unlockedAttacks.filter(function(id){return !!attackDefs[id];})))
        : clone(defaults.unlockedAttacks);
      if (!unlockedAttacks.length) unlockedAttacks.push("taylor");
      const selectedAttack = attackDefs[data.selectedAttack] && unlockedAttacks.includes(data.selectedAttack)
        ? data.selectedAttack : "taylor";
      return Object.assign(clone(defaults), data, {
        upgrades: Object.assign({}, defaults.upgrades, data.upgrades || {}),
        activeUpgrades: {hp:true,speed:true,damage:true,magnet:true,xp:true},
        testMode: testMode,
        giantPenDropMigration: true,
        infiniteCoins: testMode,
        allWearablesMode: testMode,
        allMapsMode: testMode,
        unlockedAttacks: unlockedAttacks,
        selectedAttack: selectedAttack,
        unlockedSpecials: Array.isArray(data.unlockedSpecials) ? data.unlockedSpecials.filter(function(id){return !!specialDefs[id];}) : ["bench"],
        unlockedMonsters: Array.isArray(data.unlockedMonsters) ? data.unlockedMonsters : [],
        discoveries: Array.isArray(data.discoveries) ? data.discoveries : [],
        selectedMapId: mapDefs.some(function(item){return item.id===data.selectedMapId;}) ? data.selectedMapId : "beach",
        unlockedMaps: Array.isArray(data.unlockedMaps) ? Array.from(new Set(["beach"].concat(data.unlockedMaps.filter(function(id){return mapDefs.some(function(item){return item.id===id;});})))) : ["beach"],
        mapBestTimes: data.mapBestTimes && typeof data.mapBestTimes==="object" ? data.mapBestTimes : {},
        selectedStartingWearableId: selectedStartingWearables.hand || null,
        selectedStartingWearables: selectedStartingWearables,
        discoveredWearables: discoveredWearables,
        matchesPlayed: Math.max(Number(data.matchesPlayed)||0,Number(data.runs)||0),
        bestRunKills: Math.max(0,Number(data.bestRunKills)||0),
        encounteredMonsters: Array.isArray(data.encounteredMonsters)?Array.from(new Set(data.encounteredMonsters.filter(function(id){return !!enemyDefs[id];}))):[],
        defeatedBossTypes: Array.isArray(data.defeatedBossTypes)?Array.from(new Set(data.defeatedBossTypes.filter(function(id){return BOSS_TYPE_IDS.includes(id);}))):[],
        unlockedVouchers: Array.isArray(data.unlockedVouchers)?Array.from(new Set(data.unlockedVouchers.filter(function(id){return voucherDefinitions.some(function(v){return v.id===id;});}))):[],
        redeemedVouchers: Array.isArray(data.redeemedVouchers)?Array.from(new Set(data.redeemedVouchers.filter(function(id){return voucherDefinitions.some(function(v){return v.id===id;});}))):[],
        voucherFlags: Object.assign({},defaults.voucherFlags,data.voucherFlags||{})
      });
    } catch (_) { return clone(defaults); }
  }
  let persistedWearableSelection = null;
  let save = loadSave();
  persistedWearableSelection = JSON.stringify(
    Object.assign({}, defaults.selectedStartingWearables, save.selectedStartingWearables || {})
  );
  if (!specialDefs[save.selectedSpecial]) save.selectedSpecial = "bench";
  if (!save.specialOrderV2) { save.unlockedSpecials = save.unlockedSpecials.filter(function(id){ return id !== "fiat500"; }); save.specialOrderV2 = true; } if (!save.unlockedSpecials.includes("bench")) save.unlockedSpecials.unshift("bench"); if (!save.unlockedSpecials.includes(save.selectedSpecial)) save.selectedSpecial = "bench"; persist();
  let screen = "home";
  let shopTab = "attacks";
  let shopSelectionId = null;
  let collectionTab = "wearables";
  let collectionSelectionId = null;
  let game = null;
  let toastTimer = null;
  let pendingChoices = 0;
  let wearablePrepSlot = "hand";
  let wearableDraftSelection = null;
  let wearableSelectionId = null;
  checkVoucherUnlocks();

  const GAME_RENDER_ZOOM = 1;
  const BEACH_BASE = { rx: 2050, ry: 1580 };
  const BEACH_SCALE = 1.15;
  const BEACH = { rx: BEACH_BASE.rx * BEACH_SCALE, ry: BEACH_BASE.ry * BEACH_SCALE };

  // Areia seca clara no interior; areia mais escura na faixa junto à água.
  // Tiles maiores ampliam cada ranhura e detalhe da textura no mapa.
  // 298 px: mais 33% sobre a escala anterior, sem alterar personagem ou hitbox.
  const BEACH_SAND_TILE_SIZE = 298;
  const BEACH_SAND_TILE_FILES = [
    "./assets/Gemini_Generated_Image_97cb1d800f505708%20(1).jpeg?v=20261229-sand-center-light-v2",
    "./assets/Gemini_Generated_Image_97cb1d800f505708%20(3).jpeg?v=20261229-sand-detail-v2",
    "./assets/Gemini_Generated_Image_97cb1d800f505708%20(2).jpeg?v=20261229-sand-subtle-variation-v2"
  ];
  const BEACH_WET_SAND_TILE_FILE = "./assets/Gemini_Generated_Image_97cb1d800f505708.jpeg?v=20261229-wet-sand-dark-edge-v2";
  let BEACH_SAND_TEXTURE_CANVAS = null;
  let BEACH_SAND_TEXTURE_READY = false;
  let BEACH_SAND_TEXTURE_REQUESTED = false;
  let BEACH_SAND_PATTERN = null;
  let BEACH_SAND_PATTERN_CONTEXT = null;
  let BEACH_WET_SAND_TEXTURE_CANVAS = null;
  let BEACH_WET_SAND_PATTERN = null;
  let BEACH_WET_SAND_PATTERN_CONTEXT = null;

  function createBeachSandFallbackTile(){
    const size=BEACH_SAND_TILE_SIZE;
    const tile=document.createElement("canvas");
    tile.width=size;
    tile.height=size;
    const tileContext=tile.getContext("2d");
    if(!tileContext)return null;
    const pixels=tileContext.createImageData(size,size);
    for(let y=0;y<size;y++){
      for(let x=0;x<size;x++){
        const offset=(y*size+x)*4;
        const broad=Math.sin((x/size)*Math.PI*6)*1.1+Math.cos((y/size)*Math.PI*8)*.95;
        const random=Math.sin((x+1)*127.1+(y+1)*311.7)*43758.5453123;
        const fine=(random-Math.floor(random)-.5)*2.4;
        const tone=Math.round(broad+fine);
        pixels.data[offset]=235+tone;
        pixels.data[offset+1]=204+tone;
        pixels.data[offset+2]=153+Math.round(tone*.72);
        pixels.data[offset+3]=255;
      }
    }
    tileContext.putImageData(pixels,0,0);
    return tile;
  }

  function setBeachSandTile(tile){
    if(!tile)return;
    BEACH_SAND_TEXTURE_CANVAS=tile;
    BEACH_SAND_TEXTURE_READY=true;
    BEACH_SAND_PATTERN=null;
    BEACH_SAND_PATTERN_CONTEXT=null;
  }
  setBeachSandTile(createBeachSandFallbackTile());

  const BEACH_SAND_TILE_IMAGES = BEACH_SAND_TILE_FILES.map(function(){return new Image();});
  const BEACH_SAND_TILE_LOADED = [false,false,false];
  const BEACH_WET_SAND_IMAGE = new Image();
  BEACH_SAND_TILE_IMAGES.forEach(function(image,index){
    image.decoding="async";
    image.onload=function(){
      const width=image.naturalWidth||0,height=image.naturalHeight||0;
      if(width<512||height<512||Math.abs(width/Math.max(1,height)-1)>.01){
        console.warn("Cada tile de areia precisa ser quadrado e ter pelo menos 512 × 512 px.");
        return;
      }
      BEACH_SAND_TILE_LOADED[index]=true;
      rebuildBeachSandComposite();
    };
    image.onerror=function(){console.info("Tile de areia opcional ainda não encontrado:",BEACH_SAND_TILE_FILES[index]);};
  });

  function rebuildBeachSandComposite(){
    // Aguarda a textura clara principal; a ordem de carregamento das imagens
    // não pode escolher acidentalmente uma variação escura como base.
    if(!BEACH_SAND_TILE_LOADED[0])return;
    const tile=document.createElement("canvas");
    tile.width=BEACH_SAND_TILE_SIZE;
    tile.height=BEACH_SAND_TILE_SIZE;
    const c=tile.getContext("2d");
    if(!c)return;
    c.imageSmoothingEnabled=true;
    if("imageSmoothingQuality" in c)c.imageSmoothingQuality="high";
    c.drawImage(BEACH_SAND_TILE_IMAGES[0],0,0,BEACH_SAND_TILE_SIZE,BEACH_SAND_TILE_SIZE);
    // As outras imagens entram apenas como detalhe, sem escurecer o interior.
    if(BEACH_SAND_TILE_LOADED[1]){
      c.globalAlpha=.055;
      c.drawImage(BEACH_SAND_TILE_IMAGES[1],0,0,BEACH_SAND_TILE_SIZE,BEACH_SAND_TILE_SIZE);
    }
    if(BEACH_SAND_TILE_LOADED[2]){
      c.globalAlpha=.065;
      c.drawImage(BEACH_SAND_TILE_IMAGES[2],0,0,BEACH_SAND_TILE_SIZE,BEACH_SAND_TILE_SIZE);
    }
    c.globalAlpha=1;
    setBeachSandTile(tile);
  }

  BEACH_WET_SAND_IMAGE.decoding="async";
  BEACH_WET_SAND_IMAGE.onload=function(){
    const width=BEACH_WET_SAND_IMAGE.naturalWidth||0,height=BEACH_WET_SAND_IMAGE.naturalHeight||0;
    if(width<512||height<512||Math.abs(width/Math.max(1,height)-1)>.01){
      console.warn("O tile de areia molhada precisa ser quadrado e ter pelo menos 512 × 512 px.");
      return;
    }
    const tile=document.createElement("canvas");
    tile.width=BEACH_SAND_TILE_SIZE;tile.height=BEACH_SAND_TILE_SIZE;
    const c=tile.getContext("2d");
    if(!c)return;
    c.imageSmoothingEnabled=true;
    if("imageSmoothingQuality" in c)c.imageSmoothingQuality="high";
    c.drawImage(BEACH_WET_SAND_IMAGE,0,0,width,height,0,0,BEACH_SAND_TILE_SIZE,BEACH_SAND_TILE_SIZE);
    BEACH_WET_SAND_TEXTURE_CANVAS=tile;
    BEACH_WET_SAND_PATTERN=null;
    BEACH_WET_SAND_PATTERN_CONTEXT=null;
  };
  BEACH_WET_SAND_IMAGE.onerror=function(){console.info("Tile de areia molhada ainda não enviado; usando acabamento procedural.");};

  function loadBeachSandTexture(){
    if(BEACH_SAND_TEXTURE_REQUESTED)return;
    BEACH_SAND_TEXTURE_REQUESTED=true;
    BEACH_SAND_TILE_IMAGES.forEach(function(image,index){image.src=BEACH_SAND_TILE_FILES[index];});
    BEACH_WET_SAND_IMAGE.src=BEACH_WET_SAND_TILE_FILE;
  }
  function loadBeachArenaAssets(){
    loadBeachAtlas();
    loadBeachSandTexture();
  }

  function coastFactor(a){return 1+.095*Math.sin(a*3+.42)+.058*Math.cos(a*5-.88)+.028*Math.sin(a*8+1.3);}
  function traceIsland(ctx,cx,cy,scale){for(let i=0;i<=220;i++){const a=i/220*Math.PI*2,f=coastFactor(a)*(scale||1),x=cx+Math.cos(a)*BEACH.rx*f,y=cy+Math.sin(a)*BEACH.ry*f;if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);}ctx.closePath();}
  const AUDIO_PREFERENCES_KEY = "aventuraLetilcaAudioPreferencesV1";
  function loadAudioPreferences(){
    try{
      const saved=JSON.parse(localStorage.getItem(AUDIO_PREFERENCES_KEY)||"null")||{};
      return {effects:saved.effects!==false,music:saved.music!==false};
    }catch(_){return {effects:true,music:true};}
  }
  function persistAudioPreferences(){
    try{localStorage.setItem(AUDIO_PREFERENCES_KEY,JSON.stringify({effects:effectsEnabled,music:musicEnabled}));}catch(_){}
  }
  const initialAudioPreferences=loadAudioPreferences();
  let audioContext=null,effectsEnabled=initialAudioPreferences.effects,musicEnabled=initialAudioPreferences.music,enemyDeathSoundNextAt=0,musicTimer=null,musicGain=null,musicBarIndex=0,musicMode=null;
  function ensureAudio(){
    if(!effectsEnabled&&!musicEnabled)return;
    const C=window.AudioContext||window.webkitAudioContext;if(!C)return;
    try{
      if(!audioContext)audioContext=new C();
      if(audioContext.state==="suspended"){
        const resumed=audioContext.resume();
        if(musicEnabled&&game&&game.running&&resumed&&typeof resumed.then==="function")resumed.then(function(){startBackgroundMusic();}).catch(function(){});
      }else if(musicEnabled&&game&&game.running)startBackgroundMusic();
    }catch(_){}
  }
  function playTone(f,d,w,v,delay){
    if(!effectsEnabled)return;ensureAudio();if(!audioContext)return;
    const now=audioContext.currentTime+(delay||0),osc=audioContext.createOscillator(),gain=audioContext.createGain();
    osc.type=w||"sine";osc.frequency.setValueAtTime(f,now);gain.gain.setValueAtTime(.0001,now);
    gain.gain.exponentialRampToValueAtTime(Math.max(.0002,v||.04),now+.012);
    gain.gain.exponentialRampToValueAtTime(.0001,now+d);osc.connect(gain);gain.connect(audioContext.destination);
    osc.start(now);osc.stop(now+d+.025);
  }
  function scheduleMusicTone(frequency,when,duration,volume,wave){
    if(!audioContext||!musicGain)return;
    const osc=audioContext.createOscillator(),gain=audioContext.createGain();
    osc.type=wave||"triangle";osc.frequency.setValueAtTime(frequency,when);
    gain.gain.setValueAtTime(.0001,when);
    gain.gain.exponentialRampToValueAtTime(Math.max(.0002,volume),when+.018);
    gain.gain.exponentialRampToValueAtTime(.0001,when+duration);
    osc.connect(gain);gain.connect(musicGain);osc.start(when);osc.stop(when+duration+.025);
  }
  const backgroundMusicBars=[
    {root:130.81,chord:[261.63,329.63,392],melody:[523.25,659.25,783.99,659.25,587.33,659.25,783.99,880,783.99,659.25,587.33,523.25,587.33,659.25,523.25,null]},
    {root:110,chord:[220,261.63,329.63],melody:[440,523.25,659.25,523.25,493.88,523.25,659.25,783.99,659.25,587.33,523.25,440,493.88,523.25,440,null]},
    {root:87.31,chord:[174.61,220,261.63],melody:[392,523.25,587.33,523.25,440,523.25,659.25,587.33,523.25,440,392,349.23,392,440,392,null]},
    {root:98,chord:[196,246.94,293.66],melody:[493.88,587.33,659.25,587.33,523.25,587.33,783.99,659.25,587.33,523.25,493.88,440,493.88,523.25,493.88,null]}
  ];
  // Tema original de batalha: harmonia menor, baixo pulsante e melodia em registro alto.
  const bossMusicBars=[
    {root:73.42,chord:[146.83,174.61,220,293.66],melody:[587.33,698.46,783.99,880,783.99,698.46,587.33,523.25,587.33,698.46,880,1046.5,880,783.99,698.46,null]},
    {root:65.41,chord:[130.81,164.81,196,261.63],melody:[523.25,659.25,783.99,659.25,587.33,659.25,783.99,880,783.99,659.25,587.33,523.25,493.88,523.25,659.25,null]},
    {root:87.31,chord:[174.61,220,261.63,349.23],melody:[698.46,783.99,880,1046.5,987.77,880,783.99,698.46,659.25,698.46,783.99,880,1046.5,987.77,880,null]},
    {root:98,chord:[196,246.94,293.66,392],melody:[783.99,880,987.77,1174.66,1046.5,987.77,880,783.99,698.46,783.99,880,987.77,1174.66,1046.5,987.77,null]}
  ];
  function scheduleBackgroundMusicBar(){
    if(!musicEnabled||!game||!game.running||!audioContext||!musicGain){stopBackgroundMusic();return;}
    const bossActive=!!(game.boss&&!game.boss.dead);
    const nextMode=bossActive?"boss":"normal";
    const patterns=bossActive?bossMusicBars:backgroundMusicBars;
    if(musicMode!==nextMode){
      musicMode=nextMode;
      musicBarIndex=0;
      const now=audioContext.currentTime;
      musicGain.gain.cancelScheduledValues(now);
      musicGain.gain.setTargetAtTime(bossActive?.33:.28,now,.35);
    }
    const pattern=patterns[musicBarIndex%patterns.length],start=audioContext.currentTime+.08;
    if(bossActive){
      const step=.18;
      [0,4,8,12].forEach(function(index){
        pattern.chord.forEach(function(freq,i){
          scheduleMusicTone(freq,start+index*step,.88,.025+(i===0?.008:0),i===2?"sawtooth":"triangle");
        });
      });
      [0,4,8,12].forEach(function(index,i){
        scheduleMusicTone(pattern.root*(i%2?1:0.5),start+index*step,.52,.095,"sine");
      });
      for(let index=0;index<16;index++){
        scheduleMusicTone(pattern.chord[index%pattern.chord.length],start+index*step,.16,.026,"triangle");
      }
      pattern.melody.forEach(function(freq,index){
        if(!freq)return;
        const when=start+index*step;
        scheduleMusicTone(freq,when,.17,.095,"sawtooth");
        scheduleMusicTone(freq*2,when+.012,.13,.022,"triangle");
      });
    }else{
      const step=.24;
      [0,8].forEach(function(index){pattern.chord.forEach(function(freq,i){scheduleMusicTone(freq,start+index*step,1.45,.018+(i===0?.006:0),"sine");});});
      [0,4,8,12].forEach(function(index,i){scheduleMusicTone(pattern.root*(i%2?1.5:2),start+index*step,.42,.075,"sine");});
      pattern.melody.forEach(function(freq,index){if(!freq)return;const when=start+index*step;scheduleMusicTone(freq,when,.19,.09,"triangle");scheduleMusicTone(freq*2,when+.012,.12,.018,"sine");});
    }
    musicBarIndex=(musicBarIndex+1)%patterns.length;
    musicTimer=window.setTimeout(scheduleBackgroundMusicBar,(bossActive?.18:.24)*16*1000-40);
  }
  function startBackgroundMusic(){
    if(!musicEnabled||!game||!game.running||!audioContext||musicTimer!==null)return;
    musicGain=audioContext.createGain();musicGain.gain.setValueAtTime(.0001,audioContext.currentTime);
    musicGain.gain.linearRampToValueAtTime(.28,audioContext.currentTime+.8);
    musicGain.connect(audioContext.destination);scheduleBackgroundMusicBar();
  }
  function stopBackgroundMusic(){
    if(musicTimer!==null){window.clearTimeout(musicTimer);musicTimer=null;}
    musicMode=null;
    if(musicGain&&audioContext){
      const oldGain=musicGain;musicGain=null;const now=audioContext.currentTime;
      try{oldGain.gain.cancelScheduledValues(now);oldGain.gain.setValueAtTime(Math.max(.0001,oldGain.gain.value),now);oldGain.gain.linearRampToValueAtTime(.0001,now+.12);window.setTimeout(function(){try{oldGain.disconnect();}catch(_){}},220);}catch(_){}
    }
  }
  let taylorPhraseStep=0;
  function playTaylorSongHit(){
    if(!effectsEnabled)return;ensureAudio();if(!audioContext)return;
    const melody=[392,440,523,587,659,587,523,440,392,349,392,440,494,523,494,440],vowels=[[730,1250],[520,2050],[610,980],[850,1450]],step=taylorPhraseStep++%melody.length;
    const f=melody[step],formant=vowels[step%vowels.length],now=audioContext.currentTime,duration=.31;
    const v=audioContext.createOscillator(),vib=audioContext.createOscillator(),depth=audioContext.createGain(),low=audioContext.createBiquadFilter(),high=audioContext.createBiquadFilter(),gain=audioContext.createGain();
    v.type="sawtooth";v.frequency.setValueAtTime(f,now);v.detune.setValueAtTime(-3,now);vib.type="sine";vib.frequency.setValueAtTime(5.2,now);depth.gain.setValueAtTime(6,now);vib.connect(depth);depth.connect(v.detune);
    low.type="bandpass";low.frequency.setValueAtTime(formant[0],now);low.Q.setValueAtTime(4,now);high.type="bandpass";high.frequency.setValueAtTime(formant[1],now);high.Q.setValueAtTime(5,now);
    gain.gain.setValueAtTime(.0001,now);gain.gain.exponentialRampToValueAtTime(.025,now+.045);gain.gain.setValueAtTime(.019,now+duration*.62);gain.gain.exponentialRampToValueAtTime(.0001,now+duration);
    v.connect(low);v.connect(high);low.connect(gain);high.connect(gain);gain.connect(audioContext.destination);v.start(now);vib.start(now);v.stop(now+duration+.02);vib.stop(now+duration+.02);
    const h=audioContext.createOscillator(),hg=audioContext.createGain();h.type="triangle";h.frequency.setValueAtTime(f*2,now);hg.gain.setValueAtTime(.0001,now);hg.gain.exponentialRampToValueAtTime(.004,now+.05);hg.gain.exponentialRampToValueAtTime(.0001,now+duration*.8);h.connect(hg);hg.connect(audioContext.destination);h.start(now);h.stop(now+duration);
  }

    function playHeavyShotSound(){playTone(150,.22,"sawtooth",.045,0);playTone(300,.2,"triangle",.04,.045);playTone(620,.18,"sine",.026,.11);}
  function playZoltraakSound(){playTone(92,.32,"sawtooth",.035,0);playTone(185,.27,"triangle",.048,.035);playTone(370,.24,"sine",.035,.09);playTone(740,.19,"sine",.022,.16);playTone(110,.3,"triangle",.025,.02);}
  function playJutsuSound(){playTone(115,.1,"square",.026,0);playTone(175,.12,"triangle",.032,.11);playTone(520,.16,"sine",.027,.22);playTone(390,.18,"triangle",.024,.31);playTone(780,.2,"sine",.018,.42);}
  function playCloneAppearSound(){playTone(260,.12,"sine",.024,0);playTone(390,.13,"triangle",.03,.06);playTone(590,.18,"sine",.025,.13);playTone(880,.2,"sine",.016,.2);}
  function playSnakeSpitSound(){playTone(520,.08,"sawtooth",.018,0);playTone(310,.12,"triangle",.026,.035);playTone(170,.18,"sawtooth",.018,.08);}
  function playSnakeHitSound(){playTone(145,.13,"triangle",.032,0);playTone(95,.18,"sawtooth",.018,.045);}
  function playEspressoSound(){playTone(330,.08,"triangle",.022,0);playTone(494,.11,"sine",.028,.06);playTone(740,.15,"sine",.018,.13);}
  function playTransformSound(){playTone(240,.16,"sine",.025,0);playTone(360,.18,"triangle",.026,.08);playTone(720,.22,"sine",.02,.17);}
  function playSushiSound(){playTone(660,.07,"triangle",.018,0);playTone(880,.1,"sine",.02,.045);}
  function playFairySound(){playTone(1046,.09,"sine",.018,0);playTone(1318,.12,"sine",.016,.07);}
  function playSkillCue(id){
    const cues={
      peony:[784,988,1175],sunflower:[392,587,784],lily:[523,659,784],
      rose:[220,330,440],water:[196,294,392],perfume:[660,784,988],rhinitis:[190,260,145],dryer:[196,247,330],skateboard:[330,440,660],tennis:[587,784,988],sal:[185,370,740],piercing:[392,587,784],stillWater:[523,659,880],pepper:[220,330,494],tsukiClaws:[740,587,440],guacamole:[392,587,784]
    };
    const seq=cues[id]||[440,554,659];
    seq.forEach(function(f,i){playTone(f,.12,i===0?"triangle":"sine",.018,i*.065);});
  }
  function playPingPongRacketSound(){playTone(245,.035,"triangle",.045,0);playTone(610,.045,"triangle",.038,.014);playTone(1220,.055,"sine",.015,.026);}
  function playWaterSlashSound(){playTone(180,.15,"sine",.026,0);playTone(290,.12,"triangle",.022,.035);playTone(470,.16,"sine",.014,.075);}
  function playHairShotSound(){playTone(190,.06,"sawtooth",.025,0);playTone(390,.07,"triangle",.03,.035);playTone(720,.045,"sine",.012,.075);}
  function playCuteGazeSound(){playTone(1320,.075,"sine",.018,0);playTone(1760,.055,"sine",.012,.025);}
  function playPaintBrushSound(){playTone(330,.07,"triangle",.018,0);playTone(494,.08,"sine",.022,.04);playTone(740,.06,"sine",.012,.09);}
  function playTennisRacketSound(){playTone(170,.04,"triangle",.055,0);playTone(520,.05,"triangle",.042,.012);playTone(1180,.055,"sine",.017,.03);}
  function playTennisBounceSound(){playTone(380,.045,"triangle",.028,0);playTone(760,.055,"sine",.014,.018);}
  function playSpecialCue(id){
    const cues={bench:[130,190,260],tsuki:[660,880,1046],badu:[180,220,165],letisla:[180,260,390],pasta:[300,380,460],barbie:[740,988,1318],xoxo:[520,660,880],fiat500:[220,330,440],batman:[110,220,440],invisibility:[880,1175,1568]};
    (cues[id]||[330,440,550]).forEach(function(f,i){playTone(f,.14,i===0?"triangle":"sine",.022,i*.075);});
  }
  function playCoinSound(){playTone(1175,.1,"sine",.05,0);playTone(1568,.14,"sine",.04,.055);playTone(2093,.1,"triangle",.018,.11);}
  function playXpSound(){playTone(740,.09,"triangle",.028,0);playTone(988,.1,"sine",.02,.045);}
  function playEnemyDeathSound(boss){
    if(!effectsEnabled)return;
    ensureAudio();
    if(!audioContext)return;
    const now=audioContext.currentTime;
    if(boss){
      enemyDeathSoundNextAt=now+.36;
      playTone(165,.18,"sine",.022,0);
      playTone(247,.15,"sine",.014,.07);
      playTone(392,.13,"sine",.009,.13);
      return;
    }
    if(now<enemyDeathSoundNextAt)return;
    enemyDeathSoundNextAt=now+.3;
    playTone(330,.075,"sine",.008,0);
  }
  function updateAudioButton(){
    const b=document.getElementById("audioToggle"),m=document.getElementById("musicToggle");
    if(b){b.textContent=effectsEnabled?"EFEITOS: ON":"EFEITOS: OFF";b.title=effectsEnabled?"Desligar efeitos sonoros":"Ligar efeitos sonoros";b.setAttribute("aria-pressed",effectsEnabled?"true":"false");}
    if(m){m.textContent=musicEnabled?"MÚSICA: ON":"MÚSICA: OFF";m.title=musicEnabled?"Desligar música de fundo":"Ligar música de fundo";m.setAttribute("aria-pressed",musicEnabled?"true":"false");}
  }
  function toggleAudio(){effectsEnabled=!effectsEnabled;persistAudioPreferences();if(effectsEnabled)ensureAudio();updateAudioButton();}
  function toggleMusic(){musicEnabled=!musicEnabled;persistAudioPreferences();if(musicEnabled)ensureAudio();else stopBackgroundMusic();updateAudioButton();}
  // Escala calibrada pela altura visual da personagem (aprox. 88 unidades).
  // Cada fator respeita o tamanho físico de cada categoria, sem uniformizar tudo.
  const BEACH_ATLAS_SCALE = {
    0:.92, 1:.94, 2:.94, 3:.98, 4:1.04, 5:.95,
    6:1.02, 7:1.05, 8:1.05, 9:1.02, 10:.95, 11:.95,
    13:.72, 14:.80, 15:.82, 16:.80, 17:.88, 18:1.05,
    19:.82, 20:1, 21:.68, 22:1.03, 23:.88
  };
  function makeBeachAtlasProp(spriteIndex,x,y,drawH,extra){
    const crop=BEACH_ATLAS_CROPS[spriteIndex];
    const scale=BEACH_ATLAS_SCALE[spriteIndex]||1;
    const scaledH=drawH*scale;
    const drawW=crop?scaledH*(crop[2]/crop[3]):scaledH;
    const settings=Object.assign({},extra||{});
    // As colisões acompanham a escala visual para não ficarem maiores
    // ou menores que os próprios objetos.
    if(Number.isFinite(settings.blockR))settings.blockR*=scale;
    if(Number.isFinite(settings.blockW))settings.blockW*=scale;
    if(Number.isFinite(settings.blockH))settings.blockH*=scale;
    if(Array.isArray(settings.blockPoints)){
      settings.blockPoints=settings.blockPoints.map(function(point){
        return Object.assign({},point,{
          x:(Number(point.x)||0)*scale,
          y:(Number(point.y)||0)*scale,
          r:(Number(point.r)||14)*scale
        });
      });
    }
    return Object.assign({
      type:"beachAtlas",spriteIndex:spriteIndex,x:x,y:y,rot:0,
      drawW:drawW,drawH:scaledH,
      depthY:y+scaledH*.46,
      groundPlane:[9,14,15,16,20,21].includes(spriteIndex),
      shadow:settings.shadow!==false
    },settings);
  }
  function makeBeachProps(){
    // Composições agrupadas da spritesheet; todos os elementos usam recortes nativos.
    return [
      makeBeachAtlasProp(0,-1140,-1010,116,{rot:-.06,blockR:34,shadow:true}),
      makeBeachAtlasProp(1,1040,850,108,{rot:.02,blockR:48,shadow:true}),
      makeBeachAtlasProp(2,-990,850,106,{rot:.02,blockR:37,shadow:true}),
      makeBeachAtlasProp(3,-500,-315,88,{rot:.12,blockR:24,shadow:true}),
      makeBeachAtlasProp(4,470,980,86,{blockR:15,shadow:true}),
      makeBeachAtlasProp(5,625,-300,66,{blockR:20,shadow:true}),
      makeBeachAtlasProp(6,130,-250,70,{rot:.08}),
      makeBeachAtlasProp(6,-355,255,68,{rot:-.12}),
      makeBeachAtlasProp(6,600,245,66,{rot:.14}),
      makeBeachAtlasProp(7,360,105,76,{rot:.08,blockPoints:[{x:-28,y:16,r:15},{x:28,y:16,r:15}],shadow:true}),
      makeBeachAtlasProp(7,-380,-55,74,{rot:-.08,blockPoints:[{x:-28,y:16,r:15},{x:28,y:16,r:15}],shadow:true}),
      makeBeachAtlasProp(7,105,535,74,{rot:.12,blockPoints:[{x:-28,y:16,r:15},{x:28,y:16,r:15}],shadow:true}),
      makeBeachAtlasProp(8,-245,-125,78,{rot:-.08,blockPoints:[{x:-31,y:18,r:16},{x:31,y:18,r:16}],shadow:true}),
      makeBeachAtlasProp(8,1470,-450,76,{rot:.12,blockPoints:[{x:-31,y:18,r:16},{x:31,y:18,r:16}],shadow:true}),
      makeBeachAtlasProp(9,-92,-258,60,{rot:.08}),
      makeBeachAtlasProp(9,220,265,58,{rot:-.12}),
      makeBeachAtlasProp(9,-1180,430,56,{rot:.1}),
      makeBeachAtlasProp(9,1180,-480,56,{rot:-.1}),
      makeBeachAtlasProp(10,250,-950,66,{rot:.08}),
      makeBeachAtlasProp(10,-690,520,64,{rot:-.08}),



      makeBeachAtlasProp(13,480,-350,68,{rot:0}),
      makeBeachAtlasProp(13,1520,-860,66,{rot:.05}),
      makeBeachAtlasProp(14,280,-110,56,{rot:.08}),
      makeBeachAtlasProp(14,520,-1160,54,{rot:-.1}),
      makeBeachAtlasProp(15,430,365,52,{rot:.1}),
      makeBeachAtlasProp(15,-1310,-220,50,{rot:-.12}),
      makeBeachAtlasProp(16,1020,350,64,{rot:.1}),
      makeBeachAtlasProp(16,1300,120,62,{rot:-.08}),
      makeBeachAtlasProp(17,-1270,-620,152,{rot:-.1,blockR:10,shadow:true}),
      makeBeachAtlasProp(17,-1450,160,148,{rot:.08,blockR:10,shadow:true}),
      makeBeachAtlasProp(17,1290,-940,148,{rot:.1,blockR:10,shadow:true}),
      makeBeachAtlasProp(17,1470,520,146,{rot:-.12,blockR:10,shadow:true}),
      makeBeachAtlasProp(18,-1650,-540,54,{rot:.08}),
      makeBeachAtlasProp(18,1110,-1120,54,{rot:-.08}),
      makeBeachAtlasProp(19,1650,910,64,{rot:-.1,blockR:34,shadow:true}),
      makeBeachAtlasProp(19,720,-1320,60,{rot:.08,blockR:28,shadow:true}),
      makeBeachAtlasProp(19,300,1420,60,{rot:.04,blockR:31,shadow:true}),
      makeBeachAtlasProp(21,-525,220,42,{rot:.1}),
      makeBeachAtlasProp(21,1050,-680,40,{rot:-.08}),
      makeBeachAtlasProp(22,920,-930,70,{rot:-.08}),
      makeBeachAtlasProp(22,-1600,-920,68,{rot:.08}),
      makeBeachAtlasProp(23,1150,1190,58,{rot:.06})
    ];
  }
  function resolveBeachPlayerPosition(nextX,nextY,fromX,fromY,r){
    let x=nextX,y=nextY;
    const obstacles=game&&Array.isArray(game.obstacles)?game.obstacles:[];
    const walls=game&&Array.isArray(game.claustroWalls)?game.claustroWalls:[];
    for(let pass=0;pass<7;pass++){
      let corrected=false;
      for(const prop of obstacles){
        if(Array.isArray(prop.blockPoints)&&prop.blockPoints.length){
          const angle=prop.rot||0,cos=Math.cos(angle),sin=Math.sin(angle);
          for(const point of prop.blockPoints){
            const px=prop.x+(point.x||0)*cos-(point.y||0)*sin;
            const py=prop.y+(point.x||0)*sin+(point.y||0)*cos;
            let dx=x-px,dy=y-py,dist=Math.hypot(dx,dy);
            const minDist=r+(point.r||14);
            if(dist<minDist){
              if(dist<.001){dx=fromX-px;dy=fromY-py;dist=Math.hypot(dx,dy);}
              if(dist<.001){dx=1;dy=0;dist=1;}
              const push=minDist-dist+.2;
              x+=dx/dist*push;y+=dy/dist*push;corrected=true;
            }
          }
        }
        if(prop.blockW&&prop.blockH){
          const halfW=prop.blockW*.5,halfH=prop.blockH*.5,dx=x-prop.x,dy=y-prop.y;
          const overlapX=r+halfW-Math.abs(dx),overlapY=r+halfH-Math.abs(dy);
          if(overlapX>0&&overlapY>0){
            if(overlapX<overlapY)x=prop.x+(fromX<prop.x?-1:1)*(r+halfW+.2);
            else y=prop.y+(fromY<prop.y?-1:1)*(r+halfH+.2);
            corrected=true;
          }
        }
        if(!prop.blockR)continue;
        let dx=x-prop.x,dy=y-prop.y,dist=Math.hypot(dx,dy);
        const minDist=r+prop.blockR;
        if(dist<minDist){
          if(dist<.001){
            dx=fromX-prop.x;dy=fromY-prop.y;dist=Math.hypot(dx,dy);
            if(dist<.001){dx=fromX-nextX;dy=fromY-nextY;dist=Math.hypot(dx,dy);}
            if(dist<.001){dx=1;dy=0;dist=1;}
          }
          const push=minDist-dist+.2;
          x+=dx/dist*push;y+=dy/dist*push;corrected=true;
        }
      }
      for(const wall of walls){
        const half=wall.width*.5;
        if(wall.orientation==="vertical"&&y+r>wall.y1&&y-r<wall.y2&&Math.abs(x-wall.x)<r+half){
          const side=fromX<wall.x?-1:fromX>wall.x?1:(x<=wall.x?-1:1);
          x=wall.x+side*(r+half+.2);corrected=true;
        }else if(wall.orientation==="horizontal"&&x+r>wall.x1&&x-r<wall.x2&&Math.abs(y-wall.y)<r+half){
          const side=fromY<wall.y?-1:fromY>wall.y?1:(y<=wall.y?-1:1);
          y=wall.y+side*(r+half+.2);corrected=true;
        }
      }
      if(!corrected)break;
    }
    return {x,y};
  }
  function clampBeachWorldPoint(x,y,margin,coastScale){
    const nx=x/BEACH.rx,ny=y/BEACH.ry,d=Math.hypot(nx,ny);
    if(d<.0001)return {x:x,y:y};
    const angle=Math.atan2(ny,nx);
    const safeScale=Number.isFinite(coastScale)?coastScale:1;
    const safeMargin=Math.max(0,Number(margin)||0)/Math.min(BEACH.rx,BEACH.ry);
    const limit=Math.max(.1,coastFactor(angle)*safeScale-safeMargin);
    if(d>limit){const scale=limit/d;x*=scale;y*=scale;}
    return {x:x,y:y};
  }
  function clampPlayerToBeach(p){
    if(game&&game.mapId==="beach"){
      const safe=clampBeachWorldPoint(p.x,p.y,p.r+3,1.033);
      p.x=safe.x;p.y=safe.y;
      return;
    }
    const nx=p.x/BEACH.rx,ny=p.y/BEACH.ry,d=Math.hypot(nx,ny),a=Math.atan2(ny,nx),limit=Math.max(.1,coastFactor(a)-p.r/Math.min(BEACH.rx,BEACH.ry)-.012);
    if(d>limit){const scale=limit/d;p.x*=scale;p.y*=scale;}
  }
  function pushMapPickup(item){
    if(game&&game.mapId==="beach"){
      const safe=clampBeachWorldPoint(item.x,item.y,(item.r||8)+8,1.0);
      item.x=safe.x;item.y=safe.y;
    }
    game.pickups.push(item);
  }

  function persist() {
    const currentSelection = Object.assign({}, defaults.selectedStartingWearables, save.selectedStartingWearables || {});
    const localSelectionChanged = persistedWearableSelection !== null &&
      JSON.stringify(currentSelection) !== persistedWearableSelection;
    let latestSaved = null;
    try { latestSaved = JSON.parse(localStorage.getItem(SAVE_KEY) || "null"); } catch (_) {}

    if (latestSaved && typeof latestSaved === "object") {
      // Não deixa uma aba antiga sobrescrever uma seleção feita em outra aba.
      if (!localSelectionChanged && latestSaved.selectedStartingWearables &&
          typeof latestSaved.selectedStartingWearables === "object") {
        Object.assign(currentSelection, latestSaved.selectedStartingWearables);
      }
      const discovered = new Set(
        (Array.isArray(save.discoveredWearables) ? save.discoveredWearables : [])
          .concat(Array.isArray(latestSaved.discoveredWearables) ? latestSaved.discoveredWearables : [])
      );
      save.discoveredWearables = Array.from(discovered).filter(function(id) { return !!wearableById[id]; });
    }

    Object.keys(wearableSlotLabels).forEach(function(slot) {
      const item = wearableById[currentSelection[slot]];
      if (!item || item.slot !== slot) {
        currentSelection[slot] = null;
      } else if (!save.testMode && !save.discoveredWearables.includes(item.id)) {
        // Equipamento salvo sempre permanece reconhecido como item desbloqueado.
        save.discoveredWearables.push(item.id);
      }
    });

    save.selectedStartingWearables = currentSelection;
    save.selectedStartingWearableId = currentSelection.hand || null;
    localStorage.setItem(SAVE_KEY, JSON.stringify(save));
    persistedWearableSelection = JSON.stringify(currentSelection);
    updateWallet();
  }

  function getWearable(id){return wearableById[id]||null;}
  function hasWearable(id){return !!(game&&game.equipment&&Object.keys(game.equipment).some(function(slot){return game.equipment[slot]===id;}));}
  function wearableRarityClass(rarity){return ({Comum:"common",Raro:"rare","Épico":"epic","Lendário":"legendary"})[rarity]||"common";}
  function rememberWearable(id){if(!wearableById[id])return;if(!Array.isArray(save.discoveredWearables))save.discoveredWearables=[];if(!save.discoveredWearables.includes(id)){save.discoveredWearables.push(id);persist();}checkVoucherUnlocks();}
  function getAvailableWearables(){return save.allWearablesMode?wearableDefs:(save.discoveredWearables||[]).map(getWearable).filter(Boolean);}
  function canUseWearable(item){return !!(item&&(save.allWearablesMode||(save.discoveredWearables||[]).includes(item.id)));}
  function getStartingWearables(){return Object.assign({},defaults.selectedStartingWearables,save.selectedStartingWearables||{});}
  function recalculateWearableStats(){
    if(!game||!game.stats||!game.player)return;
    const previous=game.wearableMultipliers||{damage:1,attackSpeed:1,move:1,magnet:1,range:1,maxHp:1};
    const next={damage:1,attackSpeed:1,move:1,magnet:1,range:1,maxHp:1};
    Object.keys(game.equipment||{}).forEach(function(slot){const item=getWearable(game.equipment[slot]);if(item&&item.modifiers)Object.keys(item.modifiers).forEach(function(key){if(Object.prototype.hasOwnProperty.call(next,key))next[key]*=item.modifiers[key];});});
    game.stats.damage=game.stats.damage/previous.damage*next.damage;
    game.stats.baseAttackSpeed=(game.stats.baseAttackSpeed||1)/previous.attackSpeed*next.attackSpeed;
    game.stats.attackSpeed=(game.stats.attackSpeed||1)/previous.attackSpeed*next.attackSpeed;
    game.stats.move=game.stats.move/previous.move*next.move;
    game.stats.magnet=game.stats.magnet/previous.magnet*next.magnet;
    game.stats.range=(game.stats.range||1)/previous.range*next.range;
    const oldMax=game.player.maxHp,newMax=Math.round(oldMax/previous.maxHp*next.maxHp);game.player.maxHp=newMax;
    if(newMax>oldMax)game.player.hp=Math.min(newMax,game.player.hp+newMax-oldMax);else game.player.hp=Math.min(game.player.hp,newMax);
    game.wearableMultipliers=next;
  }
  function wearableDamageMultiplier(){if(!game)return 1;let m=1;if(hasWearable("owala")&&!game.player.walking)m*=1.5;if(hasWearable("pajamas")&&game.environment&&game.environment.night)m*=1.25;return m;}
  function rollWearableDrop(){const roll=Math.random()*100;let cursor=0,rarity="Lendário";for(let i=0;i<wearableRarityChances.length;i++){cursor+=wearableRarityChances[i].chance;if(roll<cursor){rarity=wearableRarityChances[i].rarity;break;}}const pool=wearableDefs.filter(function(item){return item.rarity===rarity;});return pool[Math.floor(Math.random()*pool.length)]||null;}
  function updateWearableHud(){}
  function wearableInventoryCard(item,equipped){
    return '<article class="wearable-inventory-card rarity-'+wearableRarityClass(item.rarity)+'"><div class="wearable-item-icon">'+renderItemIcon(item.id)+'</div><div class="wearable-inventory-copy"><small>'+escapeHtml(wearableSlotLabels[item.slot]+' · '+item.rarity)+'</small><strong>'+escapeHtml(item.name)+'</strong><p>'+escapeHtml(item.description)+'</p></div><span class="wearable-inventory-state">'+(equipped?'EM USO':'COLEÇÃO')+'</span></article>';
  }
  function showWearableInventoryModal(){
    if(!game||!game.running)return;
    game.paused=true;
    // Mostrar exclusivamente os equipamentos fixados no loadout desta partida.
    const equippedItems=Object.keys(wearableSlotLabels).map(function(slot){
      const item=getWearable(game.equipment&&game.equipment[slot]);
      return item&&item.slot===slot?item:null;
    }).filter(Boolean);
    const groups=equippedItems.map(function(item){
      return '<section class="wearable-inventory-group"><h3>'+escapeHtml(wearableSlotLabels[item.slot])+'</h3>'+wearableInventoryCard(item,true)+'</section>';
    }).join("")||'<p class="muted wearable-inventory-empty">Nenhum item está equipado nesta partida.</p>';
    showModal('<div class="modal wearable-inventory-modal"><div class="eyebrow">EQUIPAMENTO DA PARTIDA</div><h2>Itens equipados.</h2><p>Estes são somente os equipamentos ativos nesta partida. A coleção e os itens descobertos não aparecem aqui.</p><div class="wearable-inventory-list">'+groups+'</div><div class="modal-actions"><button type="button" class="btn btn-secondary" id="wearableInventoryClose">Continuar partida</button></div></div>');
    // Carrega e injeta os sprites dos equipamentos também quando a partida
    // é iniciada diretamente, sem passar pela tela de seleção de itens.
    preloadWearableIconSheet();
    fillWearableIconNodes();
    const close=modalRoot.querySelector("#wearableInventoryClose");
    if(close)close.addEventListener("click",function(){
      modalRoot.innerHTML="";
      game.paused=false;
      updateGameHud();
      if(pendingChoices>0)setTimeout(showNextChoice,180);
    });
  }
  function showWearableDrop(item){
    if(!game||!item)return;
    const alreadyOwned=(save.discoveredWearables||[]).includes(item.id);
    rememberWearable(item.id);
    // Garante que a grade dos equipamentos esteja carregada também em partidas
    // iniciadas sem abrir a tela de seleção de vestíveis.
    preloadWearableIconSheet();
    const host=document.querySelector(".canvas-wrap");
    if(!host)return;
    const previous=host.querySelector(".wearable-drop-notice");
    if(previous){
      if(previous._removeTimer)window.clearTimeout(previous._removeTimer);
      previous.remove();
    }
    const notice=document.createElement("div");
    notice.className="wearable-drop-notice rarity-"+wearableRarityClass(item.rarity)+" "+(alreadyOwned?"is-duplicate":"is-new");
    notice.setAttribute("role","status");
    notice.innerHTML='<div class="wearable-drop-notice-top"><span>RECOMPENSA DO CHEFE</span><b>'+(alreadyOwned?"REPETIDO":"ITEM DESCOBERTO")+'</b></div><div class="wearable-drop-notice-main"><div class="wearable-drop-notice-art">'+renderItemIcon(item.id)+'</div><div class="wearable-drop-notice-copy"><small>'+escapeHtml(item.rarity.toUpperCase())+' · '+escapeHtml(wearableSlotLabels[item.slot]||"EQUIPAMENTO")+'</small><strong>'+escapeHtml(item.name)+'</strong><span>'+escapeHtml(item.description||"Novo equipamento descoberto.")+'</span></div></div><div class="wearable-drop-notice-foot">'+(alreadyOwned?"Você já possui este item. Ele foi registrado novamente na coleção.":"Item desbloqueado e adicionado à coleção. Equipe-o antes da próxima partida.")+'</div>';
    host.appendChild(notice);
    // Se os sprites já estavam prontos, preenche agora; se ainda estiverem
    // carregando, o onload de preloadWearableIconSheet fará o preenchimento.
    fillWearableIconNodes();
    window.requestAnimationFrame(function(){notice.classList.add("is-visible");});
    notice._removeTimer=window.setTimeout(function(){
      notice.classList.remove("is-visible");
      window.setTimeout(function(){notice.remove();},360);
    },4600);
  }
  function getDayNightCycleDurations(cycleIndex){
    const sample=function(seed){const value=Math.sin((cycleIndex+1)*seed)*43758.5453;return value-Math.floor(value);};
    return {day:390+sample(12.9898)*60,night:108+sample(78.233)*24};
  }
  function environmentForTime(elapsed){
    let remaining=Math.max(0,Number(elapsed)||0),cycle=0,durations=getDayNightCycleDurations(0);
    let cycleDuration=durations.day+durations.night;
    while(remaining>=cycleDuration&&cycle<10000){
      remaining-=cycleDuration;cycle++;
      durations=getDayNightCycleDurations(cycle);
      cycleDuration=durations.day+durations.night;
    }
    const night=remaining>=durations.day,mapId=game&&game.mapId||save.selectedMapId||"beach";
    return {hot:mapId==="beach"&&!night,night:night,cold:mapId==="snow",phase:remaining,dayDuration:durations.day,nightDuration:durations.night,cycleDuration:cycleDuration,cycleIndex:cycle};
  }
  function environmentStatusLabel(){
    if(!game||!game.environment)return "CLIMA AMENO";
    const phase=game.environment.phase||0;
    if(game.nightTransition){
      const name=game.nightTransition.to>0?"ANOITECENDO":"AMANHECENDO";
      const left=Math.max(0,game.nightTransition.duration-game.nightTransition.elapsed);
      return name+" · "+left.toFixed(0)+"s";
    }
    if(game.environment.night){
      const coat=hasWearable("diego-coat")?" · CASACO":"";
      return "NOITE"+coat+" · DIA EM "+formatTime(Math.max(0,(game.environment.cycleDuration||540)-phase));
    }
    const map=getMapDef(game.mapId);
    const climate=game.mapId==="beach"?(hasWearable("bune-cap")?"CALOR ANULADO":"CALOR"):map.climate;
    return climate+" · NOITE EM "+formatTime(Math.max(0,(game.environment.dayDuration||420)-phase));
  }
  function updateNightTransition(dt){
    if(!game)return;
    if(!Number.isFinite(game.nightBlend))game.nightBlend=0;
    const target=game.environment&&game.environment.night?1:0;
    if(game.nightBlendTarget!==target){
      game.nightBlendTarget=target;
      game.nightTransition={from:game.nightBlend,to:target,elapsed:0,duration:5};
    }
    if(!game.nightTransition)return;
    const transition=game.nightTransition;
    transition.elapsed=Math.min(transition.duration,transition.elapsed+dt);
    const progress=transition.elapsed/transition.duration;
    const eased=progress*progress*(3-2*progress);
    game.nightBlend=transition.from+(transition.to-transition.from)*eased;
    if(progress>=1){
      game.nightBlend=transition.to;
      game.nightTransition=null;
    }
  }
  function isPlayerInWaterZone(){if(!game||!game.player||!game.waterZones)return false;return isNearFarmRiver(game.player.x,game.player.y)||game.waterZones.some(function(zone){return Math.hypot(game.player.x-zone.x,game.player.y-zone.y)<=zone.r;});}
  function isPlayerInClimateZone(type){if(!game||!game.player||!game.climateZones)return false;return game.climateZones.some(function(zone){return zone.type===type&&Math.hypot(game.player.x-zone.x,game.player.y-zone.y)<=zone.r;});}
  function updateMapHazards(){
    if(!game)return;
    const p=game.player;
    const coldExposure=(game.environment.cold||isPlayerInClimateZone("cold"))&&!hasWearable("diego-coat");
    if(!coldExposure){
      p.mapColdExposureActive=false;
      p.nextMapColdDamageAt=game.elapsed+2.5;
    }else{
      if(!p.mapColdExposureActive){
        p.mapColdExposureActive=true;
        p.nextMapColdDamageAt=game.elapsed+2.5;
      }
      if(game.elapsed>=(p.nextMapColdDamageAt||Infinity)){
        recordEnvironmentalDamage(game.stats.resistance);p.hp=Math.max(0,p.hp-game.stats.resistance);
        p.nextMapColdDamageAt=game.elapsed+2.5;
        burst(p.x,p.y,"#a9d9ef",5);
      }
    }
  }
  function drawMapClimateZones(ctx,camX,camY){
    if(!game||!game.climateZones)return;
    game.climateZones.forEach(function(zone){
      const x=zone.x-camX,y=zone.y-camY,color=zone.type==="hot"?"#e78d43":"#8bc9ed";
      ctx.save();ctx.globalAlpha=.82;ctx.fillStyle=zone.type==="hot"?"rgba(238,142,59,.16)":"rgba(113,191,236,.20)";
      ctx.strokeStyle=color;ctx.lineWidth=2;ctx.setLineDash([11,8]);ctx.beginPath();ctx.ellipse(x,y,zone.r,zone.r*.74,0,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.setLineDash([]);
      ctx.globalAlpha=.7;ctx.font="800 9px Georgia,serif";ctx.textAlign="center";ctx.fillStyle=zone.type==="hot"?"#ffd09b":"#d5edff";ctx.fillText(zone.label||"",x,y-zone.r*.78);ctx.restore();
    });
  }
  function drawWearableWaterZones(ctx,camX,camY){
    if(!game||!game.waterZones)return;
    game.waterZones.forEach(function(zone){
      const x=zone.x-camX,y=zone.y-camY;
      if(game.mapId!=="beach"){
        ctx.save();ctx.translate(x,y);ctx.fillStyle="rgba(91,174,183,.34)";ctx.strokeStyle="rgba(229,250,239,.68)";ctx.lineWidth=3;ctx.shadowColor="#a5e5df";ctx.shadowBlur=12;ctx.beginPath();ctx.ellipse(0,0,zone.r,zone.r*.68,zone.angle||0,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.shadowBlur=0;ctx.setLineDash([8,7]);ctx.lineWidth=1.5;ctx.strokeStyle="rgba(244,255,246,.55)";ctx.beginPath();ctx.ellipse(0,0,zone.r*.7,zone.r*.43,zone.angle||0,0,Math.PI*2);ctx.stroke();ctx.setLineDash([]);ctx.fillStyle="rgba(245,255,250,.88)";ctx.font="800 10px system-ui";ctx.textAlign="center";ctx.restore();return;
      }
      ctx.save();ctx.translate(x,y);ctx.rotate(zone.angle||0);
      beachPixelPath(ctx,beachPixelOvalPath(zone.r+10,zone.r*.72+10,8),"#4a493e","#39332e",4);
      beachPixelPath(ctx,beachPixelOvalPath(zone.r,zone.r*.68,8),"#4c8e83","#2c514e",3);
      beachPixelPath(ctx,beachPixelOvalPath(zone.r-13,zone.r*.68-12,8),"#287f8a","#244f4c",2);
      beachPixelPath(ctx,[[-zone.r*.56,-7],[-zone.r*.36,-19],[-zone.r*.1,-23],[zone.r*.14,-17],[zone.r*.43,-16],[zone.r*.58,-4],[zone.r*.3,5],[zone.r*.02,1],[-zone.r*.25,7]],"#59c1b1",null);
      beachPixelPath(ctx,[[-zone.r*.42,zone.r*.22],[-zone.r*.17,zone.r*.27],[zone.r*.04,zone.r*.2],[zone.r*.23,zone.r*.25],[zone.r*.4,zone.r*.17]],"#a9e5d1",null);
      const pulse=1+Math.sin((game.elapsed||0)*2.4)*.045;
      const rx=zone.r*.24*pulse,ry=zone.r*.17*pulse;
      beachPixelPath(ctx,beachPixelOvalPath(rx+5,ry+5,4),"#225e61",null);
      beachPixelPath(ctx,beachPixelOvalPath(rx,ry,4),"#b7eee0","#356b68",2);
      beachPixelRect(ctx,-5,-4,10,7,"#fff4d7",null);
      [[-zone.r*.5,-zone.r*.16],[zone.r*.51,-zone.r*.1],[-zone.r*.22,zone.r*.38],[zone.r*.31,zone.r*.32]].forEach(function(point,index){
        beachPixelRect(ctx,point[0],point[1],index%2?7:5,4,index%2?"#c0f1df":"#83d9ce",null);
      });
      beachPixelRect(ctx,-33,zone.r*.43,66,15,"#4c4439","#322d2a",2);
      beachPixelRect(ctx,-29,zone.r*.43+3,58,8,"#efd8aa",null);
      ctx.fillStyle="#4b332e";ctx.font="bold 8px monospace";ctx.textAlign="center";ctx.textBaseline="middle";
      ctx.restore();
    });
  }
  function wearablePercentText(value){
    const pct=Math.round(((Number(value)||1)-1)*100);
    return (pct>0?"+":"")+pct+"%";
  }
  function getWearableLoadoutBonuses(selection){
    const total={maxHp:1,damage:1,move:1,attackSpeed:1,range:1,magnet:1};
    Object.keys(selection||{}).forEach(function(slot){
      const item=getWearable(selection[slot]);
      if(!item||!canUseWearable(item)||!item.modifiers)return;
      Object.keys(item.modifiers).forEach(function(key){
        if(Object.prototype.hasOwnProperty.call(total,key))total[key]*=item.modifiers[key];
      });
    });
    return total;
  }
  function renderWearableCharacterPreview(){
    const canvas=mainView.querySelector("#wardrobeCharacterCanvas");
    if(!canvas)return;
    const ctx=canvas.getContext("2d");
    if(!ctx)return;
    if(!letilcaSpriteSheetImage){
      preloadLetilcaSpriteSheet();
      return;
    }
    function drawPreviewFrame(){
      if(!canvas.isConnected||!canvas.getClientRects().length){
        wardrobeCharacterPreviewRaf=0;
        return;
      }
      ctx.clearRect(0,0,canvas.width,canvas.height);
      ctx.imageSmoothingEnabled=false;
      const scale=Math.min((canvas.width*.92)/LETILCA_SPRITE_GRID.frameWidth,(canvas.height*.94)/LETILCA_SPRITE_GRID.frameHeight);
      const width=LETILCA_SPRITE_GRID.frameWidth*scale;
      const height=LETILCA_SPRITE_GRID.frameHeight*scale;
      drawLetilcaSpriteSheetFrame(ctx,"idle",performance.now()/1000,{
        x:(canvas.width-width)/2,y:(canvas.height-height)/2,width:width,height:height
      });
      wardrobeCharacterPreviewRaf=window.requestAnimationFrame(drawPreviewFrame);
    }
    if(!wardrobeCharacterPreviewRaf){
      wardrobeCharacterPreviewRaf=window.requestAnimationFrame(drawPreviewFrame);
    }
  }

  function renderWearablesScreen(){
    preloadWearableIconSheet();
    const selected=Object.assign({},getStartingWearables(),wearableDraftSelection||{});
    const tabLabels={clothing:"ROUPAS",footwear:"CALÇADOS",hand:"MÃO",head:"CABEÇA"};
    const tabOrder=["clothing","footwear","hand","head"];
    if(!tabLabels[wearablePrepSlot])wearablePrepSlot="hand";
    const slotNames={head:"Cabeça",clothing:"Roupas",hand:"Mão / pulso",footwear:"Calçados"};
    const itemList=wearableDefs.filter(function(item){return item.slot===wearablePrepSlot;});
    let selectedItem=getWearable(wearableSelectionId);
    if(!selectedItem||selectedItem.slot!==wearablePrepSlot||!canUseWearable(selectedItem)){
      selectedItem=itemList.find(function(item){return canUseWearable(item);})||null;
      wearableSelectionId=selectedItem?selectedItem.id:null;
    }
    const equippedCount=Object.keys(wearableSlotLabels).filter(function(slot){
      const item=getWearable(selected[slot]);return !!(item&&canUseWearable(item));
    }).length;
    const tabs=tabOrder.map(function(slot){
      const owned=wearableDefs.filter(function(item){return item.slot===slot&&canUseWearable(item);}).length;
      const total=wearableDefs.filter(function(item){return item.slot===slot;}).length;
      return '<button type="button" class="wardrobe-tab '+(wearablePrepSlot===slot?'is-active':'')+'" data-action="wearable-slot-tab" data-slot="'+slot+'">'+tabLabels[slot]+' <small>'+owned+'/'+total+'</small></button>';
    }).join("");
    const cards=itemList.map(function(item){
      if(!canUseWearable(item)){
        return '<article class="wardrobe-item-card is-locked"><div class="wardrobe-item-select is-locked"><span class="wardrobe-item-icon">?</span><span class="wardrobe-item-copy"><small>ITEM NÃO DESCOBERTO</small><strong>???</strong></span></div><span class="wardrobe-item-state">MISTÉRIO</span></article>';
      }
      const active=selected[item.slot]===item.id;
      const focused=selectedItem&&selectedItem.id===item.id;
      return '<article class="wardrobe-item-card rarity-'+wearableRarityClass(item.rarity)+' '+(active?'is-equipped':'')+' '+(focused?'is-focused':'')+'"><button type="button" class="wardrobe-item-select" data-action="select-wearable-preview" data-id="'+item.id+'"><span class="wardrobe-item-icon">'+renderItemIcon(item.id)+'</span><span class="wardrobe-item-copy"><small>'+item.rarity.toUpperCase()+'</small><strong>'+escapeHtml(item.name)+'</strong></span></button><span class="wardrobe-item-state">'+(active?'EQUIPADO':'VER DETALHES')+'</span></article>';
    }).join("");
    const slotOrder=["head","clothing","hand","footwear"];
    const slotCards=slotOrder.map(function(slot){
      const item=getWearable(selected[slot]);
      const owned=item&&canUseWearable(item);
      return '<div class="wardrobe-slot-callout wardrobe-slot-'+slot+'"><span class="wardrobe-callout-icon">'+(owned?renderItemIcon(item.id):'<span class="wardrobe-empty-icon">+</span>')+'</span><span class="wardrobe-callout-copy"><small>'+slotNames[slot]+'</small><strong>'+(owned?escapeHtml(item.name):'Vazio')+'</strong><em>'+(owned?'EQUIPADO':'ESPAÇO LIVRE')+'</em></span></div>';
    }).join("");
    const bonuses=getWearableLoadoutBonuses(selected);
    const statRows=[
      {label:"VIDA",value:wearablePercentText(bonuses.maxHp),symbol:"♥"},
      {label:"DANO",value:wearablePercentText(bonuses.damage),symbol:"⚔"},
      {label:"DEFESA",value:"BASE",symbol:"✦"},
      {label:"VELOCIDADE",value:wearablePercentText(bonuses.move),symbol:"↯"},
      {label:"ATQ. VELOCIDADE",value:wearablePercentText(bonuses.attackSpeed),symbol:"✧"}
    ];
    const stats=statRows.map(function(stat){
      return '<div class="wardrobe-stat"><span>'+stat.symbol+'</span><small>'+stat.label+'</small><strong>'+stat.value+'</strong></div>';
    }).join("");
    let detail="";
    if(selectedItem){
      const active=selected[selectedItem.slot]===selectedItem.id;
      const modifierLabels={damage:"Dano",attackSpeed:"Velocidade de ataque",move:"Movimento",magnet:"Atração",range:"Alcance",maxHp:"Vida máxima"};
      const modifiers=Object.keys(selectedItem.modifiers||{}).map(function(key){
        return '<span class="wardrobe-bonus-chip">'+(modifierLabels[key]||key)+' '+wearablePercentText(selectedItem.modifiers[key])+'</span>';
      }).join("");
      detail='<div class="wardrobe-detail-art">'+renderItemIcon(selectedItem.id)+'</div><div class="wardrobe-detail-copy"><small>'+selectedItem.rarity.toUpperCase()+' · '+slotNames[selectedItem.slot].toUpperCase()+'</small><h3>'+escapeHtml(selectedItem.name)+'</h3><p>'+escapeHtml(selectedItem.description)+'</p><div class="wardrobe-bonus-list">'+(modifiers||'<span class="wardrobe-bonus-chip">EFEITO ESPECIAL</span>')+'</div></div><div class="wardrobe-detail-actions">'+(active?'<button type="button" class="wardrobe-equip-button is-equipped" disabled>EQUIPADO</button><button type="button" class="wardrobe-remove-button" data-action="remove-wearable-preview" data-slot="'+selectedItem.slot+'">REMOVER</button>':'<button type="button" class="wardrobe-equip-button" data-action="equip-wearable-preview" data-id="'+selectedItem.id+'">EQUIPAR</button>')+'</div>';
    }else{
      detail='<div class="wardrobe-detail-empty"><span>?</span><strong>Nenhum item descoberto nesta categoria</strong><small>Encontre equipamentos durante as partidas para adicioná-los ao inventário.</small></div>';
    }
    mainView.innerHTML='<section class="wardrobe-screen"><header class="wardrobe-hero"><div class="wardrobe-profile"><div class="wardrobe-profile-mark">L</div><div><strong>LETILÇA</strong><small>'+equippedCount+' / 4 ITENS EQUIPADOS</small></div></div><div class="wardrobe-title"><small>EQUIPAMENTOS</small><h1>EQUIPAR PERSONAGEM</h1><p>Escolha roupas, calçados, armas e acessórios para a jornada de Letilça.</p></div><div class="wardrobe-count"><strong>'+equippedCount+'/4</strong><small>SLOTS USADOS</small></div></header><div class="wardrobe-layout"><section class="wardrobe-panel wardrobe-character-panel"><header class="wardrobe-panel-heading"><span>♥</span><strong>PERSONAGEM &amp; VESTUÁRIO</strong><i>✦ ✧</i></header><div class="wardrobe-character-stage"><div class="wardrobe-character-halo"></div><canvas id="wardrobeCharacterCanvas" width="832" height="1240" aria-label="Prévia da personagem Letilça"></canvas>'+slotCards+'</div><div class="wardrobe-stats-panel"><header>ATRIBUTOS DO CONJUNTO</header><div class="wardrobe-stats-grid">'+stats+'</div></div></section><section class="wardrobe-panel wardrobe-inventory-panel"><header class="wardrobe-panel-heading"><span>♥</span><strong>INVENTÁRIO DE EQUIPAMENTOS</strong><i>✦ ✧</i></header><nav class="wardrobe-tabs" aria-label="Categorias de equipamentos">'+tabs+'</nav><div class="wardrobe-inventory-grid">'+(cards||'<div class="wardrobe-empty-inventory">Nenhum item cadastrado nesta categoria.</div>')+'</div><section class="wardrobe-detail-panel">'+detail+'</section></section></div><footer class="wardrobe-bottom-actions"><button type="button" class="wardrobe-back-button" data-action="cancel-wearable-loadout">◀ VOLTAR À PREPARAÇÃO</button></footer></section>';
    renderWearableCharacterPreview();
  }

  function updateWallet() { coinBalance.textContent = save.infiniteCoins ? "∞" : String(save.coins); }
  function formatTime(seconds) {
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return String(m).padStart(2, "0") + ":" + String(s).padStart(2, "0");
  }
  function playerSay(message,duration){
    if(!game||!game.player)return;
    const text=String(message||"").trim();
    if(!text)return;
    const automaticDuration=Math.min(4.2,Math.max(1.7,1.5+text.length*.035));
    game.playerSpeech={
      text:text,
      started:game.elapsed||0,
      until:(game.elapsed||0)+Math.max(.8,Number(duration)||automaticDuration)
    };
  }

  function toast(message, duration) {
    const old = document.querySelector(".toast");
    if (old) old.remove();
    const node = document.createElement("div");
    node.className = "toast";
    const currentBoss = game && game.boss && !game.boss.dead ? game.boss : null;
    const isBossAlert = typeof message === "string" && /^CHEFE:/i.test(message) &&
      currentBoss && ELITE_ENEMY_ICON_ORDER.includes(currentBoss.type);
    if (isBossAlert) {
      node.classList.add("toast-boss");
      node.innerHTML = '<span class="toast-boss-icon">' + renderEliteEnemySprite(currentBoss.type, false) +
        '</span><strong class="toast-boss-copy">' + escapeHtml(message) + '</strong>';
    } else {
      node.textContent = message;
    }
    document.body.appendChild(node);
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { node.remove(); }, Math.max(1200, Number(duration) || 2300));
  }
  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, function (c) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c];
    });
  }

  function voucherBestSurvival(){
    return Math.max(Number(save.bestTime)||0,game?Number(game.elapsed)||0:0);
  }
  function voucherProgressText(id){
    const time=voucherBestSurvival();
    const encountered=save.encounteredMonsters.length;
    const bossCount=save.defeatedBossTypes.length;
    const mapsCleared=mapDefs.filter(function(map){return (Number(save.mapBestTimes[map.id])||0)>=600;}).length;
    switch(id){
      case "bombom": return Math.min(1,save.matchesPlayed)+" / 1 partida";
      case "carinho": return formatTime(Math.min(300,time))+" / 05:00";
      case "cosquinha-picles": return save.discoveredWearables.includes("inter-shirt")?"Encontrada":"Ainda não encontrada";
      case "cosquinha-bestiario": return encountered+" / "+Object.keys(enemyDefs).length+" monstros";
      case "cosquinha-furia": return Math.min(2000,Math.max(save.bestRunKills||0,game&&game.kills||0)).toLocaleString("pt-BR")+" / 2.000 abates";
      case "cosquinha-viciada": return Math.min(50,save.matchesPlayed)+" / 50 partidas";
      case "chocolate": return Math.min(2500,save.totalCoins).toLocaleString("pt-BR")+" / 2.500 moedas";
      case "filme": return Math.min(1,bossCount)+" / 1 chefe";
      case "acai": return save.voucherFlags.rareOrEpicEquipped?"Equipamento usado":"Nenhum item Raro/Épico equipado";
      case "massagem-pes": return save.voucherFlags.highHeelsEquipped?"Salto Alto usado":"Salto Alto não equipado";
      case "sanduiche": return formatTime(Math.min(720,time))+" / 12:00";
      case "preguica": return formatTime(Math.min(1200,time))+" / 20:00";
      case "massagem-completa": return Math.min(5,bossCount)+" / 5 chefes diferentes";
      case "cinema": return Math.min(20000,save.totalKills).toLocaleString("pt-BR")+" / 20.000 abates";
      case "princesa": return save.unlockedMaps.includes("gym")?"Academia desbloqueada":"Academia bloqueada";
      case "pedido": return mapsCleared+" / 6 mapas · "+bossCount+" / 6 chefes";
      default: return "";
    }
  }
  function voucherIsUnlocked(id){return save.unlockedVouchers.includes(id)&&(id!=="chocolate"||(Number(save.totalCoins)||0)>=2500||save.redeemedVouchers.includes(id));}
  function checkVoucherUnlocks(){
    if(!save||!Array.isArray(save.unlockedVouchers))return;
    const fresh=[];
    voucherDefinitions.forEach(function(voucher){
      if(!save.unlockedVouchers.includes(voucher.id)&&voucher.complete()){
        save.unlockedVouchers.push(voucher.id);
        fresh.push(voucher);
      }
    });
    if(fresh.length){
      persist();
      fresh.forEach(showVoucherUnlockNotice);
    }
  }
  function showVoucherUnlockNotice(voucher){
    let stack=document.querySelector(".voucher-notice-stack");
    if(!stack){
      stack=document.createElement("div");
      stack.className="voucher-notice-stack";
      stack.setAttribute("aria-live","polite");
      document.body.appendChild(stack);
    }
    const notice=document.createElement("div");
    notice.className="voucher-unlock-notice";
    notice.innerHTML='<span class="voucher-notice-icon">🎁</span><div><small>VALE MISTERIOSO DESBLOQUEADO!</small><strong>Uma nova recompensa secreta foi liberada.</strong></div><b>✦</b>';
    stack.appendChild(notice);
    window.requestAnimationFrame(function(){notice.classList.add("is-visible");});
    window.setTimeout(function(){
      notice.classList.remove("is-visible");
      window.setTimeout(function(){
        notice.remove();
        if(stack&&!stack.children.length)stack.remove();
      },260);
    },5600);
  }
  function renderVouchers(){
    modalRoot.innerHTML="";
    const unlocked=voucherDefinitions.filter(function(voucher){return voucherIsUnlocked(voucher.id);}).length;
    const redeemed=save.redeemedVouchers.length;
    const cards=voucherDefinitions.map(function(voucher,index){
      const isUnlocked=voucherIsUnlocked(voucher.id);
      const isRedeemed=save.redeemedVouchers.includes(voucher.id);
      return '<article class="voucher-card '+(isUnlocked?"is-unlocked":"is-locked")+(isRedeemed?" is-redeemed":"")+'">'+
        '<div class="voucher-card-top"><span>AVENTURA DE LETILÇA · VALE ESPECIAL</span><b>'+(isUnlocked?"LIBERADO":"🔒 BLOQUEADO")+'</b></div>'+
        '<div class="voucher-card-main"><div class="voucher-card-icon">'+(isRedeemed?escapeHtml(voucher.icon||"🎁"):"🎁")+'</div><div class="voucher-card-copy"><small>'+(isRedeemed?"RECOMPENSA RECEBIDA":"RECOMPENSA SURPRESA")+'</small><h3>'+(isRedeemed?escapeHtml(voucher.name):'Vale Misterioso #'+String(index+1).padStart(2,"0"))+'</h3></div></div>'+
        '<div class="voucher-perforation"><span></span><i></i><span></span></div>'+
        (isRedeemed?'<div class="voucher-mission voucher-prize-reveal"><small>VOCÊ GANHOU</small><p>'+escapeHtml(voucher.description)+'</p></div>':'<div class="voucher-mission"><small>'+(isUnlocked?"MISSÃO CONCLUÍDA":"MISSÃO PARA DESBLOQUEAR")+'</small><p>'+escapeHtml(voucher.mission)+'</p><b>PROGRESSO · '+escapeHtml(voucherProgressText(voucher.id))+'</b></div>')+
        (isUnlocked?'<button class="voucher-redeem-button" type="button" data-action="redeem-voucher" data-id="'+voucher.id+'" '+(isRedeemed?"disabled":"")+'>'+(isRedeemed?"Já usado":"Usar vale")+'</button>':'<div class="voucher-locked-note">🔒 Complete a missão para liberar este cupom</div>')+
        (isRedeemed?'<div class="voucher-redeemed-stamp" aria-label="Recompensa recebida">RECOMPENSA RECEBIDA</div>':"")+
      '</article>';
    }).join("");
    mainView.innerHTML='<section class="voucher-screen"><header class="voucher-screen-header"><div><small>RECOMPENSAS FORA DO JOGO</small><h1>Vales da Letilça</h1><p>Conquiste missões durante as partidas e troque os prêmios por momentos especiais na vida real.</p></div><button class="voucher-back-button" type="button" data-action="go-home">← MENU PRINCIPAL</button></header><div class="voucher-summary"><span>🎁 <b>'+unlocked+'</b> / '+voucherDefinitions.length+' vales liberados</span><span>✦ <b>'+redeemed+'</b> resgatados</span></div><div class="voucher-grid">'+cards+'</div></section>';
  }
  function redeemVoucher(id){
    const voucher=voucherDefinitions.find(function(item){return item.id===id;});
    if(!voucher||!voucherIsUnlocked(id)||save.redeemedVouchers.includes(id))return;
    save.redeemedVouchers.push(id);
    persist();
    renderVouchers();
    toast("Você ganhou: "+voucher.name+". "+voucher.description,5200);
  }

  function setScreen(next) {
    if (screen === "game" && next !== "game") stopGame();
    screen = next;
    modalRoot.innerHTML = "";
    render();
    document.querySelectorAll(".nav-link").forEach(function (button) {
      button.classList.toggle("active", button.dataset.screen === next || ((next === "game" || next === "wearables") && button.dataset.screen === "prep"));
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function render() {
    const stalePrepDock=document.querySelector(".prep-start-dock");if(stalePrepDock)stalePrepDock.remove();
    updateWallet();
    document.body.classList.toggle("game-active", screen === "game");
    document.body.classList.toggle("in-game", screen === "game");
    document.body.classList.toggle("menu-ui", screen !== "game");
    mainView.classList.toggle("in-game", screen === "game");
    document.body.classList.toggle("home-screen", screen === "home");
    document.body.classList.toggle("adventure-themed-screen", screen === "prep" || screen === "wearables" || screen === "shop" || screen === "collection" || screen === "stats" || screen === "vouchers");
    if (screen === "home") renderHome();
    if (screen === "prep") renderPrep();
    if (screen === "wearables") renderWearablesScreen();
    if (screen === "shop") renderShop();
    if (screen === "collection") renderCollection();
    if (screen === "stats") renderStats();
    if (screen === "vouchers") renderVouchers();
    if (screen === "game") renderGame();
  }

  function skillArtwork(id){
    if(id==="cuteGaze"){
      const skill=skillDefs[id];
      return '<div class="skill-art skill-art-sprite skill-art-cute-gaze"><img class="skill-card-sprite-image" src="./Gemini_Generated_Image_ebbbbd9f69f331ba.jpeg?v=20261229-cute-gaze-card-art-v1" alt="' + escapeHtml(skill?skill.name:"Olhar Fofo") + '" draggable="false" decoding="async"></div>';
    }
    if(id==="ansiedade"){
      const skill=skillDefs[id];
      return '<div class="skill-art skill-art-sprite skill-art-ansiedade"><img class="skill-card-sprite-image" src="./Gemini_Generated_Image_8975b247db8437c2.jpeg?v=20261228-ansiedade-correct-art-v1" alt="' + escapeHtml(skill?skill.name:"Ansiedade") + '" draggable="false" decoding="async"></div>';
    }
    const sprite=SKILL_ICON_SPRITES[id];
    if(sprite){
      const skill=skillDefs[id];
      return '<div class="skill-art skill-art-sprite skill-art-'+id+'" data-skill-icon="'+id+'"><img class="skill-card-sprite-image" src="'+sprite+'" alt="'+escapeHtml(skill?skill.name:"Carta de habilidade")+'" draggable="false" decoding="async"></div>';
    }
    const d={
      perfume:'<svg viewBox="0 0 240 150"><defs><linearGradient id="perfumeGlass" x1="0" x2="1"><stop stop-color="#fff4fb"/><stop offset=".5" stop-color="#e6a5cf"/><stop offset="1" stop-color="#b968a5"/></linearGradient></defs><circle cx="120" cy="74" r="63" fill="#f5cde8" opacity=".2"/><path d="M108 30h24v15h-24zM112 20h16v10h-16z" fill="#d6bdcf" stroke="#8b6d87" stroke-width="2"/><rect x="88" y="43" width="64" height="78" rx="14" fill="url(#perfumeGlass)" stroke="#9c648d" stroke-width="3"/><rect x="96" y="65" width="48" height="32" rx="8" fill="#fff3f8" opacity=".9"/><path d="M107 83q13-19 26 0-13 19-26 0z" fill="#d98ab6"/><path d="M151 48q20-15 27 2M157 60q27-5 32 10M159 73q25 4 29 21" fill="none" stroke="#eac7e8" stroke-width="4" stroke-linecap="round"/><g fill="#fff5dd"><circle cx="66" cy="44" r="4"/><circle cx="181" cy="37" r="3"/><path d="M60 92l4 9 9 4-9 4-4 9-4-9-9-4 9-4z"/></g></svg>',
      rhinitis:'<svg viewBox="0 0 240 150"><circle cx="120" cy="74" r="66" fill="#d9edc2" opacity=".3"/><g fill="#a4cb82" stroke="#5e895f" stroke-width="3"><path d="M83 71q-4-27 19-36 18-7 27 8 12-14 29-3 20 13 8 37l-10 21H92z"/><path d="M99 96q-8 15 6 24l10-15m26-2q12 16 23 2" fill="none"/></g><g fill="#fff" stroke="#7cae78" stroke-width="2"><circle cx="103" cy="74" r="5"/><circle cx="138" cy="74" r="5"/><path d="M113 92q9 8 18 0" fill="none" stroke-width="3"/></g><g fill="#c3df9f" stroke="#719c68" stroke-width="2"><path d="M165 40q15-20 25-3-1 15-18 17z"/><path d="M55 76q-5-20 12-22 14 5 8 19z"/><path d="M170 110q13-16 23-2-2 15-17 16z"/></g><g fill="#fff4d5"><circle cx="57" cy="35" r="4"/><circle cx="190" cy="40" r="3"/><path d="M60 105l4 9 9 4-9 4-4 9-4-9-9-4 9-4z"/></g></svg>',
      dryer:'<svg viewBox="0 0 240 150"><circle cx="120" cy="74" r="64" fill="#d9f0f2" opacity=".28"/><g transform="translate(105 80) rotate(-18)"><path d="M-39-22h58q14 0 14 14v15q0 14-14 14h-58q-12 0-12-12v-19q0-12 12-12z" fill="#b7dce5" stroke="#547f8c" stroke-width="3"/><path d="M12-22h27q9 0 9 14v15q0 9-9 9h-27z" fill="#edf9f6" stroke="#547f8c" stroke-width="3"/><path d="M-18 20l-9 41q-2 9 8 10l12 1q8 0 10-8l9-44z" fill="#8bb9c4" stroke="#547f8c" stroke-width="3"/><circle cx="-13" cy="-4" r="9" fill="#e8f7f3" stroke="#6a9eaa" stroke-width="2"/></g><path d="M158 47q29-16 43 0M162 68q35-3 46 12M158 91q29 12 43 0" fill="none" stroke="#92cbd4" stroke-width="4" stroke-linecap="round"/><g fill="#fff"><circle cx="62" cy="41" r="4"/><circle cx="192" cy="109" r="3"/></g></svg>',
      skateboard:'<svg viewBox="0 0 240 150"><circle cx="120" cy="72" r="65" fill="#f5dfb4" opacity=".25"/><g transform="translate(120 84) rotate(-8)"><path d="M-76-8q8-15 22-15h108q14 0 22 15-8 15-22 15h-108q-14 0-22-15z" fill="#d98b5b" stroke="#774f46" stroke-width="4"/><path d="M-39-17l18 18M-8-17L10 1M23-17l18 18" stroke="#fff0ce" stroke-width="4" stroke-linecap="round"/><path d="M-45 9v8m90-8v8" stroke="#64717b" stroke-width="5"/><circle cx="-39" cy="22" r="9" fill="#3d444e"/><circle cx="39" cy="22" r="9" fill="#3d444e"/><circle cx="-39" cy="22" r="3" fill="#e6d8c2"/><circle cx="39" cy="22" r="3" fill="#e6d8c2"/></g><path d="M38 47l-17-6m24 20l-21 4m164-26l16-10" stroke="#d7a75d" stroke-width="4" stroke-linecap="round"/></svg>',
      tennis:'<svg viewBox="0 0 240 150"><circle cx="120" cy="74" r="66" fill="#e3efb0" opacity=".28"/><circle cx="117" cy="76" r="48" fill="#c9d94f" stroke="#71823c" stroke-width="3"/><path d="M79 45q40 4 45 32t-11 46M155 43q-38 7-43 33t14 45" fill="none" stroke="#fffce6" stroke-width="5" stroke-linecap="round"/><path d="M37 110q16-12 31-3m105-72q17 8 26 22" fill="none" stroke="#d9e99b" stroke-width="4" stroke-linecap="round"/><g fill="#fff9dd"><circle cx="58" cy="42" r="3"/><circle cx="188" cy="111" r="4"/><circle cx="180" cy="35" r="2.5"/></g></svg>',
      lily:'<svg viewBox="0 0 240 150"><circle cx="120" cy="70" r="65" fill="#d8fff0" opacity=".2"/><g fill="#fbfff4" stroke="#a5d2c7" stroke-width="2"><path d="M120 81C90 65 79 38 94 22C110 18 120 47 120 81Z"/><path d="M120 81C104 46 109 17 126 12C143 22 137 54 120 81Z"/><path d="M120 81C137 45 159 34 171 48C168 66 144 79 120 81Z"/><path d="M120 81C151 76 172 89 164 108C146 119 130 98 120 81Z"/><path d="M120 81C126 112 112 131 95 119C85 102 103 86 120 81Z"/><path d="M120 81C91 98 70 88 77 69C91 52 108 67 120 81Z"/></g><path d="M120 81Q123 113 103 145M122 118Q150 124 168 104" fill="none" stroke="#65966f" stroke-width="4"/><path d="M109 127Q81 101 75 122Q88 140 109 127ZM136 119Q164 91 177 108Q166 128 136 119Z" fill="#85b88a" stroke="#4e805e"/><path d="M120 81Q133 70 149 57" fill="none" stroke="#d5ad61" stroke-width="2.5"/><g fill="#e1bb6c"><circle cx="149" cy="57" r="3.5"/><circle cx="156" cy="52" r="2"/><circle cx="143" cy="51" r="2"/></g><g fill="#fff7d6"><circle cx="55" cy="36" r="2.4"/><circle cx="184" cy="29" r="2.2"/><path d="M184 71l3 7 7 3-7 3-3 7-3-7-7-3 7-3z"/></g></svg>',
      peony:'<svg viewBox="0 0 240 150"><circle cx="120" cy="70" r="65" fill="#f5c6da" opacity=".2"/><g fill="#e89ab7" stroke="#a85a7a" stroke-width="1.7"><path d="M120 80C78 64 74 28 98 23C117 20 122 48 120 80Z"/><path d="M120 80C101 40 123 12 143 27C157 42 136 61 120 80Z"/><path d="M120 80C135 42 171 42 172 65C171 82 144 85 120 80Z"/><path d="M120 80C162 78 178 107 159 120C141 128 126 100 120 80Z"/><path d="M120 80C139 122 111 141 94 126C81 109 103 90 120 80Z"/><path d="M120 80C80 111 54 88 67 66C80 49 103 66 120 80Z"/></g><circle cx="120" cy="80" r="12" fill="#e5b664"/><path d="M120 91Q118 119 96 145" fill="none" stroke="#62835e" stroke-width="4"/></svg>',
      sunflower:'<svg viewBox="0 0 240 150"><circle cx="120" cy="67" r="68" fill="#ffe7a2" opacity=".22"/><g transform="translate(120 66)" fill="#f4c65c" stroke="#bb8430" stroke-width="1.5"><path d="M0-13C-13-35-10-56 0-62C12-55 12-34 0-13Z"/><path d="M0-13C-13-35-10-56 0-62C12-55 12-34 0-13Z" transform="rotate(30)"/><path d="M0-13C-13-35-10-56 0-62C12-55 12-34 0-13Z" transform="rotate(60)"/><path d="M0-13C-13-35-10-56 0-62C12-55 12-34 0-13Z" transform="rotate(90)"/><path d="M0-13C-13-35-10-56 0-62C12-55 12-34 0-13Z" transform="rotate(120)"/><path d="M0-13C-13-35-10-56 0-62C12-55 12-34 0-13Z" transform="rotate(150)"/><path d="M0-13C-13-35-10-56 0-62C12-55 12-34 0-13Z" transform="rotate(180)"/><path d="M0-13C-13-35-10-56 0-62C12-55 12-34 0-13Z" transform="rotate(210)"/><path d="M0-13C-13-35-10-56 0-62C12-55 12-34 0-13Z" transform="rotate(240)"/><path d="M0-13C-13-35-10-56 0-62C12-55 12-34 0-13Z" transform="rotate(270)"/><path d="M0-13C-13-35-10-56 0-62C12-55 12-34 0-13Z" transform="rotate(300)"/><path d="M0-13C-13-35-10-56 0-62C12-55 12-34 0-13Z" transform="rotate(330)"/><circle r="27" fill="#704a2d" stroke="#503725" stroke-width="2"/></g><path d="M120 93Q122 119 104 145" stroke="#65875d" stroke-width="4" fill="none"/></svg>',
      rose:'<svg viewBox="0 0 240 150"><circle cx="120" cy="69" r="66" fill="#f2a8bb" opacity=".16"/><g fill="#d66d87" stroke="#8d3e58" stroke-width="1.6"><path d="M120 85C75 69 85 30 109 28C132 27 135 57 120 85Z"/><path d="M120 85C100 40 129 16 149 34C165 50 141 69 120 85Z"/><path d="M120 85C143 51 174 64 169 89C163 110 137 103 120 85Z"/><path d="M120 85C139 106 127 133 107 128C90 123 101 100 120 85Z"/></g><path d="M120 95Q125 125 103 145" fill="none" stroke="#5c845c" stroke-width="4"/></svg>',
      fairy:'<svg viewBox="0 0 240 150"><circle cx="120" cy="72" r="66" fill="#e4f5c7" opacity=".22"/><path d="M119 75Q76 5 61 39Q62 65 109 82Q69 91 84 113Q102 114 119 83Q143 119 163 104Q167 82 130 77Q181 58 169 34Q150 13 119 75Z" fill="#ddf3ca" stroke="#83b57b" stroke-width="2"/><ellipse cx="120" cy="77" rx="8" ry="15" fill="#82945c"/><circle cx="120" cy="58" r="7" fill="#efcba5"/><g fill="#fff2b8"><path d="M53 30l4 10 10 4-10 4-4 10-4-10-10-4 10-4z"/><path d="M184 50l3 7 7 3-7 3-3 7-3-7-7-3 7-3z"/></g></svg>',
      igual:'<svg viewBox="0 0 240 150"><ellipse cx="120" cy="73" rx="43" ry="54" fill="#46385e" stroke="#c5aceb" stroke-width="4"/><ellipse cx="120" cy="73" rx="32" ry="43" fill="#d8c8f1" opacity=".5"/><path d="M120 31Q91 49 97 80Q101 104 120 115Q141 104 144 80Q149 48 120 31Z" fill="#fff" opacity=".4"/></svg>',
      sushi:'<svg viewBox="0 0 240 150"><ellipse cx="120" cy="91" rx="80" ry="28" fill="#e7dfcf" stroke="#b8a58d" stroke-width="3"/><ellipse cx="120" cy="85" rx="68" ry="22" fill="#fbf4e6"/><g><g transform="translate(73 53) rotate(-9)"><rect x="0" y="15" width="59" height="35" rx="13" fill="#f7efe0" stroke="#877565" stroke-width="2"/><rect x="12" y="10" width="34" height="20" rx="9" fill="#df806a"/><path d="M3 34Q27 27 55 34" stroke="#263d37" stroke-width="8" fill="none"/></g><g transform="translate(132 48) rotate(12)"><rect x="0" y="15" width="53" height="35" rx="13" fill="#f7efe0" stroke="#877565" stroke-width="2"/><rect x="11" y="10" width="32" height="20" rx="9" fill="#dd7964"/><path d="M3 34Q25 28 50 34" stroke="#263d37" stroke-width="8" fill="none"/></g></g></svg>',
      sal:'<svg viewBox="0 0 240 150"><circle cx="120" cy="74" r="57" fill="#f8ebca" opacity=".55"/><path d="M74 45l20-9 9 18-20 9zM139 32l18 11-10 19-20-8zM101 91l18-17 17 18-18 17zM155 88l16-8 9 17-17 10z" fill="#fffdf4" stroke="#cbbd9f" stroke-width="2"/><path d="M120 25v-12m0 124v-12M62 74H49m142 0h-13M80 34l-9-9m98 98-9-9" stroke="#d6b976" stroke-width="3" stroke-linecap="round"/><path d="M112 60l9 10 15-20m-17 38l8 8 13-17" fill="none" stroke="#b48d52" stroke-width="4" stroke-linecap="round"/></svg>',
      piercing:'<svg viewBox="0 0 240 150"><path d="M24 75H214" stroke="#9fc5e5" stroke-width="5" stroke-linecap="round" stroke-dasharray="8 8"/><path d="M30 75l24-16v32zM88 75l24-16v32zM146 75l24-16v32zM202 75l-22-14v28z" fill="#dceefa" stroke="#618db2" stroke-width="2"/><circle cx="65" cy="75" r="5" fill="#fff"/><circle cx="123" cy="75" r="5" fill="#fff"/><circle cx="181" cy="75" r="5" fill="#fff"/><path d="M42 36q78-37 156 0M42 114q78 37 156 0" fill="none" stroke="#9fc5e5" stroke-width="2" opacity=".6"/></svg>',
      stillWater:'<svg viewBox="0 0 240 150"><path d="M120 20C101 50 76 75 76 99a44 44 0 0 0 88 0c0-24-24-49-44-79z" fill="#a8dfe8" stroke="#5b9ca8" stroke-width="3"/><path d="M91 96q28 16 58 0M100 110q20 11 40 0" fill="none" stroke="#f5ffff" stroke-width="4" stroke-linecap="round"/><circle cx="58" cy="48" r="5" fill="#d9f6f8"/><circle cx="184" cy="42" r="4" fill="#d9f6f8"/><path d="M48 118h32m80-4h32" stroke="#81c2cf" stroke-width="3" stroke-linecap="round"/></svg>',
      pepper:'<svg viewBox="0 0 240 150"><path d="M49 45q38-28 73 7 19 20 55 7-7 45-42 54-42 11-64-22-16-22-22-46z" fill="#d75f45" stroke="#843e39" stroke-width="3"/><path d="M120 53q-3-19 13-29m-7 25q17-16 28-12" fill="none" stroke="#5b8052" stroke-width="6" stroke-linecap="round"/><path d="M52 118q38-13 73-1t68-4" fill="none" stroke="#eaa36d" stroke-width="5" stroke-linecap="round" stroke-dasharray="7 7"/><g fill="#fff0c5"><circle cx="82" cy="55" r="3"/><circle cx="104" cy="72" r="2.5"/><circle cx="145" cy="87" r="3"/></g></svg>',
      tsukiClaws:'<svg viewBox="0 0 240 150"><path d="M38 36q40 30 0 78M84 24q40 50 0 102M132 24q40 50 0 102M180 36q40 30 0 78" fill="none" stroke="#d9d0e9" stroke-width="8" stroke-linecap="round"/><path d="M38 36q40 30 0 78M84 24q40 50 0 102M132 24q40 50 0 102M180 36q40 30 0 78" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/><path d="M55 74l13-12 13 12-13 12z" fill="#aaa0bd" stroke="#655b79" stroke-width="2"/><circle cx="68" cy="74" r="4" fill="#fff"/></svg>',
      espresso:'<svg viewBox="0 0 240 150"><path d="M74 51H164L155 112Q119 132 84 112Z" fill="#f0dfc5" stroke="#78594a" stroke-width="3"/><path d="M163 65Q201 55 190 91Q184 108 158 101" fill="none" stroke="#d9c8ad" stroke-width="9"/><path d="M87 61H151L146 103Q119 117 93 103Z" fill="#704334"/><path d="M101 44Q91 29 105 18M131 45Q119 30 134 16" stroke="#fff4dc" stroke-width="3" opacity=".72" fill="none"/></svg>'
,
      fofoca:'<svg viewBox="0 0 240 150"><path d="M55 38h100v66H55z" fill="#f6d7e5" stroke="#87506d" stroke-width="6"/><path d="M55 42l50 38 50-38" fill="none" stroke="#b66c91" stroke-width="6"/><path d="M142 73h50v37h-50z" fill="#e6bad0" stroke="#87506d" stroke-width="5"/><path d="M151 84h31m-31 10h22" stroke="#8b4d70" stroke-width="4"/><path d="M178 25l5 12 13 5-13 5-5 13-5-13-13-5 13-5z" fill="#ffe4a4"/><circle cx="44" cy="110" r="7" fill="#e6a4c4"/><circle cx="202" cy="42" r="5" fill="#ffe4a4"/></svg>',
      bite:'<svg viewBox="0 0 240 150"><path d="M48 48q25-25 52 0 20-20 40 0 23-24 52 0v55q-28 27-50 0-22 24-43 0-27 27-51 0z" fill="#f4d6d1" stroke="#8b5361" stroke-width="6"/><path d="M58 61l14 18 13-18 14 18 14-18 14 18 14-18 14 18 14-18 14 18" fill="#fff8e9" stroke="#b66a78" stroke-width="4"/><path d="M61 96h118" stroke="#8b5361" stroke-width="5"/><path d="M120 20v-9m-65 22-9-7m129 7 9-7" stroke="#ffd98c" stroke-width="5"/></svg>',
      pequi:'<svg viewBox="0 0 240 150"><path d="M80 44h80l-7 76H87z" fill="#c6a24e" stroke="#6d4c3c" stroke-width="6"/><path d="M91 30h58v17H91z" fill="#e7d5a0" stroke="#6d4c3c" stroke-width="5"/><path d="M94 69q26-21 52 0v31H94z" fill="#e9a83e" stroke="#a05e2f" stroke-width="4"/><path d="M105 77l10 10m19-10-10 10" stroke="#fff0b9" stroke-width="4"/><path d="M44 123q33-18 65 0t88 0" fill="none" stroke="#a6c56e" stroke-width="7" stroke-linecap="square"/><circle cx="53" cy="45" r="6" fill="#ffe5a4"/><circle cx="190" cy="57" r="5" fill="#ffe5a4"/></svg>',
      dipirona:'<svg viewBox="0 0 240 150"><path d="M120 22l58 22v38q0 39-58 59-58-20-58-59V44z" fill="#d6e8ef" stroke="#648b9a" stroke-width="6"/><path d="M120 37v82" stroke="#8eb7c2" stroke-width="4"/><path d="M83 73h74" stroke="#fff8e7" stroke-width="14"/><path d="M120 51v44" stroke="#fff8e7" stroke-width="14"/><path d="M34 30l8 15 16 7-16 7-8 16-7-16-16-7 16-7z" fill="#f5d28b"/></svg>',
      guardianSpirit:'<svg viewBox="0 0 240 150"><circle cx="120" cy="74" r="58" fill="#b9a9eb" opacity=".3"/><path d="M120 18l49 20v38q0 42-49 62-49-20-49-62V38z" fill="#8e80c4" stroke="#4f426f" stroke-width="6"/><path d="M120 35l31 14v27q0 27-31 42-31-15-31-42V49z" fill="#e5d9ff" stroke="#a898d7" stroke-width="4"/><path d="M104 76l12 12 24-29" fill="none" stroke="#fff7dd" stroke-width="8"/><circle cx="48" cy="44" r="5" fill="#fff0ba"/><circle cx="191" cy="102" r="6" fill="#fff0ba"/></svg>',
      guacamole:'<svg viewBox="0 0 240 150"><path d="M120 20q-49 0-66 63-13 49 35 54 31 3 31-18 0 21 31 18 48-5 35-54-17-63-66-63z" fill="#71985b" stroke="#3e6445" stroke-width="6"/><path d="M120 31q-34 0-47 48-10 37 24 41 23 2 23-17 0 19 23 17 34-4 24-41-13-48-47-48z" fill="#d2df8c" stroke="#93af60" stroke-width="4"/><circle cx="120" cy="83" r="20" fill="#9a6848" stroke="#704a38" stroke-width="5"/><circle cx="113" cy="76" r="5" fill="#e9c49a"/><path d="M47 33l6 12 13 5-13 5-6 13-5-13-13-5 13-5z" fill="#ffe4a4"/></svg>',
      calmPatience:'<svg viewBox="0 0 240 150"><circle cx="120" cy="80" r="62" fill="none" stroke="#a5d2c4" stroke-width="5" stroke-dasharray="9 7"/><circle cx="120" cy="80" r="43" fill="none" stroke="#d5e7c9" stroke-width="3"/><circle cx="120" cy="36" r="13" fill="#e3c1a7" stroke="#775b59" stroke-width="4"/><path d="M120 51v35m0-17-28 18m28-18 28 18m-28-1-25 30m25-30 25 30" stroke="#a7cbbd" stroke-width="11" stroke-linecap="square"/><path d="M89 121h62" stroke="#d7b67c" stroke-width="7"/></svg>',
      batmanCape:'<svg viewBox="0 0 240 150"><path d="M120 20l20 28 47-12-14 74-53 25-53-25-14-74 47 12z" fill="#35364f" stroke="#d2bc86" stroke-width="6"/><path d="M120 25v100m-39-82 39 23 39-23" stroke="#8f8ba8" stroke-width="4"/><path d="M83 58l12 9 11-8 14 10 14-10 11 8 12-9" fill="none" stroke="#e9d49e" stroke-width="4"/><circle cx="120" cy="72" r="13" fill="#e8cf8d"/></svg>',
      mirrorMakeup:'<svg viewBox="0 0 240 150"><path d="M80 28q40-18 80 0v72q-40 19-80 0z" fill="#c9a4dd" stroke="#684c7e" stroke-width="6"/><path d="M90 39q30-13 60 0v48q-30 13-60 0z" fill="#f8e9f4" stroke="#f6c8de" stroke-width="4"/><path d="M93 110h54l17 18H76z" fill="#d37ca8" stroke="#684c7e" stroke-width="5"/><path d="M108 61l12-13 12 13-12 16z" fill="#fff" opacity=".8"/><path d="M45 42l5 12 12 5-12 5-5 12-5-12-12-5 12-5z" fill="#ffe3a0"/></svg>',
      tears:'<svg viewBox="0 0 240 150"><path d="M120 17q-27 42-27 62a27 27 0 0 0 54 0q0-20-27-62z" fill="#82cce8" stroke="#3c759d" stroke-width="5"/><path d="M115 48q-12 18-12 31" stroke="#e7faff" stroke-width="6" stroke-linecap="square"/><path d="M50 84q-16 25 0 39 16-14 0-39zm140-8q-16 25 0 39 16-14 0-39z" fill="#a6d9ee" stroke="#5d9fbe" stroke-width="4"/><path d="M120 113v21m-53-28-13 9m119-9 13 9" stroke="#f5d18c" stroke-width="5"/></svg>',
      impactWave:'<svg viewBox="0 0 240 150"><circle cx="120" cy="76" r="18" fill="#f0be78" stroke="#9b633e" stroke-width="5"/><path d="M120 19v28m0 58v28M62 76h29m58 0h29M79 35l20 20m42 42 20 20m0-82-20 20m-42 42-20 20" stroke="#edc17d" stroke-width="8"/><path d="M120 10q-66 0-66 66m132 0q0-66-66-66M120 142q-66 0-66-66m132 0q0 66-66 66" fill="none" stroke="#e4a2a0" stroke-width="4" stroke-dasharray="9 7"/></svg>',
      boomerang:'<svg viewBox="0 0 240 150"><path d="M52 36q28-10 62 17l67 56q-39 14-77-14L45 53z" fill="#c88d57" stroke="#704736" stroke-width="7"/><path d="M57 44q35 4 56 26m-9 25q27 16 59 14" fill="none" stroke="#f4d39a" stroke-width="5"/><path d="M34 104q-6-31 24-48M184 28q30 12 28 43" fill="none" stroke="#f1d38f" stroke-width="4" stroke-dasharray="7 7"/></svg>',
       rivotril:'<svg viewBox="0 0 240 150"><circle cx="120" cy="75" r="65" fill="#d8c3f1" opacity=".24"/><g transform="translate(120 75) rotate(-32)"><rect x="-57" y="-25" width="114" height="50" rx="25" fill="#e8def4" stroke="#77638f" stroke-width="6"/><path d="M0-24h32q25 0 25 24T32 24H0z" fill="#a58ac8" stroke="#77638f" stroke-width="4"/><path d="M0-22v44" stroke="#77638f" stroke-width="4"/><path d="M-40-12h25" stroke="#fff9ff" stroke-width="5" stroke-linecap="round"/></g><g fill="#f3e8ff" stroke="#8c75aa" stroke-width="2"><path d="M54 29l7 15 15 6-15 6-7 15-6-15-15-6 15-6z"/><path d="M190 83l5 10 10 4-10 4-5 10-4-10-10-4 10-4z"/></g><path d="M72 111q15-11 30 0m36-68q14-10 27 0" fill="none" stroke="#b69bd7" stroke-width="4" stroke-linecap="round"/></svg>',
      cuteGaze:'<svg viewBox="0 0 240 150"><defs><linearGradient id="cuteGazeBeam" x1="0" x2="1"><stop stop-color="#f7a0c7" stop-opacity=".18"/><stop offset="1" stop-color="#f05b9d" stop-opacity=".88"/></linearGradient></defs><circle cx="119" cy="75" r="65" fill="#f6cce0" opacity=".25"/><path d="M123 49L224 25V125L123 101Z" fill="url(#cuteGazeBeam)"/><path d="M30 73q25-28 52 0-27 28-52 0zM76 73q25-28 52 0-27 28-52 0z" fill="#fff5f7" stroke="#9c547a" stroke-width="5"/><circle cx="68" cy="73" r="11" fill="#c15b91"/><circle cx="114" cy="73" r="11" fill="#c15b91"/><circle cx="72" cy="69" r="4" fill="#fff"/><circle cx="118" cy="69" r="4" fill="#fff"/><path d="M129 74H217" stroke="#fff0f7" stroke-width="5" stroke-linecap="round"/><path d="M43 32l5 11 12 5-12 5-5 12-5-12-12-5 12-5zM171 28l4 8 9 4-9 4-4 9-4-9-9-4 9-4z" fill="#ffe8f2"/></svg>'
    };
    return '<div class="skill-art skill-art-'+id+'" data-skill-icon="'+id+'">'+(d[id]||'<svg viewBox="0 0 240 150"><circle cx="120" cy="75" r="40" fill="#e7d8b6" opacity=".7"/><path d="M120 42L130 68L158 75L130 82L120 108L110 82L82 75L110 68Z" fill="#fff1c4" stroke="#b58e55" stroke-width="2"/></svg>')+'<span class="art-glint">✦</span><span class="art-glint second">✧</span></div>';
  }


function refreshSkillArtwork(root){
  if(!root||!root.querySelectorAll)return;
  root.querySelectorAll(".skill-art[data-skill-icon]").forEach(function(host){
    const id=host.dataset.skillIcon;
    const sprite=SKILL_ICON_SPRITES[id];
    if(!sprite||host.querySelector(".skill-card-sprite-image"))return;
    const image=document.createElement("img");
    image.className="skill-card-sprite-image";
    image.src=sprite;
    image.alt=skillDefs[id]?skillDefs[id].name:"Carta de habilidade";
    image.draggable=false;
    image.decoding="async";
    host.classList.add("skill-art-sprite");
    host.replaceChildren(image);
  });
}

function renderItemIcon(id,large){if(PERMANENT_UPGRADE_ICON_ORDER.includes(id))return renderPermanentUpgradeSprite(id,large);if(wearableById[id])return renderWearableSprite(id,large);if(MONSTER_ICON_ORDER.includes(id))return renderMonsterSprite(id,large);if(ELITE_ENEMY_ICON_ORDER.includes(id))return renderEliteEnemySprite(id,large);if(attackDefs[id])return renderAttackSprite(id,large);if(specialDefs[id])return renderSpecialSprite(id,large);if(skillDefs[id])return skillArtwork(id);if(id==="xp"){const xpArt='<svg viewBox="0 0 64 64"><path d="M32 5l7 17 18 10-18 9-7 18-7-18-18-9 18-10z" fill="#8ec9b2" stroke="#345d55" stroke-width="3"/><path d="M32 17v30M21 32h22" stroke="#f8edc7" stroke-width="4" stroke-linecap="square"/><circle cx="32" cy="32" r="7" fill="#f4d486" stroke="#8a6640" stroke-width="2"/></svg>';const xpClass="pixel-item-art pixel-item-art-xp";return large?'<div class="catalog-art '+xpClass+'">'+xpArt+'</div>':'<span class="'+xpClass+'">'+xpArt+'</span>';}const art={"menu-start":"<svg viewBox=\"0 0 64 64\"><path d=\"M32 55L9 33Q0 14 17 9q10-3 15 8 8-13 19-8 17 7 4 24z\" fill=\"#e59ab8\" stroke=\"#70405c\" stroke-width=\"4\"/></svg>","menu-settings":"<svg viewBox=\"0 0 64 64\"><path d=\"M26 5h12l3 8 7 3 8-3 6 10-6 6v8l6 7-6 10-9-3-7 3-2 8H26l-2-8-8-3-8 3-6-10 6-7v-8l-6-6 6-10 8 3 8-3z\" fill=\"#b18da7\" stroke=\"#503a56\" stroke-width=\"3\"/><circle cx=\"32\" cy=\"32\" r=\"10\" fill=\"#f0d3a5\" stroke=\"#654b59\" stroke-width=\"3\"/></svg>","menu-exit":"<svg viewBox=\"0 0 64 64\"><path d=\"M9 32h36M31 17l15 15-15 15\" fill=\"none\" stroke=\"#e4bd8d\" stroke-width=\"7\" stroke-linecap=\"square\"/><path d=\"M8 8h22v8H16v32h14v8H8z\" fill=\"#9a6f7b\" stroke=\"#503a4a\" stroke-width=\"3\"/></svg>","hand":"<svg viewBox=\"0 0 64 64\"><path d=\"M18 56q-6-9-8-24-1-8 5-9 5 0 7 10V12q0-6 5-6t5 6v18-20q0-6 5-6t5 6v21-15q0-6 5-6t5 6v22q5-10 10-6 4 3 0 12l-9 13q-4 5-12 5H27q-6 0-9-6z\" fill=\"#c98f7e\" stroke=\"#563c42\" stroke-width=\"3\"/><path d=\"M16 40l8 7m9-18v10m10-8v10m9-3v9\" stroke=\"#f2c6a4\" stroke-width=\"2\"/></svg>","onion":"<svg viewBox=\"0 0 64 64\"><path d=\"M31 10q-4 7-14 13-11 9-7 24 4 13 22 13t22-13q4-15-7-24-10-6-14-13z\" fill=\"#c5a06b\" stroke=\"#644b3b\" stroke-width=\"3\"/><path d=\"M31 12q-10 8-10 39m11-39q10 8 10 39M10 35q12 8 22 7 12 1 22-7M25 10q-2-7 2-9m7 9q0-7 6-9\" fill=\"none\" stroke=\"#ead0a0\" stroke-width=\"3\"/><path d=\"M27 4l5 8 5-8\" fill=\"none\" stroke=\"#76915e\" stroke-width=\"3\"/></svg>","pickle":"<svg viewBox=\"0 0 64 64\"><path d=\"M28 7q18-4 20 16l-3 24q-2 12-14 11Q16 57 16 43l-1-22Q16 9 28 7z\" fill=\"#668b49\" stroke=\"#304e36\" stroke-width=\"3\"/><path d=\"M24 13q-5 18 0 37m12-37q6 19 1 37\" fill=\"none\" stroke=\"#a6bd70\" stroke-width=\"3\"/><g fill=\"#d4d78a\"><circle cx=\"23\" cy=\"22\" r=\"2\"/><circle cx=\"37\" cy=\"18\" r=\"2\"/><circle cx=\"30\" cy=\"32\" r=\"2\"/><circle cx=\"39\" cy=\"40\" r=\"2\"/><circle cx=\"24\" cy=\"46\" r=\"2\"/></g></svg>","crowd":"<svg viewBox=\"0 0 64 64\"><g stroke=\"#453b43\" stroke-width=\"2.5\"><circle cx=\"18\" cy=\"18\" r=\"8\" fill=\"#c9947b\"/><circle cx=\"45\" cy=\"18\" r=\"8\" fill=\"#d9b08d\"/><circle cx=\"32\" cy=\"12\" r=\"8\" fill=\"#b77e70\"/><path d=\"M5 54V40q0-11 13-11t13 11v14z\" fill=\"#728b8a\"/><path d=\"M33 54V40q0-11 12-11t13 11v14z\" fill=\"#9b6f83\"/><path d=\"M20 54V37q0-12 12-12t12 12v17z\" fill=\"#bd9a68\"/></g><path d=\"M11 38h13m22 0h9m-26-1h7\" stroke=\"#f2d6b0\" stroke-width=\"2\"/></svg>","menu-start":"<svg viewBox=\"0 0 64 64\"><path d=\"M32 55L9 33Q0 14 17 9q10-3 15 8 8-13 19-8 17 7 4 24z\" fill=\"#e59ab8\" stroke=\"#70405c\" stroke-width=\"4\"/></svg>","menu-settings":"<svg viewBox=\"0 0 64 64\"><path d=\"M26 5h12l3 8 7 3 8-3 6 10-6 6v8l6 7-6 10-9-3-7 3-2 8H26l-2-8-8-3-8 3-6-10 6-7v-8l-6-6 6-10 8 3 8-3z\" fill=\"#b18da7\" stroke=\"#503a56\" stroke-width=\"3\"/><circle cx=\"32\" cy=\"32\" r=\"10\" fill=\"#f0d3a5\" stroke=\"#654b59\" stroke-width=\"3\"/></svg>","menu-exit":"<svg viewBox=\"0 0 64 64\"><path d=\"M9 32h36M31 17l15 15-15 15\" fill=\"none\" stroke=\"#e4bd8d\" stroke-width=\"7\" stroke-linecap=\"square\"/><path d=\"M8 8h22v8H16v32h14v8H8z\" fill=\"#9a6f7b\" stroke=\"#503a4a\" stroke-width=\"3\"/></svg>","taylor":"<svg viewBox=\"0 0 64 64\"><path d=\"M38 8v35c0 7-7 11-13 8-5-3-4-10 2-13 4-2 7-1 9 0V16l17-5v8l-15 4\" fill=\"#e7a2c3\" stroke=\"#522b4d\" stroke-width=\"3\"/><path d=\"M7 20h10M5 29h14M8 38h8\" stroke=\"#f4d5a0\" stroke-width=\"3\"/></svg>","pingpong":"<svg viewBox=\"0 0 64 64\"><path d=\"M14 7q18-5 25 12 5 13-8 22-13 8-22-5Q1 21 14 7z\" fill=\"#d78c9c\" stroke=\"#542c45\" stroke-width=\"3\"/><path d=\"M29 35l19 21-7 6-20-22\" fill=\"#d6a477\" stroke=\"#553b37\" stroke-width=\"3\"/><circle cx=\"52\" cy=\"10\" r=\"6\" fill=\"#f4e4ba\" stroke=\"#6d503b\" stroke-width=\"2\"/></svg>","zoltraak":"<svg viewBox=\"0 0 64 64\"><path d=\"M32 4l7 17 17-7-8 17 12 11-19 1-9 17-7-18-18 2 12-14-8-17 17 7z\" fill=\"#8dc4da\" stroke=\"#294b66\" stroke-width=\"3\"/><path d=\"M32 17l4 11 11 4-11 4-4 11-4-11-11-4 11-4z\" fill=\"#f7e8b7\"/></svg>","water":"<svg viewBox=\"0 0 64 64\"><path d=\"M7 39q12-20 25 0t25 0\" fill=\"none\" stroke=\"#85cbd1\" stroke-width=\"7\"/><path d=\"M8 50q12-15 24 0t24 0\" fill=\"none\" stroke=\"#d7f1e9\" stroke-width=\"4\"/><path d=\"M34 6Q15 28 19 39q3 12 15 12t15-12Q53 29 34 6z\" fill=\"#78b9cf\" stroke=\"#345b72\" stroke-width=\"3\"/></svg>","clones":"<svg viewBox=\"0 0 64 64\"><path d=\"M8 22q0-12 12-12t12 12v7H8zM32 22q0-12 12-12t12 12v7H32z\" fill=\"#bda9dc\" stroke=\"#4c3c68\" stroke-width=\"3\"/><path d=\"M5 57V40q0-10 15-10t15 10v17zM29 57V40q0-10 15-10t15 10v17z\" fill=\"#71628e\" stroke=\"#3d3155\" stroke-width=\"3\"/></svg>","hairShotgun":"<svg viewBox=\"0 0 64 64\"><path d=\"M8 55Q5 30 16 12q8-10 18 1 11-12 18 0 10 18 3 42\" fill=\"#80513f\" stroke=\"#382a2c\" stroke-width=\"3\"/><path d=\"M15 18q-2 22 7 39M27 10q-3 22 4 47M41 11q-8 22-2 45M51 19q-10 18-5 35\" fill=\"none\" stroke=\"#d4a17a\" stroke-width=\"4\"/></svg>","cuteGaze":"<svg viewBox=\"0 0 64 64\"><path d=\"M5 30q12-17 24 0-12 17-24 0zM35 30q12-17 24 0-12 17-24 0z\" fill=\"#f5e9dc\" stroke=\"#80506c\" stroke-width=\"3\"/><circle cx=\"17\" cy=\"30\" r=\"5\" fill=\"#a36b9a\"/><circle cx=\"47\" cy=\"30\" r=\"5\" fill=\"#a36b9a\"/><path d=\"M17 22L7 8m30 14L57 8M17 38L5 53m42-15 12 15\" stroke=\"#f4b6ce\" stroke-width=\"3\"/></svg>","paintOrbit":"<svg viewBox=\"0 0 64 64\"><path d=\"M7 44L36 12l7 7-29 32z\" fill=\"#c98b63\" stroke=\"#5a3b3c\" stroke-width=\"3\"/><path d=\"M32 14l7-8 9 8-7 8z\" fill=\"#e9c18b\" stroke=\"#60433c\" stroke-width=\"3\"/><path d=\"M43 37q8-15 17-3-2 13-17 3z\" fill=\"#cf7da9\" stroke=\"#5b3751\" stroke-width=\"3\"/></svg>","bench":"<svg viewBox=\"0 0 64 64\"><path d=\"M12 20h40v9H12zM16 31h32v8H16zM19 39v18m26-18v18\" fill=\"#b98b62\" stroke=\"#553b35\" stroke-width=\"3\"/><path d=\"M8 17h48\" stroke=\"#e4bd88\" stroke-width=\"4\"/></svg>","badu":"<svg viewBox=\"0 0 64 64\"><path d=\"M12 22L10 8l13 9q10-7 19 0l13-9-2 18q7 16-11 23H23Q6 43 12 22z\" fill=\"#f4eee1\" stroke=\"#55515b\" stroke-width=\"3\"/><path d=\"M21 31h7m9 0h7M28 39q5 4 10 0\" fill=\"none\" stroke=\"#c27e8a\" stroke-width=\"3\"/></svg>","letisla":"<svg viewBox=\"0 0 64 64\"><path d=\"M32 5l8 13 14-5-4 16 9 10-16 2-8 17-9-15-17 1 8-14-7-13 15 2z\" fill=\"#d96c83\" stroke=\"#662f4a\" stroke-width=\"3\"/><path d=\"M20 28l8 5m16-5-8 5m-7 12q4-6 8 0\" fill=\"none\" stroke=\"#ffe8c0\" stroke-width=\"3\"/></svg>","pasta":"<svg viewBox=\"0 0 64 64\"><path d=\"M7 34h50q-3 19-25 21Q10 53 7 34z\" fill=\"#e6d7c1\" stroke=\"#735447\" stroke-width=\"3\"/><path d=\"M15 32q-8-14 5-15 9-1 5 12 1-18 12-17 12 2 3 17 7-17 15-8 4 6-4 15\" fill=\"none\" stroke=\"#e4b66e\" stroke-width=\"4\"/></svg>","barbie":"<svg viewBox=\"0 0 64 64\"><path d=\"M32 7l7 15 17 2-13 11 4 18-15-9-15 9 4-18L8 24l17-2z\" fill=\"#e58db6\" stroke=\"#713b63\" stroke-width=\"3\"/><path d=\"M32 20v23m-9-11h18\" stroke=\"#ffeac8\" stroke-width=\"3\"/></svg>","fiat500":"<svg viewBox=\"0 0 64 64\"><path d=\"M8 39l4-13q2-6 9-6h21q7 0 10 7l4 12v9H8z\" fill=\"#d9b66d\" stroke=\"#543b36\" stroke-width=\"3\"/><path d=\"M17 27h29l5 10H13z\" fill=\"#9cc9cf\" stroke=\"#543b36\" stroke-width=\"3\"/><circle cx=\"18\" cy=\"48\" r=\"6\" fill=\"#37343b\" stroke=\"#d9c49e\" stroke-width=\"2\"/><circle cx=\"47\" cy=\"48\" r=\"6\" fill=\"#37343b\" stroke=\"#d9c49e\" stroke-width=\"2\"/></svg>","invisibility":"<svg viewBox=\"0 0 64 64\"><path d=\"M20 9h24l-4 12 13 29-21 9-21-9 13-29z\" fill=\"#9385bb\" stroke=\"#514166\" stroke-width=\"3\"/><path d=\"M22 23h20M19 44l26-10M21 53l21-14\" stroke=\"#e2d9f6\" stroke-width=\"3\"/></svg>","ciciSkates":"<svg viewBox=\"0 0 64 64\"><path d=\"M7 37h22l8 9H12zM34 27h22l5 9H39z\" fill=\"#d98caf\" stroke=\"#5f3c5a\" stroke-width=\"3\"/><circle cx=\"15\" cy=\"51\" r=\"5\" fill=\"#e7c58d\" stroke=\"#57404a\" stroke-width=\"2\"/><circle cx=\"26\" cy=\"51\" r=\"5\" fill=\"#e7c58d\" stroke=\"#57404a\" stroke-width=\"2\"/><circle cx=\"43\" cy=\"43\" r=\"4\" fill=\"#e7c58d\" stroke=\"#57404a\" stroke-width=\"2\"/></svg>","giant-pen":"<svg viewBox=\"0 0 64 64\"><path d=\"M14 47L41 11l11 9-27 36-15 3z\" fill=\"#d9a46f\" stroke=\"#68433d\" stroke-width=\"3\"/><path d=\"M38 15l10 8M14 47l11 9\" stroke=\"#f6e4bd\" stroke-width=\"3\"/></svg>","iphone":"<svg viewBox=\"0 0 64 64\"><rect x=\"17\" y=\"5\" width=\"30\" height=\"54\" fill=\"#6c8190\" stroke=\"#2d3544\" stroke-width=\"3\"/><rect x=\"21\" y=\"11\" width=\"22\" height=\"40\" fill=\"#9bd2d3\" stroke=\"#e3d3bb\" stroke-width=\"2\"/><circle cx=\"32\" cy=\"55\" r=\"2\" fill=\"#e9d7b9\"/></svg>","snow-globe":"<svg viewBox=\"0 0 64 64\"><circle cx=\"32\" cy=\"27\" r=\"21\" fill=\"#9bc9d4\" stroke=\"#53687b\" stroke-width=\"3\"/><path d=\"M14 35q18-14 36 0v9H14z\" fill=\"#f1e5c8\"/><path d=\"M21 49h22v8H21z\" fill=\"#b78c68\" stroke=\"#634a41\" stroke-width=\"3\"/><path d=\"M32 13v13m-7-7h14\" stroke=\"#fff8e8\" stroke-width=\"2\"/></svg>","owala":"<svg viewBox=\"0 0 64 64\"><path d=\"M23 9h18v7l6 7v32H17V23l6-7z\" fill=\"#a4c8c2\" stroke=\"#4e6863\" stroke-width=\"3\"/><path d=\"M23 9h18v7H23z\" fill=\"#f3d9a4\" stroke=\"#4e6863\" stroke-width=\"2\"/><path d=\"M21 33h22v13H21z\" fill=\"#d98ca8\"/></svg>","olivia-pillow":"<svg viewBox=\"0 0 64 64\"><path d=\"M12 17q20-10 40 0v30q-20 10-40 0z\" fill=\"#d8a4bf\" stroke=\"#70405d\" stroke-width=\"3\"/><path d=\"M19 22q13 8 26 0M19 42q13-8 26 0\" fill=\"none\" stroke=\"#f8dfce\" stroke-width=\"3\"/></svg>","xiaomi-watch":"<svg viewBox=\"0 0 64 64\"><path d=\"M24 4h16v56H24z\" fill=\"#b58c6e\" stroke=\"#62463d\" stroke-width=\"3\"/><rect x=\"12\" y=\"17\" width=\"40\" height=\"30\" fill=\"#555b71\" stroke=\"#292c3c\" stroke-width=\"3\"/><rect x=\"17\" y=\"22\" width=\"30\" height=\"20\" fill=\"#a8d0d1\"/><path d=\"M32 25v7l6 3\" fill=\"none\" stroke=\"#42576b\" stroke-width=\"2\"/></svg>","one-dollar":"<svg viewBox=\"0 0 64 64\"><circle cx=\"32\" cy=\"32\" r=\"24\" fill=\"#c4a05e\" stroke=\"#604737\" stroke-width=\"3\"/><circle cx=\"32\" cy=\"32\" r=\"18\" fill=\"#ead49a\" stroke=\"#f8e6bd\" stroke-width=\"2\"/><path d=\"M40 22q-14-8-17 2-2 7 10 9 12 3 5 12-7 7-18 0m12-30v30\" fill=\"none\" stroke=\"#6a583b\" stroke-width=\"3\"/></svg>","tennis-shoes":"<svg viewBox=\"0 0 64 64\"><path d=\"M8 39q12 0 18-19l9 4q3 12 19 15l3 10H8z\" fill=\"#e5d9c1\" stroke=\"#5d4b45\" stroke-width=\"3\"/><path d=\"M25 29l17 11m-10-13 16 14\" stroke=\"#d17b83\" stroke-width=\"3\"/></svg>","havaianas-farm":"<svg viewBox=\"0 0 64 64\"><path d=\"M32 8q22 19 20 39-2 10-20 10T12 47Q10 27 32 8z\" fill=\"#d9a9a9\" stroke=\"#5c4351\" stroke-width=\"3\"/><path d=\"M32 13L21 30m11-17 11 17\" stroke=\"#f5e7ca\" stroke-width=\"4\"/></svg>","wakeboard":"<svg viewBox=\"0 0 64 64\"><path d=\"M32 5q18 13 18 31T32 59Q14 47 14 36T32 5z\" fill=\"#d18c6e\" stroke=\"#66463d\" stroke-width=\"3\"/><path d=\"M32 11v41m-10-29 20 16m-20 0 20-16\" stroke=\"#f1d7a5\" stroke-width=\"3\"/></svg>","dirty-foot":"<svg viewBox=\"0 0 64 64\"><path d=\"M23 8q-5 0-5 8v13q0 7 6 7 7 0 7-7V15q0-7-8-7zm16 7q-5 0-5 7v9q0 6 6 6 6 0 6-7v-9q0-6-7-6z\" fill=\"#8d735d\" stroke=\"#423934\" stroke-width=\"2\"/><path d=\"M17 37q-12 7-7 17 6 9 23 4 8 6 17-1 7-7 1-15-7-7-16-2-10-8-18-3z\" fill=\"#9c8065\" stroke=\"#423934\" stroke-width=\"3\"/></svg>","high-heels":"<svg viewBox=\"0 0 64 64\"><path d=\"M11 35q14-2 20-21l8 3q-1 20 14 23l3 8H12z\" fill=\"#b95879\" stroke=\"#552e4b\" stroke-width=\"3\"/><path d=\"M45 45l4 13h5l-2-13\" fill=\"#e5c18d\" stroke=\"#552e4b\" stroke-width=\"2\"/></svg>","orthopedic-sandal":"<svg viewBox=\"0 0 64 64\"><path d=\"M31 6q20 20 19 41-1 11-18 11T14 47Q12 26 31 6z\" fill=\"#b8a68a\" stroke=\"#554b46\" stroke-width=\"3\"/><path d=\"M20 25q12 7 24 0M18 37q14 8 28 0\" fill=\"none\" stroke=\"#e9dcc4\" stroke-width=\"5\"/></svg>","army-camo":"<svg viewBox=\"0 0 64 64\"><path d=\"M20 9l12 6 12-6 13 11-8 12-5-4v26H20V28l-5 4-8-12z\" fill=\"#71815d\" stroke=\"#354936\" stroke-width=\"3\"/><path d=\"M18 19l9 5-6 8 11 7-8 8m19-28-8 7 7 8-8 9\" fill=\"none\" stroke=\"#3e5742\" stroke-width=\"5\"/></svg>","inter-shirt":"<svg viewBox=\"0 0 64 64\"><path d=\"M20 9l12 6 12-6 13 11-8 12-5-4v26H20V28l-5 4-8-12z\" fill=\"#326b9b\" stroke=\"#243d62\" stroke-width=\"3\"/><path d=\"M23 17v36m8-36v36m8-36v36\" stroke=\"#e8e6d4\" stroke-width=\"4\"/></svg>","batman-cape":"<svg viewBox=\"0 0 64 64\"><path d=\"M10 10l13 6 9-3 9 3 13-6-5 43-17-9-17 9z\" fill=\"#414052\" stroke=\"#252638\" stroke-width=\"3\"/><path d=\"M21 26l11-7 11 7-4 13H25z\" fill=\"#d0b77e\" stroke=\"#6c563d\" stroke-width=\"2\"/></svg>","diego-coat":"<svg viewBox=\"0 0 64 64\"><path d=\"M20 8h24l9 12-7 9-5-4v28H23V25l-5 4-7-9z\" fill=\"#8a6d5b\" stroke=\"#4b3936\" stroke-width=\"3\"/><path d=\"M32 12v40m-7-32 7 8 7-8\" fill=\"none\" stroke=\"#e6c69b\" stroke-width=\"3\"/></svg>","pajamas":"<svg viewBox=\"0 0 64 64\"><path d=\"M20 11l12 5 12-5 10 9-7 10-5-4v29H22V26l-5 4-7-10z\" fill=\"#6f6b94\" stroke=\"#3b365d\" stroke-width=\"3\"/><path d=\"M43 15a11 11 0 1 0 9 16 13 13 0 0 1-9-16z\" fill=\"#f0cf8a\"/></svg>","flamengo-shirt":"<svg viewBox=\"0 0 64 64\"><path d=\"M20 9l12 6 12-6 13 11-8 12-5-4v26H20V28l-5 4-8-12z\" fill=\"#b84954\" stroke=\"#4c293c\" stroke-width=\"3\"/><path d=\"M22 17v36m9-36v36m9-36v36\" stroke=\"#242334\" stroke-width=\"5\"/><circle cx=\"32\" cy=\"28\" r=\"6\" fill=\"#f0d5a3\"/></svg>","autism-lanyard":"<svg viewBox=\"0 0 64 64\"><path d=\"M17 7q-3 20 15 25 18-5 15-25\" fill=\"none\" stroke=\"#8db1b0\" stroke-width=\"5\"/><path d=\"M32 30v12\" stroke=\"#d7bd8c\" stroke-width=\"4\"/><path d=\"M18 49l7-10 7 10-7 10zM32 49l7-10 7 10-7 10z\" fill=\"#8bbd87\" stroke=\"#476b53\" stroke-width=\"2\"/></svg>","fringe-cut":"<svg viewBox=\"0 0 64 64\"><path d=\"M14 54V28q0-20 18-20t18 20v26H14z\" fill=\"#76503d\" stroke=\"#3e2d2a\" stroke-width=\"3\"/><path d=\"M14 29q10 1 13-13 4 13 9 12 6-1 9-12 5 12 6 13\" fill=\"#9b6748\" stroke=\"#4a342d\" stroke-width=\"3\"/></svg>","makeup":"<svg viewBox=\"0 0 64 64\"><path d=\"M18 11h28v8H18z\" fill=\"#c58ca4\" stroke=\"#603f5a\" stroke-width=\"3\"/><path d=\"M22 19h20v34H22z\" fill=\"#d48ba5\" stroke=\"#603f5a\" stroke-width=\"3\"/><path d=\"M24 9l8-6 8 6v10H24z\" fill=\"#ebc5cb\" stroke=\"#603f5a\" stroke-width=\"3\"/></svg>","earring":"<svg viewBox=\"0 0 64 64\"><path d=\"M32 6l19 20-19 31L13 26z\" fill=\"#c5d7de\" stroke=\"#5a687b\" stroke-width=\"3\"/><path d=\"M32 6v51M13 26h38M13 26l19 8 19-8\" fill=\"none\" stroke=\"#fff2cf\" stroke-width=\"2\"/></svg>","bune-cap":"<svg viewBox=\"0 0 64 64\"><path d=\"M10 36q1-22 22-23 21 1 22 23z\" fill=\"#c58f78\" stroke=\"#62453e\" stroke-width=\"3\"/><path d=\"M10 36q-3 9 9 10h35q7-2 0-10z\" fill=\"#e2bd8e\" stroke=\"#62453e\" stroke-width=\"3\"/></svg>","glasses":"<svg viewBox=\"0 0 64 64\"><rect x=\"5\" y=\"20\" width=\"22\" height=\"19\" fill=\"#a6c8cf\" fill-opacity=\".45\" stroke=\"#d9bd8c\" stroke-width=\"4\"/><rect x=\"37\" y=\"20\" width=\"22\" height=\"19\" fill=\"#a6c8cf\" fill-opacity=\".45\" stroke=\"#d9bd8c\" stroke-width=\"4\"/><path d=\"M27 27h10\" stroke=\"#d9bd8c\" stroke-width=\"4\"/></svg>","night-vision-glasses":"<svg viewBox=\"0 0 64 64\"><path d=\"M5 21h23v25H5zM36 21h23v25H36z\" fill=\"#4f786e\" stroke=\"#263d3e\" stroke-width=\"4\"/><circle cx=\"17\" cy=\"33\" r=\"8\" fill=\"#a7d9bb\" stroke=\"#d9e5bd\" stroke-width=\"3\"/><circle cx=\"47\" cy=\"33\" r=\"8\" fill=\"#a7d9bb\" stroke=\"#d9e5bd\" stroke-width=\"3\"/></svg>","snake":"<svg viewBox=\"0 0 64 64\"><path d=\"M9 48q-5-22 16-24 24-2 23-17 13 0 8 17-5 18-27 14-14-2-10 11z\" fill=\"#83a76b\" stroke=\"#385b43\" stroke-width=\"4\"/><circle cx=\"52\" cy=\"14\" r=\"2\" fill=\"#302d34\"/></svg>","soap":"<svg viewBox=\"0 0 64 64\"><path d=\"M12 19h40v31H12z\" fill=\"#b4d8d6\" stroke=\"#4f7d82\" stroke-width=\"3\"/><path d=\"M17 25h30v19H17z\" fill=\"#e1f2e5\"/><path d=\"M21 35q12-13 23 0\" fill=\"none\" stroke=\"#8cc5ca\" stroke-width=\"3\"/><circle cx=\"9\" cy=\"11\" r=\"4\" fill=\"none\" stroke=\"#a9d8da\" stroke-width=\"2\"/></svg>","migraine":"<svg viewBox=\"0 0 64 64\"><path d=\"M14 38q-4-27 18-29 23 3 18 28l-6 15H20z\" fill=\"#9081b6\" stroke=\"#453a66\" stroke-width=\"3\"/><path d=\"M32 7v-5M9 15l-6-5m52 5 6-5M6 36l-5 3m57-3 5 3\" stroke=\"#d9c9f0\" stroke-width=\"3\"/><path d=\"M21 29l6 4m16-4-6 4m-5 8v6\" stroke=\"#fff0d6\" stroke-width=\"3\"/></svg>","milk":"<svg viewBox=\"0 0 64 64\"><path d=\"M19 8h26l7 12v36H12V20z\" fill=\"#eee8d8\" stroke=\"#736a62\" stroke-width=\"3\"/><path d=\"M19 8l7-6h13l6 6-6 11H25z\" fill=\"#d2a77b\" stroke=\"#736a62\" stroke-width=\"3\"/><path d=\"M16 31h32v15H16z\" fill=\"#bf7776\" stroke=\"#73524c\" stroke-width=\"2\"/></svg>","fart":"<svg viewBox=\"0 0 64 64\"><path d=\"M13 47q-12-10-2-20 4-11 16-8 2-17 17-11 15 5 8 19 15 10 2 21-4 12-24 7-37-8z\" fill=\"#b6c77c\" stroke=\"#5e784f\" stroke-width=\"3\"/><path d=\"M18 34q11-9 18 0m7-9 4 5\" stroke=\"#eff0c0\" stroke-width=\"3\" fill=\"none\"/></svg>","mosquito":"<svg viewBox=\"0 0 64 64\"><ellipse cx=\"32\" cy=\"34\" rx=\"7\" ry=\"14\" fill=\"#665e69\" stroke=\"#302f3a\" stroke-width=\"3\"/><path d=\"M29 26Q8 4 12 22q5 11 18 11M35 26Q56 4 52 22q-5 11-18 11M29 42L13 55m21-13 17 13M29 32L7 29m27 3 23-3\" fill=\"none\" stroke=\"#8eb9c2\" stroke-width=\"3\"/></svg>","mathematician":"<svg viewBox=\"0 0 64 64\"><path d=\"M8 18l24-12 24 12-24 12z\" fill=\"#8b739c\" stroke=\"#453853\" stroke-width=\"3\"/><path d=\"M18 28v18q14 11 28 0V28\" fill=\"#665577\" stroke=\"#453853\" stroke-width=\"3\"/><path d=\"M23 38h18m-14 8h10\" stroke=\"#f2dfb4\" stroke-width=\"3\"/></svg>","uber":"<svg viewBox=\"0 0 64 64\"><path d=\"M8 35l5-17h38l5 17v16H8z\" fill=\"#d5b16d\" stroke=\"#51423d\" stroke-width=\"3\"/><path d=\"M16 23h32l4 11H12z\" fill=\"#9ac6d0\" stroke=\"#51423d\" stroke-width=\"3\"/><circle cx=\"18\" cy=\"49\" r=\"6\" fill=\"#3c3740\" stroke=\"#e7d1a4\" stroke-width=\"2\"/><circle cx=\"46\" cy=\"49\" r=\"6\" fill=\"#3c3740\" stroke=\"#e7d1a4\" stroke-width=\"2\"/></svg>","astigmatismo":"<svg viewBox=\"0 0 64 64\"><path d=\"M4 31q12-19 27 0Q17 50 4 31zm29 0q12-19 27 0Q45 50 33 31z\" fill=\"#d6c8e4\" stroke=\"#645677\" stroke-width=\"3\"/><circle cx=\"18\" cy=\"31\" r=\"6\" fill=\"#746aa3\"/><circle cx=\"47\" cy=\"31\" r=\"6\" fill=\"#746aa3\"/></svg>","professor":"<svg viewBox=\"0 0 64 64\"><path d=\"M9 21l23-14 23 14-23 13z\" fill=\"#a28caa\" stroke=\"#55465d\" stroke-width=\"3\"/><path d=\"M17 30v12q15 10 30 0V30\" fill=\"#e6dfcf\" stroke=\"#75626b\" stroke-width=\"3\"/><path d=\"M32 35v12m-7-6h14\" stroke=\"#9a6a7c\" stroke-width=\"3\"/></svg>","hp":"<svg viewBox=\"0 0 64 64\"><path d=\"M21 8h22v8l7 8v31H14V24l7-8z\" fill=\"#84c4b3\" stroke=\"#426d67\" stroke-width=\"3\"/><path d=\"M21 8h22v8H21z\" fill=\"#e5d6a5\" stroke=\"#426d67\" stroke-width=\"2\"/><path d=\"M32 24v25M20 37h24\" stroke=\"#fff4d6\" stroke-width=\"6\"/></svg>","speed":"<svg viewBox=\"0 0 64 64\"><path d=\"M8 42q15-2 23-24l8 4q3 15 17 18l2 10H8z\" fill=\"#d8899b\" stroke=\"#653f54\" stroke-width=\"3\"/><path d=\"M30 28l16 15m-6-18 14 14\" stroke=\"#ffe9c4\" stroke-width=\"3\"/></svg>","damage":"<svg viewBox=\"0 0 64 64\"><path d=\"M31 4l8 17 18-7-8 18 11 11-19 2-10 15-7-17-19 2 12-15-8-17 17 7z\" fill=\"#df8e87\" stroke=\"#703d47\" stroke-width=\"3\"/><path d=\"M32 20v25M20 32h24\" stroke=\"#ffe7ba\" stroke-width=\"3\"/></svg>","magnet":"<svg viewBox=\"0 0 64 64\"><path d=\"M10 12h16v20q0 10 6 10t6-10V12h16v22q0 25-22 25T10 34z\" fill=\"#d28e74\" stroke=\"#64443f\" stroke-width=\"3\"/><path d=\"M10 12h16v13H10zm28 0h16v13H38z\" fill=\"#91c5cb\" stroke=\"#64443f\" stroke-width=\"3\"/></svg>","all-wearables":"<svg viewBox=\"0 0 64 64\"><path d=\"M18 8h28l7 13-7 8v27H18V29l-7-8z\" fill=\"#b98bad\" stroke=\"#523b56\" stroke-width=\"3\"/><path d=\"M19 19l13 9 13-9m-13 9v28\" fill=\"none\" stroke=\"#f1d4aa\" stroke-width=\"3\"/></svg>","stat-attack":"<svg viewBox=\"0 0 64 64\"><path d=\"M32 5l7 18 19 8-19 8-7 20-7-20-19-8 19-8z\" fill=\"#d68b8e\" stroke=\"#704153\" stroke-width=\"3\"/></svg>","stat-special":"<svg viewBox=\"0 0 64 64\"><path d=\"M32 5l8 14 16 2-12 12 3 17-15-8-15 8 3-17L8 21l16-2z\" fill=\"#d5b27d\" stroke=\"#6f503d\" stroke-width=\"3\"/></svg>","stat-monster":"<svg viewBox=\"0 0 64 64\"><path d=\"M12 21l9-12 11 8 11-8 9 12v29H12z\" fill=\"#9a8aa6\" stroke=\"#4b3f58\" stroke-width=\"3\"/><path d=\"M21 31h7m8 0h7m-18 11q7 7 14 0\" fill=\"none\" stroke=\"#f1dec5\" stroke-width=\"3\"/></svg>","stat-wearable":"<svg viewBox=\"0 0 64 64\"><path d=\"M32 6l7 12 14 3-10 10 2 15-13-7-13 7 2-15L11 21l14-3z\" fill=\"#d3a475\" stroke=\"#68483d\" stroke-width=\"3\"/></svg>","stat-skill":"<svg viewBox=\"0 0 64 64\"><path d=\"M32 5l8 18 18 9-18 8-8 19-8-19-18-8 18-9z\" fill=\"#9bc5b1\" stroke=\"#4b665d\" stroke-width=\"3\"/><circle cx=\"32\" cy=\"32\" r=\"8\" fill=\"#f5e1b6\"/></svg>"};const svg=art[id]||'<svg viewBox="0 0 64 64"><path d="M32 5l8 18 19 9-19 8-8 19-8-19-19-8 19-9z" fill="#d8b17b" stroke="#60464b" stroke-width="3"/></svg>';const cls="pixel-item-art pixel-item-art-"+String(id).replace(/[^a-z0-9_-]/gi,"-");return large?'<div class="catalog-art '+cls+'">'+svg+'</div>':'<span class="'+cls+'">'+svg+'</span>';}
  function choiceArtwork(option){
    if(option.type==="skill")return skillArtwork(option.id);
    const choiceSprite=CHOICE_ARTWORK_SPRITES[option.id];
    if(choiceSprite){
      return '<div class="skill-art skill-art-stat skill-art-'+option.id+' skill-art-sprite"><img class="skill-card-sprite-image" src="'+choiceSprite+'" alt="'+escapeHtml(option.name)+'" draggable="false" decoding="async"><i>✦</i></div>';
    }
    const art={
      damage:'<svg viewBox="0 0 240 150"><path d="M48 54h28v42H48zm116 0h28v42h-28z" fill="#d6a57d" stroke="#704b46" stroke-width="6"/><path d="M76 69h88v12H76z" fill="#f1d49a" stroke="#704b46" stroke-width="5"/><path d="M120 30v22m0 46v22M86 43l15 15m38 38 15 15m0-68-15 15m-38 38-15 15" stroke="#f5ca83" stroke-width="5"/></svg>',
      attackSpeed:'<svg viewBox="0 0 240 150"><path d="M65 37h110v76H65z" fill="#8e523b" stroke="#4f302c" stroke-width="6"/><path d="M82 37v76m25-76v76m26-76v76m25-76v76" stroke="#d9a16b" stroke-width="4"/><path d="M76 48h88M76 101h88" stroke="#f4d0a0" stroke-width="4"/><path d="M48 23l6 13 14 5-14 6-6 14-6-14-14-6 14-5z" fill="#ffe1a0"/></svg>',
      area:'<svg viewBox="0 0 240 150"><g fill="#94c8d7" fill-opacity=".55" stroke="#4d7186" stroke-width="7"><rect x="27" y="45" width="78" height="59" rx="20"/><rect x="135" y="45" width="78" height="59" rx="20"/></g><path d="M105 65q15-13 30 0" fill="none" stroke="#e8c58d" stroke-width="8"/><path d="M27 58L12 49m201 9 15-9" stroke="#e8c58d" stroke-width="7" stroke-linecap="square"/><path d="M39 62h44m-44 15h31m83-15h44m-44 15h31" stroke="#eaf8f4" stroke-width="4" opacity=".85"/></svg>',
      move:'<svg viewBox="0 0 240 150"><path d="M45 88q24-8 45-36h83q18 0 22 22l-10 27H70q-23 0-25-13z" fill="#d97b87" stroke="#744456" stroke-width="6"/><path d="M91 54l28 23m-4-23 28 23m-4-23 24 20" stroke="#ffe7ba" stroke-width="6"/><path d="M49 118h35m16 0h35m16 0h35" stroke="#eec485" stroke-width="5"/></svg>',
      hp:'<svg viewBox="0 0 240 150"><path d="M88 26h64v13l13 13v75H75V52l13-13z" fill="#91c8a2" stroke="#416e65" stroke-width="6"/><path d="M88 26h64v13H88z" fill="#e6d6a5" stroke="#416e65" stroke-width="5"/><path d="M86 63h68v44H86z" fill="#e4f0d2" stroke="#6c956f" stroke-width="3"/><text x="120" y="91" text-anchor="middle" font-family="Georgia,serif" font-size="22" font-weight="bold" fill="#4c825f">ZERO</text><path d="M102 118h36" stroke="#e9f5df" stroke-width="4"/><path d="M93 10h54" stroke="#e7d6ae" stroke-width="6"/></svg>',
      resistance:'<svg viewBox="0 0 240 150"><path d="M61 48h118v72H61z" fill="#aa8eb7" stroke="#594266" stroke-width="6"/><path d="M61 65h118M61 91h118" stroke="#e7c6dd" stroke-width="5"/><path d="M84 48v72m72-72v72" stroke="#75567f" stroke-width="5"/><path d="M92 36l28-18 28 18" fill="none" stroke="#f2d39a" stroke-width="6"/></svg>',
      magnet:'<svg viewBox="0 0 240 150"><path d="M65 49l55-25 55 25v65l-55 25-55-25z" fill="#c99c68" stroke="#704a3a" stroke-width="6"/><path d="M65 49l55 27 55-27M120 76v63" fill="none" stroke="#f3d9a8" stroke-width="5"/><path d="M100 62h40v27h-40z" fill="#874c63" stroke="#f2d39a" stroke-width="4"/><path d="M105 73h30m-15-11v24" stroke="#ffe6b2" stroke-width="4"/></svg>',
      chilique:'<svg viewBox="0 0 240 150"><path d="M120 16l16 31 36-19-5 39 40 4-28 27 27 28-41 1-8 39-36-22-29 29-8-39-41 5 24-34-30-25 40-8-2-40 35 18z" fill="#e98596" stroke="#713950" stroke-width="6"/><path d="M89 59l17 17m45-17-17 17m-14 28q15 13 30 0" stroke="#fff0cf" stroke-width="7"/></svg>',
      fortune:'<svg viewBox="0 0 240 150"><circle cx="120" cy="75" r="55" fill="#d6b46f" stroke="#775339" stroke-width="7"/><circle cx="120" cy="75" r="43" fill="#f4e4b8" stroke="#fff0c9" stroke-width="3"/><path d="M120 32a43 43 0 0 0 0 86z" fill="#91b87a"/><path d="M120 32a43 43 0 0 1 0 86z" fill="#bd8790"/><path d="M120 38a17 17 0 1 0 0 34 17 17 0 1 1 0-34zm0 40a17 17 0 1 0 0 34 17 17 0 1 1 0-34z" fill="#fff0c8"/><path d="M120 20v-8m0 126v-8M65 75h-9m128 0h-9" stroke="#e9d39b" stroke-width="4"/></svg>',
      medkit:'<svg viewBox="0 0 240 150"><path d="M51 47h138v76H51z" fill="#e7d9cf" stroke="#815d62" stroke-width="6"/><path d="M89 47V31h62v16" fill="none" stroke="#815d62" stroke-width="6"/><path d="M120 62v47m-23-24h46" stroke="#cf6679" stroke-width="13"/><path d="M64 112h112" stroke="#fff5df" stroke-width="4"/></svg>'
    };
    const visual=art[option.id]||'<svg viewBox="0 0 240 150"><path d="M120 18l24 42 48 15-48 15-24 42-24-42-48-15 48-15z" fill="#f0d08d" stroke="#8c5b55" stroke-width="6"/></svg>';
    return '<div class="skill-art skill-art-stat skill-art-'+option.id+'">'+visual+'<i>✦</i></div>';
  }

  function showOptionsModal(){
    modalRoot.innerHTML='<div class="home-dialog-backdrop"><section class="home-dialog" role="dialog" aria-modal="true" aria-labelledby="optionsDialogTitle"><div class="home-dialog-kicker">PERSONALIZAÇÃO</div><h2 id="optionsDialogTitle">Opções</h2><p>Controle a música de fundo e os efeitos de forma independente.</p><div class="home-option-row"><span>Efeitos sonoros</span><strong>'+(effectsEnabled?'Ligados':'Desligados')+'</strong></div><div class="home-option-row"><span>Música de fundo</span><strong>'+(musicEnabled?'Ligada':'Desligada')+'</strong></div><div class="home-dialog-actions"><button class="home-dialog-secondary" data-action="close-home-dialog">FECHAR</button><button class="home-dialog-primary" data-action="options-toggle-audio">'+(effectsEnabled?'DESLIGAR':'LIGAR')+' EFEITOS</button><button class="home-dialog-primary" data-action="options-toggle-music">'+(musicEnabled?'DESLIGAR':'LIGAR')+' MÚSICA</button></div></section></div>';
  }

  function showExitModal(){
    modalRoot.innerHTML='<div class="home-dialog-backdrop"><section class="home-dialog" role="dialog" aria-modal="true" aria-labelledby="exitDialogTitle"><div class="home-dialog-kicker">FIM DE JOGO</div><h2 id="exitDialogTitle">Até a próxima!</h2><p>Para sair da Aventura de Letilça, feche esta aba do navegador.</p><div class="home-dialog-actions"><button class="home-dialog-primary" data-action="close-home-dialog">VOLTAR AO JOGO</button></div></section></div>';
  }

  function loadHomeArtwork(){
    const menu=mainView.querySelector(".illustrated-menu");
    if(!menu||menu.dataset.artworkLoading==="1"||menu.dataset.artworkLoaded==="1") return;
    menu.dataset.artworkLoading="1";
    const files=["home-menu-00.b64","home-menu-01.b64","home-menu-02.b64","home-menu-03.b64","home-menu-04.b64","home-menu-05.b64"];
    Promise.all(files.map(function(file){
      return fetch("./"+file,{cache:"force-cache"}).then(function(response){
        if(!response.ok) throw new Error("Falha ao carregar "+file+": "+response.status);
        return response.text();
      });
    })).then(function(parts){
      const current=mainView.querySelector(".illustrated-menu");
      if(!current) return;
      current.style.backgroundImage='url("data:image/webp;base64,'+parts.join("").trim()+'")';
      current.dataset.artworkLoaded="1";
      delete current.dataset.artworkLoading;
    }).catch(function(error){
      delete menu.dataset.artworkLoading;
      console.error("Não foi possível carregar a arte da tela inicial.",error);
    });
  }


  function drawHomeMenuArtwork(image,pointer){
    const width=image.naturalWidth,height=image.naturalHeight;
    const heart={
      x:Math.round(width*.047),y:Math.round(height*.405),
      w:Math.round(width*.034),h:Math.round(height*.061)
    };
    const sampleCanvas=document.createElement("canvas");
    sampleCanvas.width=width;sampleCanvas.height=height;
    const sampleContext=sampleCanvas.getContext("2d",{willReadFrequently:true});
    if(!sampleContext)throw new Error("Canvas 2D indisponível para o cursor.");
    sampleContext.imageSmoothingEnabled=false;
    sampleContext.drawImage(image,0,0,width,height);
    const sourcePixels=sampleContext.getImageData(0,0,width,height).data;
    pointer.width=heart.w;
    pointer.height=heart.h;
    const pctx=pointer.getContext("2d",{willReadFrequently:true});
    if(!pctx)throw new Error("Canvas 2D indisponível para o cursor.");
    pctx.imageSmoothingEnabled=false;
    pctx.clearRect(0,0,heart.w,heart.h);
    pctx.drawImage(image,heart.x,heart.y,heart.w,heart.h,0,0,heart.w,heart.h);
    const heartPixels=pctx.getImageData(0,0,heart.w,heart.h);
    const hp=heartPixels.data;
    for(let y=0;y<heart.h;y++){
      let br=0,bg=0,bb=0,n=0;
      const sourceY=heart.y+y;
      for(let x=Math.round(width*.078);x<=Math.round(width*.081);x++){
        const i=(sourceY*width+x)*4;
        br+=sourcePixels[i];bg+=sourcePixels[i+1];bb+=sourcePixels[i+2];n++;
      }
      br/=n;bg/=n;bb/=n;
      for(let x=0;x<heart.w;x++){
        const i=(y*heart.w+x)*4;
        const dr=hp[i]-br,dg=hp[i+1]-bg,db=hp[i+2]-bb;
        hp[i+3]=Math.sqrt(dr*dr+dg*dg+db*db)>37?255:0;
      }
    }
    pctx.putImageData(heartPixels,0,0);
    pointer.classList.add("is-ready");
  }

  function renderHome(){
    modalRoot.innerHTML="";
    mainView.innerHTML=`
      <section class="game-menu illustrated-menu" aria-label="Menu principal da Aventura de Letilça">
        <div class="home-scene-glow" aria-hidden="true"></div>
        <img class="home-menu-controls-art" src="./home-menu-controls.svg?v=20261223-loja-label-cache-refresh-v1" alt="" aria-hidden="true">
        <nav class="home-menu-buttons" aria-label="Menu principal">
          <button class="home-menu-button" type="button" data-action="go-prep" aria-label="Começar"></button>
          <button class="home-menu-button" type="button" data-action="go-shop" aria-label="Loja"></button>
          <button class="home-menu-button" type="button" data-action="go-collection" aria-label="Coleção"></button>
          <button class="home-menu-button" type="button" data-action="go-vouchers" aria-label="Prêmios"></button>
          <button class="home-menu-button" type="button" data-action="go-stats" aria-label="Estatísticas"></button>
          <button class="home-menu-button" type="button" data-action="exit-app" aria-label="Sair"></button>
        </nav>
      </section>`;
    const scene=mainView.querySelector(".illustrated-menu");
    if(!scene)return;
    const pointer=document.createElement("canvas");
    pointer.className="home-menu-pointer";
    pointer.setAttribute("aria-hidden","true");
    scene.appendChild(pointer);
    const menuButtons=Array.from(scene.querySelectorAll(".home-menu-button"));
    const menuCenters=[.43424,.52772,.62120,.71467,.80815,.90163];
    function moveMenuPointer(index){
      const safeIndex=Math.max(0,Math.min(menuCenters.length-1,index));
      pointer.style.top=((menuCenters[safeIndex]-.0305)*100).toFixed(2)+"%";
      menuButtons.forEach(function(button,i){
        if(i===safeIndex)button.setAttribute("data-pointer-active","true");
        else button.removeAttribute("data-pointer-active");
      });
    }
    menuButtons.forEach(function(button,index){
      button.addEventListener("pointerenter",function(){moveMenuPointer(index);});
      button.addEventListener("focus",function(){moveMenuPointer(index);});
      button.addEventListener("click",function(){moveMenuPointer(index);});
    });
    // Route this entry directly to rewards, independently of generic dispatch.
    const prizesButton=menuButtons[3];
    if(prizesButton){
      prizesButton.addEventListener("click",function(event){
        event.preventDefault();
        event.stopPropagation();
        setScreen("vouchers");
      });
    }
    scene.addEventListener("pointerleave",function(){moveMenuPointer(0);});
    moveMenuPointer(0);
    const image=new Image();
    image.onload=function(){
      if(!scene.isConnected)return;
      try{drawHomeMenuArtwork(image,pointer);}
      catch(error){console.error("Não foi possível preparar o cursor do menu.",error);}
    };
    image.onerror=function(){console.error("Não foi possível carregar a arte original da tela inicial.");};
    image.src="./home-screen.webp.jpeg";
  }

  function renderPrep(){preloadAttackIconSheet();preloadSpecialIconSheet();const oldDock=document.querySelector(".prep-start-dock");if(oldDock)oldDock.remove();const attacks=sortCatalogIdsByPrice(save.unlockedAttacks,attackDefs).map(function(id){const item=attackDefs[id];if(!item)return "";return '<article class="loadout-choice '+(save.selectedAttack===id?'is-selected':'')+'"><div class="loadout-art attack-art-'+id+'">'+renderItemIcon(id)+'<i></i></div><div class="loadout-copy"><small class="loadout-meta-empty" aria-hidden="true">&nbsp;</small><strong>'+item.name+'</strong><p>'+item.desc+'</p></div><button class="loadout-equip" data-action="select-attack" data-id="'+id+'">'+(save.selectedAttack===id?"EQUIPADO":"EQUIPAR")+'</button></article>';}).join("");const specials=sortCatalogIdsByPrice(save.unlockedSpecials,specialDefs).map(function(id){const item=specialDefs[id];if(!item)return "";return '<article class="loadout-choice '+(save.selectedSpecial===id?'is-selected':'')+'"><div class="loadout-art special-art-'+id+'">'+renderItemIcon(id)+'<i></i></div><div class="loadout-copy"><small>'+item.cooldown+'S DE RECARGA</small><strong>'+item.name+'</strong><p>'+item.desc+'</p></div><button class="loadout-equip" data-action="select-special" data-id="'+id+'">'+(save.selectedSpecial===id?"EQUIPADO":"EQUIPAR")+'</button></article>';}).join("");const a=attackDefs[save.selectedAttack]||attackDefs.taylor,s=specialDefs[save.selectedSpecial]||specialDefs.bench;mainView.innerHTML='<section class="prep-room"><header class="prep-room-heading"><div><div class="menu-eyebrow">PREPARAÇÃO DE MISSÃO · PRAIA DO SOSSEGO</div><h2>Monte seu <em>equipamento.</em></h2><p></p></div><div class="prep-heading-actions"><button type="button" class="wardrobe-entry-button" data-action="open-wearable-screen">♥ EQUIPAR PERSONAGEM</button></div></header><div class="prep-room-content"><section class="prep-loadout-column"><div class="prep-column-heading"><div><h3>Escolha o ataque</h3></div><span class="prep-count">'+save.unlockedAttacks.length+' DISPONÍVEL(IS)</span></div><div class="loadout-options">'+(attacks||'<div class="empty-state">Desbloqueie ataques na loja.</div>')+'</div></section><section class="prep-loadout-column"><div class="prep-column-heading"><div><h3>Poder especial</h3></div><span class="prep-count">'+save.unlockedSpecials.length+' DISPONÍVEL(IS)</span></div><div class="loadout-options">'+(specials||'<div class="empty-state">Desbloqueie poderes na loja.</div>')+'</div></section></div><div class="prep-deployment prep-start-dock"><div class="deployment-summary"><span class="deployment-label">EQUIPAMENTO CONFIRMADO</span><strong>'+a.name+'</strong><span class="deployment-separator">+</span><strong>'+s.name+'</strong><small>Uma habilidade ativa por partida · Recarga especial: '+s.cooldown+' segundos.</small></div><div class="deployment-actions"><button type="button" class="prep-test-mode-toggle '+(save.testMode?'is-on':'')+'" data-action="toggle-test-mode" aria-pressed="'+(save.testMode?'true':'false')+'"><strong>MODO TESTE · '+(save.testMode?'ATIVADO':'DESATIVADO')+'</strong><small>'+(save.testMode?'Infinito: moedas, itens e mapas liberados.':'Ative para testar sem limites; desligue para voltar à progressão normal.')+'</small></button><button class="btn btn-primary prep-launch" data-action="start-game">ENTRAR NA ARENA <b>→</b></button></div></div></section>';renderMapPrep();const startDock=mainView.querySelector(".prep-start-dock");if(startDock)document.body.appendChild(startDock);}


  function renderMapPrep(){
    const mapArtwork={
      beach:"map-cover-beach",
      snow:"map-cover-snow",
      farm:"map-cover-farm",
      restaurant:"map-cover-restaurant",
      zoo:"map-cover-zoo",
      gym:"map-cover-gym"
    };
    const cards=mapDefs.map(function(map,index){
      const unlocked=save.allMapsMode||save.unlockedMaps.includes(map.id),selected=save.selectedMapId===map.id;
      const requirement=index===0?"DISPONÍVEL":("SOBREVIVA 10 MIN EM "+mapDefs[index-1].short.toUpperCase());
      const progress=index===0?600:Math.min(600,Number(save.mapBestTimes&&save.mapBestTimes[mapDefs[index-1].id])||0);
      const progressPct=Math.min(100,progress/600*100);
      const coverClass=mapArtwork[map.id];
      const art=coverClass
        ?'<span class="map-card-image map-card-cover '+coverClass+'" role="img" aria-label="Capa do mapa '+escapeHtml(map.name)+'"></span>'
        :'<span class="map-card-image map-card-placeholder" aria-hidden="true"></span>';
      const body=art+'<span class="map-card-copy"><small>'+map.tag+'</small><strong>'+map.name+'</strong><span>'+escapeHtml(map.description)+'</span><em>'+Math.round(map.difficulty*100-100)+'% DE FORÇA DOS MONSTROS</em><em>+'+(index*20)+'% MOEDAS · +'+(index*10)+'% XP</em></span>';
      if(!unlocked)return '<article class="map-choice is-locked">'+body+'<span class="map-lock-copy"><strong>BLOQUEADO</strong><small>'+requirement+'</small><span class="map-progress"><i style="width:'+progressPct+'%"></i></span><small>'+formatTime(progress)+' / 10:00</small></span></article>';
      return '<button type="button" class="map-choice '+(selected?'is-selected':'')+'" data-action="select-map" data-id="'+map.id+'">'+body+'<span class="map-select-state '+(selected?'is-selected':'')+'">'+(selected?'✓ MAPA SELECIONADO':'ESCOLHER MAPA')+'</span></button>';
    }).join("");
    const selected=getMapDef(save.selectedMapId);
    const html='<section class="map-select-panel"><header><div><small>SELEÇÃO DE CENÁRIO</small><h3>Escolha o mapa.</h3><p>Cada cenário é desbloqueado ao sobreviver por 10 minutos no mapa anterior. A força dos monstros aumenta 10% a cada novo mapa. As recompensas também crescem: +20% de moedas e +10% de XP por mapa.</p></div><div class="map-selected-summary"><small>MAPA ATUAL</small><strong>'+selected.name+'</strong><b>AMEAÇA '+Math.round(selected.difficulty*100)+'%</b><small>+'+(getMapIndex(selected.id)*20)+'% moedas · +'+(getMapIndex(selected.id)*10)+'% XP</small></div></header><div class="map-choice-grid">'+cards+'</div></section>';
    const deployment=mainView.querySelector(".prep-deployment");
    if(deployment)deployment.insertAdjacentHTML("beforebegin",html);
  }


  function sortCatalogIdsByPrice(ids,definitions){
    return ids.slice().sort(function(a,b){
      const priceA=definitions[a]&&Number.isFinite(Number(definitions[a].price))?Number(definitions[a].price):0;
      const priceB=definitions[b]&&Number.isFinite(Number(definitions[b].price))?Number(definitions[b].price):0;
      return priceA-priceB;
    });
  }

  const shopItems = {
    attacks: sortCatalogIdsByPrice(["pingpong", "zoltraak", "water", "clones", "hairShotgun", "paintOrbit"],attackDefs),
    specials: sortCatalogIdsByPrice(["bench", "barbie", "fiat500", "letisla", "badu", "pasta", "ciciSkates", "invisibility"],specialDefs),
    monsters: sortCatalogIdsByPrice(["snake", "soap", "milk", "mathematician", "fart", "mosquito", "uber", "migraine", "astigmatismo", "professor"],monsterShopDefs),
    upgrades: ["hp", "speed", "damage", "magnet", "xp"]
  };

  function upgradeInfo(id) {
    const level = save.upgrades[id] || 0;
    const defs = {
      hp: { name: "Guaraná Zero", icon:"", desc: "Um gole de Guaraná Zero aumenta a vida máxima inicial em 12 pontos.", base: 90, stat: "Vida" },
      speed: { name: "Passos ligeiros", icon:"", desc: "Aumenta um pouco a velocidade de movimentação.", base: 150, stat: "Movimento" },
      damage: { name: "Ataques fortes", icon:"", desc: "Aumenta o dano de todos os ataques em 4% por nível.", base: 250, stat: "Dano" },
      magnet: { name: "Encomenda da Shein", icon:"", desc: "A encomenda chega até Letilça: aumenta o alcance para atrair moedas e XP em 10 unidades por nível.", base: 120, stat: "Coleta" },
      xp: { name: "Aprendizado Acelerado", icon:"", desc: "Todos os monstros deixam 10% mais XP por nível permanente.", base: 300, stat: "Experiência" }
    };
    const info = defs[id];
    const previousPrice = Math.round(info.base * Math.pow(1.20, level));
    return Object.assign({}, info, { level: level, price: Math.round(previousPrice * 3 * 0.70) });
  }

  function renderShopCard(id, category) {
    let item,owned=false,price=0;
    if(category==="attacks"){item=attackDefs[id];owned=save.unlockedAttacks.includes(id);price=item&&item.price;}
    else if(category==="specials"){item=specialDefs[id];owned=save.unlockedSpecials.includes(id);price=item&&item.price;}
    else if(category==="monsters"){
      const m=monsterShopDefs[id],e=enemyDefs[id];if(!m||!e)return "";
      item={name:e.name,desc:m.desc,rarity:m.rarity||e.rarity||"Comum"};
      owned=save.unlockedMonsters.includes(id);price=m.price;
    }else{item=upgradeInfo(id);price=item&&item.price;}
    if(!item)return "";
    const rarityClass=wearableRarityClass(item.rarity||"Comum");
    const mysteryAbility=(category==="attacks"||category==="specials")&&!owned;
    const mysteryIcon=mysteryAbility||(category==="monsters"&&!owned);
    let detail=mysteryAbility?"":(item.desc||"");
    if(category==="upgrades")detail+=" Nível atual: "+item.level+".";
    const action=category==="upgrades"?"buy-upgrade":category==="monsters"?"buy-monster":"buy-item";
    const categoryNames={attacks:"ATAQUE",specials:"PODER ESPECIAL",monsters:"CRIATURA",upgrades:"MELHORIA"};
    const buttonText=owned?"ADQUIRIDO":(category==="upgrades"?"MELHORAR":"DESBLOQUEAR");
    const selected=shopSelectionId===id;
    return '<article tabindex="0" aria-label="Abrir detalhes de '+escapeHtml(item.name)+'" data-action="select-shop-detail" data-id="'+id+'" style="cursor:pointer" class="shop-card shop-card-'+category+' rarity-'+rarityClass+(owned?' is-owned':'')+(selected?' is-selected':'')+'">'+
      '<div class="shop-card-art'+(category==="attacks"&&owned?' has-attack-sprite':(category==="specials"&&owned?' has-special-sprite':''))+'">'+(mysteryIcon?'<span class="pixel-mystery-icon">?</span>':(category==="attacks"?renderAttackSprite(id,true):(category==="specials"?renderSpecialSprite(id,true):renderItemIcon(id))))+(category==="attacks"||category==="specials"||category==="monsters"?"":'<small>'+categoryNames[category]+'</small>')+'</div>'+
      '<div class="shop-body"><div class="shop-card-title"><strong>'+escapeHtml(item.name)+'</strong>'+(owned?'<span class="shop-owned-mark">✓ ADQUIRIDO</span>':'')+'</div>'+
      (detail?'<p>'+escapeHtml(detail)+'</p>':"")+
      '<div class="shop-card-foot"><span class="cost">'+(owned?"NO INVENTÁRIO":(save.infiniteCoins?"∞":price)+" ✦")+'</span>'+
      '<div class="shop-card-actions">'+
      '<button class="shop-buy" type="button" data-action="'+action+'" data-id="'+id+'"'+(owned?" disabled":"")+'>'+buttonText+'</button></div></div></div></article>';
  }
  function renderShopDetail(id,category){
    if(!id)return '<section class="shop-detail menu-panel"><small>DETALHES DO ITEM</small><h3>Selecione um item</h3><p>Escolha um card para consultar as informações.</p></section>';
    let item,owned=false,price=0;
    if(category==="attacks"){item=attackDefs[id];owned=save.unlockedAttacks.includes(id);price=item&&item.price;}
    else if(category==="specials"){item=specialDefs[id];owned=save.unlockedSpecials.includes(id);price=item&&item.price;}
    else if(category==="monsters"){const m=monsterShopDefs[id],e=enemyDefs[id];if(m&&e){item={name:e.name,desc:m.desc,rarity:m.rarity||e.rarity||"Comum"};owned=save.unlockedMonsters.includes(id);price=m.price;}}
    else{item=upgradeInfo(id);price=item&&item.price;}
    if(!item)return "";
    const mystery=(category==="attacks"||category==="specials")&&!owned;
    const mysteryIcon=mystery||(category==="monsters"&&!owned);
    const rarity=item.rarity||"Comum";
    const desc=mystery?"O efeito permanece em segredo até o desbloqueio.":(item.desc||"Melhoria permanente de atributo.");
    return '<section class="shop-detail menu-panel rarity-'+wearableRarityClass(rarity)+'"><div class="shop-detail-art">'+(mysteryIcon?'<span class="pixel-mystery-icon">?</span>':renderItemIcon(id,true))+'</div>'+
      '<div class="shop-detail-copy"><small>DETALHES · '+escapeHtml(rarity.toUpperCase())+'</small><h3>'+escapeHtml(item.name)+'</h3><p>'+escapeHtml(desc)+'</p>'+
      '</div></section>';
  }
  function renderShop() {
    if (shopTab === "attacks") preloadAttackIconSheet();
    else if (shopTab === "specials") preloadSpecialIconSheet();
    else if (shopTab === "monsters") { preloadMonsterIconSheet(); preloadEliteEnemyIconSheet(); }
    else if (shopTab === "upgrades") preloadPermanentUpgradeIconSheet();
    const tabs=[
      ["attacks","Ataques básicos"],["specials","Poderes especiais"],
      ["monsters","Monstros"],["upgrades","Melhorias permanentes"]
    ];
    const ids=shopItems[shopTab]||[];
    if(!ids.includes(shopSelectionId))shopSelectionId=ids[0]||null;
    const tabHtml=tabs.map(function(tab){
      const count=(shopItems[tab[0]]||[]).length;
      return '<button type="button" class="shop-tab '+(shopTab===tab[0]?"active":"")+'" data-action="shop-tab" data-tab="'+tab[0]+'"><span class="shop-tab-copy"><strong>'+tab[1]+'</strong><small>'+count+' opções</small></span></button>';
    }).join("");
    const cards=ids.map(function(id){return renderShopCard(id,shopTab);}).join("");
    const descriptions={
      attacks:"Escolha novos estilos de combate para levar à arena. Ataques ainda não adquiridos permanecem em segredo.",
      specials:"Recursos de uso manual, cada um com seu próprio tempo de recarga. Apenas um pode ser equipado por partida.",
      monsters:"Adicione novas criaturas ao conjunto de inimigos que podem aparecer nas próximas partidas.",
      upgrades:"Melhore permanentemente os atributos iniciais de Letilça. Cada nível aumenta o custo da próxima melhoria."
    };
    const labels={attacks:"ARSENAL",specials:"TÉCNICAS",monsters:"BESTIÁRIO",upgrades:"APRIMORAMENTOS"};
    const activeTab=tabs.find(function(tab){return tab[0]===shopTab;})||tabs[0];
    const sidebarHtml='<div class="shop-sidebar-heading"><small>COMÉRCIO</small><strong>Categorias</strong></div>'+tabHtml+
      '<div class="shop-sidebar-footer"><span class="shop-coin-stamp">✦</span><small>SALDO DISPONÍVEL</small><strong>'+(save.infiniteCoins?"∞":save.coins)+'</strong><em>moedas</em></div>';
    const layout=buildShopLayoutHtml({categoriesHtml:sidebarHtml,cardsHtml:cards||'<div class="empty-state">Não há itens nesta categoria.</div>',detailHtml:renderShopDetail(shopSelectionId,shopTab)});
    mainView.innerHTML='<section class="page shop-page">'+
      '<header class="section-head"><div><div class="eyebrow">Mercado da praia</div><h2>Loja da aventura</h2><p>Use as moedas conquistadas nas partidas para ampliar seu arsenal.</p></div></header>'+
      '<header class="shop-main-heading"><div><small>'+labels[shopTab]+' / CATÁLOGO</small><h3>'+activeTab[1]+'</h3><p>'+descriptions[shopTab]+'</p></div><span class="shop-stock-count">'+ids.length+' ITENS</span></header>'+
      layout+'<div class="shop-footnote"><span>✦</span> Compras e desbloqueios são salvos neste dispositivo.</div></section>';
  }

  function renderMonsterCollectionArt(id){
    if(ELITE_ENEMY_ICON_ORDER.includes(id))return renderEliteEnemySprite(id,true);
    if(id==="zooLion")return renderMonsterSprite(id,true);
    const art={
      zooLion:'<svg viewBox="0 0 64 64"><circle cx="32" cy="33" r="27" fill="#b9773c" stroke="#63412f" stroke-width="3"/><circle cx="32" cy="33" r="19" fill="#e4bd79" stroke="#815336" stroke-width="2"/><circle cx="14" cy="15" r="8" fill="#d79a52" stroke="#63412f" stroke-width="3"/><circle cx="50" cy="15" r="8" fill="#d79a52" stroke="#63412f" stroke-width="3"/><path d="M22 29h5m10 0h5M26 40q6 6 12 0" fill="none" stroke="#49352f" stroke-width="3" stroke-linecap="round"/><path d="M29 35l3 3 3-3" fill="#9b5a4b"/></svg>'
    };
    if(!art[id])return renderItemIcon(id,true);
    return '<div class="catalog-art pixel-item-art pixel-item-art-'+id+'">'+art[id]+'</div>';
  }

  function renderCollection() {
    if (collectionTab === "wearables") preloadWearableIconSheet();
    else if (collectionTab === "attacks") preloadAttackIconSheet();
    else if (collectionTab === "specials") preloadSpecialIconSheet();
    else if (collectionTab === "skills") loadSkillIconSheet();
    else if (collectionTab === "monsters") {
      preloadMonsterIconSheet();
      preloadZooLionIcon();
      preloadEliteEnemyIconSheet();
    }
    const collectionEntries=[];
    function catalogCard(group,id,icon,name,description,tag,unknown,artwork,rarity){
      const art=artwork||('<div class="catalog-art">'+icon+'</div>');
      const entry={group:group,id:id,name:name,description:description,tag:tag,unknown:unknown,artwork:art,rarity:rarity||"Comum"};
      collectionEntries.push(entry);
      const selected=collectionSelectionId===id;
      return '<article tabindex="0" aria-label="Abrir detalhes de '+escapeHtml(name)+'" data-action="select-collection-item" data-id="'+id+'" style="cursor:pointer" class="catalog-card collection-card '+(unknown?"is-unknown":"")+' rarity-'+wearableRarityClass(entry.rarity)+(selected?" is-selected":"")+'">'+
        '<div class="catalog-card-meta"><span>REGISTRO DE CAMPO</span><b>'+(unknown?"SEGREDO":escapeHtml(tag||"DESCOBERTO"))+'</b></div>'+
        '<div class="catalog-card-artwork '+(group==="skills"&&!!artwork?"catalog-card-skill-artwork":"")+'">'+art+'</div><div class="catalog-copy"><strong>'+escapeHtml(name)+'</strong>'+(description?'<p>'+escapeHtml(description)+'</p>':"")+'</div>'+
        '</article>';
    }
    const wearables=wearableDefs.map(function(item){
      const found=save.allWearablesMode||(save.discoveredWearables||[]).includes(item.id);
      return found?catalogCard("wearables","wearable-"+item.id,"",item.name,item.description,item.rarity.toUpperCase(),false,renderItemIcon(item.id,true),item.rarity):
        catalogCard("wearables","unknown-wearable-"+item.id,"?","???","Encontre este item durante uma partida.","NÃO DESCOBERTO",true,null,"Comum");
    }).join("");
    const attacks=sortCatalogIdsByPrice(Object.keys(attackDefs),attackDefs).map(function(id){
      const item=attackDefs[id],owned=save.testMode||save.unlockedAttacks.includes(id);
      return owned?catalogCard("attacks","attack-"+id,"",item.name,item.desc,"DESBLOQUEADO",false,renderItemIcon(id,true),item.rarity||"Comum"):
        catalogCard("attacks","unknown-attack-"+id,"?","???","Desbloqueie este ataque na loja.","NÃO DESCOBERTO",true,null,"Comum");
    }).join("");
    const specials=sortCatalogIdsByPrice(Object.keys(specialDefs),specialDefs).map(function(id){
      const item=specialDefs[id],owned=save.testMode||save.unlockedSpecials.includes(id);
      return owned?catalogCard("specials","special-"+id,"",item.name,item.desc,"DESBLOQUEADO",false,renderItemIcon(id,true),item.rarity||"Comum"):
        catalogCard("specials","unknown-special-"+id,"?","???","Desbloqueie este poder na loja.","NÃO DESCOBERTO",true,null,"Comum");
    }).join("");
    const skills=Object.keys(skillDefs).map(function(id){
      const item=skillDefs[id],seen=save.testMode||save.discoveries.includes(id);
      return seen?catalogCard("skills","skill-"+id,"",item.name,item.desc,item.rarity.toUpperCase(),false,skillArtwork(id),item.rarity):
        catalogCard("skills","unknown-skill-"+id,"?","???","Descubra esta carta durante uma partida.","NÃO DESCOBERTO",true,null,"Comum");
    }).join("");
    const monsterIds=["hand","onion","pickle","crowd","snake","soap","migraine","milk","fart","mosquito","mathematician","uber","astigmatismo","professor","zooLion","zooMonkey","zooElephant","bodybuilder","bananinhaBoss","handBoss","tsukiBoss","snakeQueenBoss","claustrophobiaBoss","ignoradorBoss"];
    const monsterDescriptions={
      hand:"Persegue e tenta agarrar Letilça.",
      onion:"Avança pela areia e espalha espinhos.",
      pickle:"Corre e salta na direção da protagonista.",
      crowd:"Tenta cercar Letilça com várias criaturas.",
      snake:"Cobra veloz que persegue Letilça e cospe veneno.",
      soap:"Desliza pela areia, deixa espuma e reduz temporariamente o controle de movimento.",
      migraine:"Persegue Letilça em zigue-zague. Ao encostar, causa dano e provoca distorção visual e enjoo.",
      milk:"Ao encostar, provoca enjoo e reduz a velocidade de Letilça.",
      fart:"Nuvem veloz impossível de derrotar; desaparece sozinha após alguns segundos.",
      mosquito:"Pequeno e difícil de acertar: desvia dos projéteis com arrancadas laterais.",
      mathematician:"Inimigo raro e resistente. Ao encostar, exige resolver uma conta sob pressão.",
      uber:"Carros atravessam uma faixa da arena em alta velocidade. A faixa é sinalizada antes da passagem.",
      astigmatismo:"Uma criatura visualmente distorcida e difícil de distinguir.",
      professor:"Professor raro de jaleco e rabo de cavalo branco. Dispara projéteis REPROVADA.",
      zooLion:"Leão do zoológico que persegue Letilça.",
      zooMonkey:"Macaco do zoológico que persegue e ataca durante a partida.",
      zooElephant:"Elefante do zoológico, grande e resistente.",
      bodybuilder:"Adversário da academia, com força e resistência elevadas.",
      bananinhaBoss:"Chefe Cachaça Bananinha, uma criatura enorme que avança contra Letilça.",
      handBoss:"Chefe de grande porte que tenta agarrar Letilça.",
      tsukiBoss:"Tsuki em sua forma furiosa, enfrentada como chefe.",
      snakeQueenBoss:"A Rainha das Cobras, chefe do zoológico e ameaça de grande porte.",
      claustrophobiaBoss:"Chefe que fecha progressivamente a arena, reduzindo o espaço seguro.",
      ignoradorBoss:"Chefe conhecido como O Ignorador."
    };
    const monsters=sortCatalogIdsByPrice(monsterIds,monsterShopDefs).map(function(id){
      const item=enemyDefs[id];if(!item)return "";
      const discovered=save.testMode||save.encounteredMonsters.includes(id);
      if(!discovered)return catalogCard("monsters","unknown-monster-"+id,"?","???","Encontre este monstro visualmente em uma partida para revelar seu registro.","NÃO DESCOBERTO",true,null,"Comum");
      const description=monsterDescriptions[id]||(monsterShopDefs[id]&&monsterShopDefs[id].desc)||"Criatura encontrada durante uma partida.";
      const rarity=(monsterShopDefs[id]&&monsterShopDefs[id].rarity)||item.rarity||"Comum";
      return catalogCard("monsters","monster-"+id,"",item.name,description,"DESCOBERTO",false,renderMonsterCollectionArt(id),rarity);
    }).join("");
    const groups={
      wearables:{label:"Equipamentos",description:"Equipamentos e acessórios encontrados nas partidas.",cards:wearables,count:wearableDefs.filter(function(item){return save.allWearablesMode||(save.discoveredWearables||[]).includes(item.id);}).length,total:wearableDefs.length,icon:"stat-wearable"},
      attacks:{label:"Ataques básicos",description:"Técnicas de combate que podem ser equipadas antes da partida.",cards:attacks,count:save.testMode?Object.keys(attackDefs).length:save.unlockedAttacks.length,total:Object.keys(attackDefs).length,icon:"stat-attack"},
      specials:{label:"Poderes especiais",description:"Habilidades ativáveis disponíveis no arsenal.",cards:specials,count:save.testMode?Object.keys(specialDefs).length:save.unlockedSpecials.length,total:Object.keys(specialDefs).length,icon:"stat-special"},
      skills:{label:"Cartas de habilidade",description:"Cartas descobertas durante as partidas. Cada ilustração representa o efeito que você pode evoluir.",cards:skills,count:save.testMode?Object.keys(skillDefs).length:Object.keys(skillDefs).filter(function(id){return save.discoveries.includes(id);}).length,total:Object.keys(skillDefs).length,icon:"stat-skill"},
      monsters:{label:"Monstros",description:"Inimigos, criaturas de mapa e chefes encontrados nas partidas.",cards:monsters,count:save.testMode?monsterIds.length:save.encounteredMonsters.filter(function(id){return !!enemyDefs[id];}).length,total:Object.keys(enemyDefs).length,icon:"stat-monster"}
    };
    const tabs=[["wearables","Equipamentos"],["attacks","Ataques"],["specials","Poderes"],["skills","Cartas"],["monsters","Monstros"]];
    const nav=tabs.map(function(tab){
      const group=groups[tab[0]];
      return '<button type="button" class="collection-tab '+(collectionTab===tab[0]?"active":"")+'" data-action="collection-tab" data-tab="'+tab[0]+'">'+
        '<span class="collection-tab-name">'+tab[1]+'</span><span class="collection-tab-count">'+group.count+'/'+group.total+'</span></button>';
    }).join("");
    const selected=groups[collectionTab]||groups.wearables;
    const entries=collectionEntries.filter(function(entry){return entry.group===collectionTab;});
    if(!entries.some(function(entry){return entry.id===collectionSelectionId;}))collectionSelectionId=entries.length?entries[0].id:null;
    const currentEntry=entries.find(function(entry){return entry.id===collectionSelectionId;})||null;
    const sidebarHtml='<div class="collection-sidebar-title"><small>COMPÊNDIO</small><strong>Índice</strong></div>'+nav;
    const detailHtml=currentEntry?'<section class="collection-detail menu-panel '+(currentEntry.unknown?"is-unknown":"")+' rarity-'+wearableRarityClass(currentEntry.rarity)+'">'+
      '<div class="collection-detail-art">'+(currentEntry.artwork||'<div class="catalog-art">?</div>')+'</div>'+
      '<div class="collection-detail-copy"><small>'+escapeHtml(currentEntry.unknown?"REGISTRO BLOQUEADO":currentEntry.tag)+'</small><h3>'+escapeHtml(currentEntry.name)+'</h3><p>'+escapeHtml(currentEntry.unknown?"Este registro permanece oculto até ser descoberto.":currentEntry.description)+'</p></div></section>':
      '<section class="collection-detail menu-panel"><h3>Sem registros</h3><p>Nenhum item disponível nesta categoria.</p></section>';
    const layout=buildShopLayoutHtml({categoriesHtml:sidebarHtml,cardsHtml:selected.cards||'<div class="empty-state">Nenhum registro nesta categoria.</div>',detailHtml:detailHtml})
      .replace("shop-layout","collection-layout").replace("shop-sidebar","collection-sidebar").replace("shop-main","collection-main")
      .replace("shop-grid","collection-grid").replace("shop-detail","collection-detail-shell");
    mainView.innerHTML='<section class="page collection-page">'+
      '<header class="section-head"><div><div class="eyebrow">Arquivo de descobertas</div><h2>Coleção</h2><p>Consulte o que já foi encontrado e acompanhe o que ainda falta descobrir.</p></div><button class="back-link" data-action="go-home">← MENU</button></header>'+
      '<header class="collection-main-heading"><div><small>COMPÊNDIO</small><h3>'+selected.label+'</h3><p>'+selected.description+'</p></div><div class="collection-count"><strong>'+selected.count+'</strong><span>de '+selected.total+' descobertos</span></div></header>'+layout+'</section>';
  }
  function renderStats() {
    const progress=[
      {label:"Ataques básicos",count:save.unlockedAttacks.length,total:Object.keys(attackDefs).length,icon:""},
      {label:"Poderes especiais",count:save.unlockedSpecials.length,total:Object.keys(specialDefs).length,icon:"stat-special"},
      {label:"Monstros",count:save.encounteredMonsters.filter(function(id){return !!enemyDefs[id];}).length,total:Object.keys(enemyDefs).length,icon:""},
      {label:"Itens vestíveis",count:(save.discoveredWearables||[]).filter(function(id){return wearableDefs.some(function(item){return item.id===id;});}).length,total:wearableDefs.length,icon:"stat-wearable"},
      {label:"Habilidades",count:Object.keys(skillDefs).filter(function(id){return save.discoveries.includes(id);}).length,total:Object.keys(skillDefs).length,icon:"stat-skill"}
    ];
    const normalizedProgress=normalizeStatsIcons(progress);
    const rows=normalizedProgress.map(function(item){
      const pct=item.total?Math.min(100,item.count/item.total*100):0;
      return '<div class="stats-progress-row"><div class="stats-progress-label"><span>'+renderMenuIcon(item.icon,"✦")+'</span><strong>'+item.label+'</strong><b>'+item.count+' <i>/ '+item.total+'</i></b></div><div class="stats-progress-track"><span style="width:'+pct.toFixed(1)+'%"></span></div></div>';
    }).join("");
    mainView.innerHTML=
      '<section class="page stats-page">'+
        '<header class="section-head"><div><div class="eyebrow">Registros da jornada</div><h2>Estatísticas</h2><p>Marcas, recordes e descobertas acumulados na Praia do Sossego.</p></div><button class="back-link" data-action="go-home">← MENU</button></header>'+
        '<div class="stats-dashboard">'+
          '<section class="stats-record"><div class="stats-record-medal"><span>✦</span><small>RECORDE</small></div><div class="stats-record-copy"><small>MELHOR TEMPO DE SOBREVIVÊNCIA</small><strong>'+formatTime(save.bestTime)+'</strong><span>Seu maior tempo em uma única partida</span></div><div class="stats-record-rule"></div></section>'+
          '<section class="stats-scoreboard" aria-label="Estatísticas gerais">'+
            '<div class="stats-score"><span class="stats-score-icon">'+renderItemIcon("stat-monster")+'</span><div><small>MONSTROS ABATIDOS</small><strong>'+save.totalKills.toLocaleString("pt-BR")+'</strong></div></div>'+
            '<div class="stats-score"><span class="stats-score-icon">⚑</span><div><small>PARTIDAS INICIADAS</small><strong>'+save.matchesPlayed.toLocaleString("pt-BR")+'</strong></div></div>'+
            '<div class="stats-score"><span class="stats-score-icon">✦</span><div><small>MOEDAS CONQUISTADAS</small><strong>'+save.totalCoins.toLocaleString("pt-BR")+'</strong></div></div>'+
          '</section>'+
          '<section class="stats-progress"><header><div><small>PROGRESSO DO ARQUIVO</small><h3>Descobertas e desbloqueios</h3></div><span>PROGRESSÃO</span></header><div class="stats-progress-list">'+rows+'</div></section>'+
          '<footer class="stats-footnote"><span>✦</span> Os registros são salvos neste navegador e acompanham a progressão local.</footer>'+
        '</div>'+
      '</section>';
  }
  function isGameFullscreen(){
    const active=document.fullscreenElement||document.webkitFullscreenElement||null;
    return !!active&&active.classList&&active.classList.contains("arena-shell");
  }

  function syncModalRootFullscreenHost(){
    const active=document.fullscreenElement||document.webkitFullscreenElement||null;
    const fullscreenArena=!!active&&active.classList&&active.classList.contains("arena-shell");
    const host=fullscreenArena?active:document.body;
    if(modalRoot.parentElement!==host)host.appendChild(modalRoot);
    modalRoot.classList.toggle("fullscreen-modal-host",fullscreenArena);
  }

  function updateFullscreenButton(){
    const button=document.getElementById("fullscreenButton");
    if(!button)return;
    const active=isGameFullscreen();
    button.textContent=active?"⛶ Sair da tela cheia":"⛶ Tela cheia";
    button.setAttribute("aria-pressed",active?"true":"false");
    button.setAttribute("aria-label",active?"Sair da tela cheia":"Entrar em tela cheia");
  }

  function toggleGameFullscreen(){
    const arena=document.querySelector(".arena-shell");
    if(!arena)return;
    if(isGameFullscreen()){
      const exit=document.exitFullscreen||document.webkitExitFullscreen;
      if(exit){
        try{
          const result=exit.call(document);
          if(result&&typeof result.catch==="function")result.catch(function(){toast("Não foi possível sair da tela cheia.");});
        }catch(_){toast("Não foi possível sair da tela cheia.");}
      }
      return;
    }
    const request=arena.requestFullscreen||arena.webkitRequestFullscreen;
    if(!request){toast("Este navegador não oferece tela cheia para o jogo.");return;}
    try{
      const result=arena.requestFullscreen?request.call(arena,{navigationUI:"hide"}):request.call(arena);
      if(result&&typeof result.catch==="function")result.catch(function(){toast("O navegador bloqueou a tela cheia.");});
    }catch(_){toast("O navegador bloqueou a tela cheia.");}
  }

  function renderGame() {
    if (save.selectedMapId === "beach") loadBeachArenaAssets();
    if (save.selectedMapId === "zoo") preloadZooLionIcon();
    const attack=attackDefs[save.selectedAttack]||attackDefs.taylor;
    const special=specialDefs[save.selectedSpecial]||specialDefs.bench;
    document.body.classList.add("game-active");
    mainView.innerHTML=
      '<section class="arena-shell in-game" aria-label="Arena da Aventura de Letilça">'+
        '<header class="arena-top">'+
          '<div class="arena-title"><span class="arena-title-mark">L</span><div><strong>'+escapeHtml(getMapDef(save.selectedMapId).name.toUpperCase())+'</strong><small>'+attack.name+' · '+special.name+'</small></div></div>'+
          '<div class="arena-hud" aria-label="Indicadores da partida">'+
            '<div class="hud-pill hud-time"><small>TEMPO</small><strong id="hudTime">00:00</strong></div>'+
            '<div class="arena-vitals">'+
              '<div class="hud-pill hud-health"><div class="hud-resource-label"><small>VIDA</small><b id="hudHpText">100/100</b></div><div class="hud-track"><div class="hud-fill" id="hudHp" style="background:linear-gradient(90deg,#c95f72,#f1a0a5)"></div></div></div>'+
              '<div class="hud-pill hud-xp"><div class="hud-resource-label"><small>EXPERIÊNCIA · NÍVEL <span id="hudLevel">1</span></small><b id="hudXpText">0/32</b></div><div class="hud-track"><div class="hud-fill" id="hudXp" style="background:linear-gradient(90deg,#d8a05d,#f4d48b);width:0%"></div></div></div>'+
            '</div>'+
            '<div class="arena-currency">'+
              '<div class="hud-pill hud-bank"><small>SALDO</small><strong id="hudCoins">'+(save.infiniteCoins?"∞":save.coins)+'</strong></div>'+
              '<div class="hud-pill hud-gold-collected"><small>COLETADO</small><strong id="hudRunCoins">0</strong></div>'+
            '</div>'+
          '</div>'+
          '<div class="arena-tools">'+
            '<button class="arena-tool-button audio-button" id="audioToggle" data-action="toggle-audio" type="button">EFEITOS: ON</button>'+
            '<button class="arena-tool-button audio-button music-button" id="musicToggle" data-action="toggle-music" type="button">MÚSICA: ON</button>'+
            '<button class="arena-tool-button wearable-inventory-button" id="wearableInventoryButton" data-action="open-wearable-inventory" type="button">ITENS</button>'+
            '<button class="arena-tool-button fullscreen-button" id="fullscreenButton" data-action="toggle-fullscreen" type="button" aria-pressed="false" aria-label="Entrar em tela cheia">⛶</button>'+
          '</div>'+
        '</header>'+
        '<div class="boss-status" id="bossTrack" aria-live="polite"><span class="boss-status-icon" id="bossTrackIcon"></span><div class="boss-status-copy"><div class="boss-status-heading"><small>CHEFE EM CAMPO</small><strong id="bossTrackName"></strong></div><div class="boss-health-track"><span id="bossFill"></span></div></div></div>'+
        '<div class="bonus-run-banner" id="bonusRunBanner" style="display:none">✦ PARTIDA BÔNUS · OURO EM DOBRO ✦</div>'+
        '<div class="canvas-wrap">'+
          '<canvas class="game-canvas" id="gameCanvas" aria-label="Campo de batalha da Aventura de Letilça"></canvas>'+
          '<div class="arena-overlay-actions"><div class="arena-actions">'+
            '<button class="pause-button" data-action="pause-game" type="button">Ⅱ PAUSAR</button>'+
            '<button class="pause-button quit-button" data-action="quit-game" type="button">SAIR</button>'+
          '</div></div>'+
          '<button class="special-button special-button-overlay" id="specialButton" data-action="use-special" type="button">'+renderSpecialSprite(save.selectedSpecial,false)+'<span class="special-button-copy">'+special.name+'<small id="specialStatus">DISPONÍVEL</small></span></button>'+
        '</div>'+
      '</section>';
    mainView.querySelectorAll(".arena-shell button").forEach(function(button){button.classList.add("in-game-btn");});
    startGame();
    updateFullscreenButton();
  }
  function buyItem(id) {
    const item = (specialDefs[id] || attackDefs[id]);
    if (!item) return;
    const category = specialDefs[id] ? "specials" : "attacks";
    const list = category === "specials" ? save.unlockedSpecials : save.unlockedAttacks;
    if (list.includes(id)) return;
    if (!save.infiniteCoins && save.coins < item.price) { toast("Ainda faltam moedas para essa compra."); return; }
    if (!save.infiniteCoins) save.coins -= item.price;
    list.push(id);
    if(category==="specials")save.selectedSpecial=id;else save.selectedAttack=id;
    persist();
    renderShop();
    toast(item.name + " desbloqueado!");
  }

  function buyMonster(id) {
    const item=monsterShopDefs[id];
    if(!item||save.unlockedMonsters.includes(id))return;
    if(!save.infiniteCoins&&save.coins<item.price){toast("Moedas insuficientes.");return;}
    if(!save.infiniteCoins)save.coins-=item.price;save.unlockedMonsters.push(id);persist();renderShop();
    toast(enemyDefs[id].name+" desbloqueado!");
  }

  function buyUpgrade(id) {
    const item = upgradeInfo(id);
    if (!save.infiniteCoins && save.coins < item.price) { toast("Moedas insuficientes."); return; }
    if (!save.infiniteCoins) save.coins -= item.price;
    save.upgrades[id] = (save.upgrades[id] || 0) + 1;
    persist();
    renderShop();
    toast(item.name + " melhorado para o nível " + save.upgrades[id] + ".");
  }

  function triggerPlayerAction(type, duration, angle) {
    if (!game || !game.player) return;
    const aimAngle = typeof angle === "number" ? angle : Math.atan2(game.aim.y, game.aim.x);
    game.player.actionMotion = {
      type: type,
      started: game.elapsed,
      duration: Math.max(0.12, duration || 0.35),
      aimX: Math.cos(aimAngle),
      aimY: Math.sin(aimAngle)
    };
  }

  function stopGame() {
    if (!game) return;
    game.running = false;
    if (game.raf) cancelAnimationFrame(game.raf);
    const activeFullscreen=document.fullscreenElement||document.webkitFullscreenElement||null;
    if(activeFullscreen&&activeFullscreen.classList&&activeFullscreen.classList.contains("arena-shell")){
      const exitFullscreen=document.exitFullscreen||document.webkitExitFullscreen;
      if(exitFullscreen){try{const result=exitFullscreen.call(document);if(result&&typeof result.catch==="function")result.catch(function(){});}catch(_){}}
    }
    stopBackgroundMusic();
    game = null;
    modalRoot.innerHTML = "";
    pendingChoices = 0;
  }

  function startGame() {
    if(save.selectedSpecial==="batman"){save.selectedSpecial="bench";persist();}
    if (game) stopGame();
    const canvas = document.getElementById("gameCanvas");
    const ctx = canvas.getContext("2d");
    ctx.imageSmoothingEnabled=false;
    const hpBonus = (save.activeUpgrades.hp ? save.upgrades.hp : 0) * 12;
    if (!Number.isFinite(save.nextBonusRunAt) || save.nextBonusRunAt < save.runs + 1) {
      save.nextBonusRunAt = save.runs + 8 + Math.floor(Math.random() * 8);
      persist();
    }
    const isBonusRun = save.runs + 1 >= save.nextBonusRunAt;
    game = {
      isBonusRun: isBonusRun,
      mapId: save.selectedMapId||"beach",mapIndex:getMapIndex(save.selectedMapId||"beach"),mapEnemyHp:mapEnemyHpMultiplier(save.selectedMapId||"beach"),mapEnemyDamage:mapEnemyDamageMultiplier(save.selectedMapId||"beach"),mapEnemySpawn:mapEnemySpawnMultiplier(save.selectedMapId||"beach"),mapUnlockRecorded:false,
      running: true, paused: false, canvas: canvas, ctx: ctx, width: 900, height: 590, dpr: 1,
      lastFrame: 0, elapsed: 0, nightBlend: 0, nightBlendTarget: 0, nightTransition: null, nextSpawn: 1.4, nextHealDropAt: 65 + Math.random() * 25, spawnRate: 1.2, nextMonsterSpeechAt:4+Math.random()*3, monsterSpeech:null, nextMinute: 45, nextBoss: 240, nextNaturalRegen: 5, bossCount: 0, bossesDefeated: 0, carPass: null,
      player: { x: 0, y: 0, r: 19.55, hp: 100 + hpBonus, maxHp: 100 + hpBonus, hurtUntil: 0, invulnerable: false, walkTime: 0, walking: false, facingX: 0, facingY: 1 },
      equipment:{hand:null,footwear:null,clothing:null,head:null},wearableMultipliers:{damage:1,attackSpeed:1,move:1,magnet:1,range:1,maxHp:1},waterZones:makeMapWaterZones(save.selectedMapId||"beach"),climateZones:makeMapClimateZones(save.selectedMapId||"beach"),environment:{hot:false,night:false,cold:false,phase:0},nextColdDamageAt:5,nextFoodAt:14+Math.random()*5,nextDirtyFootTrail:0,nextWearableDinoAt:2.4,
      enemies: [], projectiles: [], clones: [], pickups: [], effects: [], particles: [], obstacles: makeMapProps(save.selectedMapId||"beach"),
      shotTimer: 0, autoTimer: 0, specialReadyAt: 0, specialActive: null, specialCooldownReduction: 0, specialLastUsedAt: null,
      skills: {}, level: 1, xp: 0, xpNext: Math.round(Math.round(32*1.2)*.7225),xpNextBase:32, runCoins: 0, kills: 0, damageDealt: 0, damageBySkill: {}, damageReceived: {}, environmentalDamage: 0, pending: 0,
      aim: { x: 1, y: 0 }, mouseDown: false, keyboardFire: false, zoltraakQueued: false, cloneCast: null, singingUntil: 0, joystick: null, touchFire: false, pointerIds: {},
      keys: {}, discovered: [], uiTimer: 0, boss: null, bossWindup: 0,
      stats: {
        damage: 1 + (save.activeUpgrades.damage ? save.upgrades.damage : 0) * 0.04,
        move: (225 + (save.activeUpgrades.speed ? save.upgrades.speed : 0) * 11) * 0.616,
        magnet: 92 + (save.activeUpgrades.magnet ? save.upgrades.magnet : 0) * 10,
        area: 1, basicAttackArea: 1, attackSpeed: 1, baseAttackSpeed: 1, resistance: 1
      },
      rhinitisChains: [], mathChallengeOpen: false
    };
    const startingWearables=getStartingWearables();Object.keys(wearableSlotLabels).forEach(function(slot){const item=getWearable(startingWearables[slot]);if(item&&item.slot===slot&&canUseWearable(item))game.equipment[slot]=item.id;});game.environment=environmentForTime(0);recalculateWearableStats();
    if(!game.voucherStartRecorded){
      game.voucherStartRecorded=true;
      save.matchesPlayed=(Number(save.matchesPlayed)||0)+1;
      const equippedItems=Object.keys(game.equipment).map(function(slot){return getWearable(game.equipment[slot]);}).filter(Boolean);
      if(equippedItems.some(function(item){return item.rarity==="Raro"||item.rarity==="Épico";}))save.voucherFlags.rareOrEpicEquipped=true;
      if(game.equipment.footwear==="high-heels")save.voucherFlags.highHeelsEquipped=true;
      persist();checkVoucherUnlocks();
    }
    for(let opening=0;opening<3;opening++)spawnEnemy();
    game.nextSpawn=1.6;
    ensureAudio();
    resizeGame();
    window.addEventListener("resize", resizeGame);
    bindGameControls();
    updateGameHud();
    updateWearableHud();
    updateAudioButton();
    game.raf = requestAnimationFrame(gameLoop);
  }

  function resizeGame() {
    if (!game || !game.running) return;
    const rect = game.canvas.getBoundingClientRect();
    game.dpr = Math.min(2, window.devicePixelRatio || 1);
    game.width = Math.max(320, rect.width);
    game.height = Math.max(350, rect.height);
    game.canvas.width = Math.round(game.width * game.dpr);
    game.canvas.height = Math.round(game.height * game.dpr);
    game.ctx.setTransform(game.dpr, 0, 0, game.dpr, 0, 0);
  }

  function bindGameControls() {
    const canvas = game.canvas;
    canvas.addEventListener("pointermove", function (event) {
      const point = canvasPoint(event);
      if (event.pointerType === "mouse") setAimFromPoint(point);
      const role = game.pointerIds[event.pointerId];
      if (role === "move" && game.joystick) {
        const dx = point.x - game.joystick.startX;
        const dy = point.y - game.joystick.startY;
        const len = Math.max(1, Math.hypot(dx, dy));
        game.joystick.x = dx / len * Math.min(1, len / 50);
        game.joystick.y = dy / len * Math.min(1, len / 50);
      } else if (role === "fire") {
        setAimFromPoint(point);
      }
    });
    canvas.addEventListener("pointerdown", function (event) {
      if (event.pointerType === "mouse" && event.button !== 0) return;
      event.preventDefault();
      const point = canvasPoint(event);
      if (event.pointerType === "mouse") {
        game.mouseDown = true;
        setAimFromPoint(point);
        game.pointerIds[event.pointerId] = "mouse";
      } else if (point.x < game.width * 0.46) {
        game.joystick = { startX: point.x, startY: point.y, x: 0, y: 0 };
        game.pointerIds[event.pointerId] = "move";
      } else {
        game.touchFire = true;
        setAimFromPoint(point);
        game.pointerIds[event.pointerId] = "fire";
      }
      if (canvas.setPointerCapture) canvas.setPointerCapture(event.pointerId);
    });
    function endPointer(event) {
      if (!game) return;
      const role = game.pointerIds[event.pointerId];
      if (role === "mouse") game.mouseDown = false;
      if (role === "move") game.joystick = null;
      if (role === "fire") game.touchFire = false;
      delete game.pointerIds[event.pointerId];
    }
    canvas.addEventListener("pointerup", endPointer);
    canvas.addEventListener("pointercancel", endPointer);
    canvas.addEventListener("pointerleave", function (event) { if (event.pointerType === "mouse") game.mouseDown = false; });
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    const specialButton = document.getElementById("specialButton");
    if (specialButton) specialButton.addEventListener("click", useSpecial);
    const pauseButton = document.querySelector('[data-action="pause-game"]');
    if (pauseButton) pauseButton.addEventListener("click", pauseGame);
  }

  function canvasPoint(event) {
    const rect = game.canvas.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  }
  function setAimFromPoint(point) {
    const dx = point.x - game.width / 2;
    const dy = point.y - game.height / 2;
    const len = Math.max(1, Math.hypot(dx, dy));
    game.aim.x = dx / len;
    game.aim.y = dy / len;
  }
  function onKeyDown(event) {
    if (!game || screen !== "game") return;
    const key = event.key.toLowerCase();
    const isSpace = event.code === "Space" || key === " " || key === "spacebar";
    if (["arrowup", "arrowdown", "arrowleft", "arrowright"].includes(key) || isSpace) event.preventDefault();
    const wasDown = !!game.keys[key];
    game.keys[key] = true;
    if (isSpace && !wasDown) {
      // O espaço ativa o especial uma única vez por pressionamento.
      // Também mantém o disparo manual dos ataques que usam essa entrada.
      game.keyboardFire = true;
      useSpecial();
    }
    if (key === "p" || key === "escape") pauseGame();
  }
  function onKeyUp(event) {
    if (!game) return;
    const key = event.key.toLowerCase();
    const isSpace = event.code === "Space" || key === " " || key === "spacebar";
    game.keys[key] = false;
    if (isSpace) game.keyboardFire = false;
  }

  function pauseGame() {
    if (!game || game.paused) return;
    game.paused = true;
    stopBackgroundMusic();
    const currentBoss=game.boss&&!game.boss.dead?game.boss:null;
    const currentBossDef=currentBoss?enemyDefs[currentBoss.type]:null;
    const bossLife=currentBoss&&currentBoss.maxHp>0
      ?Math.ceil(Math.max(0,Math.min(100,currentBoss.hp/currentBoss.maxHp*100))):0;
    const bossPauseCard=currentBoss&&ELITE_ENEMY_ICON_ORDER.includes(currentBoss.type)
      ?'<div class="pause-boss-preview"><span class="pause-boss-preview-icon">'+renderEliteEnemySprite(currentBoss.type,false)+'</span><div class="pause-boss-preview-copy"><small>CHEFE EM CAMPO</small><strong>'+escapeHtml(currentBossDef?currentBossDef.name:"Chefe")+'</strong></div><b class="pause-boss-preview-health">'+bossLife+'% de vida</b></div>'
      :'';
    showModal('<div class="modal"><div class="eyebrow">Pausa</div><h2>Respira um pouco.</h2><p>Letilça está segura por enquanto. A partida continua de onde parou.</p>'+bossPauseCard+'<div class="modal-actions"><button class="btn btn-secondary" data-modal-action="quit">Sair da partida</button><button class="btn btn-primary" data-modal-action="resume">Continuar</button></div></div>');
  }

  function showModal(html) {
    syncModalRootFullscreenHost();
    modalRoot.innerHTML = '<div class="modal-backdrop">' + html + '</div>';
    modalRoot.querySelectorAll("button").forEach(function(button){button.classList.add("in-game-btn");});
    modalRoot.querySelectorAll("[data-modal-action]").forEach(function (button) {
      button.addEventListener("click", function () {
        const action = button.dataset.modalAction;
        if (action === "resume") { modalRoot.innerHTML = ""; if (game) game.paused = false; ensureAudio(); }
        if (action === "quit") { stopGame(); setScreen("home"); }
      });
    });
  }

  function queueChoice() {
    if (!game || !game.running) return;
    pendingChoices += 1;
    if (!game.paused) showNextChoice();
  }

  function getChoiceOptions() {
    const shortSkillDescriptions={
      peony:"Pétalas de peônia orbitam Letilça e ferem inimigos próximos.",
      sunflower:"Um raio explode em uma área aleatória.",
      lily:"Desacelera inimigos próximos e recupera vida.",
      rose:"Espinhos causam dano e prendem inimigos.",
      igual:"Copia um inimigo, deixando Letilça igual a ele, e aumenta a velocidade de ataque em 30%.",
      fofoca:"Marca um inimigo e espalha a fofoca e o dano para os próximos.",
      sushi:"Arremessa sushis para todos os lados.",
      espresso:"Bebe um expresso e ganha +10% de velocidade de movimento.",
      fairy:"Pozinho mágico da Tinker Bell atinge os inimigos e reduz sua velocidade.",
      perfume:"Névoa cheirosa causa dano e desacelera inimigos.",
      rhinitis:"Espirro infecta inimigos e causa dano contínuo.",
      dryer:"Rajada de ar forte e barulhenta afasta os inimigos.",
      skateboard:"Aumenta a velocidade e derruba inimigos nas arrancadas.",
      tennis:"Bolinhas ricocheteiam e atingem vários inimigos.",
      sal:"Uma pitada exagerada de sal pode causar infarto nos inimigos e provocar dano crítico.",
      piercing:"+5% de dano dos projéteis e mais perfuração.",
      tears:"Inimigos derrotados explodem em lágrimas.",
      impactWave:"Ataques básicos geram uma onda que atinge inimigos alinhados.",
      boomerang:"Bumerangue atravessa inimigos e retorna.",
      stillWater:"Quando Letilça fica parada, ela bebe água e o dano dos ataques básicos aumenta.",
      pepper:"Ataques básicos deixam rastros de pimenta.",
      tsukiClaws:"Arranhões de Tsuki atingem inimigos em linha.",
      mirrorMakeup:"Chance de duplicar ataques direcionais.",
      bite:"Uma mordida automática atinge inimigos periodicamente.",
      pequi:"Molho causa dano e deixa uma poça venenosa.",
      dipirona:"Escudo bloqueia golpes periodicamente.",
      guardianSpirit:"Chance de refletir projéteis inimigos.",
      guacamole:"Abacate atravessa e atinge inimigos.",
      calmPatience:"Inimigos próximos ficam mais lentos.",
      batmanCape:"Teletransporta Letilça para um local seguro.",
      ansiedade:"Reduz a recarga do poder especial.",
      rivotril:"Deixa os monstros mais calmos, reduzindo sua velocidade em 50% por 5 segundos.",
      cuteGaze:"Um rostinho fofo que causa dano a quem olhar."
    };
    const skills=Object.keys(skillDefs).filter(function(id){
      return (game.skills[id]||0)<skillDefs[id].max;
    }).map(function(id){
      const skill=skillDefs[id];
      return {
        id:id,type:"skill",name:skill.name,icon:skill.icon,
        desc:shortSkillDescriptions[id]||skill.desc,
        rarity:skill.rarity,color:skill.color
      };
    });
    const glassesLevel=Math.max(0,Math.min(5,Number(game.basicAttackAreaLevel)||0));
    const nextGlassesLevel=glassesLevel+1;
    const glassesTotalBonus=20+(nextGlassesLevel-1)*13.75;
    const glassesBonusText=Number(glassesTotalBonus.toFixed(2)).toString().replace(".",",");
    const glassesOption=glassesLevel<5?[{id:"area",type:"stat",name:"Óculos de Grau",icon:"",desc:"+"+glassesBonusText+"% no tamanho e alcance dos ataques básicos.",rarity:"Comum"}]:[];
    const stats=[
      {id:"damage",type:"stat",name:"Treino de Pilates",icon:"",desc:"+20% de dano.",rarity:"Comum"},
      {id:"attackSpeed",type:"stat",name:"Barra de Chocolate",icon:"",desc:"+20% de velocidade de ataque.",rarity:"Comum"},
      ...glassesOption,
      {id:"hp",type:"stat",name:"Guaraná Zero",icon:"",desc:"+40 de vida máxima.",rarity:"Comum"},
      {id:"resistance",type:"stat",name:"Cobertor",icon:"",desc:"-22% de dano recebido.",rarity:"Comum"},
      {id:"magnet",type:"stat",name:"Encomenda da Shein",icon:"",desc:"+75 de alcance de coleta.",rarity:"Comum"}
    ];
    const instant=[
      {id:"chilique",type:"instant",name:"Chilique",icon:"",desc:"Elimina todos os monstros presentes no mapa.",rarity:"Épica",color:"#e99aa6"},
      {id:"fortune",type:"instant",name:"Sorte ou Azar",icon:"",desc:"50% de chance de ganhar +30% de dano ou perder 10% de velocidade.",rarity:"Épica",color:"#a8c98b"}
    ];
    if(game.player.hp<game.player.maxHp)instant.push({id:"medkit",type:"instant",name:"Kit Médico",icon:"",desc:"Recupera até 85 pontos de vida.",rarity:"Comum",color:"#ef9c9c"});
    const copy=skills.concat(stats,instant);
    if(save.testMode){
      // Destaca a habilidade recém-ajustada no topo da lista de teste.
      const gazeIndex=copy.findIndex(function(option){return option.id==="cuteGaze";});
      if(gazeIndex>0)copy.unshift(copy.splice(gazeIndex,1)[0]);
      return copy;
    }
    const options=[];
    const weight=function(option){
      let value=option.rarity==="Lendária"?.20:option.rarity==="Comum"?8:option.rarity==="Rara"?3.8:.85;
      if(hasWearable("olivia-pillow")&&(option.rarity==="Épica"||option.rarity==="Lendária"))value*=1.7;
      return value;
    };
    while(options.length<3&&copy.length){
      const total=copy.reduce(function(sum,item){return sum+weight(item);},0);
      let draw=Math.random()*total,index=0;
      for(;index<copy.length-1;index++){draw-=weight(copy[index]);if(draw<=0)break;}
      options.push(copy.splice(index,1)[0]);
    }
    return options;
  }

  async function showNextChoice(){
    if(!game||!game.running||game.paused||pendingChoices<=0)return;
    const activeGame=game;
    activeGame.paused=true;
    await Promise.all([loadSkillIconSheet(),loadChoiceArtworkSheet()]);
    if(game!==activeGame||!activeGame.running||!activeGame.paused)return;
    if(pendingChoices<=0){activeGame.paused=false;return;}
    const options=getChoiceOptions();
    if(!options.length){pendingChoices=0;game.paused=false;return;}
    const cards=options.map(function(option,index){
      const isSkill=option.type==="skill",isInstant=option.type==="instant",isGlasses=option.id==="area";
      const level=isSkill?(game.skills[option.id]||0)+1:isGlasses?(game.basicAttackAreaLevel||0)+1:null;
      const rarityClass=option.rarity==="Lendária"?"legendary":option.rarity==="Épica"?"epic":option.rarity==="Rara"?"rare":"common";
      return '<button class="level-choice-card in-game-btn rarity-'+rarityClass+'" data-choice="'+index+'">'+
        '<div class="level-card-top"><span class="level-rarity '+rarityClass+'">'+option.rarity+'</span>'+
        '<span class="level-type">'+(isInstant?"USO ÚNICO":isSkill?"HABILIDADE":"APRIMORAMENTO")+'</span></div>'+
        choiceArtwork(option)+'<div class="level-card-copy"><strong class="'+(option.id==="peony"?"peony-choice-name":"")+'">'+
        option.name+'</strong><p>'+option.desc+'</p></div><div class="level-card-footer"><span>'+
        (isInstant?"USO IMEDIATO":(isSkill||isGlasses)?"NÍVEL "+level:"ATÉ O FIM DA PARTIDA")+
        '</span><b>ESCOLHER</b></div></button>';
    }).join("");
    const testModeNote=save.testMode?'<p>Modo teste: escolha livremente entre todas as cartas disponíveis.</p>':'<p>Selecione uma melhoria para continuar a partida.</p>';
    const gridStyle=save.testMode?' style="max-height:62vh;overflow-y:auto;overscroll-behavior:contain;padding-right:8px;"':'';
    showModal('<div class="modal level-modal"><div class="level-modal-heading"><div><div class="eyebrow">NÍVEL '+
      game.level+' · EVOLUÇÃO</div><h2>Escolha uma habilidade.</h2>'+testModeNote+
      '</div></div>'+
      '<div class="level-choice-grid"'+gridStyle+'>'+cards+'</div></div>');
    const choiceBackdrop=modalRoot.querySelector(".modal-backdrop");
    if(choiceBackdrop)choiceBackdrop.classList.add("level-choice-backdrop");
    modalRoot.querySelectorAll("[data-choice]").forEach(function(button){
      button.addEventListener("click",function(){
        const chosen=options[Number(button.dataset.choice)];
        applyChoice(chosen);
        pendingChoices=Math.max(0,pendingChoices-1);
        modalRoot.innerHTML="";
        game.paused=false;
        if(chosen.id!=="fortune"&&chosen.id!=="batmanCape")toast(chosen.name+" adquirido!");
        if(pendingChoices>0)setTimeout(showNextChoice,180);
      });
    });
  }

    function applyChoice(option) {
    if (option.type === "instant") {
      if (option.id === "chilique") {
        const screamOrigin=getPlayerVisualPoint(0,0,PLAYER_BODY_CENTER_OFFSET_Y);
        game.effects.push({ type: "rageScream", x: screamOrigin.x, y: screamOrigin.y, radius: Math.max(BEACH.rx, BEACH.ry), life: 0.9, max: 0.9 });
        triggerPlayerAction("rageScream", 0.72);
        const previousBoss = game.boss;
        game.boss = null;
        game.enemies.slice().forEach(function(enemy) {
          if (enemy.dead) return;
          if (enemy.type === "fart") { enemy.dead = true; burst(enemy.x, enemy.y, "#a9c978", 8); }
          else damageEnemy(enemy, enemy.hp + 100000, 0);
        });
        if (previousBoss && !previousBoss.dead) game.boss = previousBoss;
        burst(game.player.x, game.player.y, "#f5c3dc", 40);
        playerSay("CHILIQUE! TODOS OS MONSTROS FORAM ELIMINADOS!");
      } else if (option.id === "medkit") {
        const healed = Math.min(85, game.player.maxHp - game.player.hp);
        game.player.hp += healed;
        const medkitOrigin=getPlayerVisualPoint(0,0,PLAYER_BODY_CENTER_OFFSET_Y);
        game.effects.push({ type: "medkit", x: medkitOrigin.x, y: medkitOrigin.y, radius: 58, life: 0.65, max: 0.65 });
        burst(game.player.x, game.player.y, "#f09b9e", 16);
        toast("Kit médico: +" + healed + " de vida.");
      } else if (option.id === "fortune") {
        if (Math.random() < 0.5) {
          game.stats.damage *= 1.3;
          game.fortuneOutcome = "luck"; playerSay("SORTE!"); toast("+30% de dano até o fim da partida.",4600);
        } else {
          game.stats.move *= 0.90;
          game.fortuneOutcome = "badLuck"; playerSay("AZAR!"); toast("-10% de velocidade até o fim da partida.",4600);
        }
      }
      return;
    }
    if (option.type === "skill") {
      game.skills[option.id] = (game.skills[option.id] || 0) + 1;
      if (!save.discoveries.includes(option.id)) save.discoveries.push(option.id);
      if (option.id === "batmanCape") { game.batmanCapeNextAt = game.elapsed + 45; triggerBatmanCapeTeleport(); }
      if (option.id === "rivotril") { game.nextRivotrilAt = game.elapsed + 30; toast("Rivotril adquirido: todos os monstros ficarão 50% mais lentos por 5 segundos a cada 30 segundos."); }
      if (option.id === "ansiedade") {
        game.specialCooldownReduction = Math.min(0.6,0.1+(game.skills.ansiedade||0)*0.1);
        const selectedSpecial=specialDefs[save.selectedSpecial||"bench"]||specialDefs.bench;
        if(Number.isFinite(game.specialLastUsedAt)){
          game.specialReadyAt=Math.max(game.elapsed,game.specialLastUsedAt+selectedSpecial.cooldown*(1-game.specialCooldownReduction));
        }
      }
      persist();
      return;
    }
    if (option.id === "damage") game.stats.damage *= 1.2;
    if (option.id === "attackSpeed") {game.stats.baseAttackSpeed=(game.stats.baseAttackSpeed||1)*1.2;game.stats.attackSpeed=game.stats.baseAttackSpeed;}
    if (option.id === "area") {
      game.basicAttackAreaLevel=Math.min(5,(game.basicAttackAreaLevel||0)+1);
      game.stats.basicAttackArea=1+.20+(game.basicAttackAreaLevel-1)*.1375;
    }
    if (option.id === "move") game.stats.move *= 1.07;
    if (option.id === "hp") { const hpBonus=40*((game.wearableMultipliers&&game.wearableMultipliers.maxHp)||1); game.player.maxHp += hpBonus; game.player.hp = Math.min(game.player.maxHp, game.player.hp + hpBonus); }
    if (option.id === "resistance") game.stats.resistance *= 0.78;
    if (option.id === "magnet") game.stats.magnet += 75;
  }

  function useSpecial() {
    if(!game||game.paused||!game.running||game.elapsed<game.specialReadyAt)return;
    const id=save.selectedSpecial||"bench",def=specialDefs[id]||specialDefs.bench;
    game.specialLastUsedAt=game.elapsed;
    game.specialReadyAt=game.elapsed+def.cooldown*(1-(game.specialCooldownReduction||0));
    const duration=id==="bench"?4.6:id==="badu"?5.2:id==="fiat500"?4.8:id==="invisibility"?6:id==="batman"?.5:4.2;
    const active={id:id,started:game.elapsed,duration:duration,until:game.elapsed+duration,nextPulse:game.elapsed};if(id==="invisibility"){active.lastSeenX=game.player.x;active.lastSeenY=game.player.y;}
    if(id==="barbie")active.angle=Math.atan2(game.player.facingY||1,game.player.facingX||0);
    if(id==="pasta"){active.plateX=game.player.x+(game.player.facingX||0)*82;active.plateY=game.player.y+(game.player.facingY||1)*82;}
    game.specialActive=active;triggerPlayerAction("special_"+id,id==="bench"?.82:.72);if(id==="badu")game.baduSlowUntil=game.elapsed+15;
    if(id==="fiat500"){
      const span=game.width+300,leftEdge=game.player.x-span/2,rightEdge=game.player.x+span/2,life=span/760*3+.8;game.carPass={x:leftEdge,y:game.player.y+26,vx:760,vy:0,life:life,maxLife:life,hit:[],phase:0,leftEdge:leftEdge,rightEdge:rightEdge,passesRemaining:3};
    }else if(id==="batman"){
      const ox=game.player.x,oy=game.player.y;let dest=null;
      for(let tries=0;tries<48&&!dest;tries++){
        const a=Math.random()*Math.PI*2,d=300+Math.random()*220;let x=ox+Math.cos(a)*d,y=oy+Math.sin(a)*d;
        const edge=Math.hypot(x/(BEACH.rx-110),y/(BEACH.ry-110));if(edge>.88){x*=.88/edge;y*=.88/edge;}
        if(game.enemies.every(function(e){return e.dead||Math.hypot(e.x-x,e.y-y)>Math.max(215,e.r+90);}))dest={x:x,y:y};
      }
      if(!dest){const near=nearestEnemy(),a=near?Math.atan2(oy-near.y,ox-near.x):Math.PI;dest={x:ox+Math.cos(a)*300,y:oy+Math.sin(a)*300};}
      game.effects.push({type:"batTeleport",x:ox,y:oy,toX:dest.x,toY:dest.y,radius:70,life:.55,max:.55});
      game.player.x=dest.x;game.player.y=dest.y;game.player.invulnerable=true;game.player.hurtUntil=game.elapsed+.8;
    }else{
      const ex=id==="pasta"?active.plateX:game.player.x,ey=id==="pasta"?active.plateY:game.player.y;
      game.effects.push({type:"special_"+id,x:ex,y:ey,angle:active.angle||0,radius:id==="barbie"?230:id==="pasta"?210:165,life:duration,max:duration});
    }
    playSpecialCue(id);
    if(id==="bench"){game.player.onStool=true;playerSay("BANQUINHO DA SUPERIORIDADE!");}
    else if(id==="badu")toast("Badu deixou todos os monstros 35% mais lentos por 15 segundos.");
    else if(id==="letisla")playerSay("NÃO ME CHAMA ASSIM!");
    else if(id==="pasta")playerSay("A MACARRONADA ESTÁ SERVIDA! OS MONSTROS ESTÃO VINDO!");
    else if(id==="barbie")playerSay("É HORA DO DESFILE! CAMINHE PELA PASSARELA.");
    else if(id==="batman")toast("A capa do Batman tirou Letilça do perigo!");
    else if(id==="invisibility")toast("Invisibilidade ativada por 6 segundos.");
    else if(id==="xoxo"){playerSay("XOXO!");toast("Fofoca espalhada.");}
    else if(id==="fiat500")playerSay("FIAT 500 NA PISTA! SAI DA FRENTE!");
    updateGameHud();
  }

  function recordIncomingDamage(type,amount){if(!game||!Number.isFinite(amount)||amount<=0)return;const key=type||"unknown";game.damageReceived=game.damageReceived||{};game.damageReceived[key]=(game.damageReceived[key]||0)+amount;}
  function recordEnvironmentalDamage(amount){if(!game||!Number.isFinite(amount)||amount<=0)return;game.environmentalDamage=(game.environmentalDamage||0)+amount;}
  function damageStatsMarkup(){
    const received=game.damageReceived||{};
    const receivedRows=Object.keys(received).filter(function(id){return received[id]>0;}).map(function(id){
      const def=enemyDefs[id],value=received[id];
      return {id:id,name:def?def.name:id,value:value};
    }).sort(function(a,b){return b.value-a.value;});
    const monsterTotal=receivedRows.reduce(function(sum,row){return sum+row.value;},0);
    const environmental=Math.max(0,Number(game.environmentalDamage)||0);
    const totalReceived=monsterTotal+environmental;
    const dealt=Math.max(0,Number(game.damageDealt)||0);
    const formatNumber=function(value){return Math.round(Number(value)||0).toLocaleString("pt-BR");};
    const damageBySkill=game.damageBySkill||{};
    const sourceNames={attack:(attackDefs[save.selectedAttack||"taylor"]||attackDefs.taylor).name,impactWave:skillDefs.impactWave.name,tears:skillDefs.tears.name};
    const sourceRows=Object.keys(damageBySkill).filter(function(id){return damageBySkill[id]>0;}).map(function(id){
      return {id:id,name:sourceNames[id]||(skillDefs[id]&&skillDefs[id].name)||id,value:damageBySkill[id]};
    }).sort(function(a,b){return b.value-a.value;});
    const trackedTotal=sourceRows.reduce(function(sum,row){return sum+row.value;},0);
    const otherDamage=Math.max(0,dealt-trackedTotal);
    if(otherDamage>1)sourceRows.push({id:"other",name:"Outros poderes e efeitos",value:otherDamage});
    sourceRows.sort(function(a,b){return b.value-a.value;});
    const maxSource=sourceRows.length?sourceRows[0].value:1;
    const sourceMarkup=sourceRows.length?sourceRows.map(function(row){
      const width=Math.max(2,Math.min(100,row.value/maxSource*100));
      return '<div class="run-report-bar-row"><div class="run-report-bar-label"><span>'+escapeHtml(row.name)+'</span><strong>'+formatNumber(row.value)+'</strong></div><div class="run-report-bar-track"><i style="width:'+width.toFixed(1)+'%"></i></div></div>';
    }).join(""):'<p class="run-report-empty">Nenhuma habilidade causou dano contabilizado nesta partida.</p>';
    const maxIncoming=Math.max(1,monsterTotal,environmental);
    const incomingMarkup=receivedRows.map(function(row){
      const width=Math.max(2,Math.min(100,row.value/maxIncoming*100));
      const def=enemyDefs[row.id];
      return '<div class="run-report-bar-row"><div class="run-report-bar-label"><span>'+escapeHtml(row.name)+(def&&def.boss?' <small>CHEFE</small>':'')+'</span><strong>'+formatNumber(row.value)+'</strong></div><div class="run-report-bar-track received"><i style="width:'+width.toFixed(1)+'%"></i></div></div>';
    }).join("");
    const environmentMarkup=environmental>0?'<div class="run-report-bar-row"><div class="run-report-bar-label"><span>Ambiente e perigos do mapa</span><strong>'+formatNumber(environmental)+'</strong></div><div class="run-report-bar-track environmental"><i style="width:'+Math.max(2,Math.min(100,environmental/maxIncoming*100)).toFixed(1)+'%"></i></div></div>':'';
    const skillRows=Object.keys(game.skills||{}).filter(function(id){return game.skills[id]>0&&skillDefs[id];}).map(function(id){
      return {id:id,name:skillDefs[id].name,level:game.skills[id]};
    }).sort(function(a,b){return b.level-a.level||a.name.localeCompare(b.name);});
    const skillMarkup=skillRows.length?skillRows.map(function(row){
      return '<span class="run-report-chip">'+escapeHtml(row.name)+' <b>NV. '+row.level+'</b></span>';
    }).join(""):'<span class="run-report-empty">Nenhuma carta de habilidade adquirida.</span>';
    const equipped=Object.keys(wearableSlotLabels).map(function(slot){
      const item=getWearable(game.equipment&&game.equipment[slot]);
      return item?{slot:wearableSlotLabels[slot],name:item.name}:null;
    }).filter(Boolean);
    const equipmentMarkup=equipped.length?equipped.map(function(item){
      return '<span class="run-report-chip">'+escapeHtml(item.slot)+': <b>'+escapeHtml(item.name)+'</b></span>';
    }).join(""):'<span class="run-report-empty">Nenhum equipamento equipado.</span>';
    const attack=(attackDefs[save.selectedAttack||"taylor"]||attackDefs.taylor).name;
    const largestSource=receivedRows.length&&receivedRows[0].value>=environmental?receivedRows[0].name:(environmental>0?"Ambiente e perigos do mapa":"Nenhuma fonte de dano");
    return '<section class="run-report-detail">'+
      '<div class="run-report-section-head"><div><span class="eyebrow">BALANÇO DE COMBATE</span><h3>Como foi a batalha</h3></div><span class="run-report-mini-total">DANO RECEBIDO: '+formatNumber(totalReceived)+'</span></div>'+
      '<div class="run-report-combat-cards">'+
        '<article class="run-report-combat-card dealt"><small>DANO CAUSADO</small><strong>'+formatNumber(dealt)+'</strong><span>Todo o dano efetivamente aplicado aos inimigos.</span></article>'+
        '<article class="run-report-combat-card taken"><small>DANO RECEBIDO</small><strong>'+formatNumber(totalReceived)+'</strong><span>Monstros: '+formatNumber(monsterTotal)+' · Ambiente: '+formatNumber(environmental)+'</span></article>'+
        '<article class="run-report-combat-card threat"><small>MAIOR AMEAÇA</small><strong>'+escapeHtml(largestSource)+'</strong><span>Maior origem de dano recebido nesta partida.</span></article>'+
      '</div>'+
      '<div class="run-report-columns">'+
        '<article class="run-report-panel"><div class="run-report-panel-heading"><h4>Dano causado por habilidade</h4><small>Valores reais registrados durante a partida</small></div>'+sourceMarkup+'</article>'+
        '<article class="run-report-panel"><div class="run-report-panel-heading"><h4>De onde veio o dano recebido</h4><small>Distribuição por inimigo e ambiente</small></div>'+(incomingMarkup+environmentMarkup||'<p class="run-report-empty">Letilça não recebeu dano nesta partida.</p>')+'</article>'+
      '</div>'+
      '<div class="run-report-build-grid">'+
        '<article class="run-report-panel"><div class="run-report-panel-heading"><h4>Habilidades escolhidas</h4><small>Ataque equipado: '+escapeHtml(attack)+'</small></div><div class="run-report-chips">'+skillMarkup+'</div></article>'+
        '<article class="run-report-panel"><div class="run-report-panel-heading"><h4>Equipamentos usados</h4><small>Itens ativos durante a partida</small></div><div class="run-report-chips">'+equipmentMarkup+'</div></article>'+
      '</div>'+
      '<p class="run-report-footnote">O dano causado inclui ataques e efeitos rastreados. “Outros poderes e efeitos” reúne fontes não classificadas individualmente. O dano recebido considera o valor efetivamente descontado da vida.</p>'+
    '</section>';
  }

  function finishGame() {
    if (!game || !game.running) return;
    if(save.testMode&&!game.testReviveDisabled){
      game.paused=true;
      stopBackgroundMusic();
      showModal('<div class="modal"><div class="eyebrow">MODO TESTE</div><h2>Letilça caiu, mas o teste continua.</h2><p>Renasça com a vida completa ou encerre esta partida.</p><div class="modal-actions"><button class="btn btn-secondary" data-test-action="end">Encerrar partida</button><button class="btn btn-primary" data-test-action="revive">Renascer</button></div></div>');
      const reviveButton=modalRoot.querySelector('[data-test-action="revive"]');
      const endButton=modalRoot.querySelector('[data-test-action="end"]');
      if(reviveButton)reviveButton.addEventListener("click",function(){
        if(!game||!game.running)return;
        game.player.hp=game.player.maxHp;
        game.player.hurtUntil=game.elapsed+2;
        game.player.invulnerable=true;
        modalRoot.innerHTML="";
        game.paused=false;
        toast("Letilça renasceu com a vida completa.");
      });
      if(endButton)endButton.addEventListener("click",function(){
        if(!game||!game.running)return;
        game.testReviveDisabled=true;
        modalRoot.innerHTML="";
        game.paused=false;
        finishGame();
      });
      return;
    }
    game.running = false;
    game.paused = true;
    stopBackgroundMusic();
    const earned = Math.max(0, game.runCoins);
    save.totalKills += game.kills;
    save.bestRunKills = Math.max(Number(save.bestRunKills)||0,game.kills);
    save.runs += 1;
    if (game.isBonusRun) save.nextBonusRunAt = save.runs + 8 + Math.floor(Math.random() * 8);
    save.bestTime = Math.max(save.bestTime, game.elapsed);
    recordMapSurvival(game.mapId,game.elapsed);
    checkVoucherUnlocks();
    persist();
    const result = {
      time: formatTime(game.elapsed), kills: game.kills, coins: earned,
      level: game.level, bosses: game.bossesDefeated||0
    };
    showModal('<div class="modal run-result-modal"><div class="run-result-heading"><div class="eyebrow">RELATÓRIO DA PARTIDA</div><h2>Uma aventura e tanto.</h2><p>Veja os resultados, as ameaças enfrentadas e o desempenho de cada habilidade.</p></div><div class="run-summary run-summary-extended"><div><small>Tempo sobrevivido</small><strong>' + result.time + '</strong></div><div><small>Nível alcançado</small><strong>' + result.level + '</strong></div><div><small>Monstros derrotados</small><strong>' + result.kills + '</strong></div><div><small>Chefes derrotados</small><strong>' + result.bosses + '</strong></div><div><small>Moedas conquistadas</small><strong>' + result.coins + ' ✦</strong></div></div><p class="run-result-record">Melhor tempo registrado: <strong>' + formatTime(save.bestTime) + '</strong></p>'+damageStatsMarkup()+'<div class="modal-actions"><button class="btn btn-secondary" data-modal-action="quit">Voltar ao início</button><button class="btn btn-primary" data-modal-action="retry">Jogar novamente</button></div></div>');
     const resultBackdrop=modalRoot.querySelector(".modal-backdrop");
     if(resultBackdrop)resultBackdrop.classList.add("run-result-backdrop");
    modalRoot.querySelectorAll("[data-modal-action]").forEach(function (button) {
      button.addEventListener("click", function () {
        if (button.dataset.modalAction === "quit") { stopGame(); setScreen("home"); }
        if (button.dataset.modalAction === "retry") { modalRoot.innerHTML = ""; stopGame(); setScreen("prep"); startGameFromPrep(); }
      });
    });
  }

  function startGameFromPrep() {
    screen = "game";
    renderGame();
    document.querySelectorAll(".nav-link").forEach(function (button) { button.classList.toggle("active", button.dataset.screen === "prep"); });
  }

  function gameLoop(timestamp) {
    if (!game || !game.running) return;
    if (!game.lastFrame) game.lastFrame = timestamp;
    const dt = Math.min(0.04, Math.max(0, (timestamp - game.lastFrame) / 1000));
    game.lastFrame = timestamp;
    if (!game.paused) updateGame(dt);
    drawGame();
    game.raf = requestAnimationFrame(gameLoop);
  }

  function updateGame(dt) {
    game.elapsed += dt;
    const player = game.player;
    game.environment=environmentForTime(game.elapsed);updateNightTransition(dt);updateMapUnlockProgress();checkVoucherUnlocks();
    if (player.hp > 0 && game.elapsed >= game.nextNaturalRegen) {
      player.hp = Math.min(player.maxHp, player.hp + 1);
      game.nextNaturalRegen = game.elapsed + 5;
    }
    game.shotTimer = Math.max(0, game.shotTimer - dt);
    game.autoTimer = Math.max(0, game.autoTimer - dt);
    game.uiTimer -= dt;

    if (game.elapsed >= game.nextMinute) {
      game.nextMinute += 45;
      queueChoice();
    }
    if (game.elapsed >= game.nextBoss) {
      spawnBoss();
      game.nextBoss += 240;
    }

    let mx = 0, my = 0;
    if (game.keys.w || game.keys.arrowup) my -= 1;
    if (game.keys.s || game.keys.arrowdown) my += 1;
    if (game.keys.a || game.keys.arrowleft) mx -= 1;
    if (game.keys.d || game.keys.arrowright) mx += 1;
    if (game.joystick) { mx += game.joystick.x; my += game.joystick.y; }
    if(game.specialActive&&game.specialActive.id==="barbie"&&game.elapsed<game.specialActive.until){mx=Math.cos(game.specialActive.angle);my=Math.sin(game.specialActive.angle);}
    const moving = Math.hypot(mx, my) > 0.08;
    if (moving && game.specialActive && game.specialActive.id === "bench") {
      game.specialActive = null;
      player.onStool = false;
      game.effects = game.effects.filter(function(effect){ return effect.type !== "special_bench"; });
    }
    const immobilized = (player.onStool && game.specialActive && game.specialActive.id === "bench" && game.elapsed < game.specialActive.until) || game.elapsed < (player.stunnedUntil || 0);
    if (moving && !immobilized) {
      const len = Math.hypot(mx, my) || 1;
      const oldX = player.x, oldY = player.y;
       const riverFlow=game.mapId==="farm"?getFarmRiverFlow(player.x,player.y):null;
       const riverAlignment=riverFlow?(mx/len)*riverFlow.x+(my/len)*riverFlow.y:0;
       const riverCurrentMultiplier=riverFlow?(riverAlignment>.45?1.3:riverAlignment<-.45?.45:1):1;
      const coffeeSpeed = game.elapsed < (game.espressoBoostUntil || 0) ? (game.espressoBoostMultiplier || 1) : 1;
      const skateLevel=game.skills.skateboard||0;
      const skateSpeed=skateLevel?1+skateLevel*.055:1;
      const skateDash=game.elapsed<(game.skateBoostUntil||0)?(game.skateBoostMultiplier||1):1;
      const espressoPassive=1+(game.skills.espresso||0)*.10;
      const soapBubbleSlow=game.effects.some(function(effect){return effect.type==="soapBubbleTrail"&&effect.life>0&&Math.hypot(player.x-effect.x,player.y-effect.y)<=(effect.radius||42)+player.r;})?.55:1;
      const statusSlow=(game.elapsed<(player.soapSlowUntil||0)?.68:1)*(game.elapsed<(player.nauseaUntil||0)?.72:1)*(game.elapsed<(player.bottleSlowUntil||0)?.62:1)*soapBubbleSlow;
      const ciciSpeed=game.specialActive&&game.specialActive.id==="ciciSkates"&&game.elapsed<game.specialActive.until?1.82:1;
      const heatPenalty=game.environment.hot&&!hasWearable("bune-cap")?.85:1;const zoneHeatPenalty=isPlayerInClimateZone("hot")?.85:1;const coldBonus=game.environment.cold&&hasWearable("snow-globe")?1.15:1;const waterBonus=isPlayerInWaterZone()&&hasWearable("wakeboard")?1.3:1;const inFarmSpring=game.mapId==="farm"&&game.waterZones.some(function(zone){return Math.hypot(player.x-zone.x,player.y-zone.y)<=zone.r;});const waterSlow=inFarmSpring&&!riverFlow?.68:1;
       const moveSpeed = game.stats.move * coffeeSpeed * espressoPassive * skateSpeed * skateDash * statusSlow * ciciSpeed * heatPenalty * zoneHeatPenalty * coldBonus * waterBonus * waterSlow * riverCurrentMultiplier;
      const moveX=mx/len*moveSpeed*dt,moveY=my/len*moveSpeed*dt;
      const resolved=resolveBeachPlayerPosition(oldX+moveX,oldY+moveY,oldX,oldY,player.r);
      player.x=resolved.x;player.y=resolved.y;
      clampPlayerToBeach(player);
      player.walking = Math.hypot(player.x-oldX, player.y-oldY) > 0.1;
      if (player.walking) {
        player.walkTime += dt * 12.5;
        // Remove pequenas inclinações residuais do joystick para preservar
        // movimentos cardinais realmente verticais ou horizontais.
        let facingX = mx / len;
        let facingY = my / len;
        if (Math.abs(facingX) < 0.16) facingX = 0;
        if (Math.abs(facingY) < 0.16) facingY = 0;
        const facingLen = Math.hypot(facingX, facingY) || 1;
        player.facingX = facingX / facingLen;
        player.facingY = facingY / facingLen;
      }
    } else player.walking = false;

    updateMapHazards();
    if (game.elapsed >= player.hurtUntil) player.invulnerable = false;
    if(game.canvas)game.canvas.classList.toggle("status-blur",game.elapsed<(player.blurUntil||0));
    if (game.specialActive && game.elapsed >= game.specialActive.until) {
      if (game.specialActive.id === "bench") player.onStool = false;
      game.specialActive = null;
    }

    updateSpecial(dt);
    updateBasicAttack(dt);
    updateClones(dt);
    updateSkills(dt);
    spawnEnemies(dt);
    updateEnemies(dt);
    updateMonsterSpeech();
    updateCarPass(dt);
    updateProjectiles(dt);
    spawnRestaurantFood();
    updatePickups(dt);
    updateEffects(dt);
    updateParticles(dt);
    game.enemies = game.enemies.filter(function (enemy) { return !enemy.dead; });

    if (player.hp <= 0) { player.hp = 0; finishGame(); }
    if (game.uiTimer <= 0) { updateGameHud(); game.uiTimer = 0.12; }
  }

  function updateBasicAttack(dt) {
    const id = save.selectedAttack || "taylor";
    const p = game.player;
    const manual = game.mouseDown || game.keyboardFire || game.touchFire;
    if (id === "taylor" && manual && game.shotTimer <= 0) {
      fireProjectile("note", 310, 8, 7, "#f7acd0", 5, 0);
      if(game.skills.pepper)createPepperTrail(Math.atan2(game.aim.y,game.aim.x));
      game.shotTimer = 0.22 / (game.stats.attackSpeed * 0.9);
    }
    if (id === "zoltraak" && manual && game.shotTimer <= 0) {
      const angle = Math.atan2(game.aim.y, game.aim.x);
      const attackAreaScale=(game.stats.area||1)*(game.stats.basicAttackArea||1);
      const sealOrigin=getPlayerVisualPoint(angle,30,PLAYER_HAND_ORIGIN_OFFSET_Y);
      game.effects.push({ type: "zoltraakSeal", x: sealOrigin.x, y: sealOrigin.y, angle: angle, radius: 48*attackAreaScale, life: 0.46, max: 0.46 });
      fireProjectile("zoltraak", 205, 42, 18, "#b7a5ef", 7, 58, angle);
      if(game.skills.pepper)createPepperTrail(angle);
      game.shotTimer = 1.3 / game.stats.attackSpeed;
    }
    if (id === "pingpong" && manual && game.shotTimer <= 0) {
      const angle = Math.atan2(game.aim.y, game.aim.x);
      const speed = 820;
      const pingOrigin=getPlayerVisualPoint(angle,22,PLAYER_HAND_ORIGIN_OFFSET_Y);
      const pingShot={
        x:pingOrigin.x,y:pingOrigin.y,
        vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,
        speed:speed,damage:8*game.stats.damage*stillWaterDamageMultiplier()*(1+(game.skills.piercing||0)*.05),radius:6*game.stats.area*(game.stats.basicAttackArea||1),
        color:"#e9f1a3",type:"pingpong",life:4.7*(game.stats.range||1),bounces:9,areaScale:(game.stats.area||1)*(game.stats.basicAttackArea||1),
        hitEnemies:[],basicAttack:true
      };
      game.projectiles.push(pingShot);
      const mirrorLevel=game.skills.mirrorMakeup||0;
      const mirrorChance=Math.min(.80,.25+(mirrorLevel-1)*.1375)*skillDamageScale("mirrorMakeup",mirrorLevel);
      if(mirrorLevel>0&&Math.random()<mirrorChance){
        const mirrorOrigin=getPlayerVisualPoint(angle+Math.PI,22,PLAYER_HAND_ORIGIN_OFFSET_Y);
        game.projectiles.push(Object.assign({},pingShot,{
          x:mirrorOrigin.x,y:mirrorOrigin.y,
          vx:-pingShot.vx,vy:-pingShot.vy,hitEnemies:[],mirrorEcho:true
        }));
        const mirrorServeOrigin=getPlayerVisualPoint(angle+Math.PI,0,PLAYER_HAND_ORIGIN_OFFSET_Y);
        game.effects.push({type:"pingpongServe",x:mirrorServeOrigin.x,y:mirrorServeOrigin.y,angle:angle+Math.PI,radius:30*(game.stats.area||1)*(game.stats.basicAttackArea||1),life:.25,max:.25});
      }
      const serveOrigin=getPlayerVisualPoint(angle,0,PLAYER_HAND_ORIGIN_OFFSET_Y);
      game.effects.push({ type: "pingpongServe", x: serveOrigin.x, y: serveOrigin.y, angle: angle, radius: 30*(game.stats.area||1)*(game.stats.basicAttackArea||1), life: 0.25, max: 0.25 });
      triggerPlayerAction("singShot", 0.28, angle);
      playPingPongRacketSound();
      if (game.skills.pepper) createPepperTrail(angle);
      game.shotTimer = 0.5 / game.stats.attackSpeed;
    }
    if (id === "water" && game.autoTimer <= 0) {
      triggerPlayerAction("waterSpin", 0.58);
      const radius = 105 * game.stats.area * (game.stats.range||1);
      const ringOrigin=getPlayerVisualPoint(0,0,PLAYER_BODY_CENTER_OFFSET_Y);
      game.effects.push({ type: "waterRing", x: ringOrigin.x, y: ringOrigin.y, radius: radius, life: 0.48, max: 0.48 });
      playSkillCue("water");
      game.enemies.forEach(function (enemy) {
        if (Math.hypot(enemy.x - p.x, enemy.y - p.y) < radius + enemy.r) damageEnemy(enemy, 15 * game.stats.damage, 70, false, "attack");
      });
      if(game.skills.pepper)createPepperTrail(Math.atan2(game.aim.y,game.aim.x));
      game.autoTimer = 1.45 / game.stats.attackSpeed;
    }
    if (id === "clones") {
      if (game.cloneCast) {
        game.cloneCast.life -= dt;
        if (game.cloneCast.life <= 0) {
          const target = nearestEnemy();
          if (target) {
            const baseAngle = Math.atan2(target.y - p.y, target.x - p.x);
            [-1, 1].forEach(function (side) {
              const sideAngle = baseAngle + side * 1.12;
              const clone = { x: p.x + Math.cos(sideAngle) * 31, y: p.y + Math.sin(sideAngle) * 31, side: side, angle: sideAngle, life: 0.92, maxLife: 0.92, alpha: 0.72 };
              game.clones.push(clone);
              const aim = Math.atan2(target.y - clone.y, target.x - clone.x);
              fireProjectile("kunai", 345, 30, 8, "#b9a5e8", 6, 0, aim, { x: clone.x, y: clone.y });
              if(game.projectiles.length)game.projectiles[game.projectiles.length-1].basicAttack=true;
              if(game.skills.pepper)createPepperTrail(aim,clone);
            });
            const cloneBurstOrigin=getPlayerVisualPoint(0,0,PLAYER_BODY_CENTER_OFFSET_Y);
            game.effects.push({ type: "cloneBurst", x: cloneBurstOrigin.x, y: cloneBurstOrigin.y, radius: 62, life: 0.46, max: 0.46 });
            triggerPlayerAction("jutsuRelease", 0.34, baseAngle);
            playCloneAppearSound();
          }
          game.cloneCast = null;
        }
      }
      if (!game.cloneCast && game.autoTimer <= 0) {
        const target = nearestEnemy();
        if (target) {
          const jutsuAngle = Math.atan2(target.y - p.y, target.x - p.x);
          game.cloneCast = { life: 0.72, maxLife: 0.72, angle: jutsuAngle };
          triggerPlayerAction("jutsu", 0.72, jutsuAngle);
          const jutsuOrigin=getPlayerVisualPoint(0,0,PLAYER_BODY_CENTER_OFFSET_Y);
          game.effects.push({ type: "jutsu", x: jutsuOrigin.x, y: jutsuOrigin.y, radius: 58, life: 0.72, max: 0.72 });
          playJutsuSound();
        }
        game.autoTimer = 1.78 / game.stats.attackSpeed;
      }
    }
  }

  function updateClones(dt) {
    if (!game.clones || !game.clones.length) return;
    game.clones.forEach(function (clone) {
      clone.life -= dt;
      const age = clone.maxLife - clone.life;
      const angle = clone.angle + Math.sin(age * 7 + clone.side) * 0.08;
      const radius = 29 + Math.sin(age * 11) * 4;
      clone.x = game.player.x + Math.cos(angle) * radius;
      clone.y = game.player.y + Math.sin(angle) * radius;
      clone.alpha = Math.min(0.74, clone.life / 0.18 * 0.74);
    });
    game.clones = game.clones.filter(function (clone) { return clone.life > 0; });
  }

  function fireProjectile(type, speed, damage, radius, color, pierce, splash, forcedAngle, originPoint) {
    const angle = typeof forcedAngle === "number" ? forcedAngle : Math.atan2(game.aim.y, game.aim.x);
    const origin = originPoint || game.player;
    game.projectiles.push({
      x: origin.x + Math.cos(angle) * 23,
      y: origin.y + Math.sin(angle) * 23 + PLAYER_HAND_ORIGIN_OFFSET_Y,
      vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
      damage: damage * game.stats.damage, radius: radius * game.stats.area, color: color,
      type: type, life: (2.5 + (game.skills.piercing||0)*.62) * (game.stats.range||1), pierce: pierce + (game.skills.piercing||0), splash: splash * game.stats.area, areaScale: game.stats.area
    });
    if (!originPoint && type === "note") {
      game.singingUntil = game.elapsed + 0.24;
      triggerPlayerAction("singShot", 0.28, angle);
      playTaylorSongHit();
    } else if (!originPoint && type === "zoltraak") {
      triggerPlayerAction("arcaneShot", 0.66, angle);
      playZoltraakSound();
    } else if (type === "clone") playTone(580,.09,"sine",.016,0);
    else if (!originPoint && type === "sushi") {
      triggerPlayerAction("sushiToss", 0.38, angle);
      playSushiSound();
    }
  }

  function canEmitPepperSpray(){
    if(!game)return false;
    const now=game.elapsed||0;
    if(now<(game.nextPepperSprayAt||0))return false;
    game.nextPepperSprayAt=now+.25;
    return true;
  }
  function createPepperTrail(angle,originPoint,custom){
    const level=game.skills.pepper||0;if(!level||!canEmitPepperSpray())return;
    const p=game.player;
    const origin=custom&&originPoint?originPoint:
      originPoint
        ? {x:originPoint.x+Math.cos(angle)*16,y:originPoint.y+Math.sin(angle)*16+PLAYER_HAND_ORIGIN_OFFSET_Y}
        : getPlayerVisualPoint(angle,16,PLAYER_HAND_ORIGIN_OFFSET_Y);
    const options=custom||{},length=(options.length||175+level*33)*1.25,life=options.life||2.2+level*.28;
    game.effects.push({type:"pepperTrail",x:origin.x,y:origin.y,angle:angle,length:length,width:options.width||17+level*3,life:life,max:life,nextTick:game.elapsed+.12,style:options.style||null});
    if(!custom)game.effects.push({type:"pepperSprayBurst",x:origin.x,y:origin.y,angle:angle,radius:length,life:.38,max:.38});
  }
  function createPepperArc(x,y,radius,angle,arc){
    const level=game.skills.pepper||0;if(!level||!canEmitPepperSpray())return;
    const life=.95+level*.12;
    game.effects.push({type:"pepperArc",x:x,y:y,radius:radius*1.25,angle:angle,arc:arc||Math.PI/2,life:life,max:life,nextTick:game.elapsed+.08});
  }

    function triggerBatmanCapeTeleport(){
    if(!game||!game.player)return;
    const p=game.player,ox=p.x,oy=p.y;let dest=null;
    for(let tries=0;tries<48&&!dest;tries++){
      const a=Math.random()*Math.PI*2,d=300+Math.random()*220;let x=ox+Math.cos(a)*d,y=oy+Math.sin(a)*d;
      const edge=Math.hypot(x/(BEACH.rx-110),y/(BEACH.ry-110));if(edge>.88){x*=.88/edge;y*=.88/edge;}
      if(game.enemies.every(function(e){return e.dead||Math.hypot(e.x-x,e.y-y)>Math.max(215,e.r+90);}))dest={x:x,y:y};
    }
    if(!dest){const near=nearestEnemy(),a=near?Math.atan2(oy-near.y,ox-near.x):Math.PI;dest={x:ox+Math.cos(a)*300,y:oy+Math.sin(a)*300};}
    game.effects.push({type:"batTeleport",x:ox,y:oy,toX:dest.x,toY:dest.y,radius:70,life:.55,max:.55});
    triggerPlayerAction("batTeleport",.42,Math.atan2(dest.y-oy,dest.x-ox));
    p.x=dest.x;p.y=dest.y;p.invulnerable=true;p.hurtUntil=game.elapsed+.8;
    playSpecialCue("batman");burst(p.x,p.y,"#aeb7d8",14);toast("A Capa do Batman te teletransportou para longe dos monstros!");
  }

function updateSkills(dt) {
    const p = game.player;
    if(game.skills.rivotril){
      if(!Number.isFinite(game.nextRivotrilAt))game.nextRivotrilAt=game.elapsed+30;
      if(game.elapsed>=game.nextRivotrilAt){
        game.rivotrilSlowUntil=game.elapsed+5;
        game.nextRivotrilAt=game.elapsed+30;
        triggerPlayerAction("rivotril",.34,Math.atan2(p.facingY||game.aim.y,p.facingX||game.aim.x));
        playerSay("RIVOTRIL!");
        toast("Todos os monstros estão 50% mais lentos por 5 segundos.");
        burst(p.x,p.y,"#cbb5e8",18);
      }
    }
    if((Number(game.skills.batmanCape)||0)>0){if(!Number.isFinite(game.batmanCapeNextAt))game.batmanCapeNextAt=game.elapsed+45;if(game.elapsed>=game.batmanCapeNextAt){triggerBatmanCapeTeleport();game.batmanCapeNextAt=game.elapsed+45;}}

    if(hasWearable("dirty-foot")){if(p.walking&&game.elapsed>=game.nextDirtyFootTrail){game.effects.push({type:"dirtyFootTrail",x:p.x,y:p.y,radius:31,life:2.6,max:2.6,nextTick:game.elapsed+.1});game.nextDirtyFootTrail=game.elapsed+.34;}game.effects.forEach(function(trail){if(trail.type!=="dirtyFootTrail"||game.elapsed<(trail.nextTick||0))return;game.enemies.forEach(function(enemy){if(!enemy.dead&&Math.hypot(enemy.x-trail.x,enemy.y-trail.y)<trail.radius+enemy.r)damageEnemy(enemy,12*game.stats.damage,2);});trail.nextTick=game.elapsed+.48;});}
    if(hasWearable("autism-lanyard")){
      if(!Number.isFinite(game.nextWearableDinoAt))game.nextWearableDinoAt=2.4;
      if(game.elapsed>=game.nextWearableDinoAt){
        const target=nearestEnemy();
        const facing=Math.atan2(p.facingY||0,p.facingX||1);
        const x=target?target.x:p.x+Math.cos(facing)*86;
        const y=target?target.y:p.y+Math.sin(facing)*86;
        game.effects.push({type:"wearableDinosaur",x:x,y:y,radius:104,life:1.45,max:1.45,phase:Math.random()*Math.PI*2});
        game.enemies.forEach(function(enemy){
          if(!enemy.dead&&Math.hypot(enemy.x-x,enemy.y-y)<94+enemy.r)damageEnemy(enemy,47.6*game.stats.damage,18);
        });
        burst(x,y,"#a9c77c",16);
        game.nextWearableDinoAt=game.elapsed+7.5;
      }
    }
    const perfumeLevel=game.skills.perfume||0;
    if(perfumeLevel){
      if(p.walking){
        const last=game.perfumeTrailPoint;
        if(!last||Math.hypot(p.x-last.x,p.y-last.y)>=14){
          const life=6.2+perfumeLevel*.9;
          game.effects.push({type:"perfumeTrail",x:p.x-(p.facingX||0)*8,y:p.y-(p.facingY||0)*8,radius:(29+perfumeLevel*5.4)*1.2*game.stats.area,life:life,max:life,nextTick:game.elapsed+.08,phase:Math.random()*6});
          game.perfumeTrailPoint={x:p.x,y:p.y};
          if(game.elapsed>(game.perfumeCueAt||0)){
            playSkillCue("perfume");
            if(!p.actionMotion||game.elapsed-p.actionMotion.started>=p.actionMotion.duration){
              triggerPlayerAction("perfumeCast",.30,Math.atan2(p.facingY||0,p.facingX||1));
            }
            game.perfumeCueAt=game.elapsed+.8;
          }
        }
      }else game.perfumeTrailPoint={x:p.x,y:p.y};
      game.effects.forEach(function(trail){
        if(trail.type!=="perfumeTrail")return;
        trail.phase=(trail.phase||0)+dt*2.4;
        if(game.elapsed>=(trail.nextTick||0)){
          game.enemies.forEach(function(enemy){
            if(!enemy.dead&&Math.hypot(enemy.x-trail.x,enemy.y-trail.y)<trail.radius+enemy.r&&game.elapsed-(enemy.perfumeTrailHit||-99)>.42){
              enemy.perfumeTrailHit=game.elapsed;
              damageEnemy(enemy,(7+perfumeLevel*2.6)*2*game.stats.damage*skillDamageScale("perfume",perfumeLevel),5,false,"perfume");
              enemy.perfumeSlowUntil=Math.max(enemy.perfumeSlowUntil||0,game.elapsed+.65+perfumeLevel*.1);
              enemy.perfumeSlowFactor=Math.min(enemy.perfumeSlowFactor||1,.30);
            }
          });
          trail.nextTick=game.elapsed+.34;
        }
      });
    }

    const rhinitisLevel=game.skills.rhinitis||0;
    game.rhinitisChains=(game.rhinitisChains||[]).filter(function(chain){return game.elapsed-chain.startedAt<22;});
    if(rhinitisLevel){
      game.enemies.forEach(function(enemy){
        if(enemy.dead||game.elapsed>=(enemy.rhinitisUntil||0))return;
        const level=enemy.rhinitisLevel||rhinitisLevel;
        if(game.elapsed>=(enemy.rhinitisNextTick||0)){
          damageEnemy(enemy,(5+level*2.35)*1.25*game.stats.damage*skillDamageScale("rhinitis",level),2,false,"rhinitis");
          enemy.rhinitisNextTick=game.elapsed+.56;
          burst(enemy.x,enemy.y,"#b4d58f",3);
        }
        if(game.elapsed>=(enemy.rhinitisSpreadAt||0)){
          const wave=enemy.rhinitisWave;
          const spreadRadius=(82+level*12)*game.stats.area;
          const spreadTargets=game.enemies.filter(function(other){
            return !other.dead&&other.type!=="fart"&&other.type!=="uber"&&other!==enemy&&game.elapsed>=(other.rhinitisUntil||0)&&
              Math.hypot(other.x-enemy.x,other.y-enemy.y)<spreadRadius+other.r;
          }).sort(function(a,b){
            return Math.hypot(a.x-enemy.x,a.y-enemy.y)-Math.hypot(b.x-enemy.x,b.y-enemy.y);
          }).filter(function(other){return other.rhinitisWave!==wave;}).slice(0,level>=4?2:1);
          spreadTargets.forEach(function(other){infectWithRhinitis(other,level,wave);});
          enemy.rhinitisSpreadAt=game.elapsed+(level>=4?.52:.76);
        }
      });
      if(game.elapsed>=(game.nextRhinitis||0)){
        const target=nearestEnemy();
        if(target){
          const angle=Math.atan2(target.y-p.y,target.x-p.x);
          const candidates=game.enemies.filter(function(enemy){
            if(enemy.dead||enemy.type==="fart"||enemy.type==="uber")return false;
            const d=Math.hypot(enemy.x-p.x,enemy.y-p.y);
            const diff=Math.atan2(Math.sin(Math.atan2(enemy.y-p.y,enemy.x-p.x)-angle),Math.cos(Math.atan2(enemy.y-p.y,enemy.x-p.x)-angle));
            return d<330+rhinitisLevel*28&&Math.abs(diff)<.88;
          }).sort(function(a,b){
            return Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y);
          });
          const count=1+Math.floor((rhinitisLevel-1)/2);
          const wave=(game.rhinitisWaveId||0)+1;
          game.rhinitisWaveId=wave;
          candidates.slice(0,count).forEach(function(enemy){infectWithRhinitis(enemy,rhinitisLevel,wave);});
          const sneezeOrigin=getPlayerVisualPoint(angle,3,PLAYER_EYE_ORIGIN_OFFSET_Y+3);
          game.effects.push({type:"rhinitisBurst",x:sneezeOrigin.x,y:sneezeOrigin.y,angle:angle,radius:155+rhinitisLevel*20,life:.58,max:.58});
          triggerPlayerAction("rhinitisCast",.62,angle);
          playSkillCue("rhinitis");
        }
        game.nextRhinitis=game.elapsed+Math.max(1.75,4.35-(rhinitisLevel-1)*.48);
      }
    }

    const dryerLevel=game.skills.dryer||0;
    if(dryerLevel&&game.elapsed>=(game.nextDryer||0)){
      const target=nearestEnemy();
      if(target){
        const angle=Math.atan2(target.y-p.y,target.x-p.x);
        const reach=(205+dryerLevel*22)*game.stats.area;
        const halfAngle=.48+dryerLevel*.035;
        const dryerOrigin=getPlayerVisualPoint(angle,7,PLAYER_HAND_ORIGIN_OFFSET_Y);
        game.effects.push({type:"dryerWind",x:dryerOrigin.x,y:dryerOrigin.y,angle:angle,radius:reach,life:.58,max:.58});
        game.enemies.forEach(function(enemy){
          const dx=enemy.x-p.x,dy=enemy.y-p.y,d=Math.hypot(dx,dy);
          const diff=Math.atan2(Math.sin(Math.atan2(dy,dx)-angle),Math.cos(Math.atan2(dy,dx)-angle));
          if(d<reach+enemy.r&&Math.abs(diff)<halfAngle){
            damageEnemy(enemy,(15+dryerLevel*5)*.25*game.stats.damage*skillDamageScale("dryer",dryerLevel),35,false,"dryer");
            const push=(54+dryerLevel*12)*(1-diff*diff*.18);
            enemy.x+=Math.cos(angle)*push;enemy.y+=Math.sin(angle)*push;
            enemy.stunUntil=Math.max(enemy.stunUntil||0,game.elapsed+.12);
          }
        });
        triggerPlayerAction("dryerCast",.52,angle);playSkillCue("dryer");
      }
      game.nextDryer=game.elapsed+Math.max(.775,(3.55-(dryerLevel-1)*.39)*.5);
    }

    const skateLevel=game.skills.skateboard||0;
    if(skateLevel&&p.walking){
      if(game.elapsed>=(game.nextSkateTrail||0)){
        const sideX=-(p.facingY||0),sideY=(p.facingX||1);
        burst(p.x-sideX*10,p.y-sideY*10,"#e8c27c",3);
        game.nextSkateTrail=game.elapsed+.12;
      }
      if(game.elapsed>=(game.nextSkateBoost||0)){
        game.skateBoostUntil=game.elapsed+.82+skateLevel*.11;
        game.skateBoostMultiplier=1.58+skateLevel*.095;
        game.nextSkateBoost=game.elapsed+Math.max(3.1,6.8-skateLevel*.58);
        game.effects.push({type:"skateBurst",x:p.x,y:p.y,radius:62,life:.48,max:.48});
        triggerPlayerAction("skatePush",.42,Math.atan2(p.facingY||1,p.facingX||0));
        playSkillCue("skateboard");
      }
    }
    if(skateLevel&&game.elapsed<(game.skateBoostUntil||0)){
      game.enemies.forEach(function(enemy){
        if(enemy.dead)return;
        const d=Math.hypot(enemy.x-p.x,enemy.y-p.y);
        if(d<enemy.r+p.r+13&&game.elapsed>(enemy.skateHitAt||0)){
          enemy.skateHitAt=game.elapsed+.58;
          damageEnemy(enemy,(19+skateLevel*7)*game.stats.damage*skillDamageScale("skateboard",skateLevel),58,false,"skateboard");
          enemy.stunUntil=Math.max(enemy.stunUntil||0,game.elapsed+.24);
          burst(enemy.x,enemy.y,"#e9cb82",5);
        }
      });
    }

    const tennisLevel=game.skills.tennis||0;
    if(tennisLevel&&game.elapsed>=(game.nextTennis||0)){
      const target=nearestEnemy();
      if(target){
        const angle=Math.atan2(target.y-p.y,target.x-p.x);
        const speed=265+tennisLevel*13;
        const volleyAngles=tennisLevel>=5?[angle-.13,angle+.13]:[angle];
        volleyAngles.forEach(function(serveAngle){game.projectiles.push({
          x:getPlayerVisualPoint(serveAngle,20,PLAYER_HAND_ORIGIN_OFFSET_Y).x,
          y:getPlayerVisualPoint(serveAngle,20,PLAYER_HAND_ORIGIN_OFFSET_Y).y,
          vx:Math.cos(serveAngle)*speed,vy:Math.sin(serveAngle)*speed,
          damage:(17+tennisLevel*6)*game.stats.damage*skillDamageScale("tennis",tennisLevel)*(hasWearable("tennis-shoes")?1.05:1),
          radius:8*game.stats.area,color:"#c9dc55",type:"tennis",skillId:"tennis",life:3.8*(game.stats.range||1),
          bounces:2+tennisLevel,hitEnemies:[],hopPhase:0,level:tennisLevel,areaScale:game.stats.area
        });});
        triggerPlayerAction("tennisServe",.42,angle);playTennisRacketSound();
      }
      game.nextTennis=game.elapsed+Math.max(.95,2.55-(tennisLevel-1)*.27);
    }
    const stillWaterLevel=game.skills.stillWater||0;
    const igualSpeed=game.disguise&&game.elapsed<game.disguise.until?(game.disguise.attackSpeedMultiplier||1):1;
    game.stats.attackSpeed=(game.stats.baseAttackSpeed||1)*igualSpeed*(stillWaterLevel&&!game.player.walking?1.3:1);

    const peony = game.skills.peony || 0;
    if (peony) {
      game.peonyAngle = (game.peonyAngle || 0) + dt * (1.6 + peony * 0.18);
      game.enemies.forEach(function (enemy) {
        const dist = Math.hypot(enemy.x - p.x, enemy.y - p.y);
        if (dist < (105 + peony * 14) * 1.2 * game.stats.area && dist > 24 && game.elapsed - (enemy.peonyHit || -99) > Math.max(.17,.72-peony*.065)*1.25) {
          enemy.peonyHit = game.elapsed;
          damageEnemy(enemy, (5 + peony * 2.8) * game.stats.damage * skillDamageScale("peony",peony) * .9, 28 + peony * 5, false, "peony");
          if(game.elapsed>(game.peonySoundAt||0)){playSkillCue("peony");game.peonySoundAt=game.elapsed+.34;}
          burst(enemy.x, enemy.y, "#f2a4ca", 3);
        }
      });
    }
    if ((game.skills.sunflower || 0) && game.elapsed >= (game.nextSunflower || 0)) {
      const level=game.skills.sunflower;
      const x=Math.max(-BEACH.rx+90,Math.min(BEACH.rx-90,p.x+(Math.random()-.5)*game.width*.88));
      const y=Math.max(-BEACH.ry+90,Math.min(BEACH.ry-90,p.y+(Math.random()-.5)*game.height*.82));
      const radius=(88+14)*1.5*game.stats.area*1.3;
      const angle=Math.atan2(y-p.y,x-p.x);
      triggerPlayerAction("sunflowerCast",.48,angle);
      playSkillCue("sunflower");
      game.effects.push({type:"sunbeam",x:x,y:y,life:.68,max:.68,radius:radius});
      game.enemies.forEach(function(enemy){
        if(!enemy.dead&&Math.hypot(enemy.x-x,enemy.y-y)<radius+enemy.r){
          damageEnemy(enemy,(35+level*12)*2*game.stats.damage*skillDamageScale("sunflower",level),48+level*5,false,"sunflower");
        }
      });
      burst(x,y,"#ffdf77",16+level*2);
      game.nextSunflower=game.elapsed+Math.max(1,2.7-(level-1)*.425)*1.25;
    }
    if ((game.skills.lily || 0) && game.elapsed >= (game.nextLily || 0)) {
      const level = game.skills.lily;
      const lilyRadius=(165+level*14)*game.stats.area;
      game.enemies.forEach(function (enemy) {
        if (Math.hypot(enemy.x-p.x,enemy.y-p.y)<lilyRadius) enemy.slowUntil=game.elapsed+2.3+level*.32;
      });
      p.hp=Math.min(p.maxHp,p.hp+Math.min(3,1+Math.floor(level*.42)));
      triggerPlayerAction("lilyBloom", 0.62);
      const lilyOrigin=getPlayerVisualPoint(0,0,PLAYER_BODY_CENTER_OFFSET_Y);
      game.effects.push({ type: "lily", x: lilyOrigin.x, y: lilyOrigin.y, life: 0.8, max: 0.8, radius: lilyRadius });
      playSkillCue("lily");
      game.nextLily = game.elapsed + Math.max(2.1, 5.3 - level * 0.48);
    }
    if ((game.skills.rose || 0) && game.elapsed >= (game.nextRose || 0)) {
      const level=game.skills.rose;
      const targets=game.enemies.filter(function(enemy){return !enemy.dead&&enemy.type!=="fart"&&enemy.type!=="uber";}).sort(function(a,b){
        return Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y);
      }).slice(0,level>=4?2:1);
      if(targets.length){
        triggerPlayerAction("roseStomp",.42,Math.atan2(targets[0].y-p.y,targets[0].x-p.x));
        playSkillCue("rose");
        const radius=(67+level*8)*game.stats.area;
        targets.forEach(function(target){
          const x=target.x,y=target.y;
          game.effects.push({type:"rose",x:x,y:y,life:.68,max:.68,radius:radius});
          game.enemies.forEach(function(enemy){
            if(!enemy.dead&&Math.hypot(enemy.x-x,enemy.y-y)<radius+enemy.r){
              damageEnemy(enemy,(21+level*6)*game.stats.damage*skillDamageScale("rose",level),22+level*3,false,"rose");
              enemy.rootedUntil=Math.max(enemy.rootedUntil||0,game.elapsed+.58+level*.12);
              enemy.bleedUntil=game.elapsed+2.5+level*.35;
            }
          });
        });
      }
      game.nextRose=game.elapsed+Math.max(.95,3.1-(level-1)*.34);
    }
    if ((game.skills.igual || 0) && game.elapsed >= (game.nextIgual || 0)) {
      const target = nearestEnemy();
      if (target) {
        const level = game.skills.igual;
        const duration=3.2+level*.42;
        const attackSpeedMultiplier=1.30+(level-1)*.12;
        const transformRadius=68+level*13;
        game.disguise={type:target.type,variant:target.variant||0,until:game.elapsed+duration,damageMultiplier:1,attackSpeedMultiplier:attackSpeedMultiplier};
        game.specialDamageBonus=1;
        const transformOrigin=getPlayerVisualPoint(0,0,PLAYER_BODY_CENTER_OFFSET_Y);
        game.effects.push({type:"igualTransform",x:transformOrigin.x,y:transformOrigin.y,radius:transformRadius,life:.72,max:.72});
        triggerPlayerAction("igualCast",.48,Math.atan2(target.y-p.y,target.x-p.x));
        if(level>=3){game.enemies.forEach(function(enemy){if(!enemy.dead&&enemy.type!=="fart"&&enemy.type!=="uber"&&Math.hypot(enemy.x-p.x,enemy.y-p.y)<transformRadius+enemy.r)damageEnemy(enemy,(9+level*4)*game.stats.damage*skillDamageScale("igual",level),12,false,"igual");});}
        burst(p.x, p.y, "#c99adf", 20);
        playTransformSound();
        playerSay("IGUAL TU!");
        toast("+"+Math.round((attackSpeedMultiplier-1)*100)+"% de velocidade de ataque.");
      }
      game.nextIgual = game.elapsed + Math.max(7.2, 10.2 - (game.skills.igual - 1) * 0.75);
    }
    if ((game.skills.sushi || 0) && game.elapsed >= (game.nextSushi || 0)) {
      const target = nearestEnemy();
      if (target) {
        const angle = Math.atan2(target.y - p.y, target.x - p.x);
        const level=game.skills.sushi;
        const count=1+Math.min(2,level-1)+(level>=5?1:0);
        const sushiPierce=[0,6,10,14,17,21][Math.max(1,Math.min(5,level))];
        for(let i=0;i<count;i++){const before=game.projectiles.length;fireProjectile("sushi",235+level*8,(12+level*2)*1.3*1.25*skillDamageScale("sushi",level),8,"#f5a77d",sushiPierce,level>=5?28:0,angle+(i-(count-1)/2)*.18);if(game.projectiles.length>before)game.projectiles[game.projectiles.length-1].skillId="sushi";}
      }
      game.nextSushi=game.elapsed+Math.max(1.05,1.8-(game.skills.sushi-1)*.13);
    }
    if ((game.skills.fairy || 0) && game.elapsed >= (game.nextFairy || 0)) {
      const level=game.skills.fairy;
      const targets=game.enemies.filter(function(enemy){return !enemy.dead&&enemy.type!=="fart"&&enemy.type!=="uber";}).sort(function(a,b){
        return Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y);
      }).slice(0,Math.min(6,1+level));
      if(targets.length){
        triggerPlayerAction("fairyPoint",.34,Math.atan2(targets[0].y-p.y,targets[0].x-p.x));
        const slowFactor=Math.max(.12,.28-(level-1)*.035);
        targets.forEach(function(target){
          target.fairySlowUntil=Math.max(target.fairySlowUntil||0,game.elapsed+2.8+level*.38);
          target.fairySlowFactor=Math.min(target.fairySlowFactor||1,slowFactor);
          damageEnemy(target,(12+level*4)*skillDamageScale("fairy",level),12+level*2,false,"fairy");
          const fairyOrigin=getPlayerVisualPoint(Math.atan2(target.y-p.y,target.x-p.x),8,PLAYER_HAND_ORIGIN_OFFSET_Y);
          game.effects.push({type:"fairyBeam",x:fairyOrigin.x,y:fairyOrigin.y,targetX:target.x,targetY:target.y,radius:25+level*3,life:.56,max:.56});
          game.effects.push({type:"fairySpark",x:target.x,y:target.y,radius:28+level*4,life:.56,max:.56});
          burst(target.x,target.y,"#d8ef9e",3+Math.floor(level/2));
        });
        playFairySound();
      }
      game.nextFairy=game.elapsed+Math.max(.95,1.6-(level-1)*.12);
    }
    const tsukiLevel=game.skills.tsukiClaws||0;
    if(tsukiLevel&&game.elapsed>=(game.nextTsukiClaw||0)){
      const count=1+Math.floor((tsukiLevel-1)/2);
      for(let i=0;i<count;i++){
        const angle=[-.24,.12,.42][i%3]+(Math.random()-.5)*.18,length=760+tsukiLevel*45;
        if(i===0)triggerPlayerAction("tsukiSlash",.38,angle);
        const scratchOrigin=getPlayerVisualPoint(0,0,PLAYER_BODY_CENTER_OFFSET_Y);
        game.effects.push({type:"tsukiScratch",x:scratchOrigin.x,y:scratchOrigin.y,angle:angle,radius:length,life:.62,max:.62});
        game.enemies.forEach(function(enemy){
          if(enemy.dead)return;
          const dx=enemy.x-p.x,dy=enemy.y-p.y,along=dx*Math.cos(angle)+dy*Math.sin(angle),across=Math.abs(-dx*Math.sin(angle)+dy*Math.cos(angle));
          if(Math.abs(along)<length/2&&across<20+tsukiLevel*5)damageEnemy(enemy,(20+tsukiLevel*7)*game.stats.damage*skillDamageScale("tsukiClaws",tsukiLevel),16,false,"tsukiClaws");
        });
      }
      burst(p.x,p.y,"#c9bfd9",8+tsukiLevel*2);playSkillCue("tsukiClaws");
      game.nextTsukiClaw=game.elapsed+Math.max(2.4,5.6-tsukiLevel*.55);
    }
    const pepperLevel=game.skills.pepper||0;
    if(pepperLevel){
      game.effects.forEach(function(trail){
        if(game.elapsed<(trail.nextTick||0))return;
        if(trail.type==="pepperTrail"){
          game.enemies.forEach(function(enemy){
            if(enemy.dead)return;
            const dx=enemy.x-trail.x,dy=enemy.y-trail.y;
            const along=dx*Math.cos(trail.angle)+dy*Math.sin(trail.angle);
            const across=Math.abs(-dx*Math.sin(trail.angle)+dy*Math.cos(trail.angle));
            if(along>=0&&along<=trail.length&&across<=trail.width+enemy.r)damageEnemy(enemy,(8+pepperLevel*3)*game.stats.damage*skillDamageScale("pepper",pepperLevel),2,false,"pepper");
          });
          trail.nextTick=game.elapsed+.42;
        }else if(trail.type==="pepperArc"){
          game.enemies.forEach(function(enemy){
            if(enemy.dead)return;
            const dx=enemy.x-trail.x,dy=enemy.y-trail.y,dist=Math.hypot(dx,dy);
            const delta=Math.atan2(Math.sin(Math.atan2(dy,dx)-trail.angle),Math.cos(Math.atan2(dy,dx)-trail.angle));
            const edge=(trail.arc||Math.PI/2)/2+Math.min(.28,Math.asin(Math.min(1,enemy.r/Math.max(1,dist))));
            if(dist<=trail.radius+enemy.r&&Math.abs(delta)<=edge)damageEnemy(enemy,(8+pepperLevel*3)*game.stats.damage*skillDamageScale("pepper",pepperLevel),2,false,"pepper");
          });
          trail.nextTick=game.elapsed+.42;
        }
      });
    }
    if (game.disguise && game.elapsed > game.disguise.until) game.disguise = null;
  }

  function updateSpecial(dt) {
    if (!game.specialActive) return;
    const active = game.specialActive;
    const p = game.player;
    if (game.elapsed < active.nextPulse) return;
    if (active.id === "bench") {
      game.enemies.forEach(function (enemy) {
        const d = Math.hypot(enemy.x - p.x, enemy.y - p.y);
        if (d < 155 * game.stats.area + enemy.r) {
          damageEnemy(enemy, 35 * game.stats.damage, 170);
          const angle = Math.atan2(enemy.y - p.y, enemy.x - p.x);
          enemy.x += Math.cos(angle) * 18;
          enemy.y += Math.sin(angle) * 18;
        }
      });
      game.effects.push({type:"benchShockwave",x:p.x,y:p.y,radius:155*game.stats.area,life:.48,max:.48});
      burst(p.x, p.y, "#f3d18a", 8);
      active.nextPulse = game.elapsed + 0.72;
    } else if (active.id === "tsuki") {
      game.enemies.forEach(function (enemy) {
        if (Math.hypot(enemy.x - p.x, enemy.y - p.y) < 145 * game.stats.area) {
          damageEnemy(enemy, 25 * game.stats.damage, 90);
          enemy.stunUntil = game.elapsed + 0.65;
        }
      });
      active.nextPulse = game.elapsed + 0.65;
    } else if (active.id === "badu") {
      game.enemies.forEach(function (enemy) { enemy.slowUntil = game.elapsed + 1.1; });
      active.nextPulse = game.elapsed + 0.7;
    } else if (active.id === "letisla") {
      game.enemies.forEach(function (enemy) {
        if (Math.hypot(enemy.x - p.x, enemy.y - p.y) < 110 * game.stats.area) damageEnemy(enemy, 14 * game.stats.damage, 55);
      });
      active.nextPulse = game.elapsed + 0.7;
    } else if (active.id === "pasta") {
      const tx=active.plateX,ty=active.plateY;
      game.enemies.forEach(function(enemy){
        if(enemy.dead)return;const dx=tx-enemy.x,dy=ty-enemy.y,d=Math.max(1,Math.hypot(dx,dy));
        if(d<1250*game.stats.area){const pull=185+Math.max(0,1250-d)*.12;enemy.x+=dx/d*pull*dt;enemy.y+=dy/d*pull*dt;enemy.slowUntil=Math.max(enemy.slowUntil||0,game.elapsed+.2);}
      });
      active.nextPulse=game.elapsed+.12;
    } else if (active.id === "barbie") {
      game.enemies.forEach(function(enemy){
        if(!enemy.dead&&Math.hypot(enemy.x-p.x,enemy.y-p.y)<92*game.stats.area){damageEnemy(enemy,50*game.stats.damage,35);enemy.stunUntil=Math.max(enemy.stunUntil||0,game.elapsed+.5);}
      });
      game.effects.push({type:"barbieStomp",x:p.x,y:p.y,radius:94,life:.32,max:.32});
      active.nextPulse=game.elapsed+.32;
    } else if (active.id === "xoxo") {
      const target = randomEnemy();
      if (target) {
        target.markedUntil = game.elapsed + 3;
        damageEnemy(target, 30 * game.stats.damage, 20);
        game.enemies.forEach(function (enemy) {
          if (enemy !== target && Math.hypot(enemy.x - target.x, enemy.y - target.y) < 115) damageEnemy(enemy, 12 * game.stats.damage, 12);
        });
      }
      active.nextPulse = game.elapsed + 0.8;
    } else if (active.id === "fiat500") {
      active.nextPulse = active.until;
    }
  }

  function spawnEnemies(dt) {
    const t=game.elapsed;
    game.nextSpawn-=dt;
    const baseInterval=t<60?1.55:t<180?1.25:t<300?.9:t<600?.52:Math.max(.12,.36*Math.exp(-(t-600)/1500));
    const interval=baseInterval*(t>=300?1/0.9:1)/(game.mapEnemySpawn||1);
    const cap=t<600?190+Math.floor(t/10):t<1200?300:t<1800?400:t<2400?500:600;
    if(game.nextSpawn<=0&&game.enemies.length<cap){
      const batch=t<300?1:t<600?3:4;
      for(let i=0;i<batch&&game.enemies.length<cap;i++)spawnEnemy();
      const bonusChance=t<300?.12:.2;
      if(t>210&&Math.random()<bonusChance&&game.enemies.length<cap-1)spawnEnemy();
      game.nextSpawn=interval*(.9+Math.random()*.2);
    }
    if(t<300&&game.elapsed>=(game.nextEarlyPack||(t<60?15:t<180?18:12))&&game.enemies.length<cap){
      const extra=t<60?1:t<180?1:2;
      for(let i=0;i<extra&&game.enemies.length<cap;i++)spawnEnemy();
      game.nextEarlyPack=t+(t<180?18:12);
    }
  }
  const MAX_ACTIVE_PROFESSORS=7;
  function spawnEnemy(typeOverride) {
    const activeProfessorCount=game.enemies.reduce(function(total,enemy){
      return total+(!enemy.dead&&enemy.type==="professor"?1:0);
    },0);
    if(typeOverride==="professor"&&activeProfessorCount>=MAX_ACTIVE_PROFESSORS)return;
    const angle=Math.random()*Math.PI*2,radius=Math.max(game.width,game.height)*(game.elapsed<300?.54+Math.random()*.17:.86+Math.random()*.24);
    const t=game.elapsed,pool=["hand","onion","pickle","crowd"],uberUnlockAt=112,uberPoolChance=.12,uberSelectionWeight=1.05;
    const snakePoolChance=game.mapId==="farm"?1:.46;
    if(t>=40&&save.unlockedMonsters.includes("snake")&&Math.random()<snakePoolChance)pool.push("snake");
    if(t>=40&&save.unlockedMonsters.includes("soap"))pool.push("soap");
    if(t>=112&&save.unlockedMonsters.includes("fart")&&Math.random()<.8)pool.push("fart");
    if(t>=136&&save.unlockedMonsters.includes("migraine"))pool.push("migraine");
    if(t>=160&&save.unlockedMonsters.includes("milk"))pool.push("milk");
    if(t>=184&&save.unlockedMonsters.includes("mosquito"))pool.push("mosquito");
    if(t>=256&&save.unlockedMonsters.includes("mathematician")&&Math.random()<.075)pool.push("mathematician");
    if(t>=uberUnlockAt&&save.unlockedMonsters.includes("uber")&&Math.random()<uberPoolChance)pool.push("uber");
    if(t>=208&&save.unlockedMonsters.includes("astigmatismo")&&Math.random()<.055)pool.push("astigmatismo");
    if(t>=304&&save.unlockedMonsters.includes("professor")&&activeProfessorCount<MAX_ACTIVE_PROFESSORS)pool.push("professor");
    if(game.mapId==="zoo")pool.push("zooLion","zooMonkey","zooElephant");
    if(game.mapId==="gym")pool.push("bodybuilder");
    const weights={hand:Math.max(.45,1-t/800),onion:Math.max(.45,1-t/800),pickle:Math.max(.45,1-t/800),crowd:Math.max(.55,1.05-t/1000)*.8,snake:(game.mapId==="farm"?1.98:.462),soap:.55,fart:.7875,migraine:1.2,milk:1.1,mosquito:1.1,mathematician:.35,uber:uberSelectionWeight,astigmatismo:.4,professor:.2925,zooLion:.85,zooMonkey:1.15,zooElephant:.42,bodybuilder:1};
    if(pool.includes("soap")){const otherSpawnWeight=pool.reduce(function(total,id){return total+(id==="soap"?0:(weights[id]||1));},0);weights.soap=(.66*otherSpawnWeight)/(otherSpawnWeight-.11);}
    let type=typeOverride;
    if(!type){
      let roll=Math.random()*pool.reduce((sum,id)=>sum+(weights[id]||1),0);
      type=pool[0];
      for(const id of pool){roll-=weights[id]||1;if(roll<=0){type=id;break;}}
    }
    const def=enemyDefs[type];if(!def)return;
    const late=Math.max(0,t-1200),difficulty=(1+Math.max(0,t-35)/180)*Math.pow(1.045,late/60);
    let sx=game.player.x+Math.cos(angle)*radius,sy=game.player.y+Math.sin(angle)*radius;
    const edge=Math.hypot(sx/(BEACH.rx-90),sy/(BEACH.ry-90));if(edge>.9){sx*=.9/edge;sy*=.9/edge;}
    if(t>=300&&Math.hypot(sx-game.player.x,sy-game.player.y)<Math.max(game.width,game.height)*.62){
      const a=angle+Math.PI;sx=game.player.x+Math.cos(a)*Math.max(game.width,game.height)*.78;sy=game.player.y+Math.sin(a)*Math.max(game.width,game.height)*.78;
    }
    const group=type==="crowd"?7+Math.min(7,Math.floor(t/55))+Math.floor(Math.random()*3):1;
    for(let i=0;i<group;i++){
      const a=angle+i*2.399,spread=i===0?0:24+Math.random()*42,size=def.boss?1:(type==="crowd"?.78+Math.random()*.52:type==="mosquito"?.72+Math.random()*.2:.82+Math.random()*.58),typeScale=type==="soap"?1.2:1;
      let enemyX=sx+Math.cos(a)*spread,enemyY=sy+Math.sin(a)*spread;
      if(game.mapId==="beach"){
        const safe=clampBeachWorldPoint(enemyX,enemyY,(type==="crowd"?11:def.r)*size*typeScale+12,1.0);
        enemyX=safe.x;enemyY=safe.y;
      }
      const basicGrowth=["hand","onion","pickle","crowd"].includes(type)?1+Math.min(.60,Math.floor(t/60)*.025):1;
      const mapHpStrength=game.mapEnemyHp||1,mapDamageStrength=game.mapEnemyDamage||1;
      const tripleHealth=!def.boss&&Math.random()<.05;
      const hp=def.hp*(def.boss?1+t/1700:difficulty*(.76+Math.random()*.56+Math.max(0,size-1)*.34))*mapHpStrength*basicGrowth*(tripleHealth?3:1);
      game.enemies.push({type:type,x:enemyX,y:enemyY,r:(type==="crowd"?11:def.r)*size*typeScale,sizeScale:size*typeScale,hp:hp,maxHp:hp,tripleHealth:tripleHealth,
        speed:def.speed*(1.18+Math.min(.12,t/360))*(.92+Math.random()*.16),damage:def.damage*mapDamageStrength*(1+Math.min(1.5,t/440))*(.92+Math.random()*.18),
        coins:def.coins,coinChance:def.coinChance,coinMin:def.coinMin,coinMax:def.coinMax,xp:def.xp,boss:!!def.boss,nextSpeechAt:def.boss&&monsterSpeechLine(type)?t+12:0,zooAnimal:!!def.zooAnimal,hitTimer:0,attackTimer:type==="snake"?3.8+Math.random()*1.6:type==="migraine"?1+Math.random():type==="zooMonkey"?2.5+Math.random()*1.2:2.2+Math.random()*1.5,poopWindup:0,poopTarget:null,
        spitWindup:0,mouthOpenUntil:0,slowUntil:0,stunUntil:0,rootedUntil:0,dead:false,phase:Math.random()*Math.PI*2,variant:Math.floor(Math.random()*5),
        despawnAt:type==="fart"?t+8+Math.random()*4:undefined,dodgeAt:t+.3+Math.random()*.8,
        wanderAngle:Math.random()*Math.PI*2,wanderUntil:t+1+Math.random()*2});
    }
    if(type==="snake")addDiscovery("snake");
  }

  function spawnBoss() {
    if (game.boss && !game.boss.dead) return;
    const bossTypes = ["handBoss", "tsukiBoss", "snakeQueenBoss", "bananinhaBoss"];
    const bossType = bossTypes[(game.bossCount || 0) % bossTypes.length];
    spawnEnemy(bossType);
    game.boss = game.enemies[game.enemies.length - 1];
    const def = enemyDefs[bossType];
    const roundScale = 1 + Math.floor((game.bossCount || 0) / 3) * 0.28;
    game.boss.hp = def.hp * (1 + game.elapsed / 2000) * roundScale * (game.mapEnemyHp||1);
    game.boss.maxHp = game.boss.hp;
    game.bossCount = (game.bossCount || 0) + 1;
    toast("CHEFE: " + def.name.toUpperCase() + "!");
    updateGameHud();
  }

  function addDiscovery(id) {
    if (!save.discoveries.includes(id)) { save.discoveries.push(id); persist(); }
  }

  function showMathChallenge(enemy){
    if(game.mathChallengeOpen||!game||!game.running)return;
    game.mathChallengeOpen=true;game.paused=true;enemy.mathReadyAt=game.elapsed+2.5;

    let a,b,op,answer;
    const operationRoll=Math.random();
    if(operationRoll<0.4){
      a=5+Math.floor(Math.random()*16);
      b=5+Math.floor(Math.random()*16);
      op="+";
      answer=a+b;
    }else if(operationRoll<0.7){
      a=5+Math.floor(Math.random()*16);
      b=5+Math.floor(Math.random()*16);
      if(b>a){const swap=a;a=b;b=swap;}
      op="−";
      answer=a-b;
    }else{
      a=2+Math.floor(Math.random()*4);
      b=2+Math.floor(Math.random()*4);
      op="×";
      answer=a*b;
    }

    const wrongAnswers=[answer-2,answer-1,answer+1,answer+2,answer-3,answer+3,answer-4,answer+4]
      .filter(function(value,index,values){return value>=0&&value<=40&&value!==answer&&values.indexOf(value)===index;});
    for(let i=wrongAnswers.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[wrongAnswers[i],wrongAnswers[j]]=[wrongAnswers[j],wrongAnswers[i]];}
    const choices=[answer].concat(wrongAnswers.slice(0,3));
    for(let i=choices.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[choices[i],choices[j]]=[choices[j],choices[i]];}
    showModal('<div class="modal math-challenge"><div class="eyebrow">DESAFIO DO MATEMÁTICO</div><h2>Resolva para derrotar o Matemático.</h2><p>Responda antes do tempo acabar. Uma resposta errada ou o tempo esgotado custa 50 pontos de vida.</p><div class="math-question">'+a+' '+op+' '+b+' = ?</div><div class="math-countdown">Tempo restante: <strong id="mathCountdown">7.0</strong>s</div><div class="math-answers">'+choices.map(function(v){return '<button class="btn btn-primary" data-math-answer="'+v+'">'+v+'</button>';}).join("")+'</div></div>');
    let left=7;const timer=window.setInterval(function(){left=Math.max(0,left-.1);const node=modalRoot.querySelector("#mathCountdown");if(node)node.textContent=left.toFixed(1);if(left<=0)finish(false);},100);
    function finish(correct){
      if(!game.mathChallengeOpen)return;
      window.clearInterval(timer);
      game.mathChallengeOpen=false;
      modalRoot.innerHTML="";
      if(!correct){
        recordEnvironmentalDamage(50);
        game.player.hp=Math.max(0,game.player.hp-50);
        burst(game.player.x,game.player.y,"#9c83bf",18);
        toast("Resposta errada! -50 de vida.");
        enemy.stunUntil=game.elapsed+1.25;
        enemy.mathReadyAt=game.elapsed+2.5;
      }else{
        const defeatX=enemy.x,defeatY=enemy.y;
        damageEnemy(enemy,Math.max(1,enemy.hp+1),0);
        burst(defeatX,defeatY,"#9c83bf",24);
        toast("Resposta correta! Matemático derrotado.");
      }
      game.paused=false;
      updateGameHud();
    }
    modalRoot.querySelectorAll("[data-math-answer]").forEach(function(button){button.addEventListener("click",function(){finish(Number(button.dataset.mathAnswer)===answer);});});
  }

  // Proteção contra acúmulo de golpes dos chefes.
  // Cada tipo de ataque tem seu próprio intervalo; golpes de chefes também
  // respeitam uma janela global e um limite de dano por impacto.
  function takeBossHit(bossType, attackType, rawDamage, cooldown) {
    if (!game || !game.player) return null;
    const p=game.player,now=game.elapsed||0;
    if(now<(p.hurtUntil||0))return null;
    if(!p.bossAttackReadyAt)p.bossAttackReadyAt={};
    if(!p.bossBodyHitReadyAt)p.bossBodyHitReadyAt={};
    const key=bossType+":"+attackType;
    if(now<(p.bossAttackReadyAt[key]||0))return null;
    if(attackType==="contact"||attackType==="dash"){
      if(now<(p.bossBodyHitReadyAt[bossType]||0))return null;
      p.bossBodyHitReadyAt[bossType]=now+cooldown;
    }
    p.bossAttackReadyAt[key]=now+cooldown;
    // Evita que contato, investida e projétil de chefes se sobreponham.
    p.hurtUntil=now+1.05;
    p.invulnerable=true;
    // Nenhum golpe individual de chefe pode retirar mais de 35% da vida máxima.
    return Math.min(Math.max(0,Number(rawDamage)||0),Math.max(1,(p.maxHp||100)*.35));
  }

  function updateEnemies(dt) {
    const ENEMY_MOVE_SPEED_SCALE = 0.9;
    const p = game.player;
    game.enemies.forEach(function (enemy) {
      if (enemy.dead) return;
      if(hasWearable("army-camo")&&enemy.zooAnimal)return;
      if(game.mathChallengeOpen)return;
      if(enemy.type==="fart"&&game.elapsed>=(enemy.despawnAt||0)){enemy.dead=true;game.effects.push({type:"fartFade",x:enemy.x,y:enemy.y,radius:enemy.r+18,life:.55,max:.55});return;}
      const active=game.specialActive;
      const invisible=!!(active&&active.id==="invisibility"&&game.elapsed<active.until);
      const pastaActive=!!(active&&active.id==="pasta"&&game.elapsed<active.until);
      const targetX=invisible?active.lastSeenX:(pastaActive?active.plateX:p.x);
      const targetY=invisible?active.lastSeenY:(pastaActive?active.plateY:p.y);
      const dx=targetX-enemy.x,dy=targetY-enemy.y;
      const dist=Math.max(1,Math.hypot(dx,dy));
      const playerDist=Math.hypot(p.x-enemy.x,p.y-enemy.y);
      let speed = enemy.speed * ENEMY_MOVE_SPEED_SCALE;
      const rivotrilSlowActive=game.elapsed<(game.rivotrilSlowUntil||0);
      if(rivotrilSlowActive)speed*=.5;
      const calmLevel=game.skills.calmPatience||0;
      const calmRadius=(150+calmLevel*18)*1.25*game.stats.area;
      if(calmLevel&&playerDist<=calmRadius+enemy.r)speed*=Math.max(.4,1-(.30+(calmLevel-1)*.075));
      if (game.elapsed < (game.baduSlowUntil||0)) speed *= 0.65;
      const perfumeSlowActive=game.elapsed<(enemy.perfumeSlowUntil||0);
      const fairySlowActive=game.elapsed<(enemy.fairySlowUntil||0);
      if(perfumeSlowActive&&fairySlowActive) speed*=Math.min(enemy.perfumeSlowFactor||.30,enemy.fairySlowFactor||.28);
      else if(perfumeSlowActive) speed*=enemy.perfumeSlowFactor||.30;
      else if(fairySlowActive) speed*=enemy.fairySlowFactor||.28;
      else if(game.elapsed<enemy.slowUntil) speed*=.43;
      if (game.elapsed < enemy.stunUntil || game.elapsed < (enemy.rootedUntil||0)) speed = 0;
      if(enemy.type==="bananinhaBoss"){
        if(dist<245){enemy.x-=dx/dist*speed*.95*dt;enemy.y-=dy/dist*speed*.95*dt;}else if(dist>339.5){enemy.x+=dx/dist*speed*.55*dt;enemy.y+=dy/dist*speed*.55*dt;}
        enemy.attackTimer-=dt;
        if(enemy.bottleWindup>0){enemy.bottleWindup-=dt;if(enemy.bottleWindup<=0){const target=enemy.bottleTarget||{x:p.x,y:p.y},vx=target.x-enemy.x,vy=target.y-enemy.y,flight=Math.max(.42,Math.hypot(vx,vy)/560);game.projectiles.push({x:enemy.x,y:enemy.y,vx:vx/flight,vy:vy/flight,targetX:target.x,targetY:target.y,damage:enemy.damage*(5/30.6),radius:12,color:"#d68c55",type:"bananinhaBottle",life:flight,impactRadius:78,fromEnemy:true,sourceEnemyType:enemy.type});}}
        else if(enemy.attackTimer<=0){enemy.bottleWindup=.72;enemy.bottleTarget={x:p.x,y:p.y};enemy.attackTimer=2.35;game.effects.push({type:"bananinhaWarning",x:p.x,y:p.y,radius:83,life:.72,max:.72});}
      } else if(enemy.type==="migraine"){
        const sway=Math.sin(game.elapsed*3.8+enemy.phase)*.22;
        enemy.x+=(dx/dist*1.08-dy/dist*sway*.32)*speed*dt;
        enemy.y+=(dy/dist*1.08+dx/dist*sway*.32)*speed*dt;
        enemy.brainAngle=Math.atan2(dy,dx);
      } else if(enemy.type==="mosquito"){
        let ax=0,ay=0;game.projectiles.forEach(function(shot){if(shot.fromEnemy||shot.dead)return;const sx=enemy.x-shot.x,sy=enemy.y-shot.y,d=Math.hypot(sx,sy);if(d<78&&d>1){ax+=sx/d*(78-d)/78;ay+=sy/d*(78-d)/78;}});
        const side=enemy.phase%2<1?1:-1,lx=-dy/dist*side,ly=dx/dist*side,ddx=dx/dist*.58+ax*1.8+lx*.72,ddy=dy/dist*.58+ay*1.8+ly*.72,len=Math.max(.1,Math.hypot(ddx,ddy));enemy.x+=ddx/len*speed*dt;enemy.y+=ddy/len*speed*dt;
      } else if(enemy.type==="soap"){
        if(game.elapsed>=(enemy.wanderUntil||0)){
          enemy.wanderAngle=Math.random()*Math.PI*2;
          enemy.wanderUntil=game.elapsed+1.875+Math.random()*3.9;
        }
        let wanderAngle=enemy.wanderAngle||0;
        const edge=Math.hypot(enemy.x/Math.max(1,BEACH.rx-110),enemy.y/Math.max(1,BEACH.ry-110));
        if(edge>.82){
          wanderAngle=Math.atan2(-enemy.y,-enemy.x);
          enemy.wanderAngle=wanderAngle;
          enemy.wanderUntil=game.elapsed+.7;
        }
        enemy.x+=Math.cos(wanderAngle)*speed*.82*dt;
        enemy.y+=Math.sin(wanderAngle)*speed*.82*dt;
        if(game.elapsed>=(enemy.foamAt||0)){game.effects.push({type:"soapBubble",x:enemy.x,y:enemy.y,radius:enemy.r+8,life:.48,max:.48});enemy.foamAt=game.elapsed+1.1;}
      } else if(enemy.type==="zooElephant"){
        if(game.elapsed>=(enemy.wanderUntil||0)){
          enemy.wanderAngle=Math.random()*Math.PI*2;
          enemy.wanderUntil=game.elapsed+1.6+Math.random()*2.8;
        }
        let wanderAngle=enemy.wanderAngle||0;
        const edge=Math.hypot(enemy.x/Math.max(1,BEACH.rx-150),enemy.y/Math.max(1,BEACH.ry-150));
        if(edge>.78){
          wanderAngle=Math.atan2(-enemy.y,-enemy.x);
          enemy.wanderAngle=wanderAngle;
          enemy.wanderUntil=game.elapsed+.9;
        }
        enemy.x+=Math.cos(wanderAngle)*speed*.82*dt;
        enemy.y+=Math.sin(wanderAngle)*speed*.82*dt;
      } else if(enemy.type==="zooMonkey"){
        enemy.attackTimer-=dt;
        if(enemy.poopWindup>0){
          enemy.poopWindup-=dt;
          if(enemy.poopWindup<=0){
            const target=enemy.poopTarget||{x:p.x,y:p.y},angle=Math.atan2(target.y-enemy.y,target.x-enemy.x);
            const sx=enemy.x+Math.cos(angle)*18,sy=enemy.y+Math.sin(angle)*18;
            game.projectiles.push({x:sx,y:sy,vx:Math.cos(angle)*345,vy:Math.sin(angle)*345,damage:enemy.damage*.9,radius:9,color:"#795038",type:"monkeyPoop",life:Math.max(1.8,Math.hypot(target.x-sx,target.y-sy)/345+1),fromEnemy:true,sourceEnemyType:enemy.type});
            game.effects.push({type:"monkeyPoopLaunch",x:sx,y:sy,angle:angle,radius:13,life:.26,max:.26});
          }
        }else if(dist<540&&enemy.attackTimer<=0){
          enemy.poopWindup=.62;
          enemy.poopTarget={x:p.x,y:p.y};
          enemy.attackTimer=4.4+Math.random()*1.2;
          game.effects.push({type:"monkeyPoopWarning",x:enemy.x,y:enemy.y-27,radius:18,life:.62,max:.62});
        }
        const angle=Math.atan2(dy,dx);
        if(dist>250){enemy.x+=Math.cos(angle)*speed*.62*dt;enemy.y+=Math.sin(angle)*speed*.62*dt;}
        else if(dist<145){enemy.x-=Math.cos(angle)*speed*.5*dt;enemy.y-=Math.sin(angle)*speed*.5*dt;}
        else{
          const side=Math.sin(game.elapsed*1.8+enemy.phase)>=0?1:-1;
          enemy.x+=(-Math.sin(angle))*speed*.24*side*dt;
          enemy.y+=(Math.cos(angle))*speed*.24*side*dt;
        }
      } else if (enemy.boss) {
        const config = enemy.type === "tsukiBoss"
          ? { windup: .42, dash: .68, dashSpeed: 560, interval: 2.9, chase: 1.42, weave: .24 }
          : enemy.type === "snakeQueenBoss"
            ? { windup: .72, dash: .88, dashSpeed: 490, interval: 3.5, chase: 1.34, weave: .52 }
            : enemy.type === "handBoss"
          ? { windup: .46, dash: 2.35, dashSpeed: 565, interval: 9.4, chase: 1.14, weave: .22 }
          : enemy.type === "claustrophobiaBoss"
            ? { windup: .82, dash: .82, dashSpeed: 235, interval: 3.8, chase: 1.3, weave: .12 }
            : { windup: .82, dash: .82, dashSpeed: 470, interval: 3.8, chase: 1.3, weave: .12 };
        enemy.attackTimer -= dt;
        if (enemy.attackTimer <= 0 && !(enemy.windup > 0) && !(enemy.dashUntil && game.elapsed < enemy.dashUntil)) {
          enemy.windup = config.windup;
          enemy.dashTarget = { x: p.x, y: p.y };
          enemy.attackTimer = config.interval;
        }
        if (enemy.windup > 0) {
          enemy.windup -= dt;
          if (enemy.windup <= 0) {
            enemy.dashUntil = game.elapsed + config.dash;
            const angle = Math.atan2(enemy.dashTarget.y - enemy.y, enemy.dashTarget.x - enemy.x);
            enemy.dashVx = Math.cos(angle) * config.dashSpeed * ENEMY_MOVE_SPEED_SCALE;
            enemy.dashVy = Math.sin(angle) * config.dashSpeed * ENEMY_MOVE_SPEED_SCALE;
            if (enemy.type === "snakeQueenBoss") {
              const venomAngle = Math.atan2(p.y - enemy.y, p.x - enemy.x);
              game.projectiles.push({x:enemy.x+Math.cos(venomAngle)*42,y:enemy.y+Math.sin(venomAngle)*42,vx:Math.cos(venomAngle)*190,vy:Math.sin(venomAngle)*190,damage:enemy.damage*.62,radius:12,color:"#9cbf66",type:"venom",life:3.7,pierce:0,splash:0,fromEnemy:true,sourceEnemyType:enemy.type});
              enemy.mouthOpenUntil = game.elapsed + .45;
            }
          }
        }
        if (enemy.dashUntil && game.elapsed < enemy.dashUntil) {
          const dashSlowMultiplier=rivotrilSlowActive?.5:1;
          enemy.x += enemy.dashVx * dashSlowMultiplier * dt;
          enemy.y += enemy.dashVy * dashSlowMultiplier * dt;
        } else if (enemy.windup > 0) {
          enemy.x += dx / dist * speed * .22 * dt;
          enemy.y += dy / dist * speed * .22 * dt;
        } else {
          const angle = Math.atan2(dy, dx);
          const chaseSpeed = speed * config.chase;
          const weave = Math.sin(game.elapsed * (enemy.type === "tsukiBoss" ? 5.5 : 3.2) + enemy.phase) * speed * config.weave;
          enemy.x += Math.cos(angle) * chaseSpeed * dt - Math.sin(angle) * weave * dt;
          enemy.y += Math.sin(angle) * chaseSpeed * dt + Math.cos(angle) * weave * dt;
        }
      } else if (enemy.type === "crowd") {
        let sepX=0,sepY=0;
        game.enemies.forEach(function(other){
          if(other===enemy||other.dead||other.type!=="crowd")return;
          const sx=enemy.x-other.x,sy=enemy.y-other.y,d=Math.hypot(sx,sy);
          if(d>.1&&d<34){const force=(34-d)/34;sepX+=sx/d*force;sepY+=sy/d*force;}
        });
        const steerX=dx/dist+sepX*.72,steerY=dy/dist+sepY*.72,steerLen=Math.max(.01,Math.hypot(steerX,steerY));
        enemy.x+=steerX/steerLen*speed*dt;enemy.y+=steerY/steerLen*speed*dt;
      } else if (enemy.type === "snake") {
        enemy.attackTimer -= dt;
        if (enemy.spitWindup > 0) {
          enemy.spitWindup -= dt; enemy.mouthOpenUntil = game.elapsed + 0.06;
          if (enemy.spitWindup <= 0) {
            const target = enemy.spitTarget || { x: p.x, y: p.y };
            const angle = Math.atan2(target.y - enemy.y, target.x - enemy.x);
            const sx = enemy.x + Math.cos(angle) * 24 * (enemy.sizeScale || 1);
            const sy = enemy.y + Math.sin(angle) * 24 * (enemy.sizeScale || 1);
            game.projectiles.push({x:sx,y:sy,vx:Math.cos(angle)*110,vy:Math.sin(angle)*110,damage:enemy.damage*.72,radius:7*(enemy.sizeScale||1),color:"#a7c879",type:"venom",life:4.6,pierce:0,splash:0,fromEnemy:true,sourceEnemyType:enemy.type});
            game.effects.push({type:"snakeSpit",x:sx,y:sy,angle:angle,radius:12,life:.24,max:.24});
            playSnakeSpitSound();
          }
        } else if (dist < 517 && enemy.attackTimer <= 0) {
          enemy.spitWindup = 0.48; enemy.spitTarget = { x:p.x, y:p.y }; enemy.mouthOpenUntil = game.elapsed + 0.52;
          enemy.attackTimer = 4.5 + Math.random() * 1.8;
        }
        if (enemy.spitWindup <= 0) {
          const angle = Math.atan2(dy, dx);
          if (dist > 265) { enemy.x += Math.cos(angle) * speed * dt; enemy.y += Math.sin(angle) * speed * dt; }
          else if (dist < 150) { enemy.x -= Math.cos(angle) * speed * .78 * dt; enemy.y -= Math.sin(angle) * speed * .78 * dt; }
          else { const strafe = angle + Math.PI / 2; enemy.x += Math.cos(strafe) * speed * .3 * dt; enemy.y += Math.sin(strafe) * speed * .3 * dt; }
        }
      } else {
        enemy.x += dx / dist * speed * dt; enemy.y += dy / dist * speed * dt;
      }
      enemy.phase += dt * (enemy.type==="crowd"?5.2:enemy.type==="snake"?4.6:3);
      if (playerDist < p.r + enemy.r && invisible) return;
      if (playerDist < p.r + enemy.r && enemy.type==="mathematician") {if(game.elapsed>=(enemy.mathReadyAt||0))showMathChallenge(enemy);return;}
      if (playerDist < p.r + enemy.r) {
        let incomingDamage=null;
        if(enemy.boss){
          const dashing=!!(enemy.dashUntil&&game.elapsed<enemy.dashUntil);
          const cooldowns={handBoss:{contact:1.5,dash:2.8},tsukiBoss:{contact:1.5,dash:1.6},snakeQueenBoss:{contact:1.6,dash:1.85},bananinhaBoss:{contact:1.65,dash:1.85},claustrophobiaBoss:{contact:1.5,dash:1.8},ignoradorBoss:{contact:1.5,dash:1.8}};
          const attackType=dashing?"dash":"contact";
          const cooldown=(cooldowns[enemy.type]||{})[attackType]||1.5;
          const rawDamage=enemy.type==="handBoss"?4.2:enemy.damage;
          incomingDamage=takeBossHit(enemy.type,attackType,rawDamage,cooldown);
        }else if(game.elapsed>p.hurtUntil)incomingDamage=enemy.damage;
        if(incomingDamage!==null){
          if(enemy.type==="soap")p.soapSlowUntil=game.elapsed+2.0;
          if(enemy.type==="milk")p.nauseaUntil=game.elapsed+2.4;
          if(enemy.type==="migraine"){p.blurUntil=game.elapsed+1.15;p.nauseaUntil=game.elapsed+.9;}
          if(enemy.type==="uber")enemy.lastContactDamageAt=game.elapsed;
          recordIncomingDamage(enemy.type,incomingDamage*game.stats.resistance);
          p.hp-=incomingDamage*game.stats.resistance;
          if(!enemy.boss){p.hurtUntil=game.elapsed+.82;p.invulnerable=true;}
          if(enemy.type==="handBoss"&&game.elapsed>=(p.handBossStunReadyAt||0)){p.stunnedUntil=Math.max(p.stunnedUntil||0,game.elapsed+1.275);p.handBossStunReadyAt=game.elapsed+5.2;}
          triggerPlayerAction("hurt",0.34,Math.atan2(p.y-enemy.y,p.x-enemy.x));
          const angle=Math.atan2(p.y-enemy.y,p.x-enemy.x);
          p.x+=Math.cos(angle)*23;p.y+=Math.sin(angle)*23;burst(p.x,p.y,"#f7a4ae",8);
        }
      }
    });
  }

  function updateCarPass(dt) {
    const car = game.carPass;
    if (!car) return;
    car.x += car.vx * dt;
    car.y += car.vy * dt;
    car.phase += dt * 18;
    car.life -= dt;
    game.enemies.forEach(function (enemy) {
      if (enemy.dead || car.hit.includes(enemy)) return;
      const dx = Math.abs(enemy.x - car.x), dy = Math.abs(enemy.y - car.y);
      const hitWidth = 100 + enemy.r, hitHeight = 75 + enemy.r;
      if ((dx * dx) / (hitWidth * hitWidth) + (dy * dy) / (hitHeight * hitHeight) < 1) {
        car.hit.push(enemy);
        damageEnemy(enemy, (enemy.boss ? 300 : 520) * game.stats.damage, 105);
        enemy.stunUntil = Math.max(enemy.stunUntil || 0, game.elapsed + .34);
        burst(enemy.x, enemy.y, "#f5d7a1", enemy.boss ? 16 : 9);
      }
    });
    if (car.life <= 0) { game.carPass = null; return; }
    if (car.vx > 0 && car.x >= car.rightEdge) {
      car.x = car.rightEdge;
      car.passesRemaining -= 1;
      if (car.passesRemaining > 0) { car.vx = -Math.abs(car.vx); car.hit = []; }
      else game.carPass = null;
    } else if (car.vx < 0 && car.x <= car.leftEdge) {
      car.x = car.leftEdge;
      car.passesRemaining -= 1;
      if (car.passesRemaining > 0) { car.vx = Math.abs(car.vx); car.hit = []; }
      else game.carPass = null;
    }
  }

  function updateProjectiles(dt) {
    game.projectiles.forEach(function (shot) {
      shot.prevX = shot.x; shot.prevY = shot.y;
      shot.x += shot.vx * dt;
      shot.y += shot.vy * dt;
      shot.life -= dt;
      if (shot.life <= 0) shot.dead = true;
      if(shot.type==="bananinhaBottle"){
        const reached=shot.life<=0||Math.hypot(shot.targetX-shot.x,shot.targetY-shot.y)<24;
        if(reached){shot.dead=true;game.effects.push({type:"bottleImpact",x:shot.targetX,y:shot.targetY,radius:shot.impactRadius,life:.48,max:.48});const p=game.player;if(Math.hypot(p.x-shot.targetX,p.y-shot.targetY)<shot.impactRadius+p.r){const incoming=takeBossHit("bananinhaBoss","bottle",shot.damage,2.35);if(incoming!==null){if(hasWearable("batman-cape")&&Math.random()<.2){game.effects.push({type:"wearableAbsorb",x:p.x,y:p.y,radius:42,life:.45,max:.45});burst(p.x,p.y,"#b8c8e8",9);}else{recordIncomingDamage(shot.sourceEnemyType||"bananinhaBoss",incoming*game.stats.resistance);p.hp-=incoming*game.stats.resistance;p.bottleSlowUntil=game.elapsed+2.6;p.blurUntil=game.elapsed+2.8;if(game.elapsed>=(p.bananinhaStunReadyAt||0)){p.stunnedUntil=Math.max(p.stunnedUntil||0,game.elapsed+.65);p.bananinhaStunReadyAt=game.elapsed+5;}triggerPlayerAction("hurt",.42,Math.atan2(p.y-shot.targetY,p.x-shot.targetX));burst(p.x,p.y,"#d59b71",15);playSnakeHitSound();}}}}
        return;
      }
      if (shot.fromEnemy) {
        const p = game.player;
        if (Math.hypot(p.x - shot.x, p.y - shot.y) < p.r + shot.radius) {
          shot.dead = true;
          if(hasWearable("batman-cape")&&Math.random()<.2){game.effects.push({type:"wearableAbsorb",x:p.x,y:p.y,radius:36,life:.42,max:.42});burst(p.x,p.y,"#b8c8e8",8);return;}
          if(shot.type==="monkeyPoop"){
            game.effects.push({type:"monkeyPoopHit",x:p.x,y:p.y,radius:20,life:.42,max:.42});
            burst(p.x,p.y,"#8b6345",7);
          }
          const sourceType=shot.sourceEnemyType;
          const sourceIsBoss=!!(sourceType&&enemyDefs[sourceType]&&enemyDefs[sourceType].boss);
          const attackType=shot.type==="venom"?"venom":"projectile";
          const incoming=sourceIsBoss?takeBossHit(sourceType,attackType,shot.damage,attackType==="venom"?2:1.5):(game.elapsed>p.hurtUntil?shot.damage:null);
          if(incoming!==null){
            recordIncomingDamage(sourceType||"unknown",incoming*game.stats.resistance);
            p.hp-=incoming*game.stats.resistance;
            if(!sourceIsBoss){p.hurtUntil=game.elapsed+.72;p.invulnerable=true;}
            if(shot.type==="migraineWave"){p.blurUntil=game.elapsed+2.1;p.nauseaUntil=game.elapsed+1.4;game.effects.push({type:"migraineHit",x:p.x,y:p.y,radius:90,life:.65,max:.65});}
            triggerPlayerAction("hurt",0.34,Math.atan2(p.y-shot.y,p.x-shot.x));
            burst(p.x,p.y,shot.type==="migraineWave"?"#a997c8":"#b5d58a",8);playSnakeHitSound();
          }
        }
        return;
      }
      if(shot.type==="tennis"){
        if(shot.dead)return;
        shot.hopPhase=(shot.hopPhase||0)+dt*13;
        let hitEnemy=null;
        for(let i=0;i<game.enemies.length;i++){
          const enemy=game.enemies[i];
          if(enemy.dead||(shot.hitEnemies||[]).includes(enemy))continue;
          if(Math.hypot(enemy.x-shot.x,enemy.y-shot.y)<enemy.r+shot.radius+2){hitEnemy=enemy;break;}
        }
        if(hitEnemy){
          damageEnemy(hitEnemy,shot.damage,38,false,shot.skillId||"tennis");
          if(!shot.hitEnemies)shot.hitEnemies=[];
          shot.hitEnemies.push(hitEnemy);
          const splashRadius=(44+(shot.level||1)*7)*game.stats.area;
          game.enemies.forEach(function(other){
            if(!other.dead&&other!==hitEnemy&&Math.hypot(other.x-hitEnemy.x,other.y-hitEnemy.y)<splashRadius+other.r){
              damageEnemy(other,shot.damage*.42,18,false,shot.skillId||"tennis");
            }
          });
          game.effects.push({type:"tennisSplash",x:hitEnemy.x,y:hitEnemy.y,radius:splashRadius,life:.42,max:.42});
          burst(hitEnemy.x,hitEnemy.y,"#d7e86d",8);
          playTennisBounceSound();
          shot.bounces-=1;
          if(shot.bounces>=0&&shot.life>0){
            const candidates=game.enemies.filter(function(other){return !other.dead&&other.type!=="fart"&&other.type!=="uber"&&!(shot.hitEnemies||[]).includes(other);});
            let next=null,best=Infinity;
            candidates.forEach(function(other){const d=Math.hypot(other.x-hitEnemy.x,other.y-hitEnemy.y);if(d<best){best=d;next=other;}});
            let nextAngle;
            if(next&&best<570)nextAngle=Math.atan2(next.y-hitEnemy.y,next.x-hitEnemy.x);
            else nextAngle=Math.atan2(shot.vy,shot.vx)+(.72+(shot.bounces%2)*-.45);
            const speed=285+(shot.level||1)*12;
            shot.x=hitEnemy.x;shot.y=hitEnemy.y;
            shot.vx=Math.cos(nextAngle)*speed;shot.vy=Math.sin(nextAngle)*speed;
            shot.damage*=.84;
            shot.hopPhase=0;
          }else shot.dead=true;
        }
        if(shot.life<=0)shot.dead=true;
        return;
      }
      if(shot.type==="guacamoleAvocado"){
        if(!shot.hitEnemies)shot.hitEnemies=[];
        game.enemies.forEach(function(enemy){
          if(enemy.dead||enemy.type==="fart"||enemy.type==="uber"||shot.hitEnemies.includes(enemy))return;
          if(Math.hypot(enemy.x-shot.x,enemy.y-shot.y)<enemy.r+shot.radius){
            shot.hitEnemies.push(enemy);
            damageEnemy(enemy,shot.damage,10,false,shot.skillId||"guacamole");
            game.effects.push({type:"avocadoHit",x:enemy.x,y:enemy.y,radius:25,life:.32,max:.32});
            burst(enemy.x,enemy.y,"#a6c96c",5);
          }
        });
        const avocadoPlayer=game.player;
        if(Math.hypot(avocadoPlayer.x-shot.x,avocadoPlayer.y-shot.y)<avocadoPlayer.r+shot.radius+4)shot.dead=true;
        if(shot.dead||shot.life<=0)return;
        return;
      }
      game.enemies.forEach(function (enemy) {
        if (enemy.dead || shot.dead) return;
        if (Math.hypot(enemy.x - shot.x, enemy.y - shot.y) < enemy.r + shot.radius) {
          damageEnemy(enemy, shot.damage, 24, !!shot.basicAttack, shot.skillId||"");
          if (shot.basicAttack) applyImpactWave(enemy, shot);
          if (shot.type === "note") {
            game.effects.push({type:"noteBurst",x:shot.x,y:shot.y,life:.34,max:.34,radius:34});
            burst(shot.x,shot.y,"#e5a1b5",8);
          }
          if (shot.splash > 0) {
            game.enemies.forEach(function (other) {
              if (!other.dead && other !== enemy && Math.hypot(other.x - enemy.x, other.y - enemy.y) < shot.splash) damageEnemy(other, shot.damage * 0.55, 12, false, shot.skillId||"");
            });
            game.effects.push({ type: "impact", x: shot.x, y: shot.y, radius: shot.splash, life: 0.32, max: 0.32 });
          }
          shot.pierce -= 1;
          if (shot.pierce < 0) shot.dead = true;
        }
      });
    });
    game.projectiles = game.projectiles.filter(function (item) { return !item.dead; });
  }

  function damageEnemy(enemy, amount, knockback) {
    if (!enemy || enemy.dead || enemy.type==="fart" || enemy.type==="uber") return;
    amount *= wearableDamageMultiplier();
    if (game.disguise && game.elapsed < game.disguise.until) amount *= game.disguise.damageMultiplier || 1;
    const saltLevel=game.skills.sal||0,critical=saltLevel>0&&Math.random()<(.15+(saltLevel-1)*.0625)*skillDamageScale("sal",saltLevel);
    if(critical){amount*=2.25;game.effects.push({type:"saltCrit",x:enemy.x,y:enemy.y,radius:enemy.r+24,life:.5,max:.5});burst(enemy.x,enemy.y,"#fff1cb",7);}
    enemy.hp -= amount;
    if (knockback) {
      const angle = Math.atan2(enemy.y - game.player.y, enemy.x - game.player.x);
      enemy.x += Math.cos(angle) * knockback * 0.08;
      enemy.y += Math.sin(angle) * knockback * 0.08;
    }
    if (enemy.hp <= 0) {
      enemy.dead = true;
      if(enemy.type==="soap")game.enemies.forEach(function(other){if(!other.dead&&other!==enemy&&Math.hypot(other.x-enemy.x,other.y-enemy.y)<130)other.slowUntil=Math.max(other.slowUntil||0,game.elapsed+1.4);});
      game.kills += 1;
      checkVoucherUnlocks();
      const coinChance=Math.max(0,Math.min(1,Number.isFinite(enemy.coinChance)?enemy.coinChance:1));
      const coinMin=Math.max(0,Math.round(Number.isFinite(enemy.coinMin)?enemy.coinMin:(Number(enemy.coins)||0)));
      const coinMax=Math.max(coinMin,Math.round(Number.isFinite(enemy.coinMax)?enemy.coinMax:coinMin));
      const rolledReward=Math.random()<coinChance?coinMin+Math.floor(Math.random()*(coinMax-coinMin+1)):0;
      const reward=rolledReward>0?Math.ceil(rolledReward*1.10):0;
      if(reward>0)pushMapPickup({type:"coin",x:enemy.x,y:enemy.y,value:reward,r:10,life:22.5,maxLife:22.5});
      pushMapPickup({type:"xp",x:enemy.x+7,y:enemy.y-7,value:enemy.xp*.375*(save.activeUpgrades.xp?1+(save.upgrades.xp||0)*.10:1),r:7,life:20,maxLife:20});
      if(!enemy.boss&&game.player.hp<game.player.maxHp&&game.elapsed>=(game.nextHealDropAt||65)&&Math.random()<.16){
        pushMapPickup({type:"heal",x:enemy.x-8,y:enemy.y+12,value:10,r:11,life:22,maxLife:22});
        game.nextHealDropAt=game.elapsed+60+Math.random()*30;
      }
      playEnemyDeathSound(!!enemy.boss);
      if(enemy.boss){
        game.bossesDefeated=(game.bossesDefeated||0)+1;
        if(!save.defeatedBossTypes.includes(enemy.type)){save.defeatedBossTypes.push(enemy.type);persist();}
        checkVoucherUnlocks();
        toast("Chefe derrotado! +"+reward+" moedas.");
        game.boss = null;
        const wearableDrop=rollWearableDrop();if(wearableDrop)showWearableDrop(wearableDrop);
      }
      burst(enemy.x, enemy.y, enemy.boss ? "#ffd078" : "#f5d8b2", enemy.boss ? 28 : 7);
    }
  }

  function mergeNearbyPickups() {
    const cellSize=84,mergeRadius=76,grid=new Map();
    const key=(x,y)=>x+","+y;
    const pickups=game.pickups;
    for(let i=0;i<pickups.length;i++){
      const item=pickups[i];
      if(item.dead||(item.type!=="coin"&&item.type!=="xp"))continue;
      item.stackCount=Math.max(1,item.stackCount||1);
      const cx=Math.floor(item.x/cellSize),cy=Math.floor(item.y/cellSize);
      for(let gx=cx-1;gx<=cx+1&&item.stackCount<10;gx++){
        for(let gy=cy-1;gy<=cy+1&&item.stackCount<10;gy++){
          const bucket=grid.get(key(gx,gy));
          if(!bucket)continue;
          for(const other of bucket){
            if(other.dead||other.type!==item.type)continue;
            other.stackCount=Math.max(1,other.stackCount||1);
            if(item.stackCount+other.stackCount>10)continue;
            const dx=item.x-other.x,dy=item.y-other.y;
            if(dx*dx+dy*dy>mergeRadius*mergeRadius)continue;
            const total=item.stackCount+other.stackCount;
            item.x=(item.x*item.stackCount+other.x*other.stackCount)/total;
            item.y=(item.y*item.stackCount+other.y*other.stackCount)/total;
            item.value=(Number(item.value)||0)+(Number(other.value)||0);
            item.stackCount=total;
            item.life=Math.max(Number.isFinite(item.life)?item.life:0,Number.isFinite(other.life)?other.life:0);
            item.maxLife=Math.max(item.maxLife||0,other.maxLife||0);
            item.r=Math.min(item.type==="coin"?16:14,(item.type==="coin"?10:7)+(total-1)*.55);
            other.dead=true;
          }
        }
      }
      const finalKey=key(Math.floor(item.x/cellSize),Math.floor(item.y/cellSize));
      if(!grid.has(finalKey))grid.set(finalKey,[]);
      grid.get(finalKey).push(item);
    }
    game.pickups=pickups.filter(function(item){return !item.dead;});
  }

  function pickupAttractionRange(item) {
    const baseRange = game.stats.magnet + 55;
    const isCurrency = item.type === "coin" || item.type === "xp";
    const passiveCoinXpBonus = isCurrency ? 35 : 0;
    const coinRange = baseRange + passiveCoinXpBonus;
    if (isCurrency) {
      const coinBonus = item.type === "coin" && hasWearable("one-dollar") ? 1.6 : 1;
      return coinRange * 0.5 * coinBonus;
    }
    return baseRange;
  }

  function spawnRestaurantFood(){
    if(!game||game.mapId!=="restaurant"||game.elapsed<(game.nextFoodAt||0))return;
    const p=game.player;
    if(game.pickups.filter(function(item){return item.type==="food";}).length<4){
      let x=p.x,y=p.y;
      for(let attempt=0;attempt<7;attempt++){
        const angle=Math.random()*Math.PI*2,distance=230+Math.random()*360;
        x=p.x+Math.cos(angle)*distance;y=p.y+Math.sin(angle)*distance;
        const edge=Math.hypot(x/(BEACH.rx-120),y/(BEACH.ry-120));
        if(edge>.86){x*=.86/edge;y*=.86/edge;}
        const blocked=game.obstacles.some(function(prop){return prop.blockR&&Math.hypot(prop.x-x,prop.y-y)<prop.blockR+42;});
        if(!blocked)break;
      }
      const foodTypes=["sandwich","sushi","fruit"];
      game.pickups.push({type:"food",foodType:foodTypes[Math.floor(Math.random()*foodTypes.length)],x:x,y:y,value:3,r:12,life:26,maxLife:26});
    }
    game.nextFoodAt=game.elapsed+15+Math.random()*7;
  }


  function updatePickups(dt) {
    const p = game.player;
    game.pickupMergeTimer=(game.pickupMergeTimer||0)-dt;
    if(game.pickupMergeTimer<=0){mergeNearbyPickups();game.pickupMergeTimer=.32;}
    game.pickups.forEach(function (item) {
      if(Number.isFinite(item.life))item.life-=dt;
      const dist = Math.hypot(item.x - p.x, item.y - p.y);
      if (dist < pickupAttractionRange(item)) {
        const angle = Math.atan2(p.y - item.y, p.x - item.x);
        const speed = dist < 120 ? 430 : 265;
        item.x += Math.cos(angle) * speed * dt;
        item.y += Math.sin(angle) * speed * dt;
      }
      if (dist < p.r + item.r + 8) {
        if(item.type==="coin"){
          const coinValue=Math.round(item.value*mapCoinRewardMultiplier(game.mapId)*(game.isBonusRun?2:1));
          game.runCoins+=coinValue;save.coins+=coinValue;save.totalCoins+=coinValue;persist();checkVoucherUnlocks();
          if(coinValue>0)playCoinSound();
        }else if(item.type==="heal"||item.type==="food"){
          const healed=Math.min(item.value,p.maxHp-p.hp);
          p.hp+=healed;
          if(healed>0){burst(item.x,item.y,item.type==="food"?"#a8c77b":"#ef8798",item.type==="food"?6:12);if(item.type==="heal"&&game.elapsed-(game.lastHealNoticeAt===undefined?-Infinity:game.lastHealNoticeAt)>=1.8){game.lastHealNoticeAt=game.elapsed;toast("+"+healed+" de vida",850);}}
        }else{
          game.xp+=Math.round(item.value*mapXpRewardMultiplier(game.mapId));playXpSound();
          while(game.xp>=game.xpNext){game.xp-=game.xpNext;game.level+=1;game.player.levelUpStarted=game.elapsed;game.player.levelUpUntil=game.elapsed+.95;game.xpNextBase=Math.round((game.xpNextBase||32)*1.28+8);game.xpNext=Math.round(Math.round(game.xpNextBase*1.2)*.7225);queueChoice();}
        }
        item.dead = true;
      }
    });
    game.pickups = game.pickups.filter(function (item) { return !item.dead && (!Number.isFinite(item.life)||item.life>0); });
  }

  function updateEffects(dt) {
    game.effects.forEach(function (effect) {
      if(effect.type.indexOf("special_")===0&&game.specialActive&&effect.type==="special_"+game.specialActive.id&&game.specialActive.id!=="pasta"){effect.x=game.player.x;effect.y=game.player.y;}
      if(effect.type==="special_barbie"&&game.specialActive&&game.specialActive.id==="barbie")effect.angle=game.specialActive.angle;
      effect.life-=dt;
    });
    game.effects = game.effects.filter(function (effect) { return effect.life > 0; });
  }
  function updateParticles(dt) {
    game.particles.forEach(function (p) { p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.97; p.vy *= 0.97; p.life -= dt; });
    game.particles = game.particles.filter(function (p) { return p.life > 0; });
  }
  function burst(x, y, color, count) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2, speed = 30 + Math.random() * 125;
      game.particles.push({ x: x, y: y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, life: 0.35 + Math.random() * 0.35, max: 0.7, color: color, r: 2 + Math.random() * 2 });
    }
  }
  function nearestEnemy() {
    let best = null, bestDist = Infinity;
    game.enemies.forEach(function (enemy) {
      if (enemy.dead || enemy.type==="fart" || enemy.type==="uber") return;
      const d = Math.hypot(enemy.x - game.player.x, enemy.y - game.player.y);
      if (d < bestDist) { bestDist = d; best = enemy; }
    });
    return best;
  }
  function randomEnemy() {
    const list = game.enemies.filter(function (enemy) { return !enemy.dead && enemy.type!=="fart" && enemy.type!=="uber"; });
    return list.length ? list[Math.floor(Math.random() * list.length)] : null;
  }
  function infectWithRhinitis(enemy,level,wave){
    if(!enemy||enemy.dead||enemy.rhinitisWave===wave)return;
    if(!game.rhinitisChains)game.rhinitisChains=[];
    let chain=game.rhinitisChains.find(function(item){return item.id===wave;});
    const limits=[0,4,6,9,13,18];
    if(!chain){chain={id:wave,count:0,limit:limits[Math.max(1,Math.min(5,level))],startedAt:game.elapsed};game.rhinitisChains.push(chain);}
    if(chain.count>=chain.limit)return;
    if(enemy.rhinitisUntil>game.elapsed&&enemy.rhinitisWave!==wave)return;
    chain.count+=1;enemy.rhinitisUntil=game.elapsed+3.25+level*.42;enemy.rhinitisNextTick=game.elapsed+.24;enemy.rhinitisSpreadAt=game.elapsed+.58;enemy.rhinitisLevel=level;enemy.rhinitisWave=wave;
    game.effects.push({type:"rhinitisPop",x:enemy.x,y:enemy.y,radius:enemy.r+13,life:.48,max:.48});
    burst(enemy.x,enemy.y,"#b4d58f",6);
  }

  function updateGameHud() {
    if (!game) return;
    const time=document.getElementById("hudTime"),hpText=document.getElementById("hudHpText"),hp=document.getElementById("hudHp");
    const xp=document.getElementById("hudXp"),xpText=document.getElementById("hudXpText"),level=document.getElementById("hudLevel");
    const coins=document.getElementById("hudCoins"),runCoins=document.getElementById("hudRunCoins");
    const bossTrack=document.getElementById("bossTrack"),bossFill=document.getElementById("bossFill");
    const bossTrackIcon=document.getElementById("bossTrackIcon"),bossTrackName=document.getElementById("bossTrackName");
    const specialStatus=document.getElementById("specialStatus"),specialButton=document.getElementById("specialButton"),bonusBanner=document.getElementById("bonusRunBanner");
    if(time)time.textContent=formatTime(game.elapsed);
     const arenaSubtitle=document.querySelector(".arena-title small");if(arenaSubtitle)arenaSubtitle.textContent=environmentStatusLabel();
    if(hpText)hpText.textContent=Math.ceil(game.player.hp)+"/"+Math.ceil(game.player.maxHp);
    if(hp)hp.style.width=Math.max(0,game.player.hp/game.player.maxHp*100)+"%";
    if(xp)xp.style.width=Math.max(0,game.xp/game.xpNext*100)+"%";
    if(xpText)xpText.textContent=Math.floor(game.xp)+"/"+game.xpNext;
    if(level)level.textContent=String(game.level);
    if(coins)coins.textContent=save.infiniteCoins?"∞":String(save.coins);
    if(runCoins)runCoins.textContent=String(game.runCoins);
    if(bonusBanner)bonusBanner.style.display=game.isBonusRun?"block":"none";
    if(bossTrack){
      const boss=game.boss&&!game.boss.dead?game.boss:null;
      bossTrack.classList.toggle("visible",!!boss);
      if(boss){
        if(bossFill)bossFill.style.width=Math.max(0,boss.hp/boss.maxHp*100)+"%";
        const bossDef=enemyDefs[boss.type];
        if(bossTrackName)bossTrackName.textContent=bossDef?bossDef.name:"Chefe";
        if(bossTrackIcon&&bossTrackIcon.dataset.bossIcon!==boss.type){
          bossTrackIcon.innerHTML=renderEliteEnemySprite(boss.type,false);
          bossTrackIcon.dataset.bossIcon=boss.type;
        }
      }
    }
    if(specialStatus&&specialButton){const remaining=Math.max(0,game.specialReadyAt-game.elapsed);specialButton.disabled=remaining>0;specialStatus.textContent=remaining>0?"Recarrega em "+Math.ceil(remaining)+"s · ESPAÇO":"DISPONÍVEL · ESPAÇO";}
  }


  function drawStool(ctx,x,y,progress){
    const mount=Math.max(0,Math.min(1,progress===undefined?1:progress));
    ctx.save();ctx.translate(x,y+19-mount*10);ctx.scale(.82+mount*.18,.82+mount*.18);
    ctx.globalAlpha=Math.min(1,mount*3.8);
    ctx.fillStyle="rgba(67,43,49,.22)";ctx.beginPath();ctx.ellipse(0,21,22,6,0,0,Math.PI*2);ctx.fill();
    const wood=ctx.createLinearGradient(-15,0,15,20);wood.addColorStop(0,"#b67d63");wood.addColorStop(.48,"#8c5a49");wood.addColorStop(1,"#674438");
    ctx.strokeStyle="#67463d";ctx.lineWidth=3.2;ctx.lineCap="round";ctx.beginPath();
    ctx.moveTo(-10,1);ctx.lineTo(-14,22);ctx.moveTo(10,1);ctx.lineTo(14,22);ctx.moveTo(-8,5);ctx.lineTo(-7,19);ctx.moveTo(8,5);ctx.lineTo(7,19);ctx.stroke();
    ctx.strokeStyle="rgba(235,190,153,.65)";ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(-13,14);ctx.lineTo(13,14);ctx.stroke();
    ctx.fillStyle=wood;ctx.strokeStyle="#6e493f";ctx.lineWidth=1.5;ctx.beginPath();ctx.roundRect(-17,-3,34,8,3);ctx.fill();ctx.stroke();
    ctx.fillStyle="rgba(255,220,190,.35)";ctx.beginPath();ctx.roundRect(-12,-2,24,2,1);ctx.fill();ctx.restore();
  }

  function drawSpecialEffect(ctx,id,effect,progress){
    const t=game.elapsed,pulse=.5+.5*Math.sin(t*7.5);
    ctx.save();ctx.globalAlpha=Math.min(1,effect.life*3.2);
    if(id==="bench"){
      ctx.strokeStyle="rgba(235,190,146,.72)";ctx.lineWidth=1.6;
      for(let i=0;i<4;i++){const a=t*1.2+i*Math.PI/2,r=31+pulse*5;ctx.beginPath();ctx.moveTo(Math.cos(a)*r,Math.sin(a)*r);ctx.lineTo(Math.cos(a)*(r+8),Math.sin(a)*(r+8));ctx.stroke();}
      ctx.fillStyle="#fff0d8";ctx.fillRect(-24,-31,2,8);ctx.fillRect(-27,-28,8,2);ctx.fillRect(21,-24,2,8);ctx.fillRect(18,-21,8,2);
      ctx.fillStyle="#d9a86f";ctx.fillRect(-22,-29,2,4);ctx.fillRect(23,-22,2,4);
    }else if(id==="tsuki"){
      const hop=Math.sin(t*8)*4;
      ctx.save();ctx.translate(-59,13-hop);ctx.scale(.62,.62);drawTsukiFuriosaBoss(ctx,t);ctx.restore();
      ctx.fillStyle="#fff3c9";ctx.fillRect(-88,-30,2,9);ctx.fillRect(-91,-27,8,2);
      ctx.fillStyle="#c4a3e8";ctx.fillRect(-86,-28,2,5);
    }else if(id==="badu"){
      ctx.save();ctx.translate(61,18);ctx.fillStyle="rgba(81,62,74,.16)";ctx.beginPath();ctx.ellipse(0,14,31,9,0,0,Math.PI*2);ctx.fill();
      const pillow=ctx.createLinearGradient(-25,-1,24,18);pillow.addColorStop(0,"#fff2f7");pillow.addColorStop(1,"#d9b5ca");
      ctx.fillStyle=pillow;ctx.strokeStyle="#b887a4";ctx.lineWidth=1.5;ctx.beginPath();ctx.roundRect(-27,0,54,18,8);ctx.fill();ctx.stroke();
      ctx.fillStyle="#77727a";ctx.beginPath();ctx.ellipse(-1,-2,22,13,.15,0,Math.PI*2);ctx.fill();ctx.beginPath();ctx.arc(16,-8,12,0,Math.PI*2);ctx.fill();
      ctx.beginPath();ctx.moveTo(8,-15);ctx.lineTo(10,-27);ctx.lineTo(18,-17);ctx.closePath();ctx.fill();ctx.beginPath();ctx.moveTo(18,-17);ctx.lineTo(27,-25);ctx.lineTo(26,-12);ctx.closePath();ctx.fill();
      ctx.strokeStyle="#403b46";ctx.lineWidth=1.6;ctx.beginPath();ctx.moveTo(13,-7);ctx.quadraticCurveTo(16,-4,19,-7);ctx.moveTo(22,-7);ctx.quadraticCurveTo(24,-4,26,-7);ctx.stroke();
      ctx.strokeStyle="#77727a";ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(-18,0);ctx.quadraticCurveTo(-34,-15,-25,-24);ctx.quadraticCurveTo(-16,-32,-10,-23);ctx.stroke();ctx.restore();
      ctx.fillStyle="#a58cba";ctx.font="italic bold 17px Georgia,serif";ctx.textAlign="center";ctx.fillText("Z",84,-31-Math.sin(t*2.2)*6);ctx.font="italic bold 11px Georgia,serif";ctx.fillText("z",99,-47-Math.sin(t*2.2+.7)*5);
    }else if(id==="letisla"){
      ctx.strokeStyle="#e65d91";ctx.lineWidth=4;ctx.shadowColor="#f36a9c";ctx.shadowBlur=18;
      for(let i=0;i<12;i++){const a=i*Math.PI/6+t*.24,r=68+Math.sin(t*8+i)*8;ctx.beginPath();ctx.moveTo(Math.cos(a)*(r-13),Math.sin(a)*(r-13));ctx.lineTo(Math.cos(a)*r,Math.sin(a)*r);ctx.lineTo(Math.cos(a+.08)*(r+12),Math.sin(a+.08)*(r+12));ctx.stroke();}
      ctx.fillStyle="rgba(242,96,153,.1)";ctx.beginPath();ctx.arc(0,0,58+pulse*9,0,Math.PI*2);ctx.fill();
      ctx.font="bold 30px system-ui";ctx.textAlign="center";ctx.fillStyle="#df477e";ctx.fillText("!!",0,-67-pulse*5);
      ctx.strokeStyle="#ed8aa9";ctx.lineWidth=2;ctx.shadowBlur=0;
      for(let i=0;i<4;i++){const a=t*2+i*Math.PI/2;ctx.beginPath();ctx.moveTo(Math.cos(a)*88,Math.sin(a)*88);ctx.lineTo(Math.cos(a)*105,Math.sin(a)*105);ctx.stroke();}
    }else if(id==="invisibility"){ctx.strokeStyle="rgba(190,224,240,.7)";ctx.shadowColor="#bce9ed";ctx.shadowBlur=20;ctx.lineWidth=2;ctx.setLineDash([5,7]);ctx.beginPath();ctx.arc(0,0,48+pulse*7,0,Math.PI*2);ctx.stroke();ctx.setLineDash([]);ctx.fillStyle="rgba(205,233,244,.14)";ctx.beginPath();ctx.arc(0,0,37,0,Math.PI*2);ctx.fill();
    }else if(id==="batman"){ctx.fillStyle="rgba(23,27,51,.18)";ctx.beginPath();ctx.arc(0,0,64+pulse*10,0,Math.PI*2);ctx.fill();ctx.strokeStyle="#c7cee6";ctx.lineWidth=3;ctx.shadowColor="#8591c1";ctx.shadowBlur=17;for(let i=0;i<5;i++){const a=t*3+i*Math.PI*2/5;ctx.beginPath();ctx.arc(Math.cos(a)*34,Math.sin(a)*34,7,0,Math.PI*2);ctx.stroke();}ctx.fillStyle="#25283d";ctx.strokeStyle="#8591c1";ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(-29,-2);ctx.lineTo(-18,-13);ctx.lineTo(-8,-8);ctx.lineTo(0,-16);ctx.lineTo(8,-8);ctx.lineTo(18,-13);ctx.lineTo(29,-2);ctx.lineTo(24,15);ctx.lineTo(9,9);ctx.lineTo(0,18);ctx.lineTo(-9,9);ctx.lineTo(-24,15);ctx.closePath();ctx.fill();ctx.stroke();
    }else if(id==="pasta"){
      const spin=t*2.6;ctx.fillStyle="rgba(194,93,88,.12)";ctx.beginPath();ctx.ellipse(0,15,112,48,0,0,Math.PI*2);ctx.fill();
      for(let i=0;i<9;i++){const a=spin+i*Math.PI*2/9,rx=65+(i%3)*13,ry=31+(i%2)*10;ctx.save();ctx.rotate(a);
        ctx.strokeStyle="rgba(153,72,48,.72)";ctx.lineWidth=6;ctx.lineCap="round";ctx.beginPath();ctx.ellipse(0,13,rx,ry,0,.15,Math.PI*1.78);ctx.stroke();
        ctx.strokeStyle=i%2?"#f4d37f":"#ffe7a6";ctx.lineWidth=3.4;ctx.beginPath();ctx.ellipse(0,10,rx,ry,0,.15,Math.PI*1.78);ctx.stroke();ctx.restore();}
      for(let i=0;i<5;i++){const a=-spin*1.25+i*Math.PI*2/5,rr=76+(i%2)*24,bx=Math.cos(a)*rr,by=15+Math.sin(a)*rr*.48;
        ctx.fillStyle="#b85d43";ctx.strokeStyle="#f1b77d";ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(bx,by,5.3,0,Math.PI*2);ctx.fill();ctx.stroke();
        ctx.fillStyle="#f3d879";ctx.beginPath();ctx.arc(bx-1.5,by-1.8,1.2,0,Math.PI*2);ctx.fill();}
      ctx.strokeStyle="rgba(255,248,226,.7)";ctx.lineWidth=2;ctx.lineCap="round";
      for(let i=0;i<4;i++){const sx=-34+i*23,drift=Math.sin(t*3+i)*5;ctx.beginPath();ctx.moveTo(sx,7);ctx.bezierCurveTo(sx-9,-12-drift,sx+11,-19-drift,sx+2,-35-drift);ctx.stroke();}
    }else if(id==="barbie"){
      ctx.rotate(effect.angle||0);
      const runway=ctx.createLinearGradient(-70,0,70,0);runway.addColorStop(0,"#d978a8");runway.addColorStop(.5,"#fff0f7");runway.addColorStop(1,"#d978a8");
      ctx.fillStyle="rgba(209,109,159,.14)";ctx.beginPath();ctx.moveTo(-43,-180);ctx.lineTo(43,-180);ctx.lineTo(100,178);ctx.lineTo(-100,178);ctx.closePath();ctx.fill();
      ctx.fillStyle=runway;ctx.beginPath();ctx.moveTo(-34,-180);ctx.lineTo(34,-180);ctx.lineTo(72,178);ctx.lineTo(-72,178);ctx.closePath();ctx.fill();
      ctx.strokeStyle="#fff7fb";ctx.lineWidth=2;ctx.setLineDash([9,12]);ctx.beginPath();ctx.moveTo(0,-174);ctx.lineTo(0,172);ctx.stroke();ctx.setLineDash([]);
      for(let i=0;i<7;i++){const yy=-145+i*47,xx=35+i*5,twinkle=.6+.4*Math.sin(t*5+i);ctx.fillStyle="rgba(255,244,251,"+(.35+twinkle*.55)+")";ctx.beginPath();ctx.arc(-xx,yy,2.4+twinkle*1.8,0,Math.PI*2);ctx.arc(xx,yy,2.4+twinkle*1.8,0,Math.PI*2);ctx.fill();}
      const sweep=(t*72)%350-175;ctx.strokeStyle="rgba(255,255,255,.75)";ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(-60,sweep-12);ctx.lineTo(60,sweep+12);ctx.stroke();
      ctx.fillStyle="#fff7fb";ctx.font="bold 13px Georgia,serif";ctx.textAlign="center";ctx.fillText("★",0,-154+Math.sin(t*4)*4);
    }else if(id==="xoxo"){
      for(let i=0;i<5;i++){const a=t*1.3+i*Math.PI*2/5,rr=74+(i%2)*18,ex=Math.cos(a)*rr,ey=Math.sin(a)*rr*.7-5;
        ctx.save();ctx.translate(ex,ey);ctx.rotate(Math.sin(t*2+i)*.12);
        ctx.fillStyle="#fff8fc";ctx.strokeStyle="#d67ca8";ctx.lineWidth=1.6;ctx.shadowColor="#e8a2c3";ctx.shadowBlur=9;
        ctx.beginPath();ctx.roundRect(-11,-8,22,16,3);ctx.fill();ctx.stroke();
        ctx.fillStyle="#efb3cb";ctx.beginPath();ctx.moveTo(-11,-7);ctx.lineTo(0,1);ctx.lineTo(11,-7);ctx.stroke();ctx.beginPath();ctx.moveTo(-11,8);ctx.lineTo(0,0);ctx.lineTo(11,8);ctx.stroke();
        ctx.font="bold 10px Georgia,serif";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillStyle="#bf5d8a";ctx.beginPath();ctx.moveTo(0,7);ctx.bezierCurveTo(-22,-7,-14,-19,0,-7);ctx.bezierCurveTo(14,-19,22,-7,0,7);ctx.fill();ctx.restore();}
      ctx.fillStyle="#fff6fb";ctx.strokeStyle="#d67ca8";ctx.lineWidth=1.6;ctx.shadowColor="#ed9fc4";ctx.shadowBlur=12;ctx.beginPath();ctx.roundRect(-30,-87,60,25,9);ctx.fill();ctx.stroke();
      ctx.beginPath();ctx.moveTo(-8,-62);ctx.lineTo(-14,-54);ctx.lineTo(0,-62);ctx.fill();ctx.stroke();
      ctx.font="bold 12px system-ui";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillStyle="#b94e7b";ctx.fillText("XOXO",0,-74);
    }
    const sparkleTone={
      bench:"#e9c17f",tsuki:"#dac7f4",badu:"#efbdd6",letisla:"#f18c6d",
      invisibility:"#c5daf5",batman:"#b5c4eb",pasta:"#efcf91",
      barbie:"#f29ac9",xoxo:"#f2a8d0",fiat500:"#f3cf79"
    }[id];
    if(sparkleTone){
      ctx.save();
      const fade=.42+.28*Math.sin(t*6);
      ctx.globalAlpha*=fade;
      ctx.fillStyle=sparkleTone;
      for(let i=0;i<6;i++){
        const angle=t*.82+i*Math.PI/3;
        const radius=35+Math.sin(t*3+i*1.4)*5;
        const x=Math.round(Math.cos(angle)*radius);
        const y=Math.round(Math.sin(angle)*radius*.72-8);
        ctx.fillRect(x,y,2,2);
        if(i%2===0)ctx.fillRect(x+3,y-3,1,3);
      }
      ctx.fillStyle="#fff5df";
      ctx.fillRect(-1,-34,2,2);ctx.fillRect(29,-6,2,2);ctx.fillRect(-31,9,2,2);
      ctx.restore();
    }
    ctx.restore();
  }

  function drawClaustrophobiaWall(ctx,camX,camY){
    const walls=game&&Array.isArray(game.claustroWalls)?game.claustroWalls:[];if(!walls.length)return;
    ctx.save();ctx.lineCap="square";
    walls.forEach(function(wall){
      const thickness=Math.max(52,wall.width||54),half=thickness/2;
      ctx.shadowColor="rgba(116,83,157,.85)";ctx.shadowBlur=25;
      if(wall.orientation==="vertical"){
        const x=wall.x-camX,top=Math.max(-80,wall.y1-camY),bottom=Math.min(game.height+80,wall.y2-camY);if(bottom<=top)return;
        const stone=ctx.createLinearGradient(x-half,0,x+half,0);stone.addColorStop(0,"#433b57");stone.addColorStop(.18,"#aa9bbb");stone.addColorStop(.42,"#716482");stone.addColorStop(.72,"#9283a8");stone.addColorStop(1,"#40384f");
        ctx.fillStyle=stone;ctx.fillRect(x-half,top,thickness,bottom-top);
        ctx.shadowBlur=0;ctx.strokeStyle="#e5d8f2";ctx.lineWidth=4;ctx.strokeRect(x-half,top,thickness,bottom-top);ctx.strokeStyle="rgba(239,226,255,.82)";ctx.lineWidth=2;
        for(let y=top+34;y<bottom;y+=54){ctx.beginPath();ctx.moveTo(x-half+4,y);ctx.lineTo(x+half-4,y);ctx.stroke();const offset=Math.floor(y/54)%2?0:-10;ctx.beginPath();ctx.moveTo(x+offset,y-27);ctx.lineTo(x+offset,y);ctx.stroke();}
        ctx.fillStyle="#d9c9eb";ctx.fillRect(x-half-5,top,thickness+10,7);ctx.fillRect(x-half-5,bottom-7,thickness+10,7);
      }else{
        const y=wall.y-camY,left=Math.max(-80,wall.x1-camX),right=Math.min(game.width+80,wall.x2-camX);if(right<=left)return;
        const stone=ctx.createLinearGradient(0,y-half,0,y+half);stone.addColorStop(0,"#433b57");stone.addColorStop(.18,"#aa9bbb");stone.addColorStop(.42,"#716482");stone.addColorStop(.72,"#9283a8");stone.addColorStop(1,"#40384f");
        ctx.fillStyle=stone;ctx.fillRect(left,y-half,right-left,thickness);
        ctx.shadowBlur=0;ctx.strokeStyle="#e5d8f2";ctx.lineWidth=4;ctx.strokeRect(left,y-half,right-left,thickness);ctx.strokeStyle="rgba(239,226,255,.82)";ctx.lineWidth=2;
        for(let x=left+34;x<right;x+=54){ctx.beginPath();ctx.moveTo(x,y-half+4);ctx.lineTo(x,y+half-4);ctx.stroke();const offset=Math.floor(x/54)%2?0:-10;ctx.beginPath();ctx.moveTo(x-27,y+offset);ctx.lineTo(x,y+offset);ctx.stroke();}
        ctx.fillStyle="#d9c9eb";ctx.fillRect(left,y-half-5,right-left,7);ctx.fillRect(left,y+half-2,right-left,7);
      }
    });ctx.restore();
  }

  function drawGame() {
    if (!game) return;
    const ctx = game.ctx, w = game.width, h = game.height, p = game.player;
    ctx.imageSmoothingEnabled=false;
    const zoom=GAME_RENDER_ZOOM,camX=p.x-w/(2*zoom),camY=p.y-h/(2*zoom);
    ctx.clearRect(0,0,w,h);
    ctx.save();ctx.translate(w/2,h/2);ctx.scale(zoom,zoom);ctx.translate(-w/2,-h/2);
    drawBeach(ctx, w, h, camX, camY);
    drawMapClimateZones(ctx,camX,camY);
    drawBeachPropShadowPass(ctx,camX,camY);
    drawBeachPropsInPixelStyle(ctx, camX, camY, false);drawWearableWaterZones(ctx,camX,camY);
     if(game.claustroWalls&&game.claustroWalls.length)drawClaustrophobiaWall(ctx,camX,camY);
    const calmAuraLevel=game.skills.calmPatience||0;
    if(calmAuraLevel){
      const auraRadius=(150+calmAuraLevel*18)*1.25*game.stats.area,pulse=1+Math.sin(game.elapsed*2.4)*.018;
      const auraCenterY=h/2+PLAYER_BODY_CENTER_OFFSET_Y;
      ctx.save();ctx.globalAlpha=.075;ctx.fillStyle="#b8d9ce";ctx.beginPath();ctx.arc(w/2,auraCenterY,auraRadius*pulse,0,Math.PI*2);ctx.fill();
      ctx.globalAlpha=.56;ctx.strokeStyle="#c7e4dc";ctx.shadowColor="#c1e5dc";ctx.shadowBlur=12;ctx.lineWidth=2;ctx.setLineDash([13,9]);ctx.lineDashOffset=-game.elapsed*12;ctx.beginPath();ctx.arc(w/2,auraCenterY,auraRadius*pulse,0,Math.PI*2);ctx.stroke();ctx.setLineDash([]);
      ctx.globalAlpha=.28;ctx.strokeStyle="#e2f0df";ctx.lineWidth=1;ctx.beginPath();ctx.arc(w/2,auraCenterY,auraRadius*.96,0,Math.PI*2);ctx.stroke();ctx.restore();
    }
    game.pickups.forEach(function (item) { drawPickup(ctx, item, camX, camY); });
    game.effects.forEach(function (effect) { if(effect.type!=="wearableDinosaur")drawEffect(ctx, effect, camX, camY); });
    game.projectiles.forEach(function (shot) { drawProjectile(ctx, shot, camX, camY); });
    game.enemies.forEach(function (enemy) { if (!enemy.dead) drawEnemy(ctx, enemy, camX, camY); });
    game.effects.forEach(function (effect) { if(effect.type==="wearableDinosaur")drawEffect(ctx, effect, camX, camY); });
    if(game.carPass)drawFiat500(ctx,game.carPass,camX,camY);
    game.clones.forEach(function(clone){ctx.save();ctx.globalAlpha=clone.alpha;drawPlayer(ctx,clone.x-camX,clone.y-camY,true);ctx.restore();});
    if(p.onStool&&game.specialActive&&game.specialActive.id==="bench"){
      const mount=Math.max(0,Math.min(1,(game.elapsed-game.specialActive.started)/.52));
      drawStool(ctx,w/2,h/2,mount);
    }
    ctx.save();if(game.specialActive&&game.specialActive.id==="invisibility"&&game.elapsed<game.specialActive.until)ctx.globalAlpha=.28;drawPlayer(ctx,w/2,h/2);ctx.restore();
    drawBeachPropsInPixelStyle(ctx, camX, camY, true);
    drawSkills(ctx, w / 2, h / 2 + PLAYER_BODY_CENTER_OFFSET_Y);
    game.particles.forEach(function (particle) {
      ctx.globalAlpha = Math.max(0, particle.life / particle.max);
      ctx.fillStyle = particle.color;
      ctx.beginPath(); ctx.arc(particle.x - camX, particle.y - camY, particle.r, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
    });
    if (game.paused && !modalRoot.innerHTML) {
      ctx.fillStyle = "#10212b77"; ctx.fillRect(0, 0, w, h);
    }
    ctx.restore();
    if(game.nightBlend>0.001){
      const nightVision=hasWearable("night-vision-glasses");
      const radius=Math.min(w,h)*(nightVision?.72:.43);
      const cx=w/2,cy=h/2;
      ctx.save();
      ctx.globalAlpha=Math.max(0,Math.min(1,game.nightBlend));
      // Visão noturna: o interior permanece legível, a borda escurece
      // progressivamente e tudo além do raio fica completamente oculto.
      const darkness=ctx.createRadialGradient(cx,cy,0,cx,cy,radius);
      darkness.addColorStop(0,"rgba(8,13,31,0.015)");
      darkness.addColorStop(.52,"rgba(8,13,31,0.025)");
      darkness.addColorStop(.66,"rgba(8,13,31,0.09)");
      darkness.addColorStop(.78,"rgba(8,13,31,0.30)");
      darkness.addColorStop(.9,"rgba(8,13,31,0.72)");
      darkness.addColorStop(1,"rgba(8,13,31,1)");
      ctx.fillStyle=darkness;
      ctx.fillRect(0,0,w,h);
      ctx.restore();
    }
    if(game.playerSpeech){
      if(game.elapsed<game.playerSpeech.until)drawPlayerSpeechBubble(ctx,w/2,h/2);
      else game.playerSpeech=null;
    }
  }

  function drawMapGround(ctx,w,h,camX,camY){
    const id=game.mapId,ix=-camX,iy=-camY,styles={snow:{outside:"#294b61",a:"#e5f1f4",b:"#b7d4df"},farm:{outside:"#244b38",a:"#78a85e",b:"#4f8b4d"},restaurant:{outside:"#34251f",a:"#9a7553",b:"#73513d"},zoo:{outside:"#254432",a:"#76a15f",b:"#527e4d"},gym:{outside:"#282a33",a:"#555b63",b:"#393f48"}};
    const style=styles[id]||styles.farm;ctx.fillStyle=style.outside;ctx.fillRect(0,0,w,h);
    ctx.save();ctx.beginPath();traceIsland(ctx,ix,iy,1.055);ctx.fillStyle="#18251f";ctx.fill();ctx.restore();
    ctx.save();ctx.beginPath();traceIsland(ctx,ix,iy,1);ctx.clip();
    const floor=ctx.createLinearGradient(0,0,w,h);floor.addColorStop(0,style.a);floor.addColorStop(1,style.b);ctx.fillStyle=floor;ctx.fillRect(0,0,w,h);
    const tile=id==="restaurant"?96:112,sx=Math.floor(camX/tile)*tile,sy=Math.floor(camY/tile)*tile;
    for(let wx=sx;wx<camX+w+tile;wx+=tile)for(let wy=sy;wy<camY+h+tile;wy+=tile){
      const x=wx-camX,y=wy-camY,seed=Math.sin(wx*.013+wy*.019)*43758.5453,n=seed-Math.floor(seed);ctx.globalAlpha=.12+n*.12;
      if(id==="restaurant"){ctx.fillStyle="rgba(52,32,24,.2)";ctx.fillRect(x+1,y+1,tile-2,tile-2);ctx.strokeStyle="rgba(52,32,24,.28)";ctx.strokeRect(x+1,y+1,tile-2,tile-2);}
      else if(id==="snow"){ctx.fillStyle="#fff";ctx.beginPath();ctx.arc(x+n*tile,y+n*tile,2+n*2,0,Math.PI*2);ctx.fill();}
      else if(id==="gym"){ctx.strokeStyle="rgba(20,22,28,.32)";ctx.strokeRect(x+2,y+2,tile-4,tile-4);}
      else {ctx.fillStyle=id==="zoo"?"rgba(40,81,46,.2)":"rgba(31,84,47,.2)";ctx.beginPath();ctx.ellipse(x+n*tile,y+(1-n)*tile,10+n*12,3,0,0,Math.PI*2);ctx.fill();}
    }
    ctx.globalAlpha=1;
     function mapPath(points,edge,center,width){function stroke(color,lineWidth){ctx.strokeStyle=color;ctx.lineWidth=lineWidth;ctx.lineCap="round";ctx.lineJoin="round";ctx.beginPath();points.forEach(function(point,index){const x=point[0]-camX,y=point[1]-camY;if(index===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);});ctx.stroke();}stroke(edge,width+12);stroke(center,width);}
    function smoothMapPath(points,color,width){if(!points||points.length<2)return;ctx.save();ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineCap="round";ctx.lineJoin="round";ctx.beginPath();ctx.moveTo(points[0][0]-camX,points[0][1]-camY);for(let i=1;i<points.length-1;i++){const current=points[i],next=points[i+1];ctx.quadraticCurveTo(current[0]-camX,current[1]-camY,(current[0]+next[0])/2-camX,(current[1]+next[1])/2-camY);}const last=points[points.length-1];ctx.lineTo(last[0]-camX,last[1]-camY);ctx.stroke();ctx.restore();}
    function drawFarmRiverCurrent(points){
      const segments=[];let total=0;
      for(let i=0;i<points.length-1;i++){
        const a=points[i],b=points[i+1],dx=b[0]-a[0],dy=b[1]-a[1],length=Math.hypot(dx,dy);
        segments.push({a:a,dx:dx/length,dy:dy/length,length:length,start:total});total+=length;
      }
      ctx.save();ctx.lineCap="round";ctx.lineJoin="round";ctx.strokeStyle="#b9edf0";ctx.lineWidth=5;ctx.setLineDash([16,25]);ctx.lineDashOffset=-(game.elapsed*92);ctx.beginPath();
      ctx.moveTo(points[0][0]-camX,points[0][1]-camY);
      for(let i=1;i<points.length-1;i++){const p=points[i],n=points[i+1];ctx.quadraticCurveTo(p[0]-camX,p[1]-camY,(p[0]+n[0])/2-camX,(p[1]+n[1])/2-camY);}
      const last=points[points.length-1];ctx.lineTo(last[0]-camX,last[1]-camY);ctx.stroke();ctx.setLineDash([]);
      const spacing=190,phase=(game.elapsed*92)%spacing;
      for(let distance=phase;distance<total;distance+=spacing){
        const segment=segments.find(function(item){return distance>=item.start&&distance<=item.start+item.length;});
        if(!segment)continue;
        const along=distance-segment.start,wx=segment.a[0]+segment.dx*along,wy=segment.a[1]+segment.dy*along,screenX=wx-camX,screenY=wy-camY;
        if(screenX< -20||screenY< -20||screenX>game.width+20||screenY>game.height+20)continue;
        ctx.save();ctx.translate(screenX,screenY);ctx.rotate(Math.atan2(segment.dy,segment.dx));
        ctx.fillStyle="#e2ffff";ctx.strokeStyle="#176477";ctx.lineWidth=1.5;ctx.shadowColor="#c4f5f2";ctx.shadowBlur=8;
        ctx.beginPath();ctx.moveTo(13,0);ctx.lineTo(-7,-8);ctx.lineTo(-3,0);ctx.lineTo(-7,8);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();
      }
      ctx.restore();
    }
    function patch(x,y,rx,ry,fill,strokeColor){ctx.fillStyle=fill;ctx.strokeStyle=strokeColor||"rgba(48,56,43,.18)";ctx.lineWidth=4;ctx.beginPath();ctx.ellipse(x-camX,y-camY,rx,ry,0,0,Math.PI*2);ctx.fill();ctx.stroke();}
    if(id==="snow"){
      mapPath([[-1900,-130],[-1450,-260],[-980,-190],[-550,-280],[-100,-170],[350,-235],[820,-100],[1300,-180],[1790,10]],"#b7aeb0","#d6d7d1",78);
      mapPath([[-1180,-1170],[-980,-850],[-720,-600],[-500,-280],[-280,80],[-120,470],[140,850],[370,1210]],"#b7aeb0","#d6d7d1",56);
      patch(650,520,245,155,"rgba(112,177,197,.48)","rgba(227,246,249,.6)");patch(-1180,410,150,100,"rgba(112,177,197,.34)","rgba(227,246,249,.48)");
      ctx.strokeStyle="rgba(255,255,255,.48)";ctx.lineWidth=4;ctx.beginPath();ctx.ellipse(650-camX,520-camY,180,104,-.18,.2,Math.PI*1.6);ctx.stroke();
      for(let k=0;k<34;k++){const x=-1680+k*98,y=-780+Math.sin(k*.55)*38;ctx.globalAlpha=.2;ctx.fillStyle="#fff";ctx.beginPath();ctx.arc(x-camX,y-camY,3+(k%3),0,Math.PI*2);ctx.fill();}ctx.globalAlpha=1;
    }else if(id==="farm"){
      mapPath([[-1900,70],[-1450,120],[-1000,40],[-580,100],[-180,40],[260,130],[720,70],[1160,170],[1780,80]],"#9b7749","#c7a36c",68);
      mapPath([[-260,-1450],[-180,-1050],[-80,-690],[40,-330],[-80,30],[40,430],[240,830],[320,1350]],"#9b7749","#c7a36c",54);
      const plots=[[-1120,-830],[-620,-880],[650,-920],[1120,-520],[-1190,660],[1160,850],[-480,1060],[720,1190]];
       plots.forEach(function(plot,index){
         const x=plot[0]-camX,y=plot[1]-camY;
         ctx.fillStyle="rgba(35,52,30,.3)";ctx.beginPath();ctx.ellipse(x+4,y+8,130,83,.02,0,Math.PI*2);ctx.fill();
         ctx.fillStyle=index%2?"#92794a":"#80683e";ctx.strokeStyle="#465e35";ctx.lineWidth=4;
         ctx.beginPath();ctx.roundRect(x-120,y-76,240,152,12);ctx.fill();ctx.stroke();
         ctx.fillStyle=index%2?"#a08a52":"#927647";ctx.beginPath();ctx.roundRect(x-111,y-67,222,134,8);ctx.fill();
         ctx.save();ctx.beginPath();ctx.roundRect(x-108,y-64,216,128,6);ctx.clip();
         for(let row=-4;row<=4;row++){
           const yy=y+row*14;
           ctx.strokeStyle="#5d492d";ctx.lineWidth=10;ctx.beginPath();ctx.moveTo(x-108,yy);ctx.lineTo(x+108,yy);ctx.stroke();
           ctx.strokeStyle=row%2?"#b2c96c":"#94b85d";ctx.lineWidth=6;ctx.beginPath();ctx.moveTo(x-106,yy-3);ctx.lineTo(x+106,yy-3);ctx.stroke();
           for(let col=-4;col<=4;col++){
             const xx=x+col*25,leaf=(col+row)%2===0?"#b5cf70":"#789d4e";
             ctx.fillStyle=leaf;ctx.beginPath();ctx.ellipse(xx-3,yy-5,7,3,-.4,0,Math.PI*2);ctx.ellipse(xx+3,yy-1,7,3,.4,0,Math.PI*2);ctx.fill();
           }
         }
         ctx.restore();
         ctx.strokeStyle="rgba(226,207,151,.75)";ctx.lineWidth=2;ctx.setLineDash([7,8]);ctx.beginPath();ctx.roundRect(x-116,y-72,232,144,9);ctx.stroke();ctx.setLineDash([]);
       });
       // Rio único, com leito opaco e água em movimento.
       smoothMapPath(FARM_RIVER_POINTS,"#75563b",194);
       smoothMapPath(FARM_RIVER_POINTS,"#155d74",164);
       smoothMapPath(FARM_RIVER_POINTS,"#27859b",146);
       smoothMapPath(FARM_RIVER_POINTS,"#56aabd",5);
       drawFarmRiverCurrent(FARM_RIVER_POINTS);
    }else if(id==="restaurant"){
      ctx.fillStyle="rgba(76,39,31,.16)";ctx.beginPath();ctx.roundRect(-200-camX,-1370-camY,400,273,22);ctx.fill();
      ctx.fillStyle="rgba(177,130,83,.22)";ctx.strokeStyle="rgba(83,55,42,.28)";ctx.lineWidth=4;ctx.beginPath();ctx.roundRect(-174-camX,-1342-camY,348,220,14);ctx.fill();ctx.stroke();
      ctx.fillStyle="rgba(238,218,184,.12)";ctx.beginPath();ctx.roundRect(-1050-camX, -30-camY,2100,120,28);ctx.fill();
      for(let k=0;k<9;k++){const x=-1050+k*262-camX;ctx.strokeStyle="rgba(239,218,185,.32)";ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(x,-24-camY);ctx.lineTo(x,84-camY);ctx.stroke();}
      ctx.fillStyle="rgba(54,37,30,.15)";ctx.beginPath();ctx.roundRect(-1750-camX,940-camY,430,85,16);ctx.fill();
    }else if(id==="zoo"){
      patch(-930,-650,282,205,"rgba(106,142,91,.38)","rgba(50,86,49,.32)");
      patch(950,-650,292,210,"rgba(143,132,82,.32)","rgba(79,91,49,.32)");
      patch(-930,700,292,210,"rgba(99,137,91,.34)","rgba(50,86,49,.32)");
      patch(950,700,302,215,"rgba(151,139,89,.3)","rgba(79,91,49,.32)");
      mapPath([[-1850,-30],[-1390,20],[-1000,0],[-580,80],[-120,12],[360,90],[820,20],[1320,100],[1840,20]],"#95764f","#d1b17d",92);
      mapPath([[-90,-1420],[-40,-1000],[70,-650],[120,-240],[20,150],[180,580],[280,1020],[440,1450]],"#95764f","#d1b17d",76);
      mapPath([[-1420,-1140],[-1110,-960],[-930,-820]],"#95764f","#d1b17d",58);
      mapPath([[1420,-1140],[1180,-920],[950,-810]],"#95764f","#d1b17d",58);
      mapPath([[-1420,1170],[-1160,960],[-930,850]],"#95764f","#d1b17d",58);
      mapPath([[1430,1190],[1190,960],[950,850]],"#95764f","#d1b17d",58);
      ctx.fillStyle="rgba(230,220,179,.2)";ctx.font="bold 24px Georgia,serif";ctx.textAlign="center";ctx.fillText("SAVANA",950-camX,-650-camY+5);ctx.fillText("FLORESTA",-930-camX,-650-camY+5);ctx.fillText("LAGO",-930-camX,700-camY+5);ctx.fillText("RESERVA",950-camX,700-camY+5);
    }else if(id==="gym"){
      ctx.fillStyle="rgba(23,27,33,.32)";ctx.beginPath();ctx.roundRect(-1650-camX,-220-camY,3300,440,28);ctx.fill();
      ctx.strokeStyle="rgba(209,193,165,.36)";ctx.lineWidth=5;ctx.setLineDash([22,16]);ctx.beginPath();ctx.roundRect(-1600-camX,-172-camY,3200,344,20);ctx.stroke();ctx.setLineDash([]);
      ctx.fillStyle="rgba(106,122,130,.19)";ctx.beginPath();ctx.roundRect(-520-camX,-1280-camY,1040,360,24);ctx.fill();
      ctx.strokeStyle="rgba(214,205,180,.26)";ctx.lineWidth=3;for(let k=-4;k<=4;k++){ctx.beginPath();ctx.moveTo(k*115-camX,-1240-camY);ctx.lineTo(k*115-camX,-960-camY);ctx.stroke();}
      // Estúdio de aulas coletivas: piso emborrachado, espelhos, marcações e área de jump.
      const sx=-650-camX,sy=820-camY,sw=1300,sh=620;
      const studio=ctx.createLinearGradient(sx,sy,sx+sw,sy+sh);studio.addColorStop(0,"rgba(142,91,133,.30)");studio.addColorStop(.5,"rgba(111,93,129,.34)");studio.addColorStop(1,"rgba(70,91,112,.30)");
      ctx.fillStyle=studio;ctx.strokeStyle="rgba(231,198,220,.55)";ctx.lineWidth=7;ctx.beginPath();ctx.roundRect(sx,sy,sw,sh,28);ctx.fill();ctx.stroke();
      ctx.save();ctx.beginPath();ctx.roundRect(sx+18,sy+18,sw-36,sh-36,18);ctx.clip();
      ctx.strokeStyle="rgba(234,216,232,.20)";ctx.lineWidth=2;
      for(let xx=-580;xx<=580;xx+=80){ctx.beginPath();ctx.moveTo(xx-camX,sy+18);ctx.lineTo(xx-camX,sy+sh-18);ctx.stroke();}
      for(let yy=900;yy<=1360;yy+=80){ctx.beginPath();ctx.moveTo(sx+18,yy-camY);ctx.lineTo(sx+sw-18,yy-camY);ctx.stroke();}
      ctx.restore();
      // Espelhos e barra de apoio na parede superior do estúdio.
      ctx.fillStyle="#354650";ctx.strokeStyle="#b9cbd0";ctx.lineWidth=4;ctx.beginPath();ctx.roundRect(-510-camX,846-camY,1020,34,8);ctx.fill();ctx.stroke();
      for(let xx=-420;xx<=420;xx+=210){ctx.fillStyle="rgba(179,222,230,.36)";ctx.fillRect(xx-88-camX,851-camY,176,23);ctx.strokeStyle="rgba(239,246,239,.65)";ctx.lineWidth=2;ctx.strokeRect(xx-88-camX,851-camY,176,23);}
      ctx.strokeStyle="#c49b81";ctx.lineWidth=6;ctx.beginPath();ctx.moveTo(-500-camX,893-camY);ctx.lineTo(500-camX,893-camY);ctx.stroke();
      // Faixa central livre para dança e coreografias.
      ctx.strokeStyle="rgba(255,222,190,.52)";ctx.lineWidth=4;ctx.setLineDash([16,12]);ctx.beginPath();ctx.roundRect(-430-camX,930-camY,860,390,18);ctx.stroke();ctx.setLineDash([]);
      ctx.fillStyle="rgba(255,236,222,.78)";ctx.font="bold 25px Georgia,serif";ctx.textAlign="center";ctx.fillText("DANÇA  •  JUMP",0-camX,1380-camY);
      // Caixas de som nas laterais da sala.
      [-570,570].forEach(function(xx){ctx.fillStyle="#303642";ctx.strokeStyle="#9ba9b5";ctx.lineWidth=3;ctx.beginPath();ctx.roundRect(xx-28-camX,1050-camY,56,112,8);ctx.fill();ctx.stroke();ctx.fillStyle="#788c9b";ctx.beginPath();ctx.arc(xx-camX,1085-camY,13,0,Math.PI*2);ctx.arc(xx-camX,1130-camY,18,0,Math.PI*2);ctx.fill();});
    }
    ctx.globalAlpha=1;ctx.restore();
    ctx.save();ctx.beginPath();traceIsland(ctx,ix,iy,1);ctx.strokeStyle=id==="snow"?"rgba(232,248,255,.8)":id==="restaurant"?"rgba(218,179,132,.76)":id==="gym"?"rgba(199,169,132,.65)":"rgba(225,235,194,.68)";ctx.lineWidth=10;ctx.stroke();ctx.restore();
  }

  function beachPixelHash(x,y,salt){
    const value=Math.sin(x*127.1+y*311.7+(salt||0)*74.7)*43758.5453123;
    return value-Math.floor(value);
  }
  function traceBeachPixelIsland(ctx,cx,cy,scale){
    ctx.beginPath();
    const points=216,step=4;
    for(let i=0;i<=points;i++){
      const angle=i/points*Math.PI*2,f=coastFactor(angle)*scale;
      const worldX=Math.round((Math.cos(angle)*BEACH.rx*f)/step)*step;
      const worldY=Math.round((Math.sin(angle)*BEACH.ry*f)/step)*step;
      const x=cx+worldX,y=cy+worldY;
      if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);
    }
    ctx.closePath();
  }
  function drawBeachWaterSurface(ctx,w,h,camX,camY,salt){
    // Variações amplas de cor simulam bancos de areia submersos e mudanças
    // graduais de profundidade. As manchas são ancoradas no mundo, sem tremer.
    const patchCell=304;
    const patchStartX=Math.floor(camX/patchCell)*patchCell-patchCell;
    const patchStartY=Math.floor(camY/patchCell)*patchCell-patchCell;
    const slowPhase=(game.elapsed||0)*.11;
    for(let wx=patchStartX;wx<camX+w+patchCell;wx+=patchCell){
      for(let wy=patchStartY;wy<camY+h+patchCell;wy+=patchCell){
        const n=beachPixelHash(wx,wy,salt);
        if(n<.2)continue;
        const worldX=wx+beachPixelHash(wx,wy,salt+1)*patchCell;
        const worldY=wy+beachPixelHash(wx,wy,salt+2)*patchCell;
        const depth=Math.hypot(worldX/BEACH.rx,worldY/BEACH.ry);
        if(depth<1.105)continue;
        const radius=78+beachPixelHash(wx,wy,salt+3)*112;
        const x=worldX-camX;
        const y=worldY-camY;
        const tangent=Math.atan2(worldY/BEACH.ry,worldX/BEACH.rx)+Math.PI/2;
        const pulse=.94+.06*Math.sin(slowPhase+n*6.28);
        const bright=n>.58;
        let center,mid;
        if(depth<1.58){
          center=bright?"rgba(78,145,143,.12)":"rgba(13,83,103,.15)";
          mid=bright?"rgba(55,125,132,.07)":"rgba(20,92,112,.08)";
        }else if(depth<2.45){
          center=bright?"rgba(55,119,145,.11)":"rgba(6,47,82,.16)";
          mid=bright?"rgba(37,93,124,.07)":"rgba(12,65,99,.08)";
        }else{
          center=bright?"rgba(37,87,120,.10)":"rgba(3,25,52,.18)";
          mid=bright?"rgba(22,64,99,.06)":"rgba(4,34,68,.10)";
        }
        ctx.save();
        ctx.translate(x,y);
        ctx.rotate(tangent);
        ctx.scale(1,.42);
        const patch=ctx.createRadialGradient(0,0,radius*.04,0,0,radius);
        patch.addColorStop(0,center);
        patch.addColorStop(.48,mid);
        patch.addColorStop(1,"rgba(0,0,0,0)");
        ctx.globalAlpha=pulse;
        ctx.fillStyle=patch;
        ctx.fillRect(-radius,-radius,radius*2,radius*2);
        ctx.restore();
      }
    }

    // Reflexos estreitos acompanham a direção natural das ondas junto à costa.
    const cell=142;
    const startX=Math.floor(camX/cell)*cell-cell;
    const startY=Math.floor(camY/cell)*cell-cell;
    const phase=(game.elapsed||0)*.19;
    for(let wx=startX;wx<camX+w+cell;wx+=cell){
      for(let wy=startY;wy<camY+h+cell;wy+=cell){
        const n=beachPixelHash(wx,wy,salt+17);
        if(n<.16)continue;
        const worldX=wx+beachPixelHash(wx,wy,salt+18)*cell;
        const worldY=wy+beachPixelHash(wx,wy,salt+19)*cell;
        const depth=Math.hypot(worldX/BEACH.rx,worldY/BEACH.ry);
        if(depth<1.12)continue;
        const angle=Math.atan2(worldY/BEACH.ry,worldX/BEACH.rx)+Math.PI/2;
        const dx=Math.cos(angle),dy=Math.sin(angle);
        const length=28+Math.floor(beachPixelHash(wx,wy,salt+20)*54);
        const segments=3+Math.floor(beachPixelHash(wx,wy,salt+21)*3);
        const shimmer=.91+.09*Math.sin(phase+n*6.28);
        const near=depth<1.58;
        const color=near?(n>.66?"#6eaaa7":"#397f89"):
          depth<2.5?(n>.66?"#4c8e9f":"#2c6a85"):
          (n>.66?"#376f91":"#205476");
        const shadow=depth<1.7?"#174d5b":depth<2.6?"#103950":"#05233f";
        for(let k=0;k<segments;k++){
          const t=(k/(segments-1)-.5)*length;
          const bend=Math.round(Math.sin(k*.75+n*5.1)*2)*2;
          const px=Math.round((worldX+dx*t-dy*bend-camX)/2)*2;
          const py=Math.round((worldY+dy*t+dx*bend-camY)/2)*2;
          const dash=9+Math.floor(beachPixelHash(wx+k,wy,salt+22)*12);
          ctx.globalAlpha=(.08+n*.07)*shimmer;
          ctx.fillStyle=shadow;
          ctx.fillRect(px+2,py+3,dash,2);
          ctx.globalAlpha=(.12+n*.12)*shimmer;
          ctx.fillStyle=color;
          ctx.fillRect(px,py,dash,2);
          if(k%2===0){
            ctx.globalAlpha=(.07+n*.08)*shimmer;
            ctx.fillStyle=near?"#8bbdb4":"#5f9baa";
            ctx.fillRect(px+3,py-2,Math.max(4,dash*.48),2);
          }
        }
        if(n>.91){
          const px=Math.round((worldX-camX)/2)*2;
          const py=Math.round((worldY-camY)/2)*2;
          ctx.globalAlpha=.2*shimmer;
          ctx.fillStyle="#edf6e4";
          ctx.fillRect(px,py,4,2);
        }
      }
    }
    ctx.globalAlpha=1;
  }

  function drawBeachWaveField(ctx,w,h,camX,camY,salt){
    // Cristas longas e quebradas seguem a tangente da costa, com curvas leves
    // e brilho discreto para lembrar ondas vistas de cima sem formar faixas.
    const cell=252;
    const startX=Math.floor(camX/cell)*cell-cell;
    const startY=Math.floor(camY/cell)*cell-cell;
    const phase=(game.elapsed||0)*.22;
    for(let wx=startX;wx<camX+w+cell;wx+=cell){
      for(let wy=startY;wy<camY+h+cell;wy+=cell){
        const n=beachPixelHash(wx,wy,salt);
        if(n<.22)continue;
        const worldX=wx+beachPixelHash(wx,wy,salt+1)*cell;
        const worldY=wy+beachPixelHash(wx,wy,salt+2)*cell;
        const depth=Math.hypot(worldX/BEACH.rx,worldY/BEACH.ry);
        if(depth<1.11)continue;
        const angle=Math.atan2(worldY/BEACH.ry,worldX/BEACH.rx)+Math.PI/2;
        const dx=Math.cos(angle),dy=Math.sin(angle);
        const length=76+Math.floor(beachPixelHash(wx,wy,salt+3)*100);
        const segments=7+Math.floor(beachPixelHash(wx,wy,salt+4)*4);
        const pulse=.92+.08*Math.sin(phase+n*6.28);
        const near=depth<1.62;
        const mid=depth<2.5;
        const crestColor=near?"#579b99":mid?"#397f97":"#2c6487";
        const shadeColor=near?"#1b5963":mid?"#16465f":"#0c304e";
        const opacity=(near?.17:mid?.14:.11)*pulse*(.78+n*.28);
        const bendAmount=2+beachPixelHash(wx,wy,salt+5)*2;
        ctx.save();
        ctx.globalAlpha=opacity;
        ctx.fillStyle=shadeColor;
        for(let k=0;k<segments;k++){
          const t=(k/(segments-1)-.5)*length;
          const curve=Math.sin(k*.55+n*5.7)*bendAmount+Math.sin(k*.22+n*2.4)*1.5;
          const bend=Math.round(curve/2)*2;
          const px=Math.round((worldX+dx*t-dy*bend-camX)/2)*2;
          const py=Math.round((worldY+dy*t+dx*bend-camY)/2)*2;
          const dash=11+Math.floor(beachPixelHash(wx+k,wy,salt+6)*14);
          ctx.fillRect(px+2,py+3,dash,2);
          if(k%3===0)ctx.fillRect(px+7,py+5,Math.max(5,dash-9),2);
        }
        ctx.globalAlpha=opacity*.9;
        ctx.fillStyle=crestColor;
        for(let k=0;k<segments;k++){
          const t=(k/(segments-1)-.5)*length;
          const curve=Math.sin(k*.55+n*5.7)*bendAmount+Math.sin(k*.22+n*2.4)*1.5;
          const bend=Math.round(curve/2)*2;
          const px=Math.round((worldX+dx*t-dy*bend-camX)/2)*2;
          const py=Math.round((worldY+dy*t+dx*bend-camY)/2)*2;
          const dash=9+Math.floor(beachPixelHash(wx+k,wy,salt+7)*14);
          ctx.fillRect(px,py,dash,2);
          if(k===1||k===segments-2)ctx.fillRect(px+4,py-2,Math.max(4,dash-8),2);
        }
        if(near&&n>.78){
          ctx.globalAlpha=opacity*.62;
          ctx.fillStyle="#7fb6b3";
          const px=Math.round((worldX-camX)/2)*2;
          const py=Math.round((worldY-camY)/2)*2;
          ctx.fillRect(px-4,py-4,8,2);
          ctx.fillRect(px+7,py-2,7,2);
        }
        ctx.restore();
      }
    }
    ctx.globalAlpha=1;
  }

  function drawBeachWaterLayer(ctx,camX,camY,scale,baseColor,lightColor,darkColor,salt){
    ctx.save();
    traceBeachPixelIsland(ctx,-camX,-camY,scale);
    ctx.clip();
    ctx.fillStyle=baseColor;
    ctx.fillRect(0,0,game.width,game.height);

    // A água usa os mesmos agrupamentos e degraus de cor da textura da areia.
    const cell=82;
    const unit=2;
    const startX=Math.floor(camX/cell)*cell-cell;
    const startY=Math.floor(camY/cell)*cell-cell;
    const phase=(game.elapsed||0)*.32;
    for(let wx=startX;wx<camX+game.width+cell;wx+=cell){
      for(let wy=startY;wy<camY+game.height+cell;wy+=cell){
        const n=beachPixelHash(wx,wy,salt);
        if(n<.16)continue;
        const x=wx-camX+beachPixelHash(wx,wy,salt+1)*(cell-20);
        const y=wy-camY+beachPixelHash(wx,wy,salt+2)*(cell-20);
        const drift=Math.round(Math.sin(phase+beachPixelHash(wx,wy,salt+3)*6.28)*2)*unit;
        const width=8+Math.floor(beachPixelHash(wx,wy,salt+4)*17);
        const px=Math.round((x+drift)/unit)*unit;
        const py=Math.round(y/unit)*unit;
        const h=unit*(1+Math.floor(beachPixelHash(wx,wy,salt+5)*2));

        // Sombra em degraus na base do reflexo.
        ctx.globalAlpha=.10+n*.10;
        ctx.fillStyle=darkColor;
        ctx.fillRect(px+4,py+6,width,unit*2);
        ctx.fillRect(px+8,py+4,Math.max(4,width-8),unit*2);
        // Corpo do reflexo: três segmentos quebrados, sem formas vetoriais suaves.
        ctx.globalAlpha=.10+n*.12;
        ctx.fillStyle=n>.76?lightColor:darkColor;
        ctx.fillRect(px,py,width*.72,h);
        ctx.fillRect(px+4,py-2,width*.58,h);
        ctx.fillRect(px+8,py-4,width*.32,h);
        // Brilho claro em pequenas placas, como os realces dos sprites da praia.
        if(n>.42){
          ctx.globalAlpha=.12+n*.12;
          ctx.fillStyle=lightColor;
          ctx.fillRect(px+3,py-2,Math.max(4,width*.38),unit);
          ctx.fillRect(px+Math.max(5,width*.55),py+2,Math.max(3,width*.22),unit);
        }
        // Dithering esparso para quebrar áreas chapadas sem formar uma grade visível.
        if(n<.34){
          ctx.globalAlpha=.12;
          ctx.fillStyle=darkColor;
          ctx.fillRect(px+width+4,py+2,unit*2,unit);
          ctx.fillRect(px+width+8,py+6,unit,unit);
        }
      }
    }
    ctx.restore();
    ctx.globalAlpha=1;
  }

  function clipBeachPixelIslandBand(ctx,cx,cy,outerScale,innerScale){
    // Recorte em anel: a textura molhada só pode aparecer junto à água,
    // nunca no centro da ilha. A regra even-odd remove o miolo do contorno.
    ctx.beginPath();
    [outerScale,innerScale].forEach(function(scale){
      const points=216,step=4;
      for(let i=0;i<=points;i++){
        const angle=i/points*Math.PI*2,f=coastFactor(angle)*scale;
        const worldX=Math.round((Math.cos(angle)*BEACH.rx*f)/step)*step;
        const worldY=Math.round((Math.sin(angle)*BEACH.ry*f)/step)*step;
        const x=cx+worldX,y=cy+worldY;
        if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);
      }
      ctx.closePath();
    });
    ctx.clip("evenodd");
  }

  function drawBeachWetSandBand(ctx,camX,camY){
    ctx.save();
    // Faixa molhada entre o limite da areia seca e a linha de espuma.
    clipBeachPixelIslandBand(ctx,-camX,-camY,1.055,1.0);

    // A faixa molhada parte da mesma areia clara da área seca.
    // A textura úmida entra como uma camada de detalhe, não como uma placa opaca.
    if(BEACH_SAND_TEXTURE_READY&&BEACH_SAND_TEXTURE_CANVAS){
      if(BEACH_SAND_PATTERN_CONTEXT!==ctx||!BEACH_SAND_PATTERN){
        BEACH_SAND_PATTERN=ctx.createPattern(BEACH_SAND_TEXTURE_CANVAS,"repeat");
        BEACH_SAND_PATTERN_CONTEXT=ctx;
      }
      if(BEACH_SAND_PATTERN){
        ctx.save();
        ctx.translate(-camX,-camY);
        ctx.fillStyle=BEACH_SAND_PATTERN;
        ctx.fillRect(camX,camY,game.width,game.height);
        ctx.restore();
      }else{
        ctx.fillStyle="#ebcc9b";
        ctx.fillRect(0,0,game.width,game.height);
      }
    }else{
      ctx.fillStyle="#ebcc9b";
      ctx.fillRect(0,0,game.width,game.height);
    }

    if(BEACH_WET_SAND_TEXTURE_CANVAS){
      if(BEACH_WET_SAND_PATTERN_CONTEXT!==ctx||!BEACH_WET_SAND_PATTERN){
        BEACH_WET_SAND_PATTERN=ctx.createPattern(BEACH_WET_SAND_TEXTURE_CANVAS,"repeat");
        BEACH_WET_SAND_PATTERN_CONTEXT=ctx;
      }
      if(BEACH_WET_SAND_PATTERN){
        ctx.save();
        ctx.translate(-camX,-camY);
        ctx.globalAlpha=.38;
        ctx.fillStyle=BEACH_WET_SAND_PATTERN;
        ctx.fillRect(camX,camY,game.width,game.height);
        ctx.restore();
      }
    }else{
      ctx.globalAlpha=.06;
      ctx.fillStyle="#a98a68";
      ctx.fillRect(0,0,game.width,game.height);
      ctx.globalAlpha=1;
    }

    // Transição mais larga: mistura a areia clara com o tom úmido aos poucos,
    // sem formar um anel marrom marcado na divisão entre as duas áreas.
    const wetTransition=[
      {width:174,color:"#f0d9b5",alpha:.105},
      {width:132,color:"#e8cca2",alpha:.085},
      {width:88,color:"#d9b88d",alpha:.060},
      {width:48,color:"#c9a47a",alpha:.035}
    ];
    ctx.save();
    ctx.lineJoin="miter";
    ctx.lineCap="butt";
    wetTransition.forEach(function(layer){
      ctx.globalAlpha=layer.alpha;
      ctx.strokeStyle=layer.color;
      ctx.lineWidth=layer.width;
      traceBeachPixelIsland(ctx,-camX,-camY,1.0);
      ctx.stroke();
    });
    ctx.restore();

    // Pequenas marcas de água e grãos, em escala menor e com menor densidade.
    const cell=41,unit=1;
    const startX=Math.floor(camX/cell)*cell-cell;
    const startY=Math.floor(camY/cell)*cell-cell;
    for(let wx=startX;wx<camX+game.width+cell;wx+=cell){
      for(let wy=startY;wy<camY+game.height+cell;wy+=cell){
        const n=beachPixelHash(wx,wy,51);
        if(n<.24)continue;
        const x=wx-camX+beachPixelHash(wx,wy,52)*(cell-10);
        const y=wy-camY+beachPixelHash(wx,wy,53)*(cell-10);
        const width=(2+Math.floor(beachPixelHash(wx,wy,54)*4))*1.15;
        const px=Math.round(x/unit)*unit,py=Math.round(y/unit)*unit;
        if(n>.54){
          ctx.globalAlpha=.075+n*.075;
          ctx.fillStyle=n>.82?"#f4d9ae":"#c99f70";
          ctx.fillRect(px,py,width,unit);
          if(n>.78){
            ctx.globalAlpha=.11;
            ctx.fillStyle="#f8e5c4";
            ctx.fillRect(px+1,py-1,Math.max(1,width*.34),unit);
          }
        }else if(n<.34){
          ctx.globalAlpha=.08;
          ctx.fillStyle="#92785f";
          ctx.fillRect(px+1,py+1,unit,unit);
        }
      }
    }
    ctx.restore();
  }

  function drawBeachFoam(ctx,camX,camY){
    const samples=420;
    // Posição e desenho ancorados no mundo: a espuma não oscila com o tempo
    // nem é arredondada em relação à posição fracionária da câmera.
    const pixelCamX=Math.round(camX/2)*2;
    const pixelCamY=Math.round(camY/2)*2;
    ctx.save();
    for(let i=0;i<samples;i++){
      const n=beachPixelHash(i,29,61);
      if(n<.18)continue;
      const angle=i/samples*Math.PI*2;
      const scale=1.064;
      const f=coastFactor(angle)*scale;
      const tangent=Math.round((beachPixelHash(i,31,62)-.5)*6)*2;
      const worldX=Math.round((Math.cos(angle)*BEACH.rx*f-Math.sin(angle)*tangent)/2)*2;
      const worldY=Math.round((Math.sin(angle)*BEACH.ry*f+Math.cos(angle)*tangent)/2)*2;
      const px=worldX-pixelCamX;
      const py=worldY-pixelCamY;
      const width=5+Math.floor(beachPixelHash(i,33,63)*13);
      if(px< -42||py< -42||px>game.width+42||py>game.height+42)continue;

      // Filete de sombra teal, com posição fixa em relação à costa.
      ctx.globalAlpha=.30+beachPixelHash(i,37,65)*.22;
      ctx.fillStyle="#287b78";
      ctx.fillRect(px-2,py+3,width+5,3);
      ctx.fillRect(px+3,py+5,Math.max(4,width-2),2);

      // Placas escalonadas de espuma, sem deslocamento ou ondulação por frame.
      ctx.globalAlpha=.62+beachPixelHash(i,39,66)*.30;
      ctx.fillStyle=i%4===0?"#c8eee3":"#fff6df";
      ctx.fillRect(px,py,width,3);
      ctx.fillRect(px+3,py-2,Math.max(3,width*.58),2);
      ctx.fillRect(px+Math.max(2,width*.64),py+2,Math.max(3,width*.30),2);
      if(i%3===0){
        ctx.globalAlpha=.55;
        ctx.fillStyle="#b0dfd6";
        ctx.fillRect(px+2,py+4,Math.max(4,width*.42),2);
      }
      if(i%7===0){
        ctx.globalAlpha=.72;
        ctx.fillStyle="#ffffff";
        ctx.fillRect(px+Math.max(2,width*.52),py-4,3,2);
      }
    }
    ctx.globalAlpha=1;
    ctx.restore();
  }

  function drawBeachDrySand(ctx,w,h,camX,camY){
    ctx.save();
    traceBeachPixelIsland(ctx,-camX,-camY,1.0);
    ctx.clip();

    // Preenche o terreno com a mesma textura repetível, ancorada nas coordenadas do mundo.
    // A câmera apenas revela outra parte do padrão; não estica uma imagem sobre o mapa inteiro.
    if(BEACH_SAND_TEXTURE_READY&&BEACH_SAND_TEXTURE_CANVAS){
      if(BEACH_SAND_PATTERN_CONTEXT!==ctx||!BEACH_SAND_PATTERN){
        BEACH_SAND_PATTERN=ctx.createPattern(BEACH_SAND_TEXTURE_CANVAS,"repeat");
        BEACH_SAND_PATTERN_CONTEXT=ctx;
      }
      if(BEACH_SAND_PATTERN){
        ctx.save();
        ctx.translate(-camX,-camY);
        ctx.fillStyle=BEACH_SAND_PATTERN;
        ctx.fillRect(camX,camY,w,h);
        ctx.restore();
      }else{
        ctx.fillStyle="#ebcc9b";
        ctx.fillRect(0,0,w,h);
      }
    }else{
      ctx.fillStyle="#ebcc9b";
      ctx.fillRect(0,0,w,h);
    }

    // A areia clareia gradualmente para o interior e ganha pigmento âmbar
    // conforme se aproxima da água, sem uma linha seca/molhada abrupta.
    const transitionBands=[
      {width:156,color:"#e5c397",alpha:.035},
      {width:112,color:"#d7b084",alpha:.040},
      {width:68,color:"#c49a70",alpha:.035},
      {width:34,color:"#b98b64",alpha:.020}
    ];
    ctx.save();
    ctx.lineJoin="miter";
    ctx.lineCap="butt";
    transitionBands.forEach(function(band){
      ctx.globalAlpha=band.alpha;
      ctx.strokeStyle=band.color;
      ctx.lineWidth=band.width;
      traceBeachPixelIsland(ctx,-camX,-camY,1.0);
      ctx.stroke();
    });
    ctx.restore();

    // Granulação de contato fina e esparsa, sem pedras ou conchas gigantes.
    const grainCell=24;
    const grainStartX=Math.floor(camX/grainCell)*grainCell-grainCell;
    const grainStartY=Math.floor(camY/grainCell)*grainCell-grainCell;
    for(let wx=grainStartX;wx<camX+w+grainCell;wx+=grainCell){
      for(let wy=grainStartY;wy<camY+h+grainCell;wy+=grainCell){
        const nx=wx/BEACH.rx,ny=wy/BEACH.ry;
        const distance=Math.hypot(nx,ny);
        if(distance<.0001)continue;
        const angle=Math.atan2(ny,nx);
        const inward=(coastFactor(angle)-distance)*Math.min(BEACH.rx,BEACH.ry);
        if(inward<=0||inward>112)continue;
        const n=beachPixelHash(wx,wy,83);
        if(n<.34)continue;
        const px=Math.round((wx-camX)/2)*2;
        const py=Math.round((wy-camY)/2)*2;
        ctx.globalAlpha=(.025+(1-inward/112)*.065)*(n>.82?1:.72);
        ctx.fillStyle=n>.82?"#f2c98d":"#a9704c";
        const size=1;
        ctx.fillRect(px,py,size,1);
        if(n>.76)ctx.fillRect(px+2,py+1,1,1);
      }
    }
    ctx.restore();
  }

  function drawBeachDepthGradient(ctx,w,h,camX,camY){
    // Profundidade contínua com tons mais fechados: turquesa junto à costa
    // e azul oceânico mais profundo no horizonte, sem anéis artificiais.
    const centerX=-camX;
    const centerY=-camY;
    const verticalScale=BEACH.rx/BEACH.ry;
    const shallowRadius=BEACH.rx*1.055;
    // A profundidade agora se distribui no mar visível, não só muito além da costa.
    const deepRadius=BEACH.rx*2.35;
    ctx.save();
    ctx.translate(centerX,centerY);
    ctx.scale(1,verticalScale);
    const ocean=ctx.createRadialGradient(0,0,shallowRadius,0,0,deepRadius);
    ocean.addColorStop(0.00,"#287e83");
    ocean.addColorStop(0.06,"#226f7c");
    ocean.addColorStop(0.14,"#1b6177");
    ocean.addColorStop(0.25,"#15536e");
    ocean.addColorStop(0.42,"#104563");
    ocean.addColorStop(0.60,"#0c3957");
    ocean.addColorStop(0.80,"#082b47");
    ocean.addColorStop(1.00,"#061f36");
    ctx.fillStyle=ocean;
    ctx.fillRect(-centerX,-centerY/verticalScale,w,h/verticalScale);
    ctx.restore();
  }

  function drawBeach(ctx,w,h,camX,camY){
    if(game.mapId!=="beach"){drawMapGround(ctx,w,h,camX,camY);return;}

    // O mar recebe um gradiente contínuo de profundidade, sem anéis ou faixas chapadas.
    drawBeachDepthGradient(ctx,w,h,camX,camY);
    drawBeachWaterSurface(ctx,w,h,camX,camY,71);
    drawBeachWaveField(ctx,w,h,camX,camY,97);

    // Primeiro a areia seca ocupa o interior da praia.
    drawBeachDrySand(ctx,w,h,camX,camY);

    // Depois, a areia molhada aparece somente no anel junto à água.
    drawBeachWetSandBand(ctx,camX,camY);

    // Linha costeira em degraus e espuma ficam por cima das duas texturas.
    ctx.save();
    traceBeachPixelIsland(ctx,-camX,-camY,1.061);
    ctx.strokeStyle="#2c7775";
    ctx.lineWidth=5;
    ctx.lineJoin="miter";
    ctx.stroke();
    traceBeachPixelIsland(ctx,-camX,-camY,1.058);
    ctx.strokeStyle="rgba(190,232,216,.76)";
    ctx.lineWidth=2;
    ctx.lineJoin="miter";
    ctx.stroke();
    ctx.restore();

    drawBeachFoam(ctx,camX,camY);
  }

  function drawBeachPropShadowPass(ctx,camX,camY){
    if(!game||game.mapId!=="beach"||!Array.isArray(game.obstacles))return;

    game.obstacles.forEach(function(p){
      if(p.shadow===false||!p.drawW||!p.drawH)return;

      const groundPlane=p.groundPlane===true;
      const palmTree=p.spriteIndex===17;
      const beachBalls=p.spriteIndex===15;
      const largeStructure=[0,1,2,3].includes(p.spriteIndex);
      const x=p.x-camX;
      const y=p.y-camY;
      if(palmTree){
        ctx.save();ctx.translate(x+p.drawW*.13,y+p.drawH*.42);ctx.rotate(-.34+(p.rot||0)*.18);
        ctx.globalAlpha=.16;ctx.fillStyle="#49372e";
        const shadowW=p.drawW*.78,shadowH=Math.max(7,p.drawH*.105);
        ctx.beginPath();ctx.moveTo(-shadowW*.52,-shadowH*.12);ctx.lineTo(-shadowW*.36,-shadowH*.56);ctx.lineTo(shadowW*.23,-shadowH*.62);ctx.lineTo(shadowW*.52,-shadowH*.12);ctx.lineTo(shadowW*.38,shadowH*.48);ctx.lineTo(-shadowW*.31,shadowH*.48);ctx.closePath();ctx.fill();
        ctx.globalAlpha=.22;ctx.beginPath();ctx.ellipse(-p.drawW*.06,0,p.drawW*.18,Math.max(3,p.drawH*.035),-.12,0,Math.PI*2);ctx.fill();ctx.restore();return;
      }
      if(beachBalls){
        ctx.save();ctx.translate(x,y+p.drawH*.37);ctx.fillStyle="#49372e";ctx.globalAlpha=.24;
        ctx.beginPath();ctx.ellipse(-p.drawW*.18,0,p.drawW*.20,Math.max(3,p.drawH*.075),0,0,Math.PI*2);ctx.ellipse(p.drawW*.18,1,p.drawW*.20,Math.max(3,p.drawH*.075),0,0,Math.PI*2);ctx.fill();ctx.restore();return;
      }
      const width=p.drawW*(groundPlane ? 0.66 : largeStructure ? 1.02 : 0.88);
      const height=Math.max(groundPlane?3:6,p.drawH*(groundPlane ? 0.12 : palmTree ? 0.28 : largeStructure ? 0.24 : 0.19));
      const offsetX=p.drawW*(groundPlane ? 0.015 : palmTree ? 0.19 : largeStructure ? 0.11 : 0.075);
      const offsetY=p.drawH*(groundPlane ? 0.045 : palmTree ? 0.22 : largeStructure ? 0.16 : 0.12);
      const shadowX=x+offsetX;
      const shadowY=y+offsetY;
      const margin=width*.5+18;

      if(shadowX< -margin||shadowY< -height-24||shadowX>game.width+margin||shadowY>game.height+height+24)return;

      ctx.save();
      ctx.translate(shadowX,shadowY);
      ctx.rotate((p.rot||0)*.42);

      // Sombra externa em degraus: acompanha a projeção e a dimensão do objeto.
      const rows=groundPlane?5:7;
      const rowH=groundPlane?2:3;
      ctx.globalAlpha=groundPlane ? 0.105 : palmTree ? 0.19 : largeStructure ? 0.18 : 0.155;
      ctx.fillStyle="#49382f";
      for(let row=0;row<rows;row++){
        const t=(row-(rows-1)/2)/Math.max(1,(rows-1)/2);
        const profile=Math.sqrt(Math.max(.12,1-t*t));
        const halfWidth=width*.5*profile;
        const stepInset=groundPlane?0:Math.abs(t)*2.2;
        ctx.fillRect(-halfWidth+stepInset,row*rowH,Math.max(1,halfWidth*2-stepInset*2),rowH+1);
      }

      // Núcleo mais escuro, curto e deslocado na direção da luz, dá contato com o chão.
      ctx.globalAlpha=groundPlane ? 0.07 : 0.095;
      ctx.fillStyle="#302923";
      const coreWidth=width*(groundPlane ? 0.52 : 0.62);
      const coreHeight=Math.max(2,height*.28);
      const coreRows=groundPlane?2:3;
      for(let row=0;row<coreRows;row++){
        const t=(row-(coreRows-1)/2)/Math.max(1,(coreRows-1)/2);
        const profile=Math.sqrt(Math.max(.25,1-t*t));
        const halfWidth=coreWidth*.5*profile;
        ctx.fillRect(-halfWidth,row*2,halfWidth*2,2);
      }

      // Reflexo terroso muito discreto para não transformar a sombra em uma mancha preta.
      if(!groundPlane&&palmTree){
        ctx.globalAlpha=.07;
        ctx.fillStyle="#72513d";
        ctx.fillRect(-width*.19,-2,width*.38,2);
      }
      ctx.restore();
    });
  }

  function drawBeachPropsInPixelStyle(ctx,camX,camY,foreground){
    drawBeachProps(ctx,camX,camY,foreground);
  }

  function beachPixelRect(ctx,x,y,w,h,fill,stroke,lineWidth){
    x=Math.round(x);y=Math.round(y);w=Math.round(w);h=Math.round(h);
    ctx.fillStyle=fill;ctx.fillRect(x,y,w,h);
    if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=lineWidth||3;ctx.lineJoin="miter";ctx.strokeRect(x+.5,y+.5,w-1,h-1);}
  }
  function beachPixelPath(ctx,points,fill,stroke,lineWidth){
    ctx.beginPath();
    points.forEach(function(point,index){
      const x=Math.round(point[0]),y=Math.round(point[1]);
      if(index===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);
    });
    ctx.closePath();ctx.fillStyle=fill;ctx.fill();
    if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=lineWidth||3;ctx.lineJoin="miter";ctx.lineCap="square";ctx.stroke();}
  }
  function beachPixelShadow(ctx,x,y,w,h){
    beachPixelPath(ctx,[[x-w/2+8,y-h/2+4],[x+w/2-8,y-h/2+4],[x+w/2,y-h/2+10],
      [x+w/2,y+h/2-8],[x+w/2-10,y+h/2],[x-w/2+8,y+h/2],[x-w/2,y+h/2-8],
      [x-w/2,y-h/2+10]],"#9a6848",null);
    beachPixelRect(ctx,x-w/2+14,y-h/2+5,w-28,h-10,"rgba(79,52,43,.22)");
  }
  function beachPixelOvalPath(rx,ry,step){
    const points=[];
    for(let i=0;i<32;i++){
      const angle=i/32*Math.PI*2;
      points.push([Math.round(Math.cos(angle)*rx/step)*step,Math.round(Math.sin(angle)*ry/step)*step]);
    }
    return points;
  }
  function drawBeachAtlasSprite(ctx,p){
    if(!BEACH_ATLAS_READY || !p || !Number.isInteger(p.spriteIndex))return true;
    const crop=BEACH_ATLAS_CROPS[p.spriteIndex];
    // A célula 13 da prancha é deliberadamente pulada.
    if(!crop)return true;
    const [sx,sy,sw,sh]=crop;
    const drawH=Number(p.drawH)||64;
    const drawW=Number(p.drawW)||drawH*(sw/sh);
    ctx.save();
    ctx.imageSmoothingEnabled=true;
    if("imageSmoothingQuality" in ctx)ctx.imageSmoothingQuality="high";
    ctx.drawImage(
      BEACH_ATLAS_IMAGE,
      (p.spriteIndex%6)*BEACH_ATLAS_CELL_W+sx,
      Math.floor(p.spriteIndex/6)*BEACH_ATLAS_CELL_H+sy,
      sw,sh,
      -drawW/2,-drawH/2,drawW,drawH
    );
    ctx.restore();
    return true;
  }

  function drawBeachPixelProp(ctx,p){
    if(p && Number.isInteger(p.spriteIndex))return drawBeachAtlasSprite(ctx,p);
    const dark="#392e2a",darkSoft="#554036",wood="#805337",woodLight="#b77b4e";
    const pink="#ed6b9d",pinkLight="#ffb8d1",cream="#fff0d7",teal="#368f91";
    if(p.type==="umbrella"){
      // Guarda-sol visto de cima: copa octogonal com gomos radiais bem separados.
      const rim=[[-2,-34],[19,-28],[32,-12],[33,9],[19,28],[-2,34],[-23,27],[-34,8],[-31,-13],[-16,-29]];
      beachPixelPath(ctx,rim,"#f4d8b7",dark,4);
      for(let i=0;i<rim.length;i++){
        const a=rim[i],b=rim[(i+1)%rim.length];
        const colors=["#ef78a7","#fff0d7","#f28bb2","#fff0d7","#df5b91","#fff0d7","#ee80aa","#fff0d7","#e96d9b","#fff0d7"];
        beachPixelPath(ctx,[[0,0],a,b],colors[i],null);
      }
      // Reforço da borda e costuras dos painéis.
      beachPixelPath(ctx,rim,"rgba(0,0,0,0)",dark,3);
      for(let i=0;i<rim.length;i+=2){
        beachPixelPath(ctx,[[0,0],rim[i]],darkSoft,null);
      }
      beachPixelRect(ctx,-4,-4,8,8,"#f8d58e",dark,2);
      beachPixelRect(ctx,-2,-2,4,4,cream,null);
      return true;
    }
    if(p.type==="chair"){
      // Espreguiçadeira vista de cima: estrutura de madeira, lona listrada e travessas.
      beachPixelPath(ctx,[[-22,-32],[22,-32],[22,31],[-22,31]],wood,dark,4);
      beachPixelRect(ctx,-17,-27,34,51,"#f5dfc2",dark,2);
      beachPixelRect(ctx,-14,-24,8,43,pink,null);
      beachPixelRect(ctx,-2,-24,7,43,pink,null);
      beachPixelRect(ctx,10,-24,6,43,pink,null);
      beachPixelRect(ctx,-17,-27,34,6,"#fff4df",dark,1);
      // Almofada superior, dobradiças e pés reconhecíveis.
      beachPixelPath(ctx,[[-16,-24],[0,-29],[16,-24],[14,-9],[-14,-9]],"#f4b3ca",dark,2);
      beachPixelRect(ctx,-12,-21,24,4,"#ffe8da",null);
      beachPixelRect(ctx,-23,-30,5,12,woodLight,dark,1);
      beachPixelRect(ctx,18,-30,5,12,woodLight,dark,1);
      beachPixelRect(ctx,-23,25,5,9,woodLight,dark,1);
      beachPixelRect(ctx,18,25,5,9,woodLight,dark,1);
      beachPixelRect(ctx,-18,3,36,4,cream,dark,1);
      beachPixelRect(ctx,-18,20,36,4,cream,dark,1);
      return true;
    }
    if(p.type==="towel"){
      // Toalha plana, listras claras e franjas visíveis.
      beachPixelPath(ctx,[[-22,-31],[22,-31],[22,29],[17,34],[-18,34],[-22,29]],p.color||pink,dark,3);
      beachPixelRect(ctx,-15,-27,6,54,cream,null);
      beachPixelRect(ctx,-2,-27,6,54,cream,null);
      beachPixelRect(ctx,11,-27,6,54,cream,null);
      beachPixelRect(ctx,-19,-34,38,5,"#f8d8c6",dark,1);
      beachPixelRect(ctx,-19,32,38,5,"#f8d8c6",dark,1);
      for(let x=-17;x<=15;x+=8)beachPixelRect(ctx,x,37,3,4,cream,null);
      return true;
    }
    if(p.type==="cooler"){
      // Caixa térmica retangular com tampa, fecho e alças.
      beachPixelPath(ctx,[[-21,-17],[21,-17],[24,-12],[24,16],[19,21],[-19,21],[-24,16],[-24,-12]],"#efe7d4",dark,4);
      beachPixelRect(ctx,-20,-13,40,11,pink,dark,2);
      beachPixelRect(ctx,-18,1,36,14,"#4e9292",dark,2);
      beachPixelRect(ctx,-8,-20,16,5,cream,dark,2);
      beachPixelRect(ctx,-4,-2,8,5,"#d69a64",dark,1);
      beachPixelRect(ctx,-19,17,8,4,woodLight,null);
      beachPixelRect(ctx,11,17,8,4,woodLight,null);
      return true;
    }
    if(p.type==="surfboard"){
      // Prancha alongada com bico, quilha e faixa central.
      beachPixelPath(ctx,[[0,-39],[9,-30],[13,-13],[13,17],[8,32],[0,41],[-8,32],[-13,17],[-13,-13],[-9,-30]],cream,dark,3);
      beachPixelPath(ctx,[[0,-33],[5,-23],[7,17],[0,32],[-7,17],[-5,-23]],pink,dark,1);
      beachPixelRect(ctx,-2,-20,4,37,teal,null);
      beachPixelPath(ctx,[[-7,31],[0,39],[7,31],[0,27]],woodLight,dark,1);
      beachPixelRect(ctx,-4,-28,8,4,"#fff8e8",null);
      return true;
    }
    if(p.type==="castle"){
      // Castelo de areia com torres, ameias e entrada frontal.
      beachPixelPath(ctx,[[-25,20],[-25,-11],[-19,-11],[-19,-24],[-7,-24],[-7,-13],[-5,-13],[-5,-32],[7,-32],[7,-13],[13,-13],[13,-24],[24,-24],[24,-11],[29,-11],[29,20]],"#e9c18b",dark,3);
      beachPixelRect(ctx,-20,-7,12,22,"#f7d9a6",dark,1);
      beachPixelRect(ctx,8,-7,12,22,"#f7d9a6",dark,1);
      beachPixelRect(ctx,-5,1,12,19,"#76503a",dark,2);
      beachPixelRect(ctx,-2,6,6,12,"#4b382f",null);
      beachPixelRect(ctx,-2,-43,4,15,wood,dark,1);
      beachPixelPath(ctx,[[2,-42],[18,-38],[2,-32]],pink,dark,1);
      beachPixelRect(ctx,-22,-15,9,4,cream,null);
      beachPixelRect(ctx,13,-15,9,4,cream,null);
      beachPixelRect(ctx,-3,-24,8,4,cream,null);
      return true;
    }
    if(p.type==="ball"){
      // Bola de praia circular, com painéis alternados fáceis de distinguir.
      beachPixelPath(ctx,[[-10,-13],[4,-16],[15,-7],[16,7],[7,16],[-7,15],[-16,5],[-15,-7]],cream,dark,3);
      beachPixelPath(ctx,[[-10,-13],[0,-15],[1,0],[-4,14],[-12,12],[-16,4],[-15,-7]],pink,dark,1);
      beachPixelPath(ctx,[[1,-14],[9,-12],[15,-6],[16,5],[10,11],[4,7]],"#4ca6a2",dark,1);
      beachPixelRect(ctx,-5,-10,5,4,"#fff9e9",null);
      return true;
    }
    if(p.type==="palm"){
      // Copa vista de cima, com folhas separadas e tronco central.
      const fronds=[
        [[0,0],[-7,-14],[-10,-34],[0,-48],[7,-31],[5,-12]],
        [[0,0],[8,-13],[26,-27],[42,-22],[35,-7],[12,5]],
        [[0,0],[16,3],[37,14],[39,29],[21,26],[5,12]],
        [[0,0],[8,14],[11,35],[0,47],[-8,30],[-5,11]],
        [[0,0],[-8,13],[-28,28],[-43,20],[-31,5],[-11,-4]],
        [[0,0],[-16,-4],[-36,-18],[-33,-34],[-17,-25],[-5,-10]]
      ];
      fronds.forEach(function(points,i){
        beachPixelPath(ctx,points,i%2?"#367b45":"#4e914b",dark,3);
        beachPixelPath(ctx,[points[0],points[1],points[2]],"#8abb55",null);
      });
      beachPixelRect(ctx,-7,-7,14,14,"#9b6740",dark,3);
      beachPixelRect(ctx,-3,-3,6,6,"#c48c56",null);
      return true;
    }
    if(p.type==="lifeguard"){
      // Posto elevado: plataforma quadrada, telhado claro e escada frontal.
      beachPixelPath(ctx,[[-34,-27],[34,-27],[39,-20],[39,24],[32,31],[-32,31],[-39,24],[-39,-20]],wood,dark,4);
      beachPixelRect(ctx,-28,-20,56,39,"#e6d2ac",dark,2);
      beachPixelRect(ctx,-23,-15,46,29,"#4b7774",dark,2);
      beachPixelRect(ctx,-8,-14,16,28,"#f4ddbd",dark,2);
      beachPixelPath(ctx,[[-40,-24],[-31,-38],[0,-49],[31,-38],[40,-24],[32,-19],[-32,-19]],"#c78b55",dark,3);
      beachPixelRect(ctx,-27,-35,13,4,"#ebc27d",null);
      beachPixelRect(ctx,-7,-42,14,4,"#ebc27d",null);
      beachPixelRect(ctx,15,-35,13,4,"#ebc27d",null);
      beachPixelRect(ctx,-6,31,12,14,wood,dark,2);
      beachPixelRect(ctx,-11,41,22,5,woodLight,dark,2);
      beachPixelRect(ctx,22,-7,13,13,cream,dark,2);
      beachPixelRect(ctx,25,-4,7,7,pink,null);
      return true;
    }
    if(p.type==="bar"){
      // Quiosque visto de cima, com cobertura listrada e balcão.
      beachPixelPath(ctx,[[-52,-28],[52,-28],[59,-21],[59,27],[-59,27],[-59,-21]],wood,dark,4);
      beachPixelRect(ctx,-49,-22,98,43,"#d9bd91",dark,2);
      beachPixelRect(ctx,-45,-18,90,12,"#b8764c",null);
      beachPixelRect(ctx,-45,-2,90,21,"#4f8781",null);
      beachPixelRect(ctx,-29,3,17,13,"#e6d3b1",dark,1);
      beachPixelRect(ctx,-5,3,17,13,"#e6d3b1",dark,1);
      beachPixelRect(ctx,20,3,17,13,"#e6d3b1",dark,1);
      beachPixelPath(ctx,[[-61,-28],[-48,-43],[48,-43],[61,-28]],pink,dark,3);
      beachPixelRect(ctx,-39,-39,10,9,cream,null);
      beachPixelRect(ctx,-6,-41,11,11,cream,null);
      beachPixelRect(ctx,27,-39,10,9,cream,null);
      return true;
    }
    if(p.type==="rock"){
      // Pedra com planos superiores e recortes angulares.
      beachPixelPath(ctx,[[-30,13],[-34,-3],[-23,-23],[-7,-31],[12,-28],[29,-13],[34,6],[22,24],[-19,25]],"#69675e",dark,4);
      beachPixelPath(ctx,[[-26,-2],[-20,-19],[-6,-26],[5,-22],[-7,-7]],"#b8aa8e",null);
      beachPixelPath(ctx,[[5,-22],[15,-19],[28,-10],[31,2],[17,-3]],"#8c897a",null);
      beachPixelRect(ctx,-19,11,12,5,"#4c4a45",null);
      beachPixelRect(ctx,7,-6,9,4,"#d3c4a1",null);
      return true;
    }
    if(p.type==="cabana"){
      // Cabana de palha com abertura central e varanda.
      beachPixelPath(ctx,[[-34,-29],[34,-29],[42,-21],[42,28],[34,35],[-34,35],[-42,27],[-42,-21]],wood,dark,4);
      beachPixelRect(ctx,-31,-22,62,48,"#e2c99d",dark,2);
      beachPixelRect(ctx,-23,-15,46,26,"#477d7b",dark,2);
      beachPixelRect(ctx,-8,-15,16,40,"#684638",dark,2);
      beachPixelPath(ctx,[[-45,-24],[-35,-39],[0,-55],[35,-39],[45,-24],[33,-19],[-33,-19]],"#b8794c",dark,3);
      beachPixelRect(ctx,-30,-35,10,4,"#ebc27d",null);
      beachPixelRect(ctx,-5,-48,10,4,"#ebc27d",null);
      beachPixelRect(ctx,20,-35,10,4,"#ebc27d",null);
      beachPixelRect(ctx,-11,29,22,7,woodLight,dark,2);
      return true;
    }
    if(p.type==="shower"){
      // Chuveiro simples com base, coluna, braço e gotas em pixels.
      beachPixelRect(ctx,-12,18,25,9,"#aa855c",dark,2);
      beachPixelRect(ctx,-3,-26,6,47,wood,dark,2);
      beachPixelRect(ctx,-3,-30,27,6,"#d8c29b",dark,2);
      beachPixelRect(ctx,18,-35,10,7,wood,dark,2);
      beachPixelRect(ctx,18,-22,4,5,"#82d9d1",null);
      beachPixelRect(ctx,25,-15,4,5,"#82d9d1",null);
      beachPixelRect(ctx,13,-11,4,5,"#b3eee0",null);
      beachPixelRect(ctx,23,-3,4,5,"#82d9d1",null);
      return true;
    }
    return false;
  }

  function drawBeachProps(ctx,camX,camY,foreground){
    // Pequena tolerância de profundidade evita que a ponta da capa seja encoberta por objetos quase alinhados aos pés. Objetos claramente à frente continuam passando sobre a personagem.
    const playerFeetY=game.player.y+38;
    const orderedProps=game.obstacles.map(function(p,index){
      const depthY=Number.isFinite(p.depthY)?p.depthY:(p.drawH?p.y+p.drawH*.46:p.y);
      return {prop:p,depthY:depthY,index:index};
    }).filter(function(item){
      // Tapetes, areia, bolas, boias e conchas (sprite 21) são sempre parte do chão.
      if(item.prop.groundPlane===true)return !foreground;
      return foreground?item.depthY>=playerFeetY:item.depthY<playerFeetY;
    }).sort(function(a,b){
      // O chão (inclusive as conchas) fica atrás de todos os objetos verticais.
      if(a.prop.groundPlane!==b.prop.groundPlane)return a.prop.groundPlane?-1:1;
      // Dentro de cada camada, desenha do fundo para a frente.
      return a.depthY-b.depthY||a.index-b.index;
    });
    orderedProps.forEach(function(item){
      const p=item.prop;
      const x=p.x-camX,y=p.y-camY;
      // Margens baseadas no tamanho real do sprite evitam cortes enquanto ele ainda está visível.
      const halfW=(p.drawW||120)*.7+36,halfH=(p.drawH||120)*.7+36;
      if(x< -halfW||y< -halfH||x>game.width+halfW||y>game.height+halfH)return;
      ctx.save();ctx.translate(x,y);ctx.rotate(p.rot||0);
      if(game.mapId==="beach"&&drawBeachPixelProp(ctx,p)){ctx.restore();return;}
      if(p.type==="towel"){
        ctx.fillStyle="rgba(104,86,69,.09)";ctx.beginPath();ctx.ellipse(2,7,34,44,0,0,Math.PI*2);ctx.fill();ctx.fillStyle=p.color||"#a18e80";ctx.strokeStyle="#f7ead5";ctx.lineWidth=2.2;ctx.beginPath();ctx.roundRect(-25,-41,50,82,5);ctx.fill();ctx.stroke();ctx.save();ctx.beginPath();ctx.roundRect(-22,-38,44,76,3);ctx.clip();ctx.strokeStyle="rgba(255,244,224,.66)";ctx.lineWidth=4;for(let xx=-20;xx<=20;xx+=10){ctx.beginPath();ctx.moveTo(xx,-39);ctx.lineTo(xx,39);ctx.stroke();}ctx.restore();
      }else if(p.type==="chair"){
        ctx.fillStyle="rgba(104,86,69,.09)";ctx.beginPath();ctx.ellipse(1,10,35,27,0,0,Math.PI*2);ctx.fill();ctx.strokeStyle="#6c5949";ctx.lineWidth=3.6;ctx.lineCap="round";ctx.beginPath();ctx.moveTo(-19,-23);ctx.lineTo(-27,28);ctx.moveTo(18,-23);ctx.lineTo(26,28);ctx.moveTo(-18,9);ctx.lineTo(18,-11);ctx.moveTo(18,9);ctx.lineTo(-18,-11);ctx.stroke();ctx.fillStyle=p.color||"#937465";ctx.strokeStyle="#f5e4cc";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-17,-31);ctx.quadraticCurveTo(0,-38,17,-31);ctx.lineTo(14,12);ctx.quadraticCurveTo(0,19,-14,12);ctx.closePath();ctx.fill();ctx.stroke();ctx.strokeStyle="rgba(255,246,226,.58)";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-8,-29);ctx.lineTo(-6,12);ctx.moveTo(0,-32);ctx.lineTo(0,15);ctx.moveTo(8,-29);ctx.lineTo(6,12);ctx.stroke();ctx.fillStyle="#f3e7d2";ctx.beginPath();ctx.roundRect(-13,-34,26,8,3);ctx.fill();
      }else if(p.type==="umbrella"){
        ctx.fillStyle="rgba(104,86,69,.08)";ctx.beginPath();ctx.ellipse(2,10,43,33,0,0,Math.PI*2);ctx.fill();ctx.strokeStyle="#83654b";ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(0,-3);ctx.lineTo(0,42);ctx.stroke();ctx.fillStyle=p.color||"#987768";ctx.strokeStyle="#f8ead5";ctx.lineWidth=2.3;ctx.beginPath();ctx.ellipse(0,-9,40,30,0,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.save();ctx.beginPath();ctx.ellipse(0,-9,38,28,0,0,Math.PI*2);ctx.clip();for(let i=0;i<8;i++){ctx.fillStyle=i%2?"rgba(255,249,226,.42)":"rgba(76,67,57,.07)";ctx.beginPath();ctx.moveTo(0,-9);ctx.arc(0,-9,39,i*Math.PI/4,(i+1)*Math.PI/4);ctx.closePath();ctx.fill();}ctx.restore();ctx.fillStyle="#eddfc5";ctx.beginPath();ctx.arc(0,-9,4.5,0,Math.PI*2);ctx.fill();
      }else if(p.type==="cooler"){
        ctx.fillStyle="rgba(104,86,69,.09)";ctx.beginPath();ctx.ellipse(2,10,28,18,0,0,Math.PI*2);ctx.fill();ctx.fillStyle="#e8e0ce";ctx.strokeStyle="#766c5b";ctx.lineWidth=2;ctx.beginPath();ctx.roundRect(-23,-16,46,33,5);ctx.fill();ctx.stroke();ctx.fillStyle="#b86e62";ctx.beginPath();ctx.roundRect(-21,-12,42,9,3);ctx.fill();ctx.fillStyle="#5d7c79";ctx.beginPath();ctx.roundRect(-21,1,42,13,3);ctx.fill();ctx.strokeStyle="#fff1d8";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-10,-19);ctx.lineTo(10,-19);ctx.stroke();
      }else if(p.type==="surfboard"){
        ctx.fillStyle="rgba(104,86,69,.08)";ctx.beginPath();ctx.ellipse(4,6,18,48,.2,0,Math.PI*2);ctx.fill();const b=ctx.createLinearGradient(-15,0,15,0);b.addColorStop(0,"#d5c9ad");b.addColorStop(.5,"#f3e5ca");b.addColorStop(1,"#bca88b");ctx.fillStyle=b;ctx.strokeStyle="#8c806d";ctx.lineWidth=2.1;ctx.beginPath();ctx.moveTo(0,-48);ctx.bezierCurveTo(20,-31,20,25,0,49);ctx.bezierCurveTo(-20,25,-20,-31,0,-48);ctx.fill();ctx.stroke();ctx.strokeStyle="#b86f66";ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(0,-37);ctx.lineTo(0,38);ctx.stroke();ctx.strokeStyle="#648e90";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-11,5);ctx.lineTo(11,5);ctx.stroke();
      }else if(p.type==="castle"){
        ctx.fillStyle="rgba(104,86,69,.08)";ctx.beginPath();ctx.ellipse(0,10,32,22,0,0,Math.PI*2);ctx.fill();ctx.fillStyle="#c7a47b";ctx.strokeStyle="#9a7857";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-25,15);ctx.lineTo(-22,-9);ctx.lineTo(-13,-9);ctx.lineTo(-13,-21);ctx.lineTo(-5,-21);ctx.lineTo(-2,-7);ctx.lineTo(9,-7);ctx.lineTo(11,-22);ctx.lineTo(19,-22);ctx.lineTo(21,-9);ctx.lineTo(27,-9);ctx.lineTo(26,15);ctx.closePath();ctx.fill();ctx.stroke();ctx.fillStyle="#ead8b9";ctx.fillRect(-17,-1,5,11);ctx.fillRect(12,-1,5,11);ctx.fillRect(-3,2,7,13);
      }else if(p.type==="ball"){
        const b=ctx.createRadialGradient(-6,-7,1,0,0,17);b.addColorStop(0,"#faf3df");b.addColorStop(1,"#b9b6a5");ctx.fillStyle=b;ctx.strokeStyle="#726c5c";ctx.lineWidth=1.8;ctx.beginPath();ctx.arc(0,0,15,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.fillStyle="#967263";ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,14,-1.1,1.1);ctx.closePath();ctx.fill();ctx.fillStyle="#6c827d";ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,14,1.1,3.2);ctx.closePath();ctx.fill();
      }else if(p.type==="palm"){
        ctx.fillStyle="rgba(104,86,69,.09)";ctx.beginPath();ctx.ellipse(7,16,52,23,.15,0,Math.PI*2);ctx.fill();ctx.strokeStyle="#7e6047";ctx.lineWidth=14;ctx.lineCap="round";ctx.beginPath();ctx.moveTo(0,22);ctx.bezierCurveTo(-9,-10,13,-38,7,-68);ctx.stroke();ctx.strokeStyle="#b38b61";ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(1,13);ctx.bezierCurveTo(-4,-12,15,-38,7,-66);ctx.stroke();for(let i=0;i<9;i++){ctx.save();ctx.translate(7,-66);ctx.rotate(i*Math.PI*2/9);const g=ctx.createLinearGradient(0,0,0,-73);g.addColorStop(0,"#406d4f");g.addColorStop(1,"#78966b");ctx.fillStyle=g;ctx.strokeStyle="#365c47";ctx.lineWidth=1.6;ctx.beginPath();ctx.moveTo(0,0);ctx.quadraticCurveTo(-19,-35,-3,-76);ctx.quadraticCurveTo(2,-42,3,-4);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();}ctx.fillStyle="#9e744c";ctx.beginPath();ctx.arc(7,-66,8,0,Math.PI*2);ctx.fill();
      }else if(p.type==="lifeguard"){
        ctx.fillStyle="rgba(104,86,69,.09)";ctx.beginPath();ctx.ellipse(4,34,49,17,0,0,Math.PI*2);ctx.fill();ctx.strokeStyle="#765d49";ctx.lineWidth=6;ctx.beginPath();ctx.moveTo(-30,22);ctx.lineTo(-35,65);ctx.moveTo(30,22);ctx.lineTo(35,65);ctx.moveTo(-21,20);ctx.lineTo(-24,65);ctx.moveTo(21,20);ctx.lineTo(24,65);ctx.stroke();ctx.fillStyle="#d8c9ad";ctx.strokeStyle="#725c49";ctx.lineWidth=2;ctx.beginPath();ctx.roundRect(-43,-5,86,31,4);ctx.fill();ctx.stroke();ctx.fillStyle="#8b6759";ctx.fillRect(-39,0,78,8);ctx.fillStyle="#6b8f8d";ctx.fillRect(-39,10,78,10);ctx.strokeStyle="#f0dfc3";ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(-42,-6);ctx.lineTo(42,-6);ctx.moveTo(-34,-17);ctx.lineTo(34,-17);ctx.stroke();ctx.fillStyle="#957362";ctx.beginPath();ctx.moveTo(-47,-17);ctx.lineTo(0,-47);ctx.lineTo(47,-17);ctx.closePath();ctx.fill();ctx.stroke();ctx.fillStyle="#efe2c9";ctx.font="bold 10px system-ui";ctx.textAlign="center";ctx.fillText("SALVA-VIDAS",0,7);
      }else if(p.type==="bar"){
        ctx.fillStyle="rgba(58,54,44,.24)";ctx.beginPath();ctx.ellipse(3,30,62,25,0,0,Math.PI*2);ctx.fill();ctx.fillStyle="#cdbb9b";ctx.strokeStyle="#74614d";ctx.lineWidth=2.5;ctx.beginPath();ctx.roundRect(-58,-16,116,52,6);ctx.fill();ctx.stroke();ctx.fillStyle="#9a6b54";ctx.fillRect(-54,-11,108,16);ctx.fillStyle="#6c8980";ctx.fillRect(-50,10,100,20);ctx.strokeStyle="#e9dcc2";ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(-56,-17);ctx.lineTo(56,-17);ctx.stroke();ctx.fillStyle="#b67b65";ctx.beginPath();ctx.moveTo(-66,-19);ctx.lineTo(-43,-52);ctx.lineTo(43,-52);ctx.lineTo(66,-19);ctx.closePath();ctx.fill();ctx.strokeStyle="#f0dfc3";ctx.lineWidth=2;ctx.stroke();ctx.fillStyle="#efe2c9";ctx.font="bold 13px Georgia,serif";ctx.textAlign="center";ctx.fillText("PRAIA  •  BAR",0,-29);
      }else if(p.type==="rock"){
        const g=ctx.createLinearGradient(-24,-25,22,20);g.addColorStop(0,"#c2b9a3");g.addColorStop(1,"#827f72");ctx.fillStyle="rgba(47,54,37,.24)";ctx.beginPath();ctx.ellipse(5,13,39,21,0,0,Math.PI*2);ctx.fill();ctx.fillStyle=g;ctx.strokeStyle="#716e60";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-33,9);ctx.quadraticCurveTo(-42,-5,-24,-22);ctx.lineTo(-4,-31);ctx.quadraticCurveTo(18,-34,32,-13);ctx.quadraticCurveTo(44,5,28,18);ctx.quadraticCurveTo(0,28,-25,17);ctx.closePath();ctx.fill();ctx.stroke();ctx.fillStyle="rgba(255,250,230,.46)";ctx.beginPath();ctx.moveTo(-23,-16);ctx.lineTo(-4,-27);ctx.lineTo(8,-25);ctx.lineTo(-9,-12);ctx.closePath();ctx.fill();
      }else if(p.type==="farm-log"){
        ctx.fillStyle="rgba(45,43,30,.24)";ctx.beginPath();ctx.ellipse(2,12,52,17,0,0,Math.PI*2);ctx.fill();
        const wood=ctx.createLinearGradient(0,-15,0,16);wood.addColorStop(0,"#b17c4d");wood.addColorStop(.48,"#805436");wood.addColorStop(1,"#563b2b");
        ctx.fillStyle=wood;ctx.strokeStyle="#4d3528";ctx.lineWidth=3;ctx.beginPath();ctx.roundRect(-48,-13,96,26,12);ctx.fill();ctx.stroke();
        ctx.strokeStyle="rgba(211,163,105,.8)";ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(-30,-8);ctx.quadraticCurveTo(-4,-14,24,-7);ctx.moveTo(-35,1);ctx.quadraticCurveTo(0,-4,35,2);ctx.stroke();
        ctx.fillStyle="#d1a273";ctx.strokeStyle="#60402b";ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(-43,0,7,12,0,0,Math.PI*2);ctx.fill();ctx.stroke();
        ctx.strokeStyle="#8b6542";ctx.lineWidth=1.7;ctx.beginPath();ctx.ellipse(-43,0,4,8,0,0,Math.PI*2);ctx.stroke();ctx.beginPath();ctx.ellipse(-43,0,1.5,3,0,0,Math.PI*2);ctx.stroke();
        ctx.fillStyle="#60432d";ctx.beginPath();ctx.ellipse(43,0,6,11,0,0,Math.PI*2);ctx.fill();
        ctx.strokeStyle="#a77b4f";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(17,-10);ctx.lineTo(27,-18);ctx.moveTo(-2,11);ctx.lineTo(-11,18);ctx.stroke();
      }else if(p.type==="cabana"){
        ctx.fillStyle="rgba(104,86,69,.09)";ctx.beginPath();ctx.ellipse(0,23,50,29,0,0,Math.PI*2);ctx.fill();ctx.fillStyle="#e7d6b9";ctx.strokeStyle="#7d6b54";ctx.lineWidth=2.5;ctx.beginPath();ctx.moveTo(-42,20);ctx.lineTo(-36,-28);ctx.lineTo(36,-28);ctx.lineTo(42,20);ctx.closePath();ctx.fill();ctx.stroke();ctx.fillStyle="#b47c68";ctx.beginPath();ctx.moveTo(-49,-28);ctx.lineTo(0,-56);ctx.lineTo(49,-28);ctx.closePath();ctx.fill();ctx.stroke();ctx.fillStyle="#6b8880";ctx.fillRect(-31,-15,62,32);ctx.fillStyle="#e9d6b5";ctx.fillRect(-8,-15,16,32);ctx.strokeStyle="#765c49";ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(-39,18);ctx.lineTo(-43,47);ctx.moveTo(39,18);ctx.lineTo(43,47);ctx.stroke();
      }else if(p.type==="shower"){
        ctx.strokeStyle="#8a7963";ctx.lineWidth=5;ctx.lineCap="round";ctx.beginPath();ctx.moveTo(0,22);ctx.lineTo(0,-18);ctx.quadraticCurveTo(0,-31,12,-31);ctx.lineTo(22,-31);ctx.stroke();ctx.strokeStyle="#d4c6a6";ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(16,-36);ctx.lineTo(27,-36);ctx.stroke();ctx.strokeStyle="rgba(114,166,177,.7)";ctx.lineWidth=2;for(let i=0;i<5;i++){ctx.beginPath();ctx.moveTo(18+i*2,-30);ctx.lineTo(13+i*2,-13);ctx.stroke();}
      }else if(p.type==="tree"){
        ctx.fillStyle="#9a6d48";ctx.fillRect(-8,-25,16,52);ctx.fillStyle="#47764d";ctx.strokeStyle="#315d40";ctx.lineWidth=2;
        [-15,0,15].forEach(function(x){ctx.beginPath();ctx.arc(x,-31,22,0,Math.PI*2);ctx.fill();ctx.stroke();});
      }else if(p.type==="snow-pine"){
        ctx.fillStyle="#76543d";ctx.fillRect(-5,5,10,23);for(let i=0;i<3;i++){const yy=-47+i*19,half=30-i*5;ctx.fillStyle="#397369";ctx.beginPath();ctx.moveTo(0,yy-14);ctx.lineTo(half,yy+25);ctx.lineTo(-half,yy+25);ctx.closePath();ctx.fill();ctx.strokeStyle="#e4f2f5";ctx.lineWidth=3;ctx.stroke();}
      }else if(p.type==="ice-rock"){
        ctx.fillStyle="#a7cbd9";ctx.strokeStyle="#4e798b";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-29,17);ctx.lineTo(-22,-14);ctx.lineTo(-4,-31);ctx.lineTo(13,-25);ctx.lineTo(31,4);ctx.lineTo(20,23);ctx.closePath();ctx.fill();ctx.stroke();
      }else if(p.type==="dining-chair"){
        ctx.fillStyle="rgba(49,35,27,.16)";ctx.beginPath();ctx.ellipse(2,10,21,15,0,0,Math.PI*2);ctx.fill();
        ctx.fillStyle="#75503a";ctx.strokeStyle="#453329";ctx.lineWidth=2.5;ctx.beginPath();ctx.roundRect(-15,-20,30,37,5);ctx.fill();ctx.stroke();
        ctx.fillStyle="#b77d59";ctx.strokeStyle="#644331";ctx.beginPath();ctx.roundRect(-14,-23,28,17,5);ctx.fill();ctx.stroke();
        ctx.fillStyle="#d5a477";ctx.beginPath();ctx.roundRect(-14,-39,28,17,5);ctx.fill();ctx.stroke();
        ctx.strokeStyle="#5a4131";ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(-11,14);ctx.lineTo(-13,27);ctx.moveTo(11,14);ctx.lineTo(13,27);ctx.stroke();
      }else if(p.type==="restaurant-lamp"){
        ctx.fillStyle="rgba(49,35,27,.16)";ctx.beginPath();ctx.ellipse(2,23,20,10,0,0,Math.PI*2);ctx.fill();
        ctx.fillStyle="#564132";ctx.fillRect(-3,-12,6,37);ctx.fillStyle="#9a704b";ctx.beginPath();ctx.roundRect(-12,20,24,7,3);ctx.fill();ctx.strokeStyle="#5a4232";ctx.lineWidth=2;ctx.stroke();
        const glow=ctx.createRadialGradient(0,-38,2,0,-38,35);glow.addColorStop(0,"rgba(255,226,153,.72)");glow.addColorStop(1,"rgba(255,226,153,0)");ctx.fillStyle=glow;ctx.beginPath();ctx.arc(0,-38,35,0,Math.PI*2);ctx.fill();
        ctx.fillStyle="#e8c887";ctx.strokeStyle="#70513b";ctx.lineWidth=2;ctx.beginPath();ctx.roundRect(-14,-59,28,35,7);ctx.fill();ctx.stroke();ctx.strokeStyle="#fff0c5";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-9,-51);ctx.lineTo(9,-51);ctx.moveTo(-9,-33);ctx.lineTo(9,-33);ctx.stroke();
      }else if(p.type==="table"){
        ctx.fillStyle="rgba(65,43,30,.16)";ctx.beginPath();ctx.ellipse(0,14,42,18,0,0,Math.PI*2);ctx.fill();
        ctx.fillStyle="#4d392d";ctx.fillRect(-28,0,6,31);ctx.fillRect(22,0,6,31);ctx.fillStyle="#b98c60";ctx.strokeStyle="#563d2c";ctx.lineWidth=3;ctx.beginPath();ctx.roundRect(-39,-18,78,36,7);ctx.fill();ctx.stroke();
        ctx.fillStyle="#e6c28f";ctx.beginPath();ctx.arc(0,0,5,0,Math.PI*2);ctx.fill();ctx.strokeStyle="#81583a";ctx.lineWidth=1.5;ctx.stroke();
      }else if(p.type==="gym-rack"){
        ctx.strokeStyle="#353c45";ctx.lineWidth=8;ctx.beginPath();ctx.moveTo(-34,23);ctx.lineTo(-34,-28);ctx.moveTo(34,23);ctx.lineTo(34,-28);ctx.stroke();ctx.strokeStyle="#9da9ae";ctx.lineWidth=6;ctx.beginPath();ctx.moveTo(-45,-26);ctx.lineTo(45,-26);ctx.stroke();ctx.fillStyle="#343c46";[-43,-35,35,43].forEach(function(x){ctx.fillRect(x-6,-37,12,23);});
      }else if(p.type==="snowman"){
        ctx.fillStyle="rgba(44,76,91,.16)";ctx.beginPath();ctx.ellipse(2,19,25,9,0,0,Math.PI*2);ctx.fill();ctx.fillStyle="#f7fcff";ctx.strokeStyle="#8daebb";ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,7,17,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.beginPath();ctx.arc(0,-18,12,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.fillStyle="#263b48";ctx.beginPath();ctx.arc(-4,-21,1.8,0,Math.PI*2);ctx.arc(4,-21,1.8,0,Math.PI*2);ctx.fill();ctx.fillStyle="#e19b55";ctx.beginPath();ctx.moveTo(0,-17);ctx.lineTo(13,-14);ctx.lineTo(0,-11);ctx.fill();ctx.fillStyle="#a94e52";ctx.fillRect(-13,-7,26,5);ctx.fillStyle="#354c58";ctx.beginPath();ctx.arc(0,-31,10,Math.PI,Math.PI*2);ctx.fill();ctx.fillRect(-8,-34,16,4);
      }else if(p.type==="frozen-log"){
        ctx.fillStyle="rgba(42,77,89,.16)";ctx.beginPath();ctx.ellipse(2,10,37,13,0,0,Math.PI*2);ctx.fill();ctx.fillStyle="#826d5a";ctx.strokeStyle="#536b73";ctx.lineWidth=2;ctx.beginPath();ctx.roundRect(-37,-12,74,24,11);ctx.fill();ctx.stroke();ctx.fillStyle="#c2d8df";ctx.beginPath();ctx.ellipse(-29,0,8,11,0,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.strokeStyle="#7c9ca7";ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(-29,0,4,7,0,0,Math.PI*2);ctx.stroke();ctx.fillStyle="#dcebf0";ctx.fillRect(-12,-10,25,4);
      }else if(p.type==="snow-cabin"){
        ctx.fillStyle="rgba(39,65,79,.18)";ctx.beginPath();ctx.ellipse(4,27,53,22,0,0,Math.PI*2);ctx.fill();ctx.fillStyle="#89684d";ctx.strokeStyle="#4b5860";ctx.lineWidth=3;ctx.beginPath();ctx.roundRect(-43,-15,86,54,5);ctx.fill();ctx.stroke();ctx.fillStyle="#5c4540";ctx.beginPath();ctx.moveTo(-53,-13);ctx.lineTo(0,-54);ctx.lineTo(53,-13);ctx.closePath();ctx.fill();ctx.stroke();ctx.fillStyle="#e4f2f4";ctx.lineWidth=6;ctx.beginPath();ctx.moveTo(-53,-13);ctx.lineTo(0,-54);ctx.lineTo(53,-13);ctx.stroke();ctx.fillStyle="#59463b";ctx.fillRect(-10,7,20,32);ctx.fillStyle="#a5d4e2";ctx.fillRect(-33,-3,14,15);ctx.fillRect(19,-3,14,15);
      }else if(p.type==="hay-bale"){
        ctx.fillStyle="rgba(64,69,43,.15)";ctx.beginPath();ctx.ellipse(2,13,30,16,0,0,Math.PI*2);ctx.fill();ctx.fillStyle="#c9a44f";ctx.strokeStyle="#856d3c";ctx.lineWidth=2;ctx.beginPath();ctx.roundRect(-25,-16,50,32,8);ctx.fill();ctx.stroke();ctx.strokeStyle="#ead184";ctx.lineWidth=2;for(let k=-16;k<=16;k+=8){ctx.beginPath();ctx.moveTo(k,-12);ctx.lineTo(k+3,12);ctx.stroke();}ctx.strokeStyle="#8b6d3e";ctx.beginPath();ctx.ellipse(0,0,7,14,0,0,Math.PI*2);ctx.stroke();
      }else if(p.type==="barn"){
        ctx.fillStyle="rgba(62,60,42,.18)";ctx.beginPath();ctx.ellipse(3,25,55,21,0,0,Math.PI*2);ctx.fill();ctx.fillStyle="#a9584d";ctx.strokeStyle="#603f37";ctx.lineWidth=3;ctx.beginPath();ctx.roundRect(-46,-20,92,58,4);ctx.fill();ctx.stroke();ctx.fillStyle="#72493f";ctx.beginPath();ctx.moveTo(-55,-20);ctx.lineTo(0,-61);ctx.lineTo(55,-20);ctx.closePath();ctx.fill();ctx.stroke();ctx.strokeStyle="#f0d9bb";ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(-24,36);ctx.lineTo(-24,-5);ctx.lineTo(0,-24);ctx.lineTo(24,-5);ctx.lineTo(24,36);ctx.stroke();ctx.beginPath();ctx.moveTo(-24,-5);ctx.lineTo(24,36);ctx.moveTo(24,-5);ctx.lineTo(-24,36);ctx.stroke();
      }else if(p.type==="windmill"){
        ctx.fillStyle="#9d8060";ctx.strokeStyle="#615748";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-22,35);ctx.lineTo(-13,-28);ctx.lineTo(13,-28);ctx.lineTo(22,35);ctx.closePath();ctx.fill();ctx.stroke();ctx.fillStyle="#e6d8bd";ctx.fillRect(-7,-10,14,45);ctx.save();ctx.translate(0,-28);ctx.strokeStyle="#f0e5cc";ctx.lineWidth=7;for(let k=0;k<4;k++){ctx.rotate(Math.PI/2);ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(0,-54);ctx.stroke();}ctx.fillStyle="#755d49";ctx.beginPath();ctx.arc(0,0,7,0,Math.PI*2);ctx.fill();ctx.restore();
      }else if(p.type==="farm-cart"){
        ctx.fillStyle="#8f6846";ctx.strokeStyle="#564634";ctx.lineWidth=3;ctx.beginPath();ctx.roundRect(-35,-17,70,35,5);ctx.fill();ctx.stroke();ctx.fillStyle="#d0aa69";for(let k=-25;k<=25;k+=12)ctx.fillRect(k,-14,5,29);ctx.strokeStyle="#493e34";ctx.lineWidth=5;ctx.beginPath();ctx.arc(-22,23,10,0,Math.PI*2);ctx.arc(22,23,10,0,Math.PI*2);ctx.stroke();ctx.fillStyle="#6d9a58";ctx.beginPath();ctx.arc(-8,-20,10,0,Math.PI*2);ctx.arc(8,-23,11,0,Math.PI*2);ctx.fill();
      }else if(p.type==="flower-bed"){
        ctx.fillStyle="rgba(57,65,43,.16)";ctx.beginPath();ctx.ellipse(0,7,47,23,0,0,Math.PI*2);ctx.fill();ctx.fillStyle="#795b43";ctx.strokeStyle="#b08a5f";ctx.lineWidth=3;ctx.beginPath();ctx.roundRect(-44,-15,88,30,8);ctx.fill();ctx.stroke();for(let k=0;k<11;k++){const a=k*2.4,x=Math.cos(a)*31,y=Math.sin(a)*8-2;ctx.fillStyle=["#e5b5a7","#f0d17b","#d5a8ca","#e7e5bd"][k%4];ctx.beginPath();for(let j=0;j<5;j++){const q=j*Math.PI*2/5;ctx.ellipse(x+Math.cos(q)*5,y+Math.sin(q)*5,3.8,2.8,q,0,Math.PI*2);}ctx.fill();ctx.fillStyle="#73513b";ctx.beginPath();ctx.arc(x,y,2.4,0,Math.PI*2);ctx.fill();}
      }else if(p.type==="counter"){
        const ww=p.blockW||210,hh=p.blockH||34;ctx.fillStyle="rgba(45,31,24,.2)";ctx.beginPath();ctx.ellipse(4,hh*.65,ww*.52,hh*.55,0,0,Math.PI*2);ctx.fill();ctx.fillStyle="#795541";ctx.strokeStyle="#3f3028";ctx.lineWidth=3;ctx.beginPath();ctx.roundRect(-ww/2,-hh/2,ww,hh,7);ctx.fill();ctx.stroke();ctx.fillStyle="#c69a68";ctx.fillRect(-ww/2+4,-hh/2+4,ww-8,hh*.35);ctx.fillStyle="#59453a";ctx.fillRect(-ww/2+8,hh*.05,ww-16,hh*.34);ctx.fillStyle="#e7d5b7";ctx.fillRect(-ww/2+14,-hh*.25,ww-28,3);
      }else if(p.type==="booth"){
        ctx.fillStyle="rgba(58,39,33,.18)";ctx.beginPath();ctx.ellipse(0,20,47,22,0,0,Math.PI*2);ctx.fill();ctx.fillStyle="#8e514c";ctx.strokeStyle="#4e3434";ctx.lineWidth=3;ctx.beginPath();ctx.roundRect(-42,-25,84,54,9);ctx.fill();ctx.stroke();ctx.fillStyle="#d29b84";ctx.beginPath();ctx.roundRect(-34,-18,68,27,7);ctx.fill();ctx.strokeStyle="#f0c9b0";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-26,-15);ctx.lineTo(-26,7);ctx.moveTo(0,-15);ctx.lineTo(0,7);ctx.moveTo(26,-15);ctx.lineTo(26,7);ctx.stroke();ctx.fillStyle="#654b3c";ctx.fillRect(-38,27,7,8);ctx.fillRect(31,27,7,8);
      }else if(p.type==="treadmill"){
        ctx.fillStyle="rgba(24,28,31,.22)";ctx.beginPath();ctx.ellipse(0,22,51,18,0,0,Math.PI*2);ctx.fill();
        ctx.fillStyle="#35434b";ctx.strokeStyle="#202b31";ctx.lineWidth=3;ctx.beginPath();ctx.roundRect(-31,-16,62,76,10);ctx.fill();ctx.stroke();
        ctx.fillStyle="#768991";ctx.strokeStyle="#26343a";ctx.beginPath();ctx.roundRect(-23,-9,46,56,7);ctx.fill();ctx.stroke();
        ctx.strokeStyle="#c5d1cf";ctx.lineWidth=2;ctx.setLineDash([5,5]);ctx.beginPath();ctx.moveTo(0,-3);ctx.lineTo(0,41);ctx.stroke();ctx.setLineDash([]);
        ctx.strokeStyle="#596a72";ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(-24,-12);ctx.lineTo(-20,-35);ctx.lineTo(20,-35);ctx.lineTo(24,-12);ctx.stroke();
        ctx.fillStyle="#9fc8cf";ctx.strokeStyle="#35434b";ctx.beginPath();ctx.roundRect(-17,-49,34,17,4);ctx.fill();ctx.stroke();ctx.fillStyle="#e7c88e";ctx.fillRect(-5,-44,10,3);
      }else if(p.type==="exercise-bike"){
        ctx.fillStyle="rgba(24,28,31,.2)";ctx.beginPath();ctx.ellipse(0,19,46,13,0,0,Math.PI*2);ctx.fill();
        ctx.strokeStyle="#3d4b53";ctx.lineWidth=6;ctx.lineCap="round";ctx.beginPath();ctx.arc(-19,9,17,0,Math.PI*2);ctx.moveTo(-19,9);ctx.lineTo(4,-14);ctx.lineTo(19,9);ctx.lineTo(-19,9);ctx.moveTo(4,-14);ctx.lineTo(9,-36);ctx.moveTo(9,-36);ctx.lineTo(27,-36);ctx.stroke();
        ctx.fillStyle="#aab7b9";ctx.strokeStyle="#46545b";ctx.lineWidth=2;ctx.beginPath();ctx.roundRect(-5,-24,25,7,3);ctx.fill();ctx.stroke();ctx.fillStyle="#b56c62";ctx.beginPath();ctx.roundRect(-2,-43,20,7,3);ctx.fill();ctx.stroke();
        ctx.strokeStyle="#6d7e84";ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(-19,9);ctx.lineTo(-31,26);ctx.moveTo(19,9);ctx.lineTo(30,26);ctx.stroke();
      }else if(p.type==="elliptical"){
        ctx.fillStyle="rgba(24,28,31,.2)";ctx.beginPath();ctx.ellipse(0,20,48,14,0,0,Math.PI*2);ctx.fill();
        ctx.strokeStyle="#3e4d55";ctx.lineWidth=6;ctx.lineCap="round";ctx.beginPath();ctx.moveTo(-22,27);ctx.lineTo(-11,-19);ctx.lineTo(9,-19);ctx.lineTo(23,27);ctx.stroke();
        ctx.strokeStyle="#9aaeb2";ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(-12,-16);ctx.lineTo(-21,-48);ctx.moveTo(10,-16);ctx.lineTo(22,-48);ctx.stroke();
        ctx.fillStyle="#687d84";ctx.strokeStyle="#34434a";ctx.lineWidth=2;ctx.beginPath();ctx.roundRect(-31,18,26,9,4);ctx.roundRect(5,18,26,9,4);ctx.fill();ctx.stroke();
        ctx.fillStyle="#a9c7ca";ctx.fillRect(-5,-48,10,8);
      }else if(p.type==="rowing-machine"){
        ctx.fillStyle="rgba(24,28,31,.2)";ctx.beginPath();ctx.ellipse(0,19,54,14,0,0,Math.PI*2);ctx.fill();
        ctx.strokeStyle="#394850";ctx.lineWidth=7;ctx.beginPath();ctx.moveTo(-43,17);ctx.lineTo(42,17);ctx.stroke();
        ctx.fillStyle="#5c7079";ctx.strokeStyle="#2c3a42";ctx.lineWidth=2;ctx.beginPath();ctx.roundRect(-20,-1,39,14,5);ctx.fill();ctx.stroke();
        ctx.strokeStyle="#9baeb2";ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(0,4);ctx.lineTo(22,-29);ctx.stroke();
        ctx.fillStyle="#b9c7c8";ctx.beginPath();ctx.arc(22,-29,13,0,Math.PI*2);ctx.fill();ctx.stroke();
        ctx.strokeStyle="#52646b";ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(22,-29);ctx.lineTo(42,-43);ctx.stroke();
        ctx.fillStyle="#333e45";ctx.beginPath();ctx.arc(-36,17,7,0,Math.PI*2);ctx.arc(36,17,7,0,Math.PI*2);ctx.fill();
      }else if(p.type==="cable-machine"){
        ctx.fillStyle="rgba(24,28,31,.2)";ctx.beginPath();ctx.ellipse(0,22,49,15,0,0,Math.PI*2);ctx.fill();
        ctx.strokeStyle="#39464e";ctx.lineWidth=9;ctx.beginPath();ctx.moveTo(-35,25);ctx.lineTo(-35,-48);ctx.moveTo(35,25);ctx.lineTo(35,-48);ctx.moveTo(-35,-45);ctx.lineTo(35,-45);ctx.stroke();
        ctx.fillStyle="#778991";ctx.strokeStyle="#26343a";ctx.lineWidth=2;ctx.beginPath();ctx.roundRect(-29,-35,17,51,4);ctx.roundRect(12,-35,17,51,4);ctx.fill();ctx.stroke();
        ctx.strokeStyle="#c4d0cd";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-20,-44);ctx.lineTo(0,-9);ctx.lineTo(20,-44);ctx.stroke();
        ctx.fillStyle="#b98c65";ctx.fillRect(-8,-9,16,5);
      }else if(p.type==="jump-trampoline"){
        ctx.fillStyle="rgba(24,28,31,.2)";ctx.beginPath();ctx.ellipse(0,14,44,25,0,0,Math.PI*2);ctx.fill();
        ctx.strokeStyle="#3a454f";ctx.lineWidth=6;ctx.beginPath();ctx.ellipse(0,0,39,23,0,0,Math.PI*2);ctx.stroke();
        ctx.fillStyle="#445d6b";ctx.strokeStyle="#d7c4a9";ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(0,-3,33,17,0,0,Math.PI*2);ctx.fill();ctx.stroke();
        ctx.strokeStyle="#c5d3d4";ctx.lineWidth=1.5;for(let k=-3;k<=3;k++){ctx.beginPath();ctx.moveTo(k*8,-17);ctx.lineTo(k*8,11);ctx.stroke();}
        ctx.strokeStyle="#65747d";ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(-27,17);ctx.lineTo(-30,29);ctx.moveTo(27,17);ctx.lineTo(30,29);ctx.stroke();
      }else if(p.type==="plant-pot"){
        ctx.fillStyle="rgba(51,55,39,.16)";ctx.beginPath();ctx.ellipse(2,13,24,10,0,0,Math.PI*2);ctx.fill();ctx.fillStyle="#b56f54";ctx.strokeStyle="#704b3d";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-15,-4);ctx.lineTo(-11,19);ctx.lineTo(11,19);ctx.lineTo(15,-4);ctx.closePath();ctx.fill();ctx.stroke();ctx.fillStyle="#527e52";for(let k=0;k<7;k++){const a=k*Math.PI*2/7;ctx.beginPath();ctx.ellipse(Math.cos(a)*11,-16+Math.sin(a)*7,8,15,a,0,Math.PI*2);ctx.fill();}ctx.fillStyle="#73955b";ctx.beginPath();ctx.arc(0,-22,9,0,Math.PI*2);ctx.fill();
      }else if(p.type==="menu-board"){
        ctx.strokeStyle="#74543e";ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(-16,4);ctx.lineTo(-16,36);ctx.moveTo(16,4);ctx.lineTo(16,36);ctx.stroke();ctx.fillStyle="#31453d";ctx.strokeStyle="#d7bd8b";ctx.lineWidth=3;ctx.beginPath();ctx.roundRect(-28,-34,56,42,4);ctx.fill();ctx.stroke();ctx.fillStyle="#f1dfbf";ctx.font="bold 10px Georgia,serif";ctx.textAlign="center";ctx.fillText("MENU",0,-17);ctx.strokeStyle="#d8c69f";ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(-16,-8);ctx.lineTo(16,-8);ctx.moveTo(-12,-1);ctx.lineTo(12,-1);ctx.stroke();
      }else if(p.type==="shrub"){
        ctx.fillStyle="rgba(36,58,39,.16)";ctx.beginPath();ctx.ellipse(2,10,29,13,0,0,Math.PI*2);ctx.fill();for(let k=0;k<5;k++){ctx.fillStyle=["#527d4e","#6c9656","#426f48"][k%3];ctx.beginPath();ctx.arc((k-2)*10,Math.sin(k*2)*5-5,12,0,Math.PI*2);ctx.fill();ctx.strokeStyle="#355a3d";ctx.lineWidth=1.5;ctx.stroke();}
      }else if(p.type==="zoo-pond"){
        ctx.fillStyle="rgba(36,55,42,.17)";ctx.beginPath();ctx.ellipse(3,12,54,31,0,0,Math.PI*2);ctx.fill();ctx.fillStyle="#5a947f";ctx.strokeStyle="#817d5a";ctx.lineWidth=6;ctx.beginPath();ctx.ellipse(0,0,51,27,-.1,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.strokeStyle="rgba(211,239,211,.7)";ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(-6,-3,31,12,-.1,.1,Math.PI*1.15);ctx.stroke();ctx.fillStyle="#94ae72";ctx.beginPath();ctx.arc(23,3,7,0,Math.PI*2);ctx.fill();ctx.fillStyle="#e7c8a6";ctx.beginPath();ctx.arc(23,3,2,0,Math.PI*2);ctx.fill();
      }else if(p.type==="zoo-sign"){
        ctx.fillStyle="#694b34";ctx.fillRect(-5,-3,10,44);ctx.fillStyle="#8b583d";ctx.strokeStyle="#4d3b2d";ctx.lineWidth=3;ctx.beginPath();ctx.roundRect(-52,-38,104,38,7);ctx.fill();ctx.stroke();ctx.fillStyle="#ead49e";ctx.font="bold 15px Georgia,serif";ctx.textAlign="center";ctx.fillText("ZOO",0,-14);ctx.fillStyle="#79a45e";ctx.beginPath();ctx.arc(-34,-33,4,0,Math.PI*2);ctx.arc(34,-33,4,0,Math.PI*2);ctx.fill();
      }else if(p.type==="zoo-bench"){
        ctx.fillStyle="rgba(38,49,35,.16)";ctx.beginPath();ctx.ellipse(0,19,42,13,0,0,Math.PI*2);ctx.fill();ctx.fillStyle="#8a6345";ctx.strokeStyle="#4f4232";ctx.lineWidth=2;ctx.beginPath();ctx.roundRect(-37,-12,74,12,3);ctx.fill();ctx.stroke();ctx.beginPath();ctx.roundRect(-37,4,74,9,3);ctx.fill();ctx.stroke();ctx.strokeStyle="#66513d";ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(-28,12);ctx.lineTo(-30,30);ctx.moveTo(28,12);ctx.lineTo(30,30);ctx.stroke();
      }else if(p.type==="zoo-fence"){
        const horizontal=(p.blockW||0)>=(p.blockH||0),length=horizontal?(p.blockW||120):(p.blockH||120);if(!horizontal)ctx.rotate(Math.PI/2);ctx.fillStyle="rgba(48,48,34,.15)";ctx.fillRect(-length/2+4,10,length-8,7);ctx.fillStyle="#8c6946";ctx.strokeStyle="#574735";ctx.lineWidth=2;ctx.beginPath();ctx.roundRect(-length/2,-10,length,20,3);ctx.fill();ctx.stroke();ctx.fillStyle="#b98c5c";ctx.fillRect(-length/2+3,-7,length-6,4);ctx.fillStyle="#6f5039";for(let k=-length/2+8;k<length/2-3;k+=38){ctx.fillRect(k,-15,8,30);}ctx.strokeStyle="#d2ae78";ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(-length/2,-11);ctx.lineTo(length/2,-11);ctx.moveTo(-length/2,10);ctx.lineTo(length/2,10);ctx.stroke();
      }else if(p.type==="bench-press"){
        ctx.fillStyle="rgba(35,36,38,.2)";ctx.beginPath();ctx.ellipse(0,19,55,17,0,0,Math.PI*2);ctx.fill();ctx.fillStyle="#b25f57";ctx.strokeStyle="#4b4140";ctx.lineWidth=3;ctx.beginPath();ctx.roundRect(-36,-15,72,26,8);ctx.fill();ctx.stroke();ctx.strokeStyle="#353c45";ctx.lineWidth=7;ctx.beginPath();ctx.moveTo(-26,10);ctx.lineTo(-31,35);ctx.moveTo(26,10);ctx.lineTo(31,35);ctx.moveTo(-53,-31);ctx.lineTo(53,-31);ctx.stroke();ctx.fillStyle="#8d969a";[-48,-38,38,48].forEach(function(x){ctx.fillRect(x-5,-41,10,20);});
      }else if(p.type==="locker"){
        ctx.fillStyle="rgba(31,33,37,.18)";ctx.beginPath();ctx.ellipse(2,16,37,15,0,0,Math.PI*2);ctx.fill();ctx.fillStyle="#68757b";ctx.strokeStyle="#333e46";ctx.lineWidth=3;ctx.beginPath();ctx.roundRect(-30,-42,60,78,4);ctx.fill();ctx.stroke();ctx.strokeStyle="#9eabb0";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(0,-39);ctx.lineTo(0,33);ctx.stroke();ctx.fillStyle="#3b474e";ctx.fillRect(-22,-25,11,3);ctx.fillRect(10,-25,11,3);ctx.fillStyle="#d5bc8b";ctx.beginPath();ctx.arc(-5,0,2,0,Math.PI*2);ctx.arc(5,0,2,0,Math.PI*2);ctx.fill();
      }else if(p.type==="gym-mat"){
        ctx.fillStyle="rgba(25,27,32,.2)";ctx.beginPath();ctx.ellipse(2,10,43,23,0,0,Math.PI*2);ctx.fill();ctx.fillStyle="#526d76";ctx.strokeStyle="#263a43";ctx.lineWidth=3;ctx.beginPath();ctx.roundRect(-39,-21,78,42,5);ctx.fill();ctx.stroke();ctx.strokeStyle="#b6c3bf";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-28,-15);ctx.lineTo(-28,15);ctx.moveTo(28,-15);ctx.lineTo(28,15);ctx.stroke();
      }else if(p.type==="dumbbell"){
        ctx.fillStyle="#343a40";ctx.strokeStyle="#242a30";ctx.lineWidth=2;ctx.beginPath();ctx.roundRect(-18,-5,36,10,5);ctx.fill();ctx.stroke();ctx.fillStyle="#8d999f";ctx.beginPath();ctx.roundRect(-25,-14,12,28,3);ctx.roundRect(13,-14,12,28,3);ctx.fill();ctx.stroke();
      }else if(p.type==="water-cooler"){
        ctx.fillStyle="rgba(24,30,34,.15)";ctx.beginPath();ctx.ellipse(1,14,24,11,0,0,Math.PI*2);ctx.fill();ctx.fillStyle="#d9e2e2";ctx.strokeStyle="#5b6870";ctx.lineWidth=2;ctx.beginPath();ctx.roundRect(-18,-6,36,34,5);ctx.fill();ctx.stroke();ctx.fillStyle="#7fb8c4";ctx.beginPath();ctx.roundRect(-13,-39,26,34,7);ctx.fill();ctx.stroke();ctx.fillStyle="#a5d9e4";ctx.beginPath();ctx.ellipse(0,-39,13,5,0,0,Math.PI*2);ctx.fill();ctx.fillStyle="#b56f63";ctx.fillRect(-7,2,5,6);ctx.fillStyle="#6d9dba";ctx.fillRect(3,2,5,6);
      }
      ctx.restore();
    });
  }

  function drawDisguiseForm(ctx,p){
    const type=game.disguise.type;
    ctx.save();ctx.globalAlpha=.95;
    ctx.fillStyle="rgba(177,157,193,.16)";ctx.beginPath();ctx.ellipse(0,16,23,8,0,0,Math.PI*2);ctx.fill();
    ctx.shadowColor="rgba(190,170,205,.25)";ctx.shadowBlur=11;
    if(type==="hand"||type==="handBoss"){
      ctx.rotate(Math.atan2(p.facingY||1,p.facingX||0)+Math.PI/2);
      const scale=type==="handBoss"?1.15:1.02;ctx.scale(scale,scale);drawHandEnemy(ctx,game.elapsed*4.1);
    }else if(type==="onion"){ctx.scale(1.18,1.18);drawOnionEnemy(ctx,game.elapsed*1.5);}
    else if(type==="pickle"){ctx.scale(1.08,1.08);drawPickleEnemy(ctx,game.elapsed*1.4);}
    else if(type==="crowd"){
      ctx.scale(1.18,1.18);
      drawCrowdEnemy(ctx,game.elapsed*7,game.disguise.variant||0);
    }else if(type==="snake"){ctx.scale(1.12,1.12);drawSnakeEnemy(ctx,game.elapsed*1.6);}
    else drawOnionEnemy(ctx,game.elapsed);
    ctx.restore();
  }

    function drawPlayer(ctx,x,y,ghost){
    const p=game.player;
    const motion=!ghost&&p.actionMotion&&game.elapsed-p.actionMotion.started<p.actionMotion.duration?p.actionMotion:null;
    const actionType=motion?motion.type:(p.onStool&&!ghost?"special_bench":"");
    const actionProgress=motion?Math.max(0,Math.min(1,(game.elapsed-motion.started)/motion.duration)):0;
    const actionPulse=motion?Math.sin(Math.PI*actionProgress):0;
    const benchMount=actionType==="special_bench"&&game.specialActive&&game.specialActive.id==="bench"?Math.max(0,Math.min(1,(game.elapsed-game.specialActive.started)/.52)):1;
    const aimX=motion?motion.aimX:game.aim.x;
    const aimY=motion?motion.aimY:game.aim.y;
    const side=aimX>=0?1:-1;
    const walkStep=p.walking?Math.sin(p.walkTime):0;
    const actionStep=actionPulse*(actionType==="waterSpin"||actionType==="special_pasta"?3.1:actionType==="roseStomp"?2.7:1.3);
    const step=p.walking?walkStep:actionStep;
    const bob=p.walking?Math.abs(Math.sin(p.walkTime))*1.25:Math.sin(game.elapsed*1.6)*.22-actionPulse*(actionType==="jutsu"||actionType==="arcaneShot"?2.3:0);
    const pingPongGesture=actionType==="singShot"&&save.selectedAttack==="pingpong";
    const recoil=(actionType==="singShot"||actionType==="arcaneShot")&&!pingPongGesture?actionPulse*2.2:0;
    const slashWindup=actionProgress<.24?1-actionProgress/.24:0;
    const slashImpact=actionProgress<.24?0:(actionProgress<.7?Math.sin(Math.PI*(actionProgress-.24)/.46):0);
    const pingWindup=actionProgress<.25?1-actionProgress/.25:0;
    const pingImpact=actionProgress<.25?0:(actionProgress<.74?Math.sin(Math.PI*(actionProgress-.25)/.49):0);
    const throwGesture=["sushiToss","pequiToss","boomerangThrow"].includes(actionType);
    const throwWindup=actionProgress<.26?1-actionProgress/.26:0;
    const throwImpact=actionProgress<.26?0:(actionProgress<.76?Math.sin(Math.PI*(actionProgress-.26)/.5):0);
    const skateKick=actionType==="skatePush"?Math.sin(Math.PI*actionProgress):0;
    const attackDrive=actionType==="waterSlashSwing"?(-2.8*slashWindup+4.6*slashImpact):
      (pingPongGesture?(-1.4*pingWindup+3.1*pingImpact):
      (throwGesture?(-1.2*throwWindup+3.4*throwImpact):(actionType==="skatePush"?2.6*skateKick:0)));
    let bodyTurn=p.walking?p.facingX*.025:0;
    if(actionType==="singShot")bodyTurn-=aimX*actionPulse*.055;
    if(actionType==="rhinitisCast")bodyTurn-=aimX*actionPulse*.13;
    if(actionType==="arcaneShot")bodyTurn+=aimX*actionPulse*.12;
    if(actionType==="waterSpin"||actionType==="special_pasta")bodyTurn+=Math.sin(actionProgress*Math.PI*2)*.34;
    if(actionType==="special_barbie")bodyTurn+=Math.sin(actionProgress*Math.PI)*.12;
    if(actionType==="special_letisla")bodyTurn-=side*actionPulse*.10;
    if(actionType==="special_ciciSkates")bodyTurn+=Math.sin(game.elapsed*8)*.035;
    if(actionType==="waterSlashSwing")bodyTurn+=-side*slashWindup*.13+side*slashImpact*.21;
    if(pingPongGesture)bodyTurn+=-side*pingWindup*.075+side*pingImpact*.14;
    if(throwGesture)bodyTurn+=-side*throwWindup*.08+side*throwImpact*.13;
    if(actionType==="tsukiSlash")bodyTurn+=-side*(1-actionProgress)*.07+side*actionPulse*.11;
    if(actionType==="special_barbie")bodyTurn+=Math.sin(actionProgress*Math.PI)*.14;
    if(actionType==="special_letisla")bodyTurn-=side*actionPulse*.09;
    if(game.skills.skateboard&&!ghost&&p.walking)bodyTurn+=p.facingX*.13+Math.sin(p.walkTime*2)*.045;
    if(actionType==="skatePush")bodyTurn-=side*actionPulse*.17;
    const blink=game.elapsed<p.hurtUntil&&Math.floor(game.elapsed*18)%2===0;
    ctx.save();ctx.translate(x-aimX*recoil+aimX*attackDrive,y+aimY*attackDrive+bob+actionPulse*(actionType==="roseStomp"?1.5:0)+(actionType==="special_bench"?benchMount*2:0));ctx.rotate(bodyTurn);if(blink)ctx.globalAlpha=.55;if(ghost)ctx.globalAlpha*=.48;
    ctx.fillStyle="rgba(30,32,29,.32)";ctx.beginPath();ctx.ellipse(0,27,13.5,4.6,0,0,Math.PI*2);ctx.fill();

    // O impulso do Espresso aparece como movimento de ar quente junto aos pés.
    if(game.elapsed<(game.espressoBoostUntil||0)){
      const pulse=.46+Math.sin(game.elapsed*18)*.16;ctx.save();ctx.globalAlpha=pulse;
      ctx.strokeStyle="rgba(212,177,126,.78)";ctx.lineWidth=1.4;
      for(let i=0;i<3;i++){const yy=8+i*6;ctx.beginPath();ctx.moveTo(-18-i*2,yy+step);ctx.quadraticCurveTo(-25-i*2,yy+2,-30-i*2,yy+5);ctx.moveTo(18+i*2,yy-step);ctx.quadraticCurveTo(25+i*2,yy-2,30+i*2,yy-5);ctx.stroke();}
      ctx.restore();
    }

    if(game.disguise&&game.elapsed<game.disguise.until){drawDisguiseForm(ctx,p);ctx.restore();return;}
    // A escala visual de 90% é aplicada ao personagem e às poses/animações corporais.
    // A hitbox é independente e permanece em coordenadas do mundo: p.r=19.55 (+15%).
    ctx.save();ctx.scale(PLAYER_VISUAL_SCALE,PLAYER_VISUAL_SCALE);
    if(drawLetilcaHeroArtwork(ctx,ghost,actionType,actionPulse,actionProgress,aimX)){ctx.restore();ctx.restore();return;}

    const hair=ctx.createLinearGradient(-12,-52,13,-7);
    hair.addColorStop(0,"#76513c");hair.addColorStop(.48,"#50392e");hair.addColorStop(1,"#302922");
    const skin=ctx.createLinearGradient(-9,-45,10,-10);
    skin.addColorStop(0,"#f0d0b5");skin.addColorStop(.55,"#d9ad91");skin.addColorStop(1,"#a97966");
    const blouse=ctx.createLinearGradient(-10,-24,10,5);
    blouse.addColorStop(0,"#d8d0bd");blouse.addColorStop(.45,"#b6ad9c");blouse.addColorStop(1,"#77786d");
    const shorts=ctx.createLinearGradient(-8,0,8,15);
    shorts.addColorStop(0,"#5e6861");shorts.addColorStop(1,"#343f3a");

    // Cabelo longo e pernas em proporção humana.
    ctx.fillStyle=hair;ctx.beginPath();ctx.moveTo(-8,-42);ctx.quadraticCurveTo(-18,-48,-16,-27);ctx.lineTo(-13,-7);
    ctx.quadraticCurveTo(-8,-2,-5,-14);ctx.lineTo(6,-14);ctx.quadraticCurveTo(13,-2,17,-9);
    ctx.lineTo(15,-33);ctx.quadraticCurveTo(16,-50,0,-53);ctx.quadraticCurveTo(-12,-54,-8,-42);ctx.closePath();ctx.fill();

    const legSkin=ctx.createLinearGradient(-5,2,5,28);
    legSkin.addColorStop(0,"#e2b89a");legSkin.addColorStop(.55,"#c18f73");legSkin.addColorStop(1,"#8b6454");
    if(game.skills.skateboard&&!ghost){
      const boardTilt=p.walking?Math.sin(p.walkTime*1.3)*.09:0;
      ctx.save();ctx.translate(0,30+Math.sin(game.elapsed*5)*.5);ctx.rotate(boardTilt);
      ctx.fillStyle="rgba(235,190,115,.22)";ctx.beginPath();ctx.ellipse(0,9,24,5,0,0,Math.PI*2);ctx.fill();
      const deck=ctx.createLinearGradient(0,-4,0,4);deck.addColorStop(0,"#f1c879");deck.addColorStop(.55,"#bd764e");deck.addColorStop(1,"#754c47");
      ctx.fillStyle=deck;ctx.strokeStyle="#59464a";ctx.lineWidth=1.5;ctx.beginPath();ctx.roundRect(-19,-3,38,6,4);ctx.fill();ctx.stroke();
      ctx.strokeStyle="#6b727b";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-12,2);ctx.lineTo(-12,6);ctx.moveTo(12,2);ctx.lineTo(12,6);ctx.stroke();
      [-12,12].forEach(function(wx){ctx.fillStyle="#353d46";ctx.beginPath();ctx.arc(wx,7,3.3,0,Math.PI*2);ctx.fill();ctx.fillStyle="#d8d4c7";ctx.beginPath();ctx.arc(wx,7,1.15,0,Math.PI*2);ctx.fill();});
      ctx.strokeStyle="rgba(255,244,207,.85)";ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(-12,-.5);ctx.lineTo(12,-.5);ctx.stroke();ctx.restore();
    }
    ctx.strokeStyle=legSkin;ctx.lineWidth=5.1;ctx.lineCap="round";ctx.beginPath();
    if(actionType==="special_bench"){
      const bend=benchMount;
      ctx.moveTo(-4,7);ctx.quadraticCurveTo(-6-bend*8,14,-5-bend*8,23-3*bend);
      ctx.moveTo(4,7);ctx.quadraticCurveTo(6+bend*8,14,5+bend*8,23-3*bend);
    }else if(actionType==="roseStomp"){
      ctx.moveTo(-4,7);ctx.quadraticCurveTo(-7,15,-5-step*1.3,23);
      ctx.moveTo(4,7);ctx.quadraticCurveTo(9,12,5+step*1.3,25);
    }else if(game.skills.skateboard&&!ghost){
      const kick=Math.sin(p.walkTime*2.2);
      ctx.moveTo(-4,7);ctx.quadraticCurveTo(-10,13,-12+kick*2,23);
      ctx.moveTo(4,7);ctx.quadraticCurveTo(10,12,9-kick*2,20);
    }else{
      ctx.moveTo(-4,7);ctx.quadraticCurveTo(-6,15,-5+step*1.8,23);
      ctx.moveTo(4,7);ctx.quadraticCurveTo(6,15,5-step*1.8,23);
    }
    ctx.stroke();
    ctx.fillStyle="#373936";ctx.beginPath();
    if(actionType==="special_bench"){
      ctx.ellipse(-6-benchMount*8,26-benchMount*4,5.3,2.8,-.12,0,Math.PI*2);
      ctx.ellipse(6+benchMount*8,26-benchMount*4,5.3,2.8,.12,0,Math.PI*2);
    }else{
      ctx.ellipse(-6+step*1.8,26,5.3,2.7,-.12,0,Math.PI*2);ctx.ellipse(6-step*1.8,26,5.3,2.7,.12,0,Math.PI*2);
    }
    ctx.fill();
    ctx.strokeStyle="rgba(221,211,188,.42)";ctx.lineWidth=.8;ctx.beginPath();
    ctx.moveTo(-8+step*1.8,25);ctx.lineTo(-4+step*1.8,25);ctx.moveTo(4-step*1.8,25);ctx.lineTo(8-step*1.8,25);ctx.stroke();

    // Os braços mudam de pose conforme a ação, com cotovelo e punho articulados.
    let leftArm={ex:-13,ey:-12+step*2.2,hx:-11-step*1.2,hy:-3+step*2.2};
    let rightArm={ex:13,ey:-12-step*2.2,hx:11+step*1.2,hy:-3-step*2.2};
    const activeArm={ex:side*(12+actionPulse*3),ey:-17+aimY*4,hx:side*(18+actionPulse*9)+aimX*7,hy:-14+aimY*12};
    const counterArm={ex:-side*(13+actionPulse*2),ey:-13,hx:-side*(15+actionPulse*4),hy:-7+aimY*3};
    if(actionType==="singShot"||actionType==="sushiToss"||actionType==="fairyPoint"){
      if(side>0){rightArm=activeArm;leftArm=counterArm;}else{leftArm=activeArm;rightArm=counterArm;}
      if(actionType==="singShot"){activeArm.ey-=actionPulse*2;activeArm.hy-=actionPulse*4;}
    }else if(actionType==="arcaneShot"){
      if(actionProgress<.42){
        leftArm={ex:-8,ey:-23-actionPulse*2,hx:-2,hy:-27};
        rightArm={ex:8,ey:-23-actionPulse*2,hx:2,hy:-27};
      }else if(side>0){rightArm=activeArm;leftArm={ex:-9,ey:-16,hx:-3,hy:-19};}
      else{leftArm=activeArm;rightArm={ex:9,ey:-16,hx:3,hy:-19};}
    }else if(actionType==="perfumeCast"){
      if(side>0){rightArm={ex:13,ey:-23,hx:22,hy:-21};leftArm={ex:-13,ey:-12,hx:-5,hy:-7};}
      else{leftArm={ex:-13,ey:-23,hx:-22,hy:-21};rightArm={ex:13,ey:-12,hx:5,hy:-7};}
    }else if(actionType==="rhinitisCast"){
      leftArm={ex:-12,ey:-27-actionPulse*3,hx:-3,hy:-39};
      rightArm={ex:12,ey:-27-actionPulse*3,hx:4,hy:-39};
    }else if(actionType==="dryerCast"){
      leftArm={ex:-12,ey:-19,hx:-3,hy:-17};
      rightArm={ex:12,ey:-19,hx:23*side,hy:-17};
    }else if(actionType==="tennisServe"){
      if(side>0){rightArm={ex:14,ey:-28-actionPulse*3,hx:20+actionPulse*4,hy:-22-actionPulse*7};leftArm={ex:-13,ey:-13,hx:-18,hy:-6};}
      else{leftArm={ex:-14,ey:-28-actionPulse*3,hx:-20-actionPulse*4,hy:-22-actionPulse*7};rightArm={ex:13,ey:-13,hx:18,hy:-6};}
    }else if(actionType==="jutsu"){
      leftArm={ex:-13,ey:-15,hx:-2.2,hy:-17};
      rightArm={ex:13,ey:-15,hx:2.2,hy:-17};
    }else if(actionType==="waterSlashSwing"){
      const windup=actionProgress<.28?(1-actionProgress/.28):0;
      const swing=actionProgress<.28?0:Math.sin(Math.min(1,(actionProgress-.28)/.72)*Math.PI);
      const handX=side*(19+windup*5+swing*13),handY=-13-windup*12-swing*10+aimY*4;
      if(side>0){rightArm={ex:14,ey:-17-windup*7-swing*3,hx:handX,hy:handY};leftArm={ex:-13,ey:-13,hx:-17,hy:-5};}
      else{leftArm={ex:-14,ey:-17-windup*7-swing*3,hx:handX,hy:handY};rightArm={ex:13,ey:-13,hx:17,hy:-5};}
    }else if(actionType==="jutsuRelease"||actionType==="waterSpin"||actionType==="special_pasta"){
      const spread=actionType==="jutsuRelease"?19:22;
      leftArm={ex:-15,ey:-18-actionPulse*2,hx:-spread,hy:-10+actionPulse*3};
      rightArm={ex:15,ey:-18-actionPulse*2,hx:spread,hy:-10-actionPulse*3};
    }else if(actionType==="sunflowerCast"||actionType==="espressoBoost"||actionType==="special_letisla"){
      const high=actionType==="sunflowerCast"?-31:actionType==="espressoBoost"?-34:-36;
      if(side>0){rightArm={ex:13,ey:-25,hx:17,hy:high};leftArm={ex:-13,ey:-12,hx:-14,hy:-4};}
      else{leftArm={ex:-13,ey:-25,hx:-17,hy:high};rightArm={ex:13,ey:-12,hx:14,hy:-4};}
    }else if(actionType==="lilyBloom"){
      leftArm={ex:-17,ey:-23,hx:-23,hy:-25};
      rightArm={ex:17,ey:-23,hx:23,hy:-25};
    }else if(actionType==="roseStomp"){
      if(side>0){rightArm={ex:13,ey:-12,hx:15,hy:-4};leftArm={ex:-14,ey:-16,hx:-21,hy:-8};}
      else{leftArm={ex:-13,ey:-12,hx:-15,hy:-4};rightArm={ex:14,ey:-16,hx:21,hy:-8};}
    }else if(actionType==="special_tsuki"){
      if(side>0){rightArm={ex:13,ey:-18,hx:20,hy:-23};leftArm={ex:-13,ey:-12,hx:-15,hy:-4};}
      else{leftArm={ex:-13,ey:-18,hx:-20,hy:-23};rightArm={ex:13,ey:-12,hx:15,hy:-4};}
    }else if(actionType==="special_badu"){
      leftArm={ex:-14,ey:-25,hx:-8,hy:-31};
      rightArm={ex:14,ey:-25,hx:8,hy:-31};
    }else if(actionType==="special_barbie"){
      if(side>0){rightArm={ex:14,ey:-29,hx:19,hy:-39};leftArm={ex:-13,ey:-12,hx:-16,hy:-5};}
      else{leftArm={ex:-14,ey:-29,hx:-19,hy:-39};rightArm={ex:13,ey:-12,hx:16,hy:-5};}
    }else if(actionType==="special_xoxo"){
      if(side>0){rightArm={ex:14,ey:-18,hx:22+actionPulse*3,hy:-15};leftArm={ex:-13,ey:-22,hx:-8,hy:-28};}
      else{leftArm={ex:-14,ey:-18,hx:-22-actionPulse*3,hy:-15};rightArm={ex:13,ey:-22,hx:8,hy:-28};}
    }else if(actionType==="special_bench"){
      leftArm={ex:-13,ey:-10-benchMount*2,hx:-15,hy:-1+benchMount*4};
      rightArm={ex:13,ey:-10-benchMount*2,hx:15,hy:-1+benchMount*4};
    }else if(actionType==="hurt"){
      leftArm={ex:-10,ey:-15,hx:-4,hy:-7};
      rightArm={ex:12,ey:-13,hx:17,hy:-4};
    }
    function drawArm(arm,sx){
      ctx.strokeStyle=skin;ctx.lineWidth=4.5;ctx.lineCap="round";ctx.lineJoin="round";
      ctx.beginPath();ctx.moveTo(sx,-20);ctx.lineTo(arm.ex,arm.ey);ctx.lineTo(arm.hx,arm.hy);ctx.stroke();
      ctx.fillStyle=skin;ctx.beginPath();ctx.arc(arm.hx,arm.hy,2.8,0,Math.PI*2);ctx.fill();
      ctx.strokeStyle="rgba(255,235,215,.55)";ctx.lineWidth=.7;ctx.beginPath();ctx.moveTo(arm.ex,arm.ey);ctx.lineTo(arm.ex*.62+arm.hx*.38,arm.ey*.62+arm.hy*.38);ctx.stroke();
    }
    drawArm(leftArm,-8);
    drawArm(rightArm,8);
    if(actionType==="waterSlashSwing"){
      const hand=side>0?rightArm:leftArm;
      const windup=actionProgress<.28?(1-actionProgress/.28):0;
      const swing=actionProgress<.28?0:Math.sin(Math.min(1,(actionProgress-.28)/.72)*Math.PI);
      const bladeAngle=(side>0?-.72:Math.PI+.72)+aimY*.35+windup*.9-swing*1.25;
      ctx.save();ctx.translate(hand.hx,hand.hy);ctx.rotate(bladeAngle);
      ctx.globalAlpha=.88;ctx.lineCap="round";ctx.shadowColor="#8fe2ed";ctx.shadowBlur=9;
      ctx.strokeStyle="#d9fbff";ctx.lineWidth=3.2;ctx.beginPath();ctx.moveTo(-3,1);ctx.lineTo(2,-3);ctx.stroke();
      ctx.strokeStyle="#78d9ed";ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(1,-2);ctx.quadraticCurveTo(13,-14,31,-25);ctx.stroke();
      ctx.strokeStyle="rgba(245,255,255,.95)";ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(2,-3);ctx.quadraticCurveTo(14,-14,30,-24);ctx.stroke();
      ctx.strokeStyle="#8d9ba0";ctx.lineWidth=3.5;ctx.beginPath();ctx.moveTo(-5,3);ctx.lineTo(2,-3);ctx.stroke();ctx.restore();
    }
    if(actionType==="perfumeCast"){
      ctx.save();ctx.translate(side*22,-21);ctx.rotate(-side*.35);
      ctx.fillStyle="#f7e9f1";ctx.strokeStyle="#986b91";ctx.lineWidth=1.2;ctx.beginPath();ctx.roundRect(-4,-7,9,15,2);ctx.fill();ctx.stroke();
      ctx.fillStyle="#d98cbd";ctx.beginPath();ctx.roundRect(-3,-5,7,8,1);ctx.fill();
      ctx.fillStyle="#c7b0c8";ctx.fillRect(-1.5,-11,4,4);ctx.fillRect(2,-12,5,2);
      ctx.fillStyle="#fff5dc";ctx.beginPath();ctx.arc(1,-1,1.4,0,Math.PI*2);ctx.fill();ctx.restore();
    }else if(actionType==="dryerCast"){
      ctx.save();ctx.translate(side*23,-17);ctx.rotate(side*.06);
      ctx.fillStyle="#9bc8d2";ctx.strokeStyle="#527e8b";ctx.lineWidth=1.2;ctx.beginPath();ctx.roundRect(-7,-5,12,10,3);ctx.fill();ctx.stroke();
      ctx.fillStyle="#e9f6f4";ctx.beginPath();ctx.roundRect(3,-4,9,8,3);ctx.fill();ctx.stroke();
      ctx.fillStyle="#7eabb6";ctx.beginPath();ctx.roundRect(-4,3,5,10,2);ctx.fill();ctx.restore();
    }

    // Blusa, cintura e shorts em materiais foscos e cores naturais.
    ctx.fillStyle=blouse;ctx.strokeStyle="rgba(48,51,46,.65)";ctx.lineWidth=1.15;ctx.beginPath();
    ctx.moveTo(-7,-25);ctx.quadraticCurveTo(0,-28,7,-25);ctx.lineTo(10,-4);ctx.quadraticCurveTo(0,1,-10,-4);ctx.closePath();ctx.fill();ctx.stroke();
    ctx.strokeStyle="rgba(243,231,207,.35)";ctx.lineWidth=.8;ctx.beginPath();
    ctx.moveTo(-6,-20);ctx.quadraticCurveTo(0,-17,6,-20);ctx.moveTo(-7,-9);ctx.quadraticCurveTo(0,-7,7,-9);ctx.stroke();
    if(actionType==="jutsu"){
      ctx.strokeStyle="#f7e3d7";ctx.lineWidth=1.55;ctx.lineCap="round";
      ctx.beginPath();ctx.moveTo(-2,-17);ctx.lineTo(0,-23);ctx.lineTo(2,-17);ctx.moveTo(-3,-14);ctx.lineTo(0,-19);ctx.lineTo(3,-14);ctx.stroke();
      ctx.fillStyle="rgba(248,220,235,.5)";ctx.beginPath();ctx.arc(0,-18,7+actionPulse*2,0,Math.PI*2);ctx.fill();
    }
    ctx.fillStyle=shorts;ctx.strokeStyle="#343c37";ctx.lineWidth=1;ctx.beginPath();
    ctx.moveTo(-9,-4);ctx.lineTo(9,-4);ctx.lineTo(8,8);ctx.quadraticCurveTo(0,11,-8,8);ctx.closePath();ctx.fill();ctx.stroke();
    ctx.strokeStyle="rgba(222,213,190,.46)";ctx.lineWidth=.8;ctx.beginPath();ctx.moveTo(0,-3);ctx.lineTo(0,8);ctx.moveTo(-7,-1);ctx.lineTo(7,-1);ctx.stroke();

    // Rosto, pescoço e mechas de cabelo com traços discretos.
    ctx.fillStyle=skin;ctx.fillRect(-2.5,-29,5,7);
    ctx.strokeStyle="rgba(89,60,49,.55)";ctx.lineWidth=1;ctx.beginPath();ctx.ellipse(0,-39,9.6,11.7,-.04,0,Math.PI*2);ctx.fill();ctx.stroke();
    ctx.fillStyle=hair;ctx.beginPath();ctx.moveTo(-10,-39);ctx.quadraticCurveTo(-13,-56,-1,-55);ctx.quadraticCurveTo(11,-55,11,-42);
    ctx.quadraticCurveTo(5,-48,1,-47);ctx.quadraticCurveTo(-3,-43,-9,-46);ctx.closePath();ctx.fill();
    ctx.strokeStyle=hair;ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(-9,-42);ctx.quadraticCurveTo(-12,-29,-8,-20);ctx.moveTo(9,-43);ctx.quadraticCurveTo(13,-32,9,-23);ctx.stroke();
    ctx.strokeStyle="#65483b";ctx.lineWidth=1.05;ctx.beginPath();ctx.moveTo(-5,-40);ctx.lineTo(-2.8,-40);ctx.moveTo(2.8,-40);ctx.lineTo(5,-40);ctx.stroke();
    ctx.fillStyle="#49382f";ctx.beginPath();ctx.arc(-3.8,-39.8,.85,0,Math.PI*2);ctx.arc(3.8,-39.8,.85,0,Math.PI*2);ctx.fill();
    ctx.strokeStyle="rgba(111,69,54,.7)";ctx.lineWidth=.8;ctx.beginPath();ctx.moveTo(0,-39);ctx.lineTo(-.7,-36.5);ctx.stroke();
    if(actionType==="rhinitisCast"){ctx.fillStyle="#74434a";ctx.beginPath();ctx.ellipse(0,-33.5,3.2,4.1,0,0,Math.PI*2);ctx.fill();ctx.strokeStyle="#fff0dc";ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(-4,-43);ctx.lineTo(-7,-46);ctx.moveTo(4,-43);ctx.lineTo(7,-46);ctx.stroke();}
    else if(game.elapsed<(game.singingUntil||0)){ctx.fillStyle="#71434a";ctx.beginPath();ctx.ellipse(0,-33.5,2.1,3.1,0,0,Math.PI*2);ctx.fill();}
    else{ctx.strokeStyle="rgba(111,69,54,.7)";ctx.lineWidth=.8;ctx.beginPath();ctx.moveTo(-2.4,-33.8);ctx.quadraticCurveTo(0,-32.5,2.4,-33.8);ctx.stroke();}
    ctx.strokeStyle="rgba(238,208,180,.38)";ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(-7,-46);ctx.quadraticCurveTo(-2,-50,4,-47);ctx.stroke();
    ctx.restore();
    ctx.restore();
  }

    function drawTsukiFuriosaBoss(ctx, phase) {
    ctx.save();const pounce=Math.sin(phase*2.2)*2.5;ctx.translate(0,pounce);
    ctx.fillStyle="rgba(28,28,31,.28)";ctx.beginPath();ctx.ellipse(0,34,39,9,0,0,Math.PI*2);ctx.fill();
    ctx.strokeStyle="#555961";ctx.lineWidth=9;ctx.lineCap="round";ctx.beginPath();ctx.moveTo(-25,17);ctx.quadraticCurveTo(-48,13,-45,-7);ctx.quadraticCurveTo(-43,-20,-31,-14);ctx.stroke();
    ctx.strokeStyle="#292b31";ctx.lineWidth=3.2;ctx.beginPath();ctx.moveTo(-43,-4);ctx.quadraticCurveTo(-34,-9,-31,-17);ctx.moveTo(-44,6);ctx.quadraticCurveTo(-34,1,-27,-8);ctx.stroke();
    const fur=ctx.createLinearGradient(-30,-25,28,31);fur.addColorStop(0,"#c4c6c9");fur.addColorStop(.48,"#92969d");fur.addColorStop(1,"#666b73");
    ctx.fillStyle=fur;ctx.strokeStyle="#34363c";ctx.lineWidth=2.5;ctx.beginPath();ctx.ellipse(-2,13,31,20,-.08,0,Math.PI*2);ctx.fill();ctx.stroke();
    ctx.fillStyle="#858991";[-20,15].forEach(function(lx){ctx.beginPath();ctx.roundRect(lx,22,12,15,5);ctx.fill();ctx.stroke();});
    ctx.strokeStyle="#282a30";ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(-23,-1);ctx.lineTo(-17,13);ctx.moveTo(-11,-5);ctx.lineTo(-7,13);ctx.moveTo(3,-5);ctx.lineTo(5,12);ctx.moveTo(17,-3);ctx.lineTo(14,13);ctx.stroke();
    ctx.fillStyle="#aeb1b7";ctx.strokeStyle="#34363c";ctx.lineWidth=2.4;ctx.beginPath();
    ctx.moveTo(-18,-14);ctx.lineTo(-24,-39);ctx.quadraticCurveTo(-10,-35,-5,-22);ctx.quadraticCurveTo(8,-29,25,-34);ctx.lineTo(21,-9);ctx.quadraticCurveTo(16,7,1,7);ctx.quadraticCurveTo(-15,5,-18,-14);ctx.closePath();ctx.fill();ctx.stroke();
    ctx.fillStyle="#b97583";ctx.beginPath();ctx.moveTo(-20,-31);ctx.lineTo(-17,-21);ctx.lineTo(-11,-24);ctx.closePath();ctx.fill();ctx.beginPath();ctx.moveTo(13,-28);ctx.lineTo(21,-31);ctx.lineTo(18,-19);ctx.closePath();ctx.fill();
    ctx.strokeStyle="#303239";ctx.lineWidth=3.2;ctx.lineCap="round";ctx.beginPath();ctx.moveTo(-13,-25);ctx.lineTo(-8,-16);ctx.moveTo(-3,-28);ctx.lineTo(0,-17);ctx.moveTo(8,-28);ctx.lineTo(10,-18);ctx.moveTo(17,-26);ctx.lineTo(16,-17);ctx.stroke();
    ctx.fillStyle="#e6bd55";ctx.beginPath();ctx.ellipse(-8,-13,5.2,3.1,-.2,0,Math.PI*2);ctx.ellipse(11,-13,5.2,3.1,.2,0,Math.PI*2);ctx.fill();
    ctx.fillStyle="#292a30";ctx.beginPath();ctx.ellipse(-7,-13,1.2,3,0,0,Math.PI*2);ctx.ellipse(10,-13,1.2,3,0,0,Math.PI*2);ctx.fill();
    ctx.strokeStyle="#343238";ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(-16,-20);ctx.lineTo(-5,-17);ctx.moveTo(5,-17);ctx.lineTo(17,-21);ctx.stroke();
    ctx.fillStyle="#bd8290";ctx.beginPath();ctx.moveTo(-1,-5);ctx.lineTo(4,-5);ctx.lineTo(1,-1);ctx.closePath();ctx.fill();
    ctx.strokeStyle="#3d3439";ctx.lineWidth=1.7;ctx.beginPath();ctx.moveTo(1,-1);ctx.lineTo(1,3);ctx.quadraticCurveTo(-5,7,-10,2);ctx.moveTo(1,3);ctx.quadraticCurveTo(7,8,13,2);ctx.stroke();
    ctx.strokeStyle="#ddd9d2";ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(-8,-2);ctx.lineTo(-25,-4);ctx.moveTo(-8,1);ctx.lineTo(-25,4);ctx.moveTo(9,-2);ctx.lineTo(25,-5);ctx.moveTo(9,1);ctx.lineTo(25,5);ctx.stroke();
    ctx.restore();
  }

  function drawSnakeQueenBoss(ctx, phase) {
    ctx.save();ctx.fillStyle="rgba(25,32,21,.3)";ctx.beginPath();ctx.ellipse(0,34,54,15,0,0,Math.PI*2);ctx.fill();
    const body=ctx.createLinearGradient(-45,5,48,37);body.addColorStop(0,"#51683f");body.addColorStop(.5,"#a1b66c");body.addColorStop(1,"#344d35");
    ctx.strokeStyle="#31432f";ctx.lineWidth=21;ctx.lineCap="round";ctx.beginPath();ctx.ellipse(0,21,47,17,-.1,Math.PI*.08,Math.PI*1.92);ctx.stroke();
    ctx.strokeStyle=body;ctx.lineWidth=16;ctx.beginPath();ctx.ellipse(0,19,47,17,-.1,Math.PI*.08,Math.PI*1.92);ctx.stroke();
    ctx.strokeStyle="#202e27";ctx.lineWidth=3;ctx.beginPath();for(let i=0;i<10;i++){const a=Math.PI*.16+i*Math.PI*.18,xx=Math.cos(a)*46,yy=19+Math.sin(a)*16;ctx.moveTo(xx-4,yy-7);ctx.lineTo(xx+3,yy+7);}ctx.stroke();
    ctx.fillStyle=body;ctx.strokeStyle="#293b30";ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(-15,19);ctx.quadraticCurveTo(-27,-8,-13,-48);ctx.quadraticCurveTo(0,-70,17,-49);ctx.quadraticCurveTo(31,-12,17,19);ctx.closePath();ctx.fill();ctx.stroke();
    ctx.fillStyle="#8da75e";ctx.strokeStyle="#344733";ctx.lineWidth=2.5;ctx.beginPath();
    ctx.moveTo(-12,-25);ctx.quadraticCurveTo(-50,-22,-56,-47);ctx.quadraticCurveTo(-57,-70,-34,-73);ctx.quadraticCurveTo(-15,-78,-4,-55);
    ctx.quadraticCurveTo(8,-78,29,-73);ctx.quadraticCurveTo(54,-66,52,-45);ctx.quadraticCurveTo(48,-24,13,-24);ctx.closePath();ctx.fill();ctx.stroke();
    ctx.strokeStyle="#2c3e31";ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(-42,-67);ctx.quadraticCurveTo(-37,-49,-21,-39);ctx.moveTo(-29,-72);ctx.quadraticCurveTo(-26,-52,-13,-39);ctx.moveTo(39,-68);ctx.quadraticCurveTo(36,-49,22,-39);ctx.moveTo(26,-72);ctx.quadraticCurveTo(22,-53,13,-39);ctx.stroke();
    ctx.fillStyle="#aec477";ctx.strokeStyle="#2c3b2c";ctx.lineWidth=2.7;ctx.beginPath();
    ctx.moveTo(-19,-48);ctx.quadraticCurveTo(-13,-68,0,-70);ctx.quadraticCurveTo(15,-68,21,-48);ctx.lineTo(10,-37);ctx.lineTo(0,-34);ctx.lineTo(-11,-38);ctx.closePath();ctx.fill();ctx.stroke();
    ctx.fillStyle="#f1d36c";ctx.beginPath();ctx.ellipse(-9,-52,5.5,3.6,-.2,0,Math.PI*2);ctx.ellipse(9,-52,5.5,3.6,.2,0,Math.PI*2);ctx.fill();
    ctx.fillStyle="#202c24";ctx.beginPath();ctx.ellipse(-9,-52,1.4,3.2,0,0,Math.PI*2);ctx.ellipse(9,-52,1.4,3.2,0,0,Math.PI*2);ctx.fill();
    ctx.strokeStyle="#29362a";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-17,-58);ctx.lineTo(-5,-56);ctx.moveTo(5,-56);ctx.lineTo(17,-58);ctx.stroke();
    ctx.fillStyle="#e7d5a2";ctx.beginPath();ctx.moveTo(-8,-38);ctx.lineTo(-5,-27);ctx.lineTo(-2,-38);ctx.moveTo(8,-38);ctx.lineTo(5,-27);ctx.lineTo(2,-38);ctx.fill();
    ctx.fillStyle="#e8d8a6";ctx.font="bold 9px Georgia,serif";ctx.textAlign="center";ctx.fillText("♛",0,-82+Math.sin(phase*2)*2);ctx.restore();
  }


  const monsterSpeechLines={
    hand:"tictictic",handBoss:"tictictic",snake:"shhhh",snakeQueenBoss:"shhhh",
    crowd:"bláblábláblá",soap:"vai tomar banho",tsukiBoss:"miau",bananinhaBoss:"51,52...Bananinha",
    mathematician:"37+73=?",mosquito:"zummmmmm",fart:"foi tu?",milk:"da só um golin",
    migraine:"toma um dipirona ai!",onion:"Chore não",pickle:"Não esquece de tirar do sanduiche",
    astigmatismo:"Dor nas vista?",uber:"Motorista a caminho",professor:"Reprovou!"
  };
  function monsterSpeechLine(type){return monsterSpeechLines[type]||"";}
  function updateMonsterSpeech(){
    if(!game)return;
    const active=game.monsterSpeech;
    if(active&&(!active.enemy||active.enemy.dead||game.elapsed>=active.until))game.monsterSpeech=null;
    if(game.monsterSpeech)return;
    const readyBoss=game.enemies.filter(function(enemy){
      return !enemy.dead&&enemy.boss&&monsterSpeechLine(enemy.type)&&game.elapsed>=(enemy.nextSpeechAt||0);
    });
    if(readyBoss.length){
      readyBoss.sort(function(a,b){return (a.nextSpeechAt||0)-(b.nextSpeechAt||0);});
      const boss=readyBoss[0];
      game.monsterSpeech={enemy:boss,text:monsterSpeechLine(boss.type),until:game.elapsed+4};
      boss.nextSpeechAt=game.elapsed+12;
      return;
    }
    if(game.elapsed<(game.nextMonsterSpeechAt||0))return;
    const p=game.player,halfW=game.width/(2*GAME_RENDER_ZOOM),halfH=game.height/(2*GAME_RENDER_ZOOM);
    const candidates=game.enemies.filter(function(enemy){
      return !enemy.dead&&!enemy.boss&&monsterSpeechLine(enemy.type)&&
        Math.abs(enemy.x-p.x)<=halfW+enemy.r&&Math.abs(enemy.y-p.y)<=halfH+enemy.r;
    });
    if(!candidates.length){game.nextMonsterSpeechAt=game.elapsed+2;return;}
    const speaker=candidates[Math.floor(Math.random()*candidates.length)];
    game.monsterSpeech={enemy:speaker,text:monsterSpeechLine(speaker.type),until:game.elapsed+4};
    game.nextMonsterSpeechAt=game.elapsed+7+Math.random()*4;
  }
  function drawMonsterSpeechBubble(ctx,enemy,camX,camY){
    const bubble=game&&game.monsterSpeech;
    if(!bubble||bubble.enemy!==enemy||game.elapsed>=bubble.until)return;
    const text=bubble.text||"",x=enemy.x-camX;
    const bob=Math.sin(enemy.phase||0)*(enemy.type==="snake"?1.1:2);
    const top=enemy.y-camY+bob-enemy.r*(enemy.boss?1.85:1.2)-7;
    ctx.save();
    ctx.font="bold 12px 'Courier New', monospace";
    const maxTextWidth=190,words=text.split(/\s+/),lines=[];
    let line="";
    words.forEach(function(word){
      const test=line?line+" "+word:word;
      if(line&&ctx.measureText(test).width>maxTextWidth){lines.push(line);line=word;}else line=test;
    });
    if(line)lines.push(line);
    const lineHeight=15,padX=9,padY=6;
    const textWidth=Math.min(maxTextWidth,Math.max(0,...lines.map(function(item){return ctx.measureText(item).width;})));
    const boxW=Math.max(42,textWidth+padX*2),boxH=lines.length*lineHeight+padY*2;
    const boxX=x-boxW/2,boxY=top-boxH-9;
    ctx.shadowColor="rgba(18,25,32,.28)";ctx.shadowBlur=5;ctx.shadowOffsetY=2;
    ctx.fillStyle="#fff8df";ctx.strokeStyle="#453b36";ctx.lineWidth=2;
    ctx.beginPath();ctx.roundRect(boxX,boxY,boxW,boxH,7);ctx.fill();ctx.stroke();
    ctx.shadowColor="transparent";ctx.shadowBlur=0;ctx.shadowOffsetY=0;
    ctx.beginPath();ctx.moveTo(x-6,boxY+boxH-1);ctx.lineTo(x+6,boxY+boxH-1);ctx.lineTo(x,top);ctx.closePath();ctx.fill();ctx.stroke();
    ctx.fillStyle="#28262a";ctx.textAlign="center";ctx.textBaseline="middle";
    lines.forEach(function(item,index){ctx.fillText(item,x,boxY+padY+lineHeight*(index+.5));});
    ctx.restore();
  }

  function drawPlayerSpeechBubble(ctx,x,y){
    const speech=game&&game.playerSpeech;
    if(!speech||game.elapsed>=speech.until)return;
    const text=String(speech.text||"").trim();
    if(!text)return;
    ctx.save();
    ctx.font="bold 12px 'Courier New', monospace";
    const maxTextWidth=Math.min(226,Math.max(150,game.width-48));
    const words=text.split(/\s+/),lines=[];
    let line="";
    words.forEach(function(word){
      const test=line?line+" "+word:word;
      if(line&&ctx.measureText(test).width>maxTextWidth){lines.push(line);line=word;}
      else line=test;
    });
    if(line)lines.push(line);
    const lineHeight=15,padX=10,padY=7;
    const textWidth=Math.min(maxTextWidth,Math.max(0,...lines.map(function(item){return ctx.measureText(item).width;})));
    const boxW=Math.max(54,textWidth+padX*2),boxH=lines.length*lineHeight+padY*2;
    const anchorY=y+PLAYER_EYE_ORIGIN_OFFSET_Y-15;
    const boxY=Math.max(8,anchorY-boxH-11);
    const boxX=Math.max(8,Math.min(game.width-boxW-8,x-boxW/2));
    const tailX=Math.max(boxX+14,Math.min(boxX+boxW-14,x));
    ctx.shadowColor="rgba(18,25,32,.32)";ctx.shadowBlur=6;ctx.shadowOffsetY=2;
    ctx.fillStyle="#fff8df";ctx.strokeStyle="#453b36";ctx.lineWidth=2;
    ctx.beginPath();
    ctx.moveTo(tailX-7,boxY+boxH-2);
    ctx.lineTo(tailX+7,boxY+boxH-2);
    ctx.lineTo(x,anchorY);
    ctx.closePath();ctx.fill();ctx.stroke();
    ctx.beginPath();ctx.roundRect(boxX,boxY,boxW,boxH,7);ctx.fill();ctx.stroke();
    ctx.shadowColor="transparent";ctx.shadowBlur=0;ctx.shadowOffsetY=0;
    ctx.fillStyle="#28262a";ctx.textAlign="center";ctx.textBaseline="middle";
    lines.forEach(function(item,index){
      ctx.fillText(item,boxX+boxW/2,boxY+padY+lineHeight*(index+.5));
    });
    ctx.restore();
  }

  function drawEnemy(ctx, enemy, camX, camY) {
    const x = enemy.x - camX, y = enemy.y - camY;
    ctx.save(); ctx.translate(x, y);
    const bob = Math.sin(enemy.phase) * (enemy.type === "snake" ? 1.1 : 2);
    ctx.translate(0, bob);
    if(enemy.rhinitisUntil>game.elapsed){
      const pulse=.5+.5*Math.sin(game.elapsed*10+(enemy.phase||0));
      ctx.save();ctx.globalAlpha=.62+pulse*.2;ctx.strokeStyle="#a7cd82";ctx.lineWidth=2.5;
      ctx.shadowColor="#c9e7a5";ctx.shadowBlur=11;ctx.beginPath();ctx.arc(0,0,enemy.r+7+pulse*3,0,Math.PI*2);ctx.stroke();
      for(let i=0;i<3;i++){const a=game.elapsed*1.5+i*Math.PI*2/3;ctx.fillStyle="#c4df9d";ctx.beginPath();ctx.arc(Math.cos(a)*(enemy.r+10),Math.sin(a)*(enemy.r+10),2.5,0,Math.PI*2);ctx.fill();}
      ctx.restore();
    }
    if (enemy.boss) {
      ctx.fillStyle = "rgba(104,86,69,.09)"; ctx.beginPath(); ctx.ellipse(0, 30, enemy.r*.92, 18, 0, 0, Math.PI * 2); ctx.fill();
      if(enemy.type==="tsukiBoss"){ctx.scale(1.72,1.72);drawTsukiFuriosaBoss(ctx,enemy.phase);}
      else if(enemy.type==="bananinhaBoss"){ctx.scale(1.55,1.55);ctx.fillStyle="#9a4b31";ctx.strokeStyle="#4c2b29";ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(0,0,35,28,.05,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.fillStyle="#e8c27a";ctx.beginPath();ctx.roundRect(-20,-32,40,16,5);ctx.fill();ctx.stroke();ctx.fillStyle="#fff1d8";ctx.font="bold 9px system-ui";ctx.textAlign="center";ctx.fillText("BANANINHA",0,17);}
      else if(enemy.type==="snakeQueenBoss"){ctx.scale(1.62,1.62);drawSnakeQueenBoss(ctx,enemy.phase);}
      else{ctx.scale(1.9,1.9);drawHandEnemy(ctx,enemy.phase);}
      ctx.restore();
      drawMonsterSpeechBubble(ctx,enemy,camX,camY);
      return;
    }
    const scale = (enemy.sizeScale || 1) * (enemy.tripleHealth ? 1.2 : 1); ctx.scale(scale, scale);
    if(enemy.type==="hand"){ctx.rotate(Math.atan2(game.player.y-enemy.y,game.player.x-enemy.x)+Math.PI/2);drawHandEnemy(ctx,enemy.phase);}
    else if(enemy.type==="onion")drawOnionEnemy(ctx,enemy.phase);
    else if(enemy.type==="pickle")drawPickleEnemy(ctx,enemy.phase);
    else if(enemy.type==="crowd"){drawCrowdEnemy(ctx,enemy.phase,enemy.variant||0);}
    else if(enemy.type==="snake"){ctx.rotate(Math.atan2(game.player.y-enemy.y,game.player.x-enemy.x));drawSnakeEnemy(ctx,enemy.phase,enemy.mouthOpenUntil>game.elapsed||enemy.spitWindup>0);}
    else if(enemy.type==="soap"){ctx.fillStyle="#d9f5ef";ctx.strokeStyle="#6eabb0";ctx.lineWidth=2;ctx.shadowColor="#b7f4ef";ctx.shadowBlur=13;ctx.beginPath();ctx.roundRect(-18,-13,36,26,9);ctx.fill();ctx.stroke();ctx.fillStyle="#fff";ctx.beginPath();ctx.arc(-6,-4,5,0,Math.PI*2);ctx.arc(7,5,3,0,Math.PI*2);ctx.fill();ctx.fillStyle="#6a8990";ctx.font="bold 7px system-ui";ctx.textAlign="center";ctx.fillText("SOAP",0,3);}
    else if(enemy.type==="migraine"){ctx.fillStyle="#8070a6";ctx.strokeStyle="#40375d";ctx.lineWidth=2;ctx.shadowColor="#b49be1";ctx.shadowBlur=14;ctx.beginPath();ctx.moveTo(-20,-9);ctx.bezierCurveTo(-28,-30,14,-32,20,-10);ctx.quadraticCurveTo(28,12,5,22);ctx.quadraticCurveTo(-19,22,-20,-9);ctx.fill();ctx.stroke();ctx.strokeStyle="#ded1ff";ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,enemy.r+6+Math.sin(game.elapsed*6)*3,-1.7,1.7);ctx.stroke();ctx.fillStyle="#fff";ctx.beginPath();ctx.arc(-6,-3,3,0,Math.PI*2);ctx.arc(7,-3,3,0,Math.PI*2);ctx.fill();}
    else if(enemy.type==="milk"){ctx.fillStyle="#fff8ea";ctx.strokeStyle="#b8a998";ctx.lineWidth=2;ctx.beginPath();ctx.roundRect(-13,-22,26,42,6);ctx.fill();ctx.stroke();ctx.fillStyle="#d47b72";ctx.beginPath();ctx.roundRect(-11,-5,22,12,3);ctx.fill();ctx.fillStyle="#8f6b65";ctx.font="bold 8px system-ui";ctx.textAlign="center";ctx.fillText("LEITE",0,3);}
    else if(enemy.type==="fart"){const g=ctx.createRadialGradient(-5,-5,2,0,0,22);g.addColorStop(0,"rgba(226,233,164,.88)");g.addColorStop(.7,"rgba(146,184,111,.68)");g.addColorStop(1,"rgba(120,149,102,.08)");ctx.fillStyle=g;ctx.beginPath();ctx.arc(-8,2,14,0,Math.PI*2);ctx.arc(7,-5,16,0,Math.PI*2);ctx.arc(3,8,13,0,Math.PI*2);ctx.fill();ctx.font="bold 16px system-ui";ctx.textAlign="center";ctx.fillStyle="#6d855d";ctx.fillText("~",0,5);}
    else if(enemy.type==="mosquito"){ctx.strokeStyle="#403e4e";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-17,-5);ctx.lineTo(17,5);ctx.moveTo(-2,-2);ctx.lineTo(-13,-18);ctx.moveTo(3,2);ctx.lineTo(14,17);ctx.stroke();ctx.fillStyle="#51495c";ctx.beginPath();ctx.ellipse(0,0,11,5,0,0,Math.PI*2);ctx.fill();ctx.fillStyle="rgba(194,222,236,.75)";ctx.beginPath();ctx.ellipse(-5,-8,10,4,-.6,0,Math.PI*2);ctx.ellipse(6,-8,10,4,.6,0,Math.PI*2);ctx.fill();ctx.fillStyle="#dd8494";ctx.beginPath();ctx.arc(10,0,3,0,Math.PI*2);ctx.fill();}
    else if(enemy.type==="mathematician"){ctx.fillStyle="#6e6276";ctx.strokeStyle="#302a39";ctx.lineWidth=2;ctx.beginPath();ctx.roundRect(-18,-22,36,44,9);ctx.fill();ctx.stroke();ctx.fillStyle="#fff5de";ctx.font="bold 17px Georgia,serif";ctx.textAlign="center";ctx.fillText("π",0,6);ctx.strokeStyle="#d9c5a8";ctx.lineWidth=3;ctx.beginPath();ctx.arc(0,-23,12,Math.PI,Math.PI*2);ctx.stroke();}
    else if(enemy.type==="bananinhaBoss"){ctx.fillStyle="#9a4b31";ctx.strokeStyle="#4c2b29";ctx.lineWidth=4;ctx.beginPath();ctx.ellipse(0,0,40,31,0,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.fillStyle="#e7bd78";ctx.beginPath();ctx.roundRect(-23,-35,46,18,5);ctx.fill();ctx.stroke();ctx.fillStyle="#f8e9cc";ctx.fillRect(-8,-9,7,4);ctx.fillRect(6,-9,7,4);ctx.fillStyle="#fff1d9";ctx.font="bold 9px system-ui";ctx.textAlign="center";ctx.fillText("BANANINHA",0,19);}
    if (enemy.markedUntil > game.elapsed) {ctx.strokeStyle="#d97ca8";ctx.lineWidth=3;ctx.beginPath();ctx.arc(0,0,enemy.r/scale+9,0,Math.PI*2);ctx.stroke();}
    if (enemy.bleedUntil > game.elapsed) {ctx.strokeStyle="#ca5870";ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,enemy.r/scale+5,0,Math.PI*2);ctx.stroke();}
    ctx.restore();
    drawMonsterSpeechBubble(ctx,enemy,camX,camY);
  }

  function drawHandEnemy(ctx,phase){ctx.save();const skin=ctx.createLinearGradient(-20,-35,24,42);skin.addColorStop(0,"#d6a18c");skin.addColorStop(.3,"#ad7b70");skin.addColorStop(.7,"#75514d");skin.addColorStop(1,"#44383a");const edge="#49393a";ctx.fillStyle="rgba(104,86,69,.10)";ctx.beginPath();ctx.ellipse(1,34,22,7,0,0,Math.PI*2);ctx.fill();ctx.fillStyle=skin;ctx.strokeStyle=edge;ctx.lineWidth=2.5;ctx.beginPath();ctx.moveTo(-15,30);ctx.quadraticCurveTo(-22,14,-16,0);ctx.quadraticCurveTo(-17,-11,-8,-12);ctx.quadraticCurveTo(0,-17,9,-11);ctx.quadraticCurveTo(18,-9,18,4);ctx.lineTo(14,30);ctx.closePath();ctx.fill();ctx.stroke();[-10,-1,8].forEach(function(x){ctx.save();ctx.translate(x,-5);ctx.fillStyle=skin;ctx.strokeStyle=edge;ctx.lineWidth=2.1;ctx.beginPath();ctx.moveTo(-4,17);ctx.quadraticCurveTo(-8,8,-6,0);ctx.quadraticCurveTo(-12,-5,-10,-12);ctx.quadraticCurveTo(-8,-18,-2,-14);ctx.quadraticCurveTo(4,-11,3,-5);ctx.lineTo(5,7);ctx.quadraticCurveTo(6,14,3,18);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();});ctx.save();ctx.translate(14,8);ctx.rotate(.72);ctx.fillStyle=skin;ctx.strokeStyle=edge;ctx.lineWidth=2.3;ctx.beginPath();ctx.moveTo(-4,11);ctx.quadraticCurveTo(-7,0,-13,-10);ctx.quadraticCurveTo(-17,-18,-11,-22);ctx.quadraticCurveTo(-5,-25,-2,-17);ctx.lineTo(7,-1);ctx.quadraticCurveTo(9,7,4,12);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();const flex=Math.sin(phase*4.1)*.25+.12;ctx.save();ctx.translate(14,-7);ctx.rotate(flex);ctx.fillStyle=skin;ctx.strokeStyle=edge;ctx.lineWidth=2.5;ctx.beginPath();ctx.moveTo(-4,16);ctx.quadraticCurveTo(-8,5,-6,-10);ctx.lineTo(-4,-33);ctx.quadraticCurveTo(-3,-42,2,-42);ctx.quadraticCurveTo(9,-41,9,-33);ctx.lineTo(7,-10);ctx.quadraticCurveTo(9,4,4,16);ctx.closePath();ctx.fill();ctx.stroke();ctx.fillStyle="#e4bdae";ctx.beginPath();ctx.roundRect(-2,-39,9,5,2);ctx.fill();ctx.stroke();ctx.strokeStyle="rgba(47,31,32,.55)";ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(-3,-20);ctx.lineTo(6,-18);ctx.moveTo(-4,-7);ctx.lineTo(6,-5);ctx.stroke();ctx.restore();ctx.strokeStyle="rgba(239,197,174,.46)";ctx.lineWidth=1.25;ctx.beginPath();ctx.moveTo(-11,10);ctx.quadraticCurveTo(0,4,10,10);ctx.moveTo(-9,19);ctx.quadraticCurveTo(0,14,9,19);ctx.stroke();ctx.restore();}

    function drawOnionEnemy(ctx,phase){
    ctx.save();ctx.translate(Math.sin(phase*1.2)*1.2,Math.sin(phase*1.7)*1.1);ctx.rotate(Math.sin(phase*.55)*.035);
    ctx.fillStyle="rgba(104,86,69,.09)";ctx.beginPath();ctx.ellipse(1,22,17,5,0,0,Math.PI*2);ctx.fill();
    const bulb=ctx.createRadialGradient(-7,-9,2,0,1,24);bulb.addColorStop(0,"#f6e2b8");bulb.addColorStop(.34,"#d8bd8d");bulb.addColorStop(.72,"#b38f62");bulb.addColorStop(1,"#765b42");
    ctx.fillStyle=bulb;ctx.strokeStyle="#73583e";ctx.lineWidth=1.8;ctx.beginPath();ctx.moveTo(0,-19);ctx.bezierCurveTo(13,-19,20,-7,18,5);ctx.bezierCurveTo(16,16,8,22,0,25);ctx.bezierCurveTo(-8,22,-17,15,-18,5);ctx.bezierCurveTo(-20,-7,-12,-19,0,-19);ctx.closePath();ctx.fill();ctx.stroke();
    ctx.strokeStyle="rgba(255,241,208,.48)";ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(-12,-9);ctx.quadraticCurveTo(-5,-16,2,-14);ctx.moveTo(-15,-1);ctx.quadraticCurveTo(-5,-8,9,-7);ctx.moveTo(-13,7);ctx.quadraticCurveTo(0,0,14,5);ctx.moveTo(-9,15);ctx.quadraticCurveTo(0,9,10,14);ctx.stroke();
    ctx.strokeStyle="rgba(102,75,47,.38)";ctx.lineWidth=.9;ctx.beginPath();ctx.moveTo(-4,-17);ctx.quadraticCurveTo(-10,-2,-5,16);ctx.moveTo(4,-17);ctx.quadraticCurveTo(11,-1,5,17);ctx.stroke();
    ctx.fillStyle="rgba(239,220,180,.72)";ctx.strokeStyle="rgba(139,109,69,.7)";ctx.lineWidth=.8;ctx.beginPath();ctx.moveTo(12,-10);ctx.quadraticCurveTo(23,-1,19,12);ctx.quadraticCurveTo(15,8,14,2);ctx.closePath();ctx.fill();ctx.stroke();
    const stem=ctx.createLinearGradient(0,-35,0,-16);stem.addColorStop(0,"#526447");stem.addColorStop(1,"#a0a078");ctx.strokeStyle=stem;ctx.lineWidth=3.1;ctx.lineCap="round";ctx.beginPath();ctx.moveTo(0,-16);ctx.quadraticCurveTo(-3,-26,-7,-33);ctx.moveTo(0,-17);ctx.quadraticCurveTo(2,-28,5,-34);ctx.stroke();
    ctx.strokeStyle="#d8c19a";ctx.lineWidth=1.1;ctx.beginPath();ctx.moveTo(-2,21);ctx.quadraticCurveTo(-7,30,-9,32);ctx.moveTo(1,22);ctx.lineTo(0,33);ctx.moveTo(4,21);ctx.quadraticCurveTo(8,29,10,31);ctx.stroke();ctx.restore();
  }

    function drawPickleEnemy(ctx,phase){
    ctx.save();ctx.translate(0,Math.sin(phase*1.7)*2);ctx.rotate(Math.sin(phase)*.12);
    const g=ctx.createLinearGradient(-13,-25,13,25);g.addColorStop(0,"#a9b86a");g.addColorStop(.22,"#6f8a43");g.addColorStop(.58,"#3f6535");g.addColorStop(1,"#263f2d");
    ctx.fillStyle="rgba(104,86,69,.09)";ctx.beginPath();ctx.ellipse(2,26,12,4,0,0,Math.PI*2);ctx.fill();
    ctx.fillStyle=g;ctx.strokeStyle="#30472d";ctx.lineWidth=2;
    ctx.beginPath();ctx.moveTo(-7,24);ctx.bezierCurveTo(-15,15,-13,4,-10,-8);ctx.bezierCurveTo(-8,-20,-3,-27,3,-27);ctx.bezierCurveTo(12,-26,15,-13,13,-2);ctx.bezierCurveTo(12,10,11,21,4,25);ctx.quadraticCurveTo(-2,29,-7,24);ctx.fill();ctx.stroke();
    ctx.strokeStyle="rgba(210,219,147,.42)";ctx.lineWidth=2.2;ctx.beginPath();ctx.moveTo(-6,17);ctx.quadraticCurveTo(-9,0,-3,-19);ctx.stroke();
    for(let i=0;i<18;i++){const a=i*2.399,yy=-20+(i%6)*7,xx=Math.sin(a)*7+(i%3-1)*2;ctx.fillStyle=i%3===0?"#b4c17a":"#263f2d";ctx.beginPath();ctx.ellipse(xx,yy,1.5,2.2,a,0,Math.PI*2);ctx.fill();}
    ctx.fillStyle="#344c30";ctx.beginPath();ctx.ellipse(1,-26,3.2,2.4,-.25,0,Math.PI*2);ctx.fill();ctx.restore();
  }
  function drawCrowdEnemy(ctx,phase,variant){
    const shirts=["#515d58","#695149","#4e5d6c","#7a6b52","#525c4e"],pants=["#292f31","#343238","#303936","#3e3832","#29363b"],skins=["#b8876c","#d0a487","#90634f","#d4ad91","#a97860"],hair=["#292522","#554236","#232728","#72553e","#362b27"];
    const n=variant%shirts.length,step=Math.sin(phase)*1.8;
    const skin=ctx.createLinearGradient(-7,-16,7,-4);skin.addColorStop(0,skins[n]);skin.addColorStop(1,"#775344");
    const shirt=ctx.createLinearGradient(-8,-12,9,12);shirt.addColorStop(0,"#9a9280");shirt.addColorStop(.28,shirts[n]);shirt.addColorStop(1,"#272f30");
    ctx.fillStyle="rgba(104,86,69,.10)";ctx.beginPath();ctx.ellipse(1,19,8,3.3,0,0,Math.PI*2);ctx.fill();
    ctx.strokeStyle=pants[n];ctx.lineWidth=3.9;ctx.lineCap="round";ctx.beginPath();ctx.moveTo(-2.8,7);ctx.lineTo(-4.3+step,17);ctx.moveTo(2.8,7);ctx.lineTo(4.1-step,17);ctx.stroke();
    ctx.strokeStyle="#24292a";ctx.lineWidth=2.7;ctx.beginPath();ctx.moveTo(-5+step,17);ctx.lineTo(-1+step,18);ctx.moveTo(3-step,17);ctx.lineTo(7-step,18);ctx.stroke();
    ctx.fillStyle=shirt;ctx.strokeStyle="rgba(30,35,34,.72)";ctx.lineWidth=1.05;ctx.beginPath();ctx.moveTo(-5.5,-9);ctx.quadraticCurveTo(0,-12,5.5,-9);ctx.lineTo(7,7);ctx.quadraticCurveTo(0,10,-7,7);ctx.closePath();ctx.fill();ctx.stroke();
    ctx.strokeStyle="rgba(231,218,195,.23)";ctx.lineWidth=.75;ctx.beginPath();ctx.moveTo(-3,-7);ctx.lineTo(-1,5);ctx.moveTo(3,-7);ctx.lineTo(2,4);ctx.stroke();
    ctx.strokeStyle=skin;ctx.lineWidth=2.7;ctx.lineCap="round";ctx.beginPath();ctx.moveTo(-5,-7);ctx.lineTo(-8+step*.4,3);ctx.moveTo(5,-7);ctx.lineTo(8-step*.4,3);ctx.stroke();
    ctx.fillStyle=skin;ctx.fillRect(-1.7,-13,3.4,4);ctx.beginPath();ctx.ellipse(0,-18,5.4,6.1,0,0,Math.PI*2);ctx.fill();
    ctx.fillStyle=hair[n];ctx.beginPath();ctx.moveTo(-5.5,-18);ctx.quadraticCurveTo(-6.2,-26,0,-25);ctx.quadraticCurveTo(6,-25,5.4,-18);ctx.quadraticCurveTo(2,-21,-1,-21);ctx.quadraticCurveTo(-3,-19,-5.5,-18);ctx.closePath();ctx.fill();
    ctx.strokeStyle="rgba(239,213,188,.26)";ctx.lineWidth=.8;ctx.beginPath();ctx.moveTo(-3.5,-9);ctx.lineTo(2.5,-9);ctx.stroke();
  }

  function drawSnakeEnemy(ctx, phase, mouthOpen) {
    ctx.save();const wave=phase*1.22,points=[];
    for(let i=0;i<=10;i++){const t=i/10;points.push({x:-40+t*57,y:12+Math.sin(wave+t*6.2)*(5+t*5)-t*16});}
    const body=ctx.createLinearGradient(-34,-25,28,24);body.addColorStop(0,"#315b43");body.addColorStop(.36,"#6f9c62");body.addColorStop(.7,"#91b879");body.addColorStop(1,"#476e4d");
    ctx.lineCap="round";ctx.lineJoin="round";ctx.strokeStyle="#294b3a";ctx.lineWidth=18;ctx.beginPath();points.forEach(function(pt,i){if(!i)ctx.moveTo(pt.x,pt.y);else ctx.lineTo(pt.x,pt.y);});ctx.stroke();
    ctx.strokeStyle=body;ctx.lineWidth=13;ctx.beginPath();points.forEach(function(pt,i){if(!i)ctx.moveTo(pt.x,pt.y);else ctx.lineTo(pt.x,pt.y);});ctx.stroke();
    ctx.strokeStyle="rgba(202,225,160,.55)";ctx.lineWidth=3.2;ctx.beginPath();points.forEach(function(pt,i){const yy=pt.y-3.5;if(!i)ctx.moveTo(pt.x,yy);else ctx.lineTo(pt.x,yy);});ctx.stroke();
    for(let i=1;i<9;i++){const pt=points[i];ctx.fillStyle="rgba(89,111,72,.18)";ctx.beginPath();ctx.ellipse(pt.x,pt.y-3,2.5,1.5,Math.sin(wave+i)*.25,0,Math.PI*2);ctx.fill();}
    ctx.strokeStyle="#426e4b";ctx.lineWidth=15;ctx.beginPath();ctx.moveTo(9,-3);ctx.quadraticCurveTo(17,-17,24,-12);ctx.stroke();
    const head=ctx.createLinearGradient(12,-20,40,5);head.addColorStop(0,"#a0c27b");head.addColorStop(.55,"#729d61");head.addColorStop(1,"#3f704b");
    ctx.fillStyle=head;ctx.strokeStyle="#345a40";ctx.lineWidth=2.2;ctx.beginPath();ctx.moveTo(11,-14);ctx.quadraticCurveTo(17,-25,29,-19);ctx.quadraticCurveTo(42,-17,43,-7);ctx.quadraticCurveTo(39,1,24,2);ctx.quadraticCurveTo(14,1,11,-14);ctx.closePath();ctx.fill();ctx.stroke();
    if(mouthOpen){ctx.fillStyle="#4d2438";ctx.beginPath();ctx.moveTo(28,-5);ctx.quadraticCurveTo(40,-7,45,-1);ctx.quadraticCurveTo(37,7,26,1);ctx.closePath();ctx.fill();ctx.fillStyle="#e6b6a9";ctx.beginPath();ctx.moveTo(29,-3);ctx.lineTo(33,3);ctx.lineTo(35,-3);ctx.closePath();ctx.fill();ctx.strokeStyle="#d98b88";ctx.lineWidth=1.8;ctx.beginPath();ctx.moveTo(39,1);ctx.quadraticCurveTo(45,6,40,10);ctx.stroke();}
    else{ctx.strokeStyle="#4f5139";ctx.lineWidth=1.8;ctx.beginPath();ctx.moveTo(28,-4);ctx.quadraticCurveTo(36,-2,42,-5);ctx.stroke();ctx.fillStyle="#f0e8c4";ctx.beginPath();ctx.moveTo(33,-5);ctx.lineTo(35,0);ctx.lineTo(37,-5);ctx.closePath();ctx.fill();}
    ctx.fillStyle="#f1e7bb";ctx.beginPath();ctx.ellipse(29,-14,4.2,3.5,-.2,0,Math.PI*2);ctx.fill();ctx.fillStyle="#263b30";ctx.beginPath();ctx.ellipse(30,-14,1.2,3,0,0,Math.PI*2);ctx.fill();ctx.fillStyle="#dce9ae";ctx.beginPath();ctx.arc(27.8,-15.2,1,0,Math.PI*2);ctx.fill();ctx.restore();
  }

  function drawPickup(ctx, item, camX, camY) {
    const x = item.x - camX, y = item.y - camY;
    ctx.save(); ctx.translate(x, y);
    const remaining = Number.isFinite(item.life) ? Math.max(0, item.life) : Infinity;
    const magnetizing=Math.hypot(item.x-game.player.x,item.y-game.player.y)<pickupAttractionRange(item);
    ctx.globalAlpha = (Number.isFinite(remaining) && remaining < 4 ? remaining / 4 : 1) * (magnetizing ? .38 : 1);
    if (item.type === "coin") {
      ctx.shadowColor = "#f6d57b"; ctx.shadowBlur = 12;
      ctx.fillStyle = "#f4cf72"; ctx.strokeStyle = "#a77a34"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, 0, item.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#805b2d"; ctx.font = "bold 10px Georgia,serif"; ctx.textAlign = "center"; ctx.fillText("L", 0, 4);
      ctx.strokeStyle="rgba(255,246,198,.72)";ctx.lineWidth=1;ctx.beginPath();ctx.arc(0,0,item.r-3,0,Math.PI*2);ctx.stroke();
    } else if(item.type==="food"){
      ctx.shadowColor="#d1b77a";ctx.shadowBlur=12;
      if(item.foodType==="sandwich"){ctx.fillStyle="#d8a86e";ctx.strokeStyle="#79533c";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-13,6);ctx.lineTo(-8,-7);ctx.lineTo(10,-7);ctx.lineTo(14,6);ctx.closePath();ctx.fill();ctx.stroke();ctx.fillStyle="#6f9452";ctx.fillRect(-10,-1,20,4);ctx.fillStyle="#c85e50";ctx.fillRect(-8,3,16,3);}
      else if(item.foodType==="sushi"){ctx.fillStyle="#fff4df";ctx.strokeStyle="#6b5948";ctx.lineWidth=2;ctx.beginPath();ctx.roundRect(-12,-7,24,14,5);ctx.fill();ctx.stroke();ctx.fillStyle="#ed9f8c";ctx.beginPath();ctx.ellipse(0,0,7,5,0,0,Math.PI*2);ctx.fill();ctx.fillStyle="#344b40";ctx.fillRect(-13,-8,26,3);}
      else{ctx.fillStyle="#d3a75f";ctx.strokeStyle="#765f39";ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,11,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.fillStyle="#83a65e";ctx.beginPath();ctx.ellipse(4,-11,5,2,-.5,0,Math.PI*2);ctx.fill();}
    } else if(item.type==="heal"){
      ctx.shadowColor="#f18b9b";ctx.shadowBlur=15;
      ctx.fillStyle="#fff1f2";ctx.strokeStyle="#c95f73";ctx.lineWidth=2;
      ctx.beginPath();ctx.arc(0,0,11,0,Math.PI*2);ctx.fill();ctx.stroke();
      ctx.shadowBlur=0;ctx.fillStyle="#d84d68";
      ctx.fillRect(-2.3,-7,4.6,14);ctx.fillRect(-7,-2.3,14,4.6);
    } else {
      ctx.shadowColor = "#9ee6d9"; ctx.shadowBlur = 12;
      ctx.fillStyle = "#9be3d8"; ctx.strokeStyle = "#448e8a"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, -9); ctx.lineTo(8, 0); ctx.lineTo(0, 9); ctx.lineTo(-8, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    ctx.restore();
  }
  function drawFiat500(ctx, car, camX, camY) {
    const x=car.x-camX, y=car.y-camY;
    ctx.save();ctx.translate(x,y);ctx.scale(car.vx<0?-1.22:1.22,1.22);
    const bounce=Math.sin(car.phase)*1.1;ctx.translate(0,bounce);
    ctx.fillStyle="rgba(30,29,35,.25)";ctx.beginPath();ctx.ellipse(0,22,65,10,0,0,Math.PI*2);ctx.fill();
    ctx.strokeStyle="rgba(255,245,224,.7)";ctx.lineWidth=2;ctx.setLineDash([13,12]);
    for(let i=0;i<3;i++){ctx.beginPath();ctx.moveTo(-76,-19+i*9);ctx.lineTo(-96,-19+i*9);ctx.stroke();}ctx.setLineDash([]);
    [-35,39].forEach(function(wx){
      ctx.fillStyle="#25252a";ctx.beginPath();ctx.arc(wx,13,14,0,Math.PI*2);ctx.fill();
      ctx.fillStyle="#d8d9d6";ctx.beginPath();ctx.arc(wx,13,8.2,0,Math.PI*2);ctx.fill();
      ctx.fillStyle="#85898b";ctx.beginPath();ctx.arc(wx,13,3,0,Math.PI*2);ctx.fill();
      ctx.strokeStyle="#f0eee7";ctx.lineWidth=1.2;ctx.beginPath();ctx.arc(wx,13,10.5,0,Math.PI*2);ctx.stroke();
    });
    const body=ctx.createLinearGradient(0,-24,0,20);body.addColorStop(0,"#f6d7a3");body.addColorStop(.38,"#f0bd75");body.addColorStop(1,"#bd7047");
    ctx.fillStyle=body;ctx.strokeStyle="#774d3b";ctx.lineWidth=2.2;ctx.beginPath();
    ctx.moveTo(-61,7);ctx.quadraticCurveTo(-65,-11,-51,-20);ctx.quadraticCurveTo(-42,-27,-25,-27);
    ctx.lineTo(27,-27);ctx.quadraticCurveTo(49,-27,58,-14);ctx.quadraticCurveTo(66,-7,64,9);
    ctx.quadraticCurveTo(62,18,51,19);ctx.lineTo(-50,19);ctx.quadraticCurveTo(-62,18,-61,7);ctx.closePath();ctx.fill();ctx.stroke();
    ctx.fillStyle="#f3eee3";ctx.strokeStyle="#76564a";ctx.lineWidth=2;ctx.beginPath();
    ctx.moveTo(-34,-24);ctx.quadraticCurveTo(-29,-48,-9,-49);ctx.lineTo(17,-48);ctx.quadraticCurveTo(34,-45,40,-24);ctx.closePath();ctx.fill();ctx.stroke();
    ctx.fillStyle="#78929a";ctx.strokeStyle="#f8eee0";ctx.lineWidth=2;ctx.beginPath();
    ctx.moveTo(-28,-26);ctx.quadraticCurveTo(-23,-42,-9,-43);ctx.lineTo(-2,-43);ctx.lineTo(-2,-26);ctx.closePath();ctx.fill();ctx.stroke();
    ctx.beginPath();ctx.moveTo(2,-43);ctx.lineTo(16,-43);ctx.quadraticCurveTo(29,-40,34,-26);ctx.lineTo(2,-26);ctx.closePath();ctx.fill();ctx.stroke();
    ctx.strokeStyle="#8b5b43";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(1,-44);ctx.lineTo(1,-25);ctx.stroke();
    ctx.fillStyle="#f9e4bd";ctx.strokeStyle="#8b5d43";ctx.lineWidth=1.4;ctx.beginPath();ctx.ellipse(57,-8,5.2,7,0,0,Math.PI*2);ctx.fill();ctx.stroke();
    ctx.fillStyle="#fff9df";ctx.beginPath();ctx.ellipse(58,-9,2.8,3.9,0,0,Math.PI*2);ctx.fill();
    ctx.fillStyle="#6a5550";ctx.beginPath();ctx.roundRect(59,2,7,5,2);ctx.fill();
    ctx.fillStyle="#eee8dd";ctx.strokeStyle="#8b5d43";ctx.lineWidth=1;ctx.beginPath();ctx.roundRect(48,-1,9,5,2);ctx.fill();ctx.stroke();
    ctx.fillStyle="#b34342";ctx.beginPath();ctx.roundRect(47,-13,12,7,2);ctx.fill();
    ctx.fillStyle="#fff5e9";ctx.font="bold 4.7px system-ui";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText("FIAT",53.1,-9.5);
    ctx.strokeStyle="rgba(120,77,56,.65)";ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(-49,3);ctx.lineTo(45,3);ctx.stroke();
    ctx.fillStyle="#81553e";ctx.beginPath();ctx.roundRect(-2,-10,8,2.5,1);ctx.fill();
    ctx.fillStyle="#f5ead9";ctx.beginPath();ctx.ellipse(-31,-24,5,2.5,0,0,Math.PI*2);ctx.fill();
    ctx.fillStyle="#f2eee4";ctx.strokeStyle="#81553e";ctx.lineWidth=.9;ctx.beginPath();ctx.roundRect(47,11,12,4,1);ctx.fill();ctx.stroke();
    ctx.fillStyle="#845345";ctx.font="bold 3.8px system-ui";ctx.textAlign="center";ctx.fillText("500",53,13.2);
    ctx.restore();
  }

  function drawProjectile(ctx,shot,camX,camY){
    const x=shot.x-camX,y=shot.y-camY-(shot.type==="tennis"?Math.abs(Math.sin(shot.hopPhase||0))*15:0);ctx.save();ctx.translate(x,y);ctx.scale(shot.areaScale||1,shot.areaScale||1);ctx.rotate(Math.atan2(shot.vy,shot.vx));
    if(typeof shot.prevX==="number"){
      const isHair=shot.type==="hairPellet";
      const distance=Math.hypot(shot.prevX-shot.x,shot.prevY-shot.y);
      const shortThrown=["sushi","boomerang","bananinhaBottle","guacamoleAvocado","kunai","venom"].includes(shot.type);
      const trail=shot.type==="tennis"?Math.min(23,distance*1.45+7):(shortThrown?Math.min(28,distance*1.6+7):(isHair?Math.min(20,distance*1.25+7):Math.min(48,distance*3+15)));
      const color=shot.type==="note"?"rgba(211,128,151,.34)":shot.type==="venom"?"rgba(133,174,103,.34)":shot.type==="tennis"?"rgba(178,195,84,.34)":shot.type==="sushi"?"rgba(226,152,137,.3)":shot.type==="boomerang"?"rgba(220,173,105,.3)":shot.type==="bananinhaBottle"?"rgba(219,156,91,.34)":shot.type==="guacamoleAvocado"?"rgba(153,184,96,.3)":shot.type==="kunai"?"rgba(187,196,222,.28)":isHair?"rgba(113,73,55,.24)":"rgba(177,166,220,.4)";
      const g=ctx.createLinearGradient(-trail,0,4,0);
      g.addColorStop(0,"rgba(255,255,255,0)");
      g.addColorStop(.62,color);
      g.addColorStop(1,shot.type==="tennis"?"rgba(245,249,189,.72)":isHair?"rgba(208,157,122,.34)":"rgba(255,255,255,.84)");
      ctx.strokeStyle=g;
      ctx.lineWidth=shot.type==="note"?5:shot.type==="tennis"?3:isHair?2:8;
      ctx.lineCap="round";ctx.beginPath();ctx.moveTo(-trail,0);ctx.lineTo(2,0);ctx.stroke();
    }
    if(shot.type==="note"){
      // Nota musical em blocos, com contorno vinho e brilho rosado.
      ctx.shadowColor="#d889a4";ctx.shadowBlur=7;
      ctx.fillStyle="#68465e";
      ctx.fillRect(-2,-10,4,17);ctx.fillRect(3,-10,3,13);
      ctx.fillRect(-6,4,8,4);ctx.fillRect(1,1,8,4);
      ctx.fillStyle="#f2b3c5";
      ctx.fillRect(-1,-9,2,14);ctx.fillRect(4,-9,1,10);
      ctx.fillRect(-5,5,6,2);ctx.fillRect(2,2,6,2);
      ctx.fillStyle="#fff0dc";ctx.fillRect(-3,6,2,1);ctx.fillRect(5,3,2,1);
      ctx.shadowBlur=0;ctx.fillStyle="#fff5e7";
      ctx.fillRect(-10,-12,2,2);ctx.fillRect(12,8,2,2);
    }
    else if(shot.type==="zoltraak"){
      // Fragmento arcano facetado com contorno ameixa; brilho concentrado, sem halo difuso.
      ctx.shadowBlur=0;
      ctx.fillStyle="#302943";ctx.strokeStyle="#2a243b";ctx.lineWidth=1.6;
      ctx.beginPath();ctx.moveTo(15,0);ctx.lineTo(6,-8);ctx.lineTo(-5,-10);ctx.lineTo(-12,-4);ctx.lineTo(-13,5);ctx.lineTo(-4,10);ctx.lineTo(7,7);ctx.closePath();ctx.fill();ctx.stroke();
      ctx.fillStyle="#7562ad";
      ctx.beginPath();ctx.moveTo(12,0);ctx.lineTo(5,-6);ctx.lineTo(-4,-8);ctx.lineTo(-9,-3);ctx.lineTo(-8,4);ctx.lineTo(-2,7);ctx.closePath();ctx.fill();
      ctx.fillStyle="#b6a5e9";
      ctx.beginPath();ctx.moveTo(5,-5);ctx.lineTo(-3,-7);ctx.lineTo(-7,-2);ctx.lineTo(0,0);ctx.closePath();ctx.fill();
      ctx.fillStyle="#ece3ff";ctx.fillRect(-2,-4,5,3);ctx.fillRect(2,1,3,2);
      ctx.fillStyle="#fff8ed";ctx.fillRect(-1,-3,2,2);
      // Pequenas runas quadradas acompanham o movimento do cristal.
      ctx.fillStyle="#d9cdf8";ctx.fillRect(-15,-8,2,2);ctx.fillRect(9,9,2,2);ctx.fillRect(16,-4,2,2);
      ctx.fillStyle="#f4eaff";ctx.fillRect(-11,11,2,2);ctx.fillRect(3,-13,2,2);
    }else if(shot.type==="pingpong"){
      // Bolinha de pingue-pongue pequena e legível, com seam de pixel claro.
      ctx.shadowColor="#d7e9a5";ctx.shadowBlur=5;
      ctx.fillStyle="#61733f";ctx.beginPath();ctx.arc(0,0,7.2,0,Math.PI*2);ctx.fill();
      ctx.fillStyle="#e9f1a3";ctx.beginPath();ctx.arc(-1,-1,5.8,0,Math.PI*2);ctx.fill();
      ctx.fillStyle="#f8ffd8";ctx.fillRect(-4,-4,3,2);ctx.fillRect(1,3,3,1);
      ctx.strokeStyle="#f8ffdf";ctx.lineWidth=1.1;ctx.beginPath();ctx.arc(-1,0,5.2,-1.12,.9);ctx.stroke();
      ctx.shadowBlur=0;
    }else if(shot.type==="boomerang"){
      ctx.shadowBlur=0;ctx.fillStyle="#28242d";ctx.strokeStyle="#211f27";ctx.lineWidth=1.45;
      ctx.beginPath();ctx.moveTo(-14,9);ctx.lineTo(-12,3);ctx.lineTo(-6,-2);ctx.lineTo(6,-14);
      ctx.lineTo(14,-15);ctx.lineTo(15,-9);ctx.lineTo(8,-2);ctx.lineTo(2,4);
      ctx.lineTo(-3,13);ctx.lineTo(-9,14);ctx.closePath();ctx.fill();ctx.stroke();
      ctx.fillStyle="#8b573b";ctx.beginPath();ctx.moveTo(-11,8);ctx.lineTo(-9,4);ctx.lineTo(-4,0);ctx.lineTo(7,-11);
      ctx.lineTo(12,-12);ctx.lineTo(11,-8);ctx.lineTo(5,-1);ctx.lineTo(0,5);ctx.lineTo(-5,11);ctx.closePath();ctx.fill();
      ctx.fillStyle="#d7aa67";ctx.fillRect(-9,5,5,2);ctx.fillRect(-3,-1,5,2);ctx.fillRect(4,-8,5,2);
      ctx.fillStyle="#f4d99b";ctx.fillRect(7,-12,2,2);ctx.fillRect(-12,8,2,2);
    }else if(shot.type==="guacamoleAvocado"){
      ctx.shadowBlur=0;ctx.fillStyle="#24382e";ctx.strokeStyle="#1c2b26";ctx.lineWidth=1.4;
      ctx.beginPath();ctx.moveTo(0,-15);ctx.lineTo(7,-13);ctx.lineTo(12,-7);ctx.lineTo(13,1);
      ctx.lineTo(9,10);ctx.lineTo(3,15);ctx.lineTo(-4,14);ctx.lineTo(-10,8);ctx.lineTo(-13,0);
      ctx.lineTo(-11,-8);ctx.lineTo(-6,-13);ctx.closePath();ctx.fill();ctx.stroke();
      ctx.fillStyle="#83a94f";ctx.beginPath();ctx.moveTo(0,-11);ctx.lineTo(6,-9);ctx.lineTo(9,-4);
      ctx.lineTo(10,2);ctx.lineTo(6,9);ctx.lineTo(2,12);ctx.lineTo(-4,10);ctx.lineTo(-8,5);
      ctx.lineTo(-9,-2);ctx.lineTo(-6,-8);ctx.closePath();ctx.fill();
      ctx.fillStyle="#b4cb68";ctx.fillRect(-5,-7,3,3);ctx.fillRect(3,6,3,2);
      ctx.fillStyle="#d4df87";ctx.fillRect(-3,-10,4,2);ctx.fillRect(5,-2,2,2);
      ctx.fillStyle="#73503b";ctx.strokeStyle="#4c382f";ctx.lineWidth=1.2;
      ctx.beginPath();ctx.moveTo(1,-3);ctx.lineTo(4,-2);ctx.lineTo(6,2);ctx.lineTo(4,8);
      ctx.lineTo(0,10);ctx.lineTo(-3,7);ctx.lineTo(-3,1);ctx.closePath();ctx.fill();ctx.stroke();
      ctx.fillStyle="#d4a06a";ctx.fillRect(0,0,2,3);
    }
    else if(shot.type==="kunai"){
      ctx.shadowBlur=0;ctx.fillStyle="#292a38";ctx.strokeStyle="#1f2431";ctx.lineWidth=1.4;
      ctx.beginPath();ctx.moveTo(17,0);ctx.lineTo(3,-6);ctx.lineTo(-4,-5);ctx.lineTo(-12,-2);
      ctx.lineTo(-12,2);ctx.lineTo(-4,5);ctx.lineTo(3,6);ctx.closePath();ctx.fill();ctx.stroke();
      ctx.fillStyle="#b9c3d4";ctx.beginPath();ctx.moveTo(15,0);ctx.lineTo(3,-4);ctx.lineTo(-5,-3);
      ctx.lineTo(-9,0);ctx.lineTo(-5,3);ctx.lineTo(3,4);ctx.closePath();ctx.fill();
      ctx.fillStyle="#eef4fa";ctx.fillRect(1,-1,11,2);ctx.fillRect(12,-1,3,1);
      ctx.fillStyle="#6b6681";ctx.fillRect(-10,-2,3,4);
      ctx.fillStyle="#40364e";ctx.fillRect(-13,-4,3,8);ctx.fillRect(-17,-3,4,6);
      ctx.fillStyle="#bd9b77";ctx.fillRect(-16,-1,2,2);
    }
    else if(shot.type==="bananinhaBottle"){
      ctx.shadowBlur=0;ctx.fillStyle="#382a29";ctx.strokeStyle="#241f25";ctx.lineWidth=1.5;
      ctx.beginPath();ctx.moveTo(-4,-16);ctx.lineTo(4,-16);ctx.lineTo(4,-12);ctx.lineTo(7,-9);
      ctx.lineTo(8,10);ctx.lineTo(5,14);ctx.lineTo(-5,14);ctx.lineTo(-8,10);ctx.lineTo(-7,-9);
      ctx.lineTo(-4,-12);ctx.closePath();ctx.fill();ctx.stroke();
      ctx.fillStyle="#a85d39";ctx.fillRect(-5,-8,10,18);
      ctx.fillStyle="#d58b4e";ctx.fillRect(-4,-7,8,16);
      ctx.fillStyle="#edb66a";ctx.fillRect(-4,-5,3,10);ctx.fillRect(2,3,2,4);
      ctx.fillStyle="#f6dba5";ctx.fillRect(-4,-6,2,2);ctx.fillRect(3,8,2,2);
      ctx.fillStyle="#44352d";ctx.fillRect(-5,-19,10,4);
      ctx.fillStyle="#d6b879";ctx.fillRect(-4,-18,8,2);ctx.fillRect(-3,-20,6,1);
      ctx.fillStyle="#e8d39a";ctx.fillRect(-5,-1,10,6);
      ctx.fillStyle="#8c573d";ctx.fillRect(-3,0,6,1);ctx.fillRect(-2,2,4,2);
      ctx.fillStyle="#fff0cf";ctx.fillRect(-2,4,4,1);
    }
    else if(shot.type==="migraineWave"){ctx.shadowColor="#b69add";ctx.shadowBlur=17;ctx.strokeStyle="#c2a8e3";ctx.lineWidth=4;ctx.beginPath();ctx.arc(0,0,12,0,Math.PI*2);ctx.stroke();ctx.beginPath();ctx.arc(0,0,6,0,Math.PI*2);ctx.stroke();}
    else if(shot.type==="clone"){ctx.shadowColor="#b6a3e8";ctx.shadowBlur=16;ctx.strokeStyle="#e8dcff";ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(0,0,9,0,Math.PI*2);ctx.stroke();ctx.fillStyle="#ad98dc";ctx.beginPath();ctx.moveTo(10,0);ctx.lineTo(0,-6);ctx.lineTo(-7,0);ctx.lineTo(0,6);ctx.closePath();ctx.fill();}
    else if(shot.type==="venom"){
      ctx.shadowBlur=0;ctx.fillStyle="#253a31";ctx.strokeStyle="#1d3029";ctx.lineWidth=1.3;
      ctx.beginPath();ctx.moveTo(0,-10);ctx.lineTo(6,-5);ctx.lineTo(7,1);ctx.lineTo(3,8);
      ctx.lineTo(-3,9);ctx.lineTo(-7,3);ctx.lineTo(-6,-4);ctx.closePath();ctx.fill();ctx.stroke();
      ctx.fillStyle="#7b9c55";ctx.fillRect(-3,-5,5,8);ctx.fillRect(2,1,2,3);
      ctx.fillStyle="#c3d17a";ctx.fillRect(-2,-6,2,3);ctx.fillRect(2,-2,2,2);
      ctx.fillStyle="#e6efb0";ctx.fillRect(-3,-4,2,2);
    }
    else if(shot.type==="sushi"){
      ctx.shadowBlur=0;ctx.fillStyle="#1e2c2a";ctx.strokeStyle="#172322";ctx.lineWidth=1.5;
      ctx.beginPath();ctx.moveTo(-10,-6);ctx.lineTo(-7,-9);ctx.lineTo(7,-9);ctx.lineTo(10,-6);
      ctx.lineTo(10,6);ctx.lineTo(7,9);ctx.lineTo(-7,9);ctx.lineTo(-10,6);ctx.closePath();ctx.fill();ctx.stroke();
      ctx.fillStyle="#eee8d8";ctx.fillRect(-7,-7,14,14);
      ctx.fillStyle="#fff8e9";ctx.fillRect(-5,-6,8,2);ctx.fillRect(4,3,2,2);ctx.fillRect(-5,4,3,2);
      ctx.fillStyle="#a45460";ctx.fillRect(-3,-4,8,8);
      ctx.fillStyle="#d9857f";ctx.fillRect(-2,-4,6,2);ctx.fillRect(0,-1,5,2);
      ctx.fillStyle="#f0b8a1";ctx.fillRect(2,-3,2,1);
      ctx.fillStyle="#668653";ctx.fillRect(-6,-2,3,5);
      ctx.fillStyle="#b8cb83";ctx.fillRect(-5,-1,1,3);
      ctx.fillStyle="#f8eac8";ctx.fillRect(-8,-7,2,1);ctx.fillRect(6,6,2,1);
    }
    else{ctx.shadowColor=shot.color;ctx.shadowBlur=15;ctx.fillStyle=shot.color;ctx.beginPath();ctx.arc(0,0,shot.radius/(shot.areaScale||1),0,Math.PI*2);ctx.fill();}
    ctx.restore();
  }

  function drawEffect(ctx,effect,camX,camY){
    const x=effect.x-camX,y=effect.y-camY,progress=1-effect.life/effect.max;ctx.save();ctx.translate(x,y);
    if(effect.type==="noteBurst"){ctx.globalAlpha=1-progress;ctx.strokeStyle="#efadc2";ctx.lineWidth=3;ctx.shadowColor="#fff0d8";ctx.shadowBlur=12;for(let i=0;i<3;i++){const a=i*Math.PI*2/3+progress*.65;ctx.save();ctx.rotate(a);ctx.font="bold 23px Georgia,serif";ctx.textAlign="center";ctx.fillStyle="#f8d4d8";ctx.fillText("♪",effect.radius*progress*.72,-4);ctx.restore();}ctx.beginPath();ctx.arc(0,0,effect.radius*(.25+progress*.75),0,Math.PI*2);ctx.stroke();}
    else if(effect.type==="waterRing"||effect.type==="lily"){ctx.globalAlpha=1-progress;const g=ctx.createRadialGradient(0,0,4,0,0,effect.radius);g.addColorStop(0,"rgba(231,255,247,.28)");g.addColorStop(1,"rgba(231,255,247,0)");ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,effect.radius*progress,0,Math.PI*2);ctx.fill();ctx.strokeStyle=effect.type==="waterRing"?"#72cbd5":"#d9f6ed";ctx.lineWidth=effect.type==="waterRing"?7:3;ctx.beginPath();ctx.arc(0,0,effect.radius*progress,0,Math.PI*2);ctx.stroke();}
    else if(effect.type==="sunbeam"){ctx.globalAlpha=1-progress*.3;const top=-Math.max(game.height+100,y+70),beam=ctx.createLinearGradient(0,top,0,0);beam.addColorStop(0,"rgba(255,244,181,0)");beam.addColorStop(.25,"rgba(255,241,178,.08)");beam.addColorStop(.75,"rgba(255,232,151,.42)");beam.addColorStop(1,"rgba(255,251,218,.92)");ctx.fillStyle=beam;ctx.shadowColor="#fff0a0";ctx.shadowBlur=35;ctx.beginPath();ctx.moveTo(-8,top);ctx.lineTo(8,top);ctx.lineTo(37,0);ctx.lineTo(-37,0);ctx.closePath();ctx.fill();ctx.shadowBlur=0;ctx.strokeStyle="rgba(255,255,222,.78)";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-3,top);ctx.lineTo(-15,0);ctx.moveTo(5,top);ctx.lineTo(14,0);ctx.stroke();const halo=ctx.createRadialGradient(0,0,2,0,0,effect.radius*1.7);halo.addColorStop(0,"rgba(255,255,229,.98)");halo.addColorStop(.3,"rgba(255,223,128,.48)");halo.addColorStop(1,"rgba(255,203,94,0)");ctx.fillStyle=halo;ctx.beginPath();ctx.arc(0,0,effect.radius*1.7,0,Math.PI*2);ctx.fill();}
    else if(effect.type==="rose"){ctx.globalAlpha=1-progress;ctx.strokeStyle="#c84e72";ctx.shadowColor="#e66f91";ctx.shadowBlur=15;ctx.lineWidth=5;for(let i=0;i<8;i++){const a=i*Math.PI/4;ctx.save();ctx.rotate(a);const h=effect.radius*(.55+progress*.5);ctx.beginPath();ctx.moveTo(0,10);ctx.quadraticCurveTo(-7,-h*.35,0,-h);ctx.lineTo(0,-h*.52);ctx.stroke();ctx.fillStyle="#80a96f";ctx.beginPath();ctx.ellipse(-7,-h*.44,8,3,-.45,0,Math.PI*2);ctx.ellipse(7,-h*.68,8,3,.45,0,Math.PI*2);ctx.fill();ctx.restore();}ctx.fillStyle="#f7bdcf";ctx.beginPath();ctx.arc(0,0,7,0,Math.PI*2);ctx.fill();}
    else if(effect.type==="impact"){ctx.globalAlpha=1-progress;ctx.fillStyle="#d4eafa";ctx.beginPath();ctx.arc(0,0,effect.radius*progress,0,Math.PI*2);ctx.fill();}
    else if(effect.type==="zoltraakSeal"||effect.type==="jutsu"){
      ctx.globalAlpha=1-progress;
      ctx.rotate(effect.angle||(-progress*.45));
      const r=effect.radius||48;
      const tone=effect.type==="jutsu"?"#d79ac0":"#aa9be7";
      const edge=effect.type==="jutsu"?"#f3c6dd":"#d9ccff";
      // Anel fragmentado em blocos, como um selo impresso no chão.
      ctx.strokeStyle=tone;ctx.lineWidth=2.2;ctx.lineCap="square";
      for(let i=0;i<8;i++){
        const a=i*Math.PI/4+progress*.18;
        ctx.save();ctx.rotate(a);
        ctx.beginPath();ctx.moveTo(0,-r*.68);ctx.lineTo(0,-r*.84);ctx.moveTo(-3,-r*.84);ctx.lineTo(3,-r*.84);ctx.stroke();
        ctx.restore();
      }
      ctx.strokeStyle=edge;ctx.lineWidth=1.1;
      ctx.beginPath();ctx.arc(0,0,r*(.45+progress*.08),0,Math.PI*2);ctx.stroke();
      ctx.fillStyle=effect.type==="jutsu"?"#ffe7f1":"#eee7ff";
      for(let i=0;i<4;i++){
        const a=i*Math.PI/2+progress*.35;
        const x=Math.cos(a)*r*.55,y=Math.sin(a)*r*.55;
        ctx.fillRect(Math.round(x)-2,Math.round(y)-2,4,4);
      }
      ctx.fillStyle=tone;ctx.fillRect(-3,-3,6,6);
      ctx.fillStyle="#fff8f2";ctx.fillRect(-1,-2,2,4);ctx.fillRect(-2,-1,4,2);
    }
    else if(effect.type==="cloneBurst"){
      ctx.globalAlpha=1-progress;ctx.strokeStyle="#c3a8e6";ctx.lineWidth=2.4;ctx.lineCap="square";
      const r=effect.radius*progress;
      // Quatro marcas de deslocamento em degraus apontam as saídas dos clones.
      for(let i=0;i<4;i++){
        const a=i*Math.PI/2+progress*.7;
        ctx.save();ctx.rotate(a);
        ctx.beginPath();ctx.moveTo(r*.28,-r*.48);ctx.lineTo(r*.55,-r*.48);ctx.lineTo(r*.68,-r*.26);
        ctx.moveTo(r*.28,r*.48);ctx.lineTo(r*.55,r*.48);ctx.lineTo(r*.68,r*.26);ctx.stroke();
        ctx.fillStyle="#f2e5ff";ctx.fillRect(Math.round(r*.72)-2,-2,4,4);
        ctx.restore();
      }
      ctx.strokeStyle="#dfcafa";ctx.lineWidth=1.3;
      ctx.beginPath();ctx.arc(0,0,r*.55,Math.PI*.08,Math.PI*.42);ctx.stroke();
      ctx.beginPath();ctx.arc(0,0,r*.55,Math.PI*1.08,Math.PI*1.42);ctx.stroke();
    }
    else if(effect.type==="snakeSpit"){ctx.globalAlpha=1-progress;ctx.rotate(effect.angle||0);ctx.fillStyle="#d9edaa";ctx.shadowColor="#a8cf7b";ctx.shadowBlur=13;ctx.beginPath();ctx.arc(0,0,effect.radius*(1+progress),0,Math.PI*2);ctx.fill();}
    else if(effect.type==="igualTransform"){ctx.globalAlpha=1-progress;ctx.strokeStyle="#d8a8d9";ctx.lineWidth=2.5;ctx.shadowColor="#f1c8e9";ctx.shadowBlur=20;for(let i=0;i<2;i++){ctx.beginPath();ctx.ellipse(0,0,effect.radius*(.38+progress*.52),effect.radius*(.75-progress*.2),i*Math.PI/2+progress*.5,0,Math.PI*2);ctx.stroke();}ctx.fillStyle="rgba(243,211,245,.35)";ctx.beginPath();ctx.arc(0,0,effect.radius*progress,0,Math.PI*2);ctx.fill();}
    else if(effect.type==="perfumeSpray"){
      ctx.globalAlpha=1-progress;const tx=effect.targetX-effect.x,ty=effect.targetY-effect.y;
      const spray=ctx.createLinearGradient(0,0,tx,ty);spray.addColorStop(0,"rgba(245,194,226,.75)");spray.addColorStop(1,"rgba(236,154,211,.04)");
      ctx.strokeStyle=spray;ctx.lineWidth=17;ctx.lineCap="round";ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(tx,ty);ctx.stroke();
      for(let i=0;i<13;i++){const p=((i/13+progress*.8)%1),j=Math.sin(i*8.2+progress*15)*13;ctx.fillStyle=i%2?"#f4c9e9":"#fff1d9";ctx.globalAlpha=(1-progress)*(.32+(i%3)*.15);ctx.beginPath();ctx.arc(tx*p+j,ty*p-j*.45,2+(i%3),0,Math.PI*2);ctx.fill();}
    }
    else if(effect.type==="perfumeCloud"){
      const fade=Math.min(1,effect.life/Math.min(effect.max,.7));ctx.globalAlpha=.32+fade*.43;
      const pulse=.92+Math.sin((effect.phase||0)*3)*.07,r=effect.radius*pulse;
      const cloud=ctx.createRadialGradient(0,0,5,0,0,r);cloud.addColorStop(0,"rgba(255,236,249,.68)");cloud.addColorStop(.42,"rgba(224,159,211,.38)");cloud.addColorStop(1,"rgba(211,154,220,0)");
      ctx.fillStyle=cloud;ctx.beginPath();ctx.ellipse(0,0,r*1.18,r*.76,Math.sin(effect.phase||0)*.12,0,Math.PI*2);ctx.fill();
      for(let i=0;i<8;i++){const a=(i/8)*Math.PI*2+(effect.phase||0)*.45,rr=r*(.42+.12*Math.sin((effect.phase||0)*2+i));ctx.fillStyle=i%2?"rgba(255,226,246,.72)":"rgba(199,135,192,.62)";ctx.beginPath();ctx.arc(Math.cos(a)*rr,Math.sin(a)*rr*.64,5+(i%3)*2,0,Math.PI*2);ctx.fill();}
      ctx.globalAlpha=fade*.8;ctx.fillStyle="#fff8ec";ctx.font="bold 12px Georgia,serif";ctx.textAlign="center";ctx.fillText("✧",Math.sin(effect.phase)*r*.65,-r*.58);
    }
    else if(effect.type==="bananinhaWarning"){ctx.globalAlpha=.35+.35*Math.sin(game.elapsed*22);ctx.strokeStyle="#e74743";ctx.lineWidth=5;ctx.shadowColor="#ff3434";ctx.shadowBlur=18;ctx.setLineDash([10,7]);ctx.beginPath();ctx.arc(0,0,effect.radius*(.9+.12*Math.sin(game.elapsed*20)),0,Math.PI*2);ctx.stroke();ctx.setLineDash([]);ctx.fillStyle="rgba(225,48,48,.16)";ctx.beginPath();ctx.arc(0,0,effect.radius,0,Math.PI*2);ctx.fill();ctx.font="bold 18px system-ui";ctx.textAlign="center";ctx.fillStyle="#fff0e8";ctx.fillText("!",0,6);}
    else if(effect.type==="bottleImpact"){ctx.globalAlpha=1-progress;ctx.strokeStyle="#e4a36b";ctx.lineWidth=5;ctx.shadowColor="#f1b37a";ctx.shadowBlur=18;ctx.beginPath();ctx.arc(0,0,effect.radius*progress,0,Math.PI*2);ctx.stroke();for(let i=0;i<10;i++){const a=i*Math.PI/5;ctx.beginPath();ctx.moveTo(Math.cos(a)*12,Math.sin(a)*12);ctx.lineTo(Math.cos(a)*effect.radius*progress,Math.sin(a)*effect.radius*progress);ctx.stroke();}}
    else if(effect.type==="soapBubble"||effect.type==="migrainePulse"||effect.type==="migraineHit"||effect.type==="saltCrit"||effect.type==="fartFade"){ctx.globalAlpha=1-progress;ctx.strokeStyle=effect.type==="soapBubble"?"#c5eee9":effect.type==="saltCrit"?"#fff0c2":"#b8a1d7";ctx.shadowColor=ctx.strokeStyle;ctx.shadowBlur=15;ctx.lineWidth=3;for(let i=0;i<3;i++){ctx.beginPath();ctx.ellipse(0,0,effect.radius*(.3+progress*.8),effect.radius*(.16+progress*.6),i*.4,0,Math.PI*2);ctx.stroke();}}
    else if(effect.type==="pepperTrail"){ctx.globalAlpha=.38*(effect.life/effect.max);ctx.rotate(effect.angle);ctx.fillStyle="rgba(201,74,43,.28)";ctx.strokeStyle="rgba(232,112,63,.75)";ctx.lineWidth=2;ctx.beginPath();ctx.roundRect(0,-effect.width,effect.length,effect.width*2,effect.width);ctx.fill();ctx.stroke();for(let i=0;i<15;i++){const px=(i/15)*effect.length;ctx.fillStyle=i%2?"#efb56b":"#d75c43";ctx.beginPath();ctx.arc(px,Math.sin(i*2.4+game.elapsed*8)*effect.width*.45,2+(i%3),0,Math.PI*2);ctx.fill();}}
    else if(effect.type==="pepperSprayBurst"){ctx.globalAlpha=1-progress;ctx.rotate(effect.angle);ctx.strokeStyle="#ea815b";ctx.lineWidth=3;ctx.shadowColor="#f6ae77";ctx.shadowBlur=13;for(let i=0;i<9;i++){const yy=(i-4)*5;ctx.beginPath();ctx.moveTo(0,yy);ctx.lineTo(effect.radius*(.45+progress*.5),yy+Math.sin(i*2+game.elapsed*12)*8);ctx.stroke();}}
    else if(effect.type==="tsukiScratch"){ctx.globalAlpha=1-progress;ctx.rotate(effect.angle);ctx.strokeStyle="#e2d9ee";ctx.shadowColor="#c7aedf";ctx.shadowBlur=18;ctx.lineCap="round";for(let i=0;i<3;i++){ctx.lineWidth=4-i*.5;ctx.beginPath();ctx.moveTo(-effect.radius/2,-15+i*15);ctx.quadraticCurveTo(-effect.radius*.12,20+i*15,effect.radius/2,-18+i*15);ctx.stroke();}}
    else if(effect.type==="barbieStomp"){ctx.globalAlpha=1-progress;ctx.strokeStyle="#ffb9dd";ctx.shadowColor="#ff8dc6";ctx.shadowBlur=18;ctx.lineWidth=4;ctx.beginPath();ctx.ellipse(0,0,effect.radius*(.4+progress),effect.radius*(.18+progress*.4),0,0,Math.PI*2);ctx.stroke();ctx.font="bold 25px Georgia,serif";ctx.textAlign="center";ctx.fillStyle="#fff1f8";ctx.fillText("★",0,-8);}
    else if(effect.type==="batTeleport"){ctx.globalAlpha=1-progress;ctx.strokeStyle="#26283e";ctx.lineWidth=5;ctx.shadowColor="#8994bd";ctx.shadowBlur=18;ctx.beginPath();ctx.arc(0,0,26+progress*75,0,Math.PI*2);ctx.stroke();ctx.fillStyle="#d2d6ef";ctx.strokeStyle="#4a4b69";ctx.lineWidth=2.5;ctx.beginPath();ctx.moveTo(-22,-3);ctx.lineTo(-14,-11);ctx.lineTo(-5,-6);ctx.lineTo(0,-13);ctx.lineTo(5,-6);ctx.lineTo(14,-11);ctx.lineTo(22,-3);ctx.lineTo(18,11);ctx.lineTo(6,7);ctx.lineTo(0,14);ctx.lineTo(-6,7);ctx.lineTo(-18,11);ctx.closePath();ctx.fill();ctx.stroke();}
    else if(effect.type==="pepperTrail"){ctx.globalAlpha=.38*(effect.life/effect.max);ctx.rotate(effect.angle);ctx.fillStyle="rgba(201,74,43,.28)";ctx.strokeStyle="rgba(232,112,63,.75)";ctx.lineWidth=2;ctx.beginPath();ctx.roundRect(0,-effect.width,effect.length,effect.width*2,effect.width);ctx.fill();ctx.stroke();for(let i=0;i<15;i++){const px=i/15*effect.length;ctx.fillStyle=i%2?"#efb56b":"#d75c43";ctx.beginPath();ctx.arc(px,Math.sin(i*2.4+game.elapsed*8)*effect.width*.45,2+(i%3),0,Math.PI*2);ctx.fill();}}
    else if(effect.type==="pepperSprayBurst"){ctx.globalAlpha=1-progress;ctx.rotate(effect.angle);ctx.strokeStyle="#ea815b";ctx.lineWidth=3;ctx.shadowColor="#f6ae77";ctx.shadowBlur=13;for(let i=0;i<9;i++){const yy=(i-4)*5;ctx.beginPath();ctx.moveTo(0,yy);ctx.lineTo(effect.radius*(.45+progress*.5),yy+Math.sin(i*2+game.elapsed*12)*8);ctx.stroke();}}
    else if(effect.type==="tsukiScratch"){ctx.globalAlpha=1-progress;ctx.rotate(effect.angle);ctx.strokeStyle="#e2d9ee";ctx.shadowColor="#c7aedf";ctx.shadowBlur=18;ctx.lineCap="round";for(let i=0;i<3;i++){ctx.lineWidth=4-i*.5;ctx.beginPath();ctx.moveTo(-effect.radius/2,-15+i*15);ctx.quadraticCurveTo(-effect.radius*.12,20+i*15,effect.radius/2,-18+i*15);ctx.stroke();}}
    else if(effect.type==="saltCrit"){ctx.globalAlpha=1-progress;ctx.strokeStyle="#fff0c2";ctx.shadowColor="#fff3c9";ctx.shadowBlur=18;ctx.lineWidth=3;for(let i=0;i<8;i++){const a=i*Math.PI/4,r=effect.radius*(.35+progress*.7);ctx.beginPath();ctx.moveTo(Math.cos(a)*r*.3,Math.sin(a)*r*.3);ctx.lineTo(Math.cos(a)*r,Math.sin(a)*r);ctx.stroke();}ctx.font="bold 13px system-ui";ctx.textAlign="center";ctx.fillStyle="#fff6d8";ctx.fillText("CRÍTICO!",0,-effect.radius*progress);}
    else if(effect.type==="dirtyFootTrail"){ctx.globalAlpha=.22+Math.min(1,effect.life/1.2)*.28;const mud=ctx.createRadialGradient(0,0,2,0,0,effect.radius);mud.addColorStop(0,"rgba(69,48,39,.78)");mud.addColorStop(.68,"rgba(91,66,48,.48)");mud.addColorStop(1,"rgba(91,66,48,0)");ctx.fillStyle=mud;ctx.beginPath();ctx.ellipse(0,0,effect.radius*1.3,effect.radius*.62,Math.sin(game.elapsed*2)*.12,0,Math.PI*2);ctx.fill();ctx.globalAlpha=.55;ctx.fillStyle="#4b362e";for(let i=0;i<3;i++){const a=i*2.1+game.elapsed*.12;ctx.beginPath();ctx.ellipse(Math.cos(a)*effect.radius*.42,Math.sin(a)*effect.radius*.24,4,7,a,0,Math.PI*2);ctx.fill();}}
    else if(effect.type==="wearableDinosaur"){
      const pulse=1+Math.sin((effect.phase||0)+game.elapsed*8)*.045;
      ctx.globalAlpha=.9-progress*.25;
      ctx.strokeStyle="#e2f2bb";ctx.lineWidth=6;ctx.shadowColor="#b9e18e";ctx.shadowBlur=24;
      ctx.beginPath();ctx.arc(0,0,effect.radius*(.48+progress*.52)*pulse,0,Math.PI*2);ctx.stroke();
      ctx.globalAlpha=.36*(1-progress*.35);ctx.fillStyle="#a8c982";
      ctx.beginPath();ctx.arc(0,0,effect.radius*.7,0,Math.PI*2);ctx.fill();
      ctx.save();ctx.translate(0,-12+Math.sin((effect.phase||0)+game.elapsed*10)*5);ctx.scale(1.35,1.35);
      ctx.lineJoin="round";ctx.lineCap="round";ctx.shadowColor="#8ebc76";ctx.shadowBlur=18;
      ctx.strokeStyle="#34563e";ctx.lineWidth=4;ctx.fillStyle="#78a95f";
      ctx.beginPath();ctx.moveTo(-17,5);ctx.quadraticCurveTo(-34,-4,-42,-17);ctx.lineTo(-28,-12);ctx.quadraticCurveTo(-18,-2,-10,-5);ctx.closePath();ctx.fill();ctx.stroke();
      ctx.beginPath();ctx.ellipse(-1,4,22,15,-.08,0,Math.PI*2);ctx.fill();ctx.stroke();
      ctx.beginPath();ctx.moveTo(5,-5);ctx.lineTo(11,-20);ctx.lineTo(26,-25);ctx.lineTo(35,-18);ctx.lineTo(31,-7);ctx.lineTo(19,-4);ctx.lineTo(14,1);ctx.closePath();ctx.fill();ctx.stroke();
      ctx.beginPath();ctx.moveTo(25,-23);ctx.lineTo(30,-34);ctx.lineTo(35,-24);ctx.lineTo(41,-32);ctx.lineTo(43,-19);ctx.closePath();ctx.fill();ctx.stroke();
      ctx.beginPath();ctx.moveTo(-9,13);ctx.lineTo(-12,25);ctx.lineTo(-5,25);ctx.lineTo(0,12);ctx.moveTo(9,13);ctx.lineTo(10,25);ctx.lineTo(18,25);ctx.lineTo(17,8);ctx.stroke();
      ctx.fillStyle="#fff0bd";ctx.fillRect(31,-20,5,5);ctx.fillStyle="#293c2d";ctx.fillRect(33,-19,2,3);
      ctx.strokeStyle="#f4e6bd";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(35,-10);ctx.lineTo(43,-9);ctx.stroke();
      ctx.strokeStyle="#416c49";ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(-7,-10);ctx.lineTo(-4,-18);ctx.lineTo(1,-10);ctx.lineTo(6,-19);ctx.lineTo(11,-10);ctx.stroke();
      ctx.restore();
      ctx.shadowBlur=0;ctx.globalAlpha=.95-progress*.2;ctx.textAlign="center";ctx.font="900 10px monospace";ctx.fillStyle="#f3f5d8";ctx.strokeStyle="#385b3f";ctx.lineWidth=3;ctx.strokeText("DINOSSAURO",0,-effect.radius*.83);ctx.fillText("DINOSSAURO",0,-effect.radius*.83);
    }
    else if(effect.type==="wearableAbsorb"){ctx.globalAlpha=1-progress;ctx.strokeStyle="#c9dcf7";ctx.shadowColor="#b7d5ff";ctx.shadowBlur=20;ctx.lineWidth=4;for(let i=0;i<3;i++){ctx.beginPath();ctx.arc(0,0,effect.radius*(.35+progress*.65),i*2.1+progress,i*2.1+progress+1.45);ctx.stroke();}}
    else if(effect.type==="perfumeTrail"){
      const fade=Math.min(1,effect.life/1.1),pulse=.92+Math.sin((effect.phase||0)*2)*.08,r=effect.radius*pulse;
      ctx.globalAlpha=.2+fade*.27;
      const mist=ctx.createRadialGradient(0,0,2,0,0,r*1.25);
      mist.addColorStop(0,"rgba(255,244,250,.8)");mist.addColorStop(.5,"rgba(231,174,218,.52)");mist.addColorStop(1,"rgba(231,174,218,0)");
      ctx.fillStyle=mist;ctx.beginPath();ctx.ellipse(0,0,r*1.3,r*.58,Math.sin(effect.phase||0)*.15,0,Math.PI*2);ctx.fill();
      ctx.globalAlpha=fade*.68;
      for(let i=0;i<4;i++){const a=i*Math.PI/2+(effect.phase||0)*.35,rr=r*(.34+.12*Math.sin((effect.phase||0)+i));ctx.fillStyle=i%2?"#f4c9e7":"#fff4df";ctx.beginPath();ctx.arc(Math.cos(a)*rr,Math.sin(a)*rr*.52,2.2+(i%2),0,Math.PI*2);ctx.fill();}
    }
    else if(effect.type==="rhinitisBurst"){
      ctx.globalAlpha=1-progress;ctx.rotate(effect.angle||0);ctx.lineCap="round";
      const reach=effect.radius*(.45+progress*.65);
      const mist=ctx.createRadialGradient(reach*.55,0,2,reach*.55,0,reach*.48);
      mist.addColorStop(0,"rgba(204,230,164,.42)");mist.addColorStop(1,"rgba(170,207,139,0)");
      ctx.fillStyle=mist;ctx.beginPath();ctx.moveTo(0,-12);ctx.quadraticCurveTo(reach*.55,-reach*.62,reach,0);ctx.quadraticCurveTo(reach*.55,reach*.62,0,12);ctx.closePath();ctx.fill();
      ctx.strokeStyle="rgba(195,224,158,.78)";ctx.lineWidth=3;
      for(let i=0;i<5;i++){const yy=(i-2)*7;ctx.beginPath();ctx.moveTo(8,yy);ctx.quadraticCurveTo(reach*.38,yy-12,reach*.72,yy+Math.sin(game.elapsed*15+i)*12);ctx.stroke();}
      for(let i=0;i<11;i++){const a=(i/11-.5)*1.25,dist=reach*(.35+.6*progress);ctx.fillStyle=i%2?"#c2dc9e":"#fff7dc";ctx.beginPath();ctx.arc(Math.cos(a)*dist,Math.sin(a)*dist,2.3+(i%3),0,Math.PI*2);ctx.fill();}
    }
    else if(effect.type==="rhinitisPop"){
      ctx.globalAlpha=1-progress;ctx.strokeStyle="#9bc47d";ctx.lineWidth=2.5;ctx.shadowColor="#c7e5a7";ctx.shadowBlur=12;
      ctx.beginPath();ctx.arc(0,0,effect.radius*(.5+progress*.55),0,Math.PI*2);ctx.stroke();
      for(let i=0;i<6;i++){const a=i*Math.PI/3+progress*.8,rr=effect.radius*(.65+progress*.28);ctx.fillStyle=i%2?"#c7dfa5":"#f5f5cf";ctx.beginPath();ctx.arc(Math.cos(a)*rr,Math.sin(a)*rr,2.5,0,Math.PI*2);ctx.fill();}
    }
    else if(effect.type==="dryerWind"){
      ctx.globalAlpha=1-progress;ctx.rotate(effect.angle||0);ctx.lineCap="round";
      for(let i=0;i<5;i++){const yy=(i-2)*15,reach=effect.radius*(.68+.12*Math.sin(game.elapsed*12+i));ctx.strokeStyle=i%2?"rgba(202,244,245,.46)":"rgba(255,255,255,.72)";ctx.lineWidth=3+(i%2)*2;ctx.beginPath();ctx.moveTo(8,yy);ctx.bezierCurveTo(reach*.28,yy-18,reach*.62,yy+18,reach,yy+Math.sin(game.elapsed*8+i)*12);ctx.stroke();}
      ctx.strokeStyle="rgba(153,208,219,.55)";ctx.lineWidth=2;for(let i=0;i<3;i++){const xx=effect.radius*(.35+i*.18);ctx.beginPath();ctx.arc(xx,Math.sin(game.elapsed*9+i)*17,13+i*4,-.8,.8);ctx.stroke();}
    }
    else if(effect.type==="skateBurst"){
      ctx.globalAlpha=1-progress;ctx.strokeStyle="#e8c27c";ctx.shadowColor="#fff0c8";ctx.shadowBlur=15;ctx.lineWidth=3;
      for(let i=0;i<7;i++){const a=i*Math.PI*2/7+game.elapsed*2,r=effect.radius*(.35+progress*.65);ctx.beginPath();ctx.moveTo(Math.cos(a)*r*.4,Math.sin(a)*r*.4);ctx.lineTo(Math.cos(a)*r,Math.sin(a)*r);ctx.stroke();}
      ctx.fillStyle="#fff2c6";ctx.font="bold 18px Georgia,serif";ctx.textAlign="center";ctx.fillText("✦",0,-effect.radius*.45);
    }
    else if(effect.type==="tennisSplash"){
      ctx.globalAlpha=1-progress;ctx.strokeStyle="#c9dc55";ctx.lineWidth=3;ctx.shadowColor="#e7f69a";ctx.shadowBlur=13;
      ctx.beginPath();ctx.arc(0,0,effect.radius*(.25+progress*.85),0,Math.PI*2);ctx.stroke();
      for(let i=0;i<12;i++){const a=i*Math.PI/6+progress*.4,dist=effect.radius*(.3+progress*.7),sx=Math.cos(a)*dist,sy=Math.sin(a)*dist;ctx.fillStyle=i%2?"#dce978":"#fff0b0";ctx.beginPath();ctx.arc(sx,sy,2.2+(i%3),0,Math.PI*2);ctx.fill();}
      ctx.fillStyle="#d8e86e";ctx.beginPath();ctx.arc(0,0,7*(1-progress*.55),0,Math.PI*2);ctx.fill();
    }
    else if(effect.type==="espressoBurst"){ctx.globalAlpha=1-progress;ctx.strokeStyle="#c89d75";ctx.lineWidth=2.2;ctx.lineCap="round";for(let i=0;i<3;i++){const xx=(i-1)*13;ctx.beginPath();ctx.moveTo(xx,8);ctx.bezierCurveTo(xx-8,-3-progress*10,xx+8,-8-progress*15,xx,-20-progress*22);ctx.stroke();}ctx.beginPath();ctx.arc(0,8,effect.radius*progress,Math.PI,Math.PI*2);ctx.stroke();}
    else if(effect.type==="fairyBeam"){
      const tx=effect.targetX-effect.x,ty=effect.targetY-effect.y,mx=tx*.5+Math.sin(progress*8)*5,my=ty*.5+Math.cos(progress*7)*5;
      ctx.globalAlpha=.48*(1-progress*.5);ctx.lineCap="round";ctx.strokeStyle="#bdd9a5";ctx.shadowColor="#d9eac7";ctx.shadowBlur=7;ctx.lineWidth=4.2;
      ctx.beginPath();ctx.moveTo(0,0);ctx.quadraticCurveTo(mx,my,tx,ty);ctx.stroke();
      ctx.strokeStyle="rgba(246,250,224,.55)";ctx.shadowBlur=3;ctx.lineWidth=1.3;ctx.stroke();
      for(let i=0;i<5;i++){const t=(i/5+progress*.35)%1,u=1-t,sx=2*u*t*mx+t*t*tx,sy=2*u*t*my+t*t*ty;ctx.fillStyle=i%2?"#e7f0ca":"#d2e5b8";ctx.shadowColor=ctx.fillStyle;ctx.shadowBlur=5;ctx.beginPath();ctx.arc(sx,sy,1.5+(i%2)*.5,0,Math.PI*2);ctx.fill();}
    }
    else if(effect.type==="fairySpark"){
      ctx.globalAlpha=.42*(1-progress);const halo=ctx.createRadialGradient(0,0,2,0,0,effect.radius);
      halo.addColorStop(0,"rgba(225,241,202,.30)");halo.addColorStop(.55,"rgba(181,214,157,.13)");halo.addColorStop(1,"rgba(181,214,157,0)");
      ctx.fillStyle=halo;ctx.beginPath();ctx.arc(0,0,effect.radius,0,Math.PI*2);ctx.fill();
      ctx.strokeStyle="rgba(203,224,174,.52)";ctx.shadowColor="#d8e8c2";ctx.shadowBlur=6;ctx.lineWidth=1.5;
      ctx.beginPath();ctx.arc(0,0,effect.radius*(.3+progress*.55),0,Math.PI*2);ctx.stroke();
      for(let i=0;i<5;i++){const a=i*Math.PI*2/5+progress*.6,r=effect.radius*(.35+.45*Math.sin(progress*Math.PI)),sx=Math.cos(a)*r,sy=Math.sin(a)*r;ctx.beginPath();ctx.arc(sx,sy,1.4,0,Math.PI*2);ctx.fillStyle="#e8f0d6";ctx.fill();}
    }
    else if(effect.type.indexOf("special_")===0){drawSpecialEffect(ctx,effect.type.slice(8),effect,progress);}
    ctx.restore();
  }

  function drawSkills(ctx,x,y){const peony=game.skills.peony||0;if(peony){const count=5+peony*2;for(let i=0;i<count;i++){const a=game.peonyAngle+i*Math.PI*2/count,r=(68+peony*8)*1.2+Math.sin(game.elapsed*3.1+i)*6;ctx.save();ctx.translate(x+Math.cos(a)*r,y+Math.sin(a)*r);ctx.rotate(a+Math.PI/2);ctx.scale(1+peony*.025,1+peony*.025);const g=ctx.createLinearGradient(-7,-14,7,13);g.addColorStop(0,"#fff4ec");g.addColorStop(.42,"#eda1c0");g.addColorStop(1,"#ad527b");ctx.shadowColor="#f0b4d0";ctx.shadowBlur=10;ctx.fillStyle=g;ctx.strokeStyle="#a85a7d";ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(0,14);ctx.bezierCurveTo(-12,7,-10,-8,0,-15);ctx.bezierCurveTo(10,-8,12,7,0,14);ctx.fill();ctx.stroke();ctx.strokeStyle="rgba(255,245,234,.78)";ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(0,10);ctx.quadraticCurveTo(-1,-2,0,-11);ctx.stroke();ctx.restore();}ctx.save();ctx.globalAlpha=.3;ctx.strokeStyle="#f7c5d9";ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(x,y,(59+peony*12)*1.2+Math.sin(game.elapsed*2)*4,0,Math.PI*2);ctx.stroke();ctx.restore();}if((game.skills.sunflower||0)>0){const rays=8+(game.skills.sunflower||0)*2;for(let i=0;i<rays;i++){const a=game.elapsed*.7+i*Math.PI*2/rays,r=67+Math.sin(game.elapsed*2+i)*4;ctx.save();ctx.translate(x+Math.cos(a)*r,y+Math.sin(a)*r);ctx.rotate(a);ctx.fillStyle="rgba(255,223,140,.9)";ctx.shadowColor="#fff0b2";ctx.shadowBlur=8;ctx.beginPath();ctx.ellipse(0,0,3,7,0,0,Math.PI*2);ctx.fill();ctx.restore();}}if((game.skills.lily||0)>0){ctx.save();ctx.globalAlpha=.24;ctx.strokeStyle="#e6fff4";ctx.lineWidth=2;ctx.shadowColor="#c6fff0";ctx.shadowBlur=13;ctx.beginPath();ctx.arc(x,y,38*(1+Math.sin(game.elapsed*2.4)*.04),0,Math.PI*2);ctx.stroke();ctx.restore();}if((game.skills.igual||0)&&game.disguise){ctx.strokeStyle="#bf9ae4";ctx.lineWidth=2;ctx.setLineDash([5,5]);ctx.beginPath();ctx.arc(x,y,31,0,Math.PI*2);ctx.stroke();ctx.setLineDash([]);}}

    // Interação com as telas do jogo e da loja.

  const oldFireProjectile=fireProjectile,oldDamageEnemy=damageEnemy,oldUpdateBasicAttack=updateBasicAttack,oldUpdateSkills=updateSkills;
  const oldUpdateSpecial=updateSpecial,oldUseSpecial=useSpecial,oldSpawnEnemy=spawnEnemy,oldUpdateEnemies=updateEnemies;
  const oldUpdateProjectiles=updateProjectiles,oldShowNextChoice=showNextChoice,oldDrawEnemy=drawEnemy;
  const oldDrawProjectile=drawProjectile,oldDrawEffect=drawEffect,oldDrawSkills=drawSkills,oldDrawPlayer=drawPlayer;
  let clockRerollUsedForPrompt=false;
  let clockRerollReplacementPrompt=false;
  function stillWaterDamageMultiplier(){const level=game&&game.skills?game.skills.stillWater||0:0;return level&&game.player&&!game.player.walking?(2+(level-1)*.5)*skillDamageScale("stillWater",level):1;}
  function extAngleDelta(a,b){return Math.atan2(Math.sin(a-b),Math.cos(a-b));}
  function extNearest(x,y){let t=null,best=Infinity;game.enemies.forEach(e=>{if(e.dead||e.type==="fart"||e.type==="uber")return;const d=Math.hypot(e.x-x,e.y-y);if(d<best){best=d;t=e;}});return t;}
  function extEffect(type,x,y,radius,life,extra){game.effects.push(Object.assign({type,x,y,radius,life,max:life},extra||{}));}
  function extDamageArc(angle,range,halfAngle,damage,knockback,sourceId){const p=game.player,bonus=(save.selectedAttack==="water"||(game.skills.cuteGaze||0)>0)?stillWaterDamageMultiplier():1;game.enemies.forEach(e=>{if(e.dead||e.type==="fart"||e.type==="uber")return;const dx=e.x-p.x,dy=e.y-p.y,d=Math.hypot(dx,dy),a=Math.atan2(dy,dx);if(d<range+e.r&&Math.abs(extAngleDelta(a,angle))<=halfAngle){const hitDamage=damage*game.stats.damage*bonus;damageEnemy(e,hitDamage,knockback,false,sourceId||"attack");applyImpactWave(e,{vx:Math.cos(angle),vy:Math.sin(angle),damage:hitDamage});}});}
  function extDamageSweptArc(fromAngle,toAngle,range,halfAngle,damage,knockback,sourceId){
    const p=game.player,origin=getPlayerVisualPoint(0,0,PLAYER_EYE_ORIGIN_OFFSET_Y);
    const bonus=(save.selectedAttack==="water"||(game.skills.cuteGaze||0)>0)?stillWaterDamageMultiplier():1;
    const sweep=extAngleDelta(toAngle,fromAngle);
    const lower=Math.min(0,sweep)-halfAngle,upper=Math.max(0,sweep)+halfAngle;
    game.enemies.forEach(function(e){
      if(e.dead||e.type==="fart"||e.type==="uber")return;
      const dx=e.x-origin.x,dy=e.y-origin.y,d=Math.hypot(dx,dy);
      if(d>=range+e.r)return;
      const bearing=Math.atan2(dy,dx);
      const offset=extAngleDelta(bearing,fromAngle);
      const enemyAngularRadius=d>e.r?Math.asin(Math.min(1,e.r/d)):Math.PI;
      if(offset<lower-enemyAngularRadius||offset>upper+enemyAngularRadius)return;
      const hitDamage=damage*game.stats.damage*bonus;
      damageEnemy(e,hitDamage,knockback,false,sourceId||"cuteGaze");
      applyImpactWave(e,{vx:Math.cos(toAngle),vy:Math.sin(toAngle),damage:hitDamage});
    });
  }

  fireProjectile=function(type,speed,damage,radius,color,pierce,splash,forcedAngle,originPoint){
    const attackId=save.selectedAttack||"taylor";
    const isBasicAttackProjectile=(type==="note"&&attackId==="taylor")||(type==="zoltraak"&&attackId==="zoltraak")||(type==="kunai"&&attackId==="clones")||(type==="hairPellet"&&attackId==="hairShotgun");
    const basicAreaScale=isBasicAttackProjectile?(game.stats.basicAttackArea||1):1;
    const before=game?game.projectiles.length:0;
    oldFireProjectile(type,speed,damage,radius,color,pierce,splash,forcedAngle,originPoint);
    if(!game||game.projectiles.length<=before)return;
    const shot=game.projectiles[game.projectiles.length-1];
    if(isBasicAttackProjectile){shot.radius*=basicAreaScale;shot.splash=(shot.splash||0)*basicAreaScale;shot.areaScale=(shot.areaScale||1)*basicAreaScale;}
     const piercingLevel=game.skills.piercing||0;if(piercingLevel)shot.damage*=1+piercingLevel*.05*skillDamageScale("piercing",piercingLevel);
    if(type==="note"&&attackId==="taylor"){
      shot.basicAttack=true;shot.damage*=stillWaterDamageMultiplier();
      shot.pierce=(game.skills.piercing||0)>0?game.skills.piercing:-1;
    }
    if(type==="zoltraak"&&attackId==="zoltraak"){
      shot.basicAttack=true;shot.damage*=stillWaterDamageMultiplier();
    }
    if(type==="kunai"&&attackId==="clones"){
      shot.basicAttack=true;shot.damage*=stillWaterDamageMultiplier();
    }
    if(type==="hairPellet"&&attackId==="hairShotgun"){
      shot.basicAttack=true;shot.damage*=stillWaterDamageMultiplier();
      if(game.skills.piercing)shot.pierce=Math.max(shot.pierce,game.skills.piercing);
    }
    if(type==="hairPellet"){
      shot.maxRange=(shot.maxRange||300)*(game.stats.range||1)*(attackId==="hairShotgun"?(game.stats.basicAttackArea||1):1);shot.distanceTravelled=0;shot.initialDamage=shot.damage;
    }
    const eligible=(type==="note"&&attackId==="taylor")||
      (type==="zoltraak"&&attackId==="zoltraak")||
      (type==="kunai"&&attackId==="clones")||
      (type==="hairPellet"&&attackId==="hairShotgun");
    const mirrorLevel=game.skills.mirrorMakeup||0;
    const chance=Math.min(.80,.25+(mirrorLevel-1)*.1375);
    if(eligible&&!shot.mirrorEcho&&mirrorLevel>0&&Math.random()<chance){
      const duplicate=Object.assign({},shot,{
        x:shot.x,y:shot.y,vx:-shot.vx,vy:-shot.vy,
        damage:shot.damage,hitEnemies:[],dead:false,mirrorEcho:true
      });
      if(type==="hairPellet"){duplicate.distanceTravelled=0;duplicate.initialDamage=shot.damage;}
      game.projectiles.push(duplicate);
    }
  };
  damageEnemy=function(enemy,amount,knockback){if(game&&game.boss&&!game.boss.dead&&game.boss.type==="ignoradorBoss"&&enemy!==game.boss&&!enemy.boss)return;oldDamageEnemy(enemy,amount,knockback);};

  updateBasicAttack=function(dt){
    if(!game)return;const id=save.selectedAttack||"taylor",p=game.player;
    if(id==="water"){
      if(game.autoTimer<=0){
        const angle=Math.atan2(game.aim.y,game.aim.x);
        const range=215*game.stats.area*(game.stats.basicAttackArea||1)*(game.stats.range||1);
        const slashOrigin=getPlayerVisualPoint(0,0,PLAYER_BODY_CENTER_OFFSET_Y);
        extEffect("waterSlash",slashOrigin.x,slashOrigin.y,range,.48,{angle:angle});
        extDamageArc(angle,range,Math.PI/3,31,95);
        if(game.skills.pepper){const pepperOrigin=getPlayerVisualPoint(angle,0,PLAYER_HAND_ORIGIN_OFFSET_Y);createPepperArc(pepperOrigin.x,pepperOrigin.y,range,angle,Math.PI*2/3);}
        const mirrorLevel=game.skills.mirrorMakeup||0;
        const mirrorChance=Math.min(.80,.25+(mirrorLevel-1)*.1375)*skillDamageScale("mirrorMakeup",mirrorLevel);
        if(mirrorLevel>0&&Math.random()<mirrorChance){
          const reverse=angle+Math.PI;
          extEffect("waterSlash",slashOrigin.x,slashOrigin.y,range,.48,{angle:reverse,mirrorEcho:true});
          extDamageArc(reverse,range,Math.PI/3,31,95);
          if(game.skills.pepper){const pepperOrigin=getPlayerVisualPoint(reverse,0,PLAYER_HAND_ORIGIN_OFFSET_Y);createPepperArc(pepperOrigin.x,pepperOrigin.y,range,reverse,Math.PI*2/3);}
        }
        triggerPlayerAction("waterSlashSwing",.48,angle);
        game.autoTimer=1.35/game.stats.attackSpeed;
        playWaterSlashSound();
      }
      return;
    }
    if(id==="hairShotgun"){
      const manual=game.mouseDown||game.keyboardFire||game.touchFire;
      if(manual&&game.shotTimer<=0){const a=Math.atan2(game.aim.y,game.aim.x),pellets=11,spread=.58;playHairShotSound();for(let i=0;i<pellets;i++){const angle=a-spread/2+spread*i/(pellets-1);fireProjectile("hairPellet",340,31,5,"#d9b7a5",0,0,angle);}if(game.skills.pepper)createPepperTrail(a);game.shotTimer=.86/game.stats.attackSpeed;triggerPlayerAction("singShot",.22,a);}return;
    }
    if(id==="paintOrbit"){
      const level=game.skills.paintOrbit||0;game.paintHitTimers=game.paintHitTimers||new WeakMap();
      const paintAreaScale=(game.stats.area||1)*(game.stats.basicAttackArea||1),radius=124*paintAreaScale,orbitSpeed=1.9*game.stats.attackSpeed;
      game.paintPepperNext=game.paintPepperNext||[0,0];
      for(let i=0;i<2;i++){
        const a=game.elapsed*orbitSpeed+i*Math.PI,bx=p.x+Math.cos(a)*radius,by=p.y+Math.sin(a)*radius;
        extEffect("paintTrail",bx,by,12*paintAreaScale,.16,{hue:i});
        if(game.skills.pepper&&game.elapsed>=(game.paintPepperNext[i]||0)){
          createPepperTrail(a+Math.PI/2,{x:bx,y:by},{length:86,width:20+(game.skills.pepper||0)*3,life:1.1,style:"paintOrbit"});
          game.paintPepperNext[i]=game.elapsed+.13;
        }
        game.enemies.forEach(e=>{
          if(e.dead||Math.hypot(e.x-bx,e.y-by)>e.r+17*paintAreaScale)return;
          const last=game.paintHitTimers.get(e)||0;
          if(game.elapsed-last>.34/game.stats.attackSpeed){
            game.paintHitTimers.set(e,game.elapsed);
            if(game.elapsed>=(game.paintSoundNextAt||0)){playPaintBrushSound();game.paintSoundNextAt=game.elapsed+.22;}
            const hitDamage=(40+level*5)*game.stats.damage*stillWaterDamageMultiplier();
            damageEnemy(e,hitDamage,24,true);
            applyImpactWave(e,{vx:-Math.sin(a),vy:Math.cos(a),damage:hitDamage});
            burst(e.x,e.y,i?"#ed80aa":"#66b8cf",3);
          }
        });
      }
      return;
    }
    oldUpdateBasicAttack(dt);
  };

  updateSkills=function(dt){
    oldUpdateSkills(dt);if(!game)return;const p=game.player,skills=game.skills,bite=skills.bite||0;
    const cuteGaze=skills.cuteGaze||0;
    if(cuteGaze){
      const gazeX=p.walking?p.facingX:game.aim.x;
      const gazeY=p.walking?p.facingY:game.aim.y;
      const targetAngle=Math.atan2(gazeY,gazeX);
      if(!Number.isFinite(p.cuteGazeAngle))p.cuteGazeAngle=targetAngle;
      const angleDelta=Math.atan2(
        Math.sin(targetAngle-p.cuteGazeAngle),
        Math.cos(targetAngle-p.cuteGazeAngle)
      );
      // Rotação angular amortecida: acompanha a direção sem saltos bruscos.
      p.cuteGazeAngle+=angleDelta*(1-Math.exp(-dt*8));
      const angle=p.cuteGazeAngle;
      const range=430*.85*.90*game.stats.area*(game.stats.basicAttackArea||1)*(game.stats.range||1);
      const eyeOrigin=getPlayerVisualPoint(angle,6,PLAYER_EYE_ORIGIN_OFFSET_Y);
      const eyeX=eyeOrigin.x,eyeY=eyeOrigin.y;
      let beam=game.effects.find(function(effect){return effect.type==="cuteGaze"&&effect.playerBeam;});
      if(!beam){
        beam={type:"cuteGaze",x:eyeX,y:eyeY,radius:range,life:.12,max:.12,angle:angle,length:range,attackAreaScale:game.stats.basicAttackArea||1,playerBeam:true};
        game.effects.push(beam);
      }
      Object.assign(beam,{x:eyeX,y:eyeY,radius:range,life:.12,max:.12,angle:angle,length:range,attackAreaScale:game.stats.basicAttackArea||1});
      if(game.elapsed>=(game.cuteGazeDamageNextAt||0)){
        const damage=(5.7+(cuteGaze-1)*1.2)*skillDamageScale("cuteGaze",cuteGaze)*(1.5+(cuteGaze-1)*.25)*.70;
        const previousDamageAngle=Number.isFinite(game.cuteGazeDamageAngle)?game.cuteGazeDamageAngle:angle;
        // Considera toda a faixa percorrida pelo feixe desde a última verificação.
        // Isso evita perder monstros quando o jogador varre a mira rapidamente.
        extDamageSweptArc(previousDamageAngle,angle,range,.12,damage,0,"cuteGaze");
        game.cuteGazeDamageAngle=angle;
        game.cuteGazeDamageNextAt=game.elapsed+.18;
      }
    }
    if(bite){if(!game.nextBite)game.nextBite=game.elapsed+.4;if(game.elapsed>=game.nextBite){const visible=game.enemies.filter(e=>!e.dead&&e.type!=="fart"&&e.type!=="uber"&&Math.abs(e.x-p.x)<=game.width*.5+e.r&&Math.abs(e.y-p.y)<=game.height*.5+e.r);const target=visible.length?visible[Math.floor(Math.random()*visible.length)]:null;const a=target?Math.atan2(target.y-p.y,target.x-p.x):Math.atan2(p.facingY,p.facingX);const bx=target?target.x:p.x+Math.cos(a)*Math.min(game.width,game.height)*.25,by=target?target.y:p.y+Math.sin(a)*Math.min(game.width,game.height)*.25;if(target)damageEnemy(target,(28+bite*13)*game.stats.damage*skillDamageScale("bite",bite),80,false,"bite");extEffect("biteMouth",bx,by,52,.42,{angle:a});triggerPlayerAction("bite",.32,a);game.nextBite=game.elapsed+Math.max(1.8,3.925-bite*.425);}}
    const pequi=skills.pequi||0;game.pequiShots=game.pequiShots||[];
    if(pequi){
      if(!game.nextPequi)game.nextPequi=game.elapsed+1.4;
      if(game.elapsed>=game.nextPequi){const t=extNearest(p.x,p.y);if(t){const flight=.48,pequiAngle=Math.atan2(t.y-p.y,t.x-p.x),pequiOrigin=getPlayerVisualPoint(pequiAngle,8,PLAYER_HAND_ORIGIN_OFFSET_Y);game.pequiShots.push({x:pequiOrigin.x,y:pequiOrigin.y,startX:pequiOrigin.x,startY:pequiOrigin.y,targetX:t.x,targetY:t.y,life:flight,max:flight,radius:30+pequi*8});triggerPlayerAction("pequiToss",.36,pequiAngle);game.nextPequi=game.elapsed+Math.max(2,4.5-pequi*.5);playSkillCue("pequi");}}
      game.pequiShots.forEach(j=>{j.life-=dt;const pr=1-j.life/j.max;j.x=j.startX+(j.targetX-j.startX)*pr;j.y=j.startY+(j.targetY-j.startY)*pr;if(j.life<=0&&!j.broken){j.broken=true;const life=4.2+pequi*.55,radius=(80+pequi*14)*game.stats.area;game.effects.push({type:"pequiPuddle",x:j.targetX,y:j.targetY,radius,life,max:life,nextTick:game.elapsed});burst(j.targetX,j.targetY,"#b7bd55",15);}});
      game.pequiShots=game.pequiShots.filter(j=>!j.broken);
      game.effects.forEach(pool=>{if(pool.type!=="pequiPuddle"||game.elapsed<(pool.nextTick||0))return;game.enemies.forEach(e=>{if(!e.dead&&Math.hypot(e.x-pool.x,e.y-pool.y)<pool.radius+e.r){damageEnemy(e,(7+pequi*3.4)*game.stats.damage*skillDamageScale("pequi",pequi),4,false,"pequi");e.pequiUntil=game.elapsed+1.2;}});pool.nextTick=game.elapsed+.48;});
    }
    const dip=skills.dipirona||0;if(dip){if(!game.nextDipirona)game.nextDipirona=game.elapsed+1;if(game.elapsed>=game.nextDipirona){p.dipironaUntil=game.elapsed+(.72+dip*.1);game.nextDipirona=game.elapsed+Math.max(3.4,7.8-dip*.7);extEffect("dipironaShield",getPlayerVisualPoint(0,0,PLAYER_BODY_CENTER_OFFSET_Y).x,getPlayerVisualPoint(0,0,PLAYER_BODY_CENTER_OFFSET_Y).y,45,.8,{});}}
    const fofoca=skills.fofoca||0;
    if(fofoca&&game.elapsed>=(game.nextFofoca||1.2)){
      const target=randomEnemy();
      if(target){
        const radius=(88+fofoca*9)*game.stats.area;
        target.markedUntil=game.elapsed+2.6+fofoca*.25;
        damageEnemy(target,(12+fofoca*4)*game.stats.damage*skillDamageScale("fofoca",fofoca),8,false,"fofoca");
        game.enemies.forEach(function(other){
          if(!other.dead&&other!==target&&Math.hypot(other.x-target.x,other.y-target.y)<radius+other.r)damageEnemy(other,(5+fofoca*2)*game.stats.damage*skillDamageScale("fofoca",fofoca),4,false,"fofoca");
        });
        extEffect("special_xoxo",target.x,target.y,radius,.55,{});
        triggerPlayerAction("special_xoxo",.35,Math.atan2(target.y-p.y,target.x-p.x));
        playSpecialCue("xoxo");
      }
      game.nextFofoca=game.elapsed+Math.max(3.8,8.4-fofoca*.82);
    }
  };

  updateSpecial=function(dt){
    oldUpdateSpecial(dt);if(!game||!game.specialActive||game.specialActive.id!=="ciciSkates")return;const active=game.specialActive,p=game.player;if(game.elapsed<active.nextPulse)return;const radius=112*game.stats.area;
    for(let i=0;i<2;i++){const a=game.elapsed*3.3+i*Math.PI,x=p.x+Math.cos(a)*radius,y=p.y+Math.sin(a)*radius;game.enemies.forEach(e=>{if(!e.dead&&e.type!=="fart"&&e.type!=="uber"&&Math.hypot(e.x-x,e.y-y)<e.r+20){const key=i?"ciciYoyoB":"ciciYoyoA";if(e[key]!==undefined&&game.elapsed-e[key]<.36)return;e[key]=game.elapsed;damageEnemy(e,60*game.stats.damage,44);}});}active.nextPulse=game.elapsed+.11;
  };
  useSpecial=function(){if(!game||game.paused||!game.running||game.elapsed<game.specialReadyAt)return;const id=save.selectedSpecial||"bench";if(id!=="ciciSkates"){oldUseSpecial();return;}const duration=8.2;game.specialReadyAt=game.elapsed+48;game.specialActive={id:"ciciSkates",started:game.elapsed,duration,until:game.elapsed+duration,nextPulse:game.elapsed};triggerPlayerAction("special_ciciSkates",.72);extEffect("special_ciciSkates",game.player.x,game.player.y,120,duration,{});toast("Patins da Cici ativados: velocidade e ioiôs orbitais!");updateGameHud();};

  spawnEnemy=function(typeOverride){
    const before=game?game.enemies.length:0;oldSpawnEnemy(typeOverride);if(!game||game.enemies.length<=before)return;
    game.enemies.slice(before).forEach(e=>{
      if(e.type==="uber"){const a=Math.random()*Math.PI*2,dx=Math.cos(a),dy=Math.sin(a),span=Math.max(game.width,game.height)*1.25;e.x=game.player.x-dx*span;e.y=game.player.y-dy*span;e.uberVx=dx*920;e.uberVy=dy*920;e.uberWarnUntil=game.elapsed+1.08;e.uberHit=false;e.uberAngle=a;extEffect("uberWarning",game.player.x,game.player.y,0,1.08,{angle:a,length:span*2.2});}
      if(e.type==="professor"){e.speed=26;e.attackTimer=1.5+Math.random()*.625;}
      if(e.type==="astigmatismo")e.distortionPhase=Math.random()*6.28;
    });
  };
  const CLAUSTRO_WALL_INTERVAL=20;
  function addClaustrophobiaWall(){
    if(!game||!game.claustroBounds||!game.boss||game.boss.dead)return false;
    const p=game.player,b=game.claustroBounds,count=game.claustroWallCount||0,stage=Math.floor(count/6);
    const gapX=Math.max(150,380-stage*45),gapY=Math.max(115,230-stage*28),minOpposite=80;
    const candidates=[
      {side:"left",orientation:"vertical",distance:p.x-b.left,opposite:b.right-p.x,gap:gapX},
      {side:"right",orientation:"vertical",distance:b.right-p.x,opposite:p.x-b.left,gap:gapX},
      {side:"top",orientation:"horizontal",distance:p.y-b.top,opposite:b.bottom-p.y,gap:gapY},
      {side:"bottom",orientation:"horizontal",distance:b.bottom-p.y,opposite:p.y-b.top,gap:gapY}
    ].filter(function(item){return item.distance>item.gap+24&&item.opposite>minOpposite;});
    if(!candidates.length)return false;
    candidates.sort(function(a,b){return b.distance-a.distance;});
    const chosen=candidates[0];
    if(chosen.side==="left"){
      const x=p.x-gapX;b.left=x;
      game.claustroWalls.push({orientation:"vertical",x:x,y1:-BEACH.ry*1.35,y2:BEACH.ry*1.35,width:58,bossId:game.boss});
    }else if(chosen.side==="right"){
      const x=p.x+gapX;b.right=x;
      game.claustroWalls.push({orientation:"vertical",x:x,y1:-BEACH.ry*1.35,y2:BEACH.ry*1.35,width:58,bossId:game.boss});
    }else if(chosen.side==="top"){
      const y=p.y-gapY;b.top=y;
      game.claustroWalls.push({orientation:"horizontal",y:y,x1:-BEACH.rx*1.35,x2:BEACH.rx*1.35,width:58,bossId:game.boss});
    }else{
      const y=p.y+gapY;b.bottom=y;
      game.claustroWalls.push({orientation:"horizontal",y:y,x1:-BEACH.rx*1.35,x2:BEACH.rx*1.35,width:58,bossId:game.boss});
    }
    game.claustroWallCount=count+1;
    const wall=game.claustroWalls[game.claustroWalls.length-1];
    const fx=wall.orientation==="vertical"?wall.x:p.x,fy=wall.orientation==="horizontal"?wall.y:p.y;
    burst(fx,fy,"#d6c2ed",28);
    toast("A Claustrofobia fechou a arena por "+(chosen.side==="left"?"esquerda":chosen.side==="right"?"direita":chosen.side==="top"?"cima":"baixo")+"! O espaço seguro diminuiu.");
    return true;
  }

  spawnBoss=function(){
    if(!game||game.boss&&!game.boss.dead)return;
    const bosses=["handBoss","tsukiBoss","snakeQueenBoss","bananinhaBoss","claustrophobiaBoss","ignoradorBoss"];if(!Array.isArray(game.bossQueue)||!game.bossQueue.length){game.bossQueue=bosses.slice();for(let i=game.bossQueue.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[game.bossQueue[i],game.bossQueue[j]]=[game.bossQueue[j],game.bossQueue[i]];}if(game.bossQueue.length>1&&game.bossQueue[0]===game.lastBossType)[game.bossQueue[0],game.bossQueue[1]]=[game.bossQueue[1],game.bossQueue[0]];}const selected=game.bossQueue.shift()||bosses[0];
    oldSpawnEnemy(selected);game.boss=game.enemies[game.enemies.length-1];const def=enemyDefs[selected],scale=1+Math.floor((game.bossCount||0)/3)*.28;
    game.boss.hp=def.hp*(1+game.elapsed/2000)*scale*(game.mapEnemyHp||1);game.boss.maxHp=game.boss.hp;game.bossCount=(game.bossCount||0)+1;game.lastBossType=selected;if(selected==="claustrophobiaBoss"){
      game.boss.claustroStart=game.elapsed;game.claustroWalls=[];game.claustroWallCount=0;
      game.claustroBounds={left:-BEACH.rx*.9,right:BEACH.rx*.9,top:-BEACH.ry*.9,bottom:BEACH.ry*.9};game.claustroNextWallAt=game.elapsed+CLAUSTRO_WALL_INTERVAL;
    }else{game.claustroWalls=[];game.claustroBounds=null;game.claustroNextWallAt=0;}
    toast("CHEFE: "+def.name.toUpperCase()+"!");updateGameHud();
  };

  updateEnemies=function(dt){
    if(!game)return;const p=game.player,hpBefore=p.hp,baduFactor=game.elapsed<(game.baduSlowUntil||0)?0.65:1,calmLevel=game.skills.calmPatience||0,calmRadius=(150+calmLevel*18)*1.25*game.stats.area,calmSlowFactor=function(e){return calmLevel&&Math.hypot(e.x-p.x,e.y-p.y)<=calmRadius+e.r?Math.max(.4,1-(.30+(calmLevel-1)*.075)):1;},controlled=game.enemies.filter(e=>e.type==="uber"||e.type==="professor"),prev=controlled.map(e=>{const v=e.speed;e.speed=0;return v;});
    oldUpdateEnemies(dt);controlled.forEach((e,i)=>{e.speed=prev[i];});
    controlled.forEach(e=>{
      if(e.dead)return;
      if(e.type==="uber"){
        if(game.elapsed<e.uberWarnUntil)return;const auraFactor=calmSlowFactor(e);e.x+=e.uberVx*dt*baduFactor*auraFactor;e.y+=e.uberVy*dt*baduFactor*auraFactor;
        if(!e.uberHit&&Math.hypot(e.x-p.x,e.y-p.y)<p.r+e.r+30){
          e.uberHit=true;
          const shielded=game.elapsed<(p.dipironaUntil||0);
          const alreadyDamagedByBaseContact=e.lastContactDamageAt===game.elapsed;
          if(!shielded&&!alreadyDamagedByBaseContact){
            const incoming=e.damage*game.stats.resistance;
            recordIncomingDamage("uber",incoming);
            p.hp-=incoming;
            p.hurtUntil=Math.max(p.hurtUntil||0,game.elapsed+.9);
            p.invulnerable=true;
            triggerPlayerAction("hurt",.36,e.uberAngle);
            burst(p.x,p.y,"#e8d5aa",13);
          }
        }
        if(Math.hypot(e.x-p.x,e.y-p.y)>Math.max(game.width,game.height)*1.7)e.dead=true;
      }else if(e.type==="professor"){
        e.attackTimer-=dt;const d=Math.hypot(e.x-p.x,e.y-p.y);if(d<230){const a=Math.atan2(e.y-p.y,e.x-p.x),auraFactor=calmSlowFactor(e);e.x+=Math.cos(a)*e.speed*.6*dt*baduFactor*auraFactor;e.y+=Math.sin(a)*e.speed*.6*dt*baduFactor*auraFactor;}
        if(e.attackTimer<=0&&d<504){const a=Math.atan2(p.y-e.y,p.x-e.x),speed=308;game.projectiles.push({x:e.x,y:e.y,vx:Math.cos(a)*speed,vy:Math.sin(a)*speed,damage:e.damage*.85,radius:12,color:"#e8dce7",type:"professorFail",life:2.7,fromEnemy:true,sourceEnemyType:e.type});e.attackTimer=3+Math.random()*.625;}
      }
    });
    let activeSoapBubbleTrails=game.effects.reduce(function(total,effect){
      return total+(effect.type==="soapBubbleTrail"&&effect.life>0?1:0);
    },0);
    const maxSoapBubbleTrails=14;
    game.enemies.forEach(function(e){
      if(e.dead||e.type!=="soap")return;
      if(game.elapsed>=(e.nextSoapBubbleAt||0)){
        if(activeSoapBubbleTrails<maxSoapBubbleTrails){
          game.effects.push({type:"soapBubbleTrail",x:e.x,y:e.y,radius:48.3,life:3.3,max:3.3,phase:game.elapsed});
          activeSoapBubbleTrails++;
        }
        e.nextSoapBubbleAt=game.elapsed+.85;
      }
    });
    if(game.boss&&game.boss.type==="claustrophobiaBoss"&&!game.boss.dead){
      if(!Array.isArray(game.claustroWalls)||!game.claustroBounds){game.claustroWalls=[];game.claustroWallCount=0;game.claustroBounds={left:-BEACH.rx*.9,right:BEACH.rx*.9,top:-BEACH.ry*.9,bottom:BEACH.ry*.9};game.claustroNextWallAt=game.elapsed+CLAUSTRO_WALL_INTERVAL;}
      if(game.elapsed>=(game.claustroNextWallAt||Infinity)){const closed=addClaustrophobiaWall();game.claustroNextWallAt=game.elapsed+(closed?CLAUSTRO_WALL_INTERVAL:5);}
    }else{game.claustroWalls=[];game.claustroBounds=null;game.claustroWallCount=0;game.claustroNextWallAt=0;}
    BEACH.rx=BEACH_BASE.rx*BEACH_SCALE;BEACH.ry=BEACH_BASE.ry*BEACH_SCALE;
    if(game.skills.dipirona&&game.elapsed<(p.dipironaUntil||0)&&p.hp<hpBefore){p.hp=hpBefore;burst(p.x,p.y,"#d6f2fa",5);}
    if(game.boss&&game.boss.type==="handBoss"&&!game.boss.dead&&game.elapsed<(p.stunnedUntil||0))p.walking=false;
  };

  updateProjectiles=function(dt){
    if(!game)return;const p=game.player,hpBefore=p.hp,spirit=game.skills.guardianSpirit||0;
    if(spirit)game.projectiles.forEach(shot=>{
      if(!shot.fromEnemy||shot.dead||shot._reflectChecked)return;
      if(Math.hypot(p.x-shot.x,p.y-shot.y)<p.r+shot.radius+12){shot._reflectChecked=true;if(Math.random()<Math.min(.85,.25+(spirit-1)*.12)){
        const target=extNearest(p.x,p.y),a=target?Math.atan2(target.y-shot.y,target.x-shot.x):Math.atan2(-shot.vy,-shot.vx),inc=Math.atan2(shot.vy,shot.vx);
        shot.x=p.x-Math.cos(inc)*(p.r+shot.radius+10);shot.y=p.y-Math.sin(inc)*(p.r+shot.radius+10);shot.vx=Math.cos(a)*Math.max(280,Math.hypot(shot.vx,shot.vy)*1.1);shot.vy=Math.sin(a)*Math.max(280,Math.hypot(shot.vx,shot.vy)*1.1);shot.fromEnemy=false;shot.reflected=true;shot.damage*=1.25;shot.life=2.4;burst(p.x,p.y,"#c9b8f4",8);
      }}
    });
    game.projectiles.forEach(shot=>{if(shot.type==="hairPellet"){shot.distanceTravelled=(shot.distanceTravelled||0)+Math.hypot(shot.vx,shot.vy)*dt;const ratio=Math.min(1,shot.distanceTravelled/(shot.maxRange||300));shot.damage=Math.max(1.5,(shot.initialDamage||shot.damage)*(1-ratio*.94));if(shot.distanceTravelled>=(shot.maxRange||300))shot.dead=true;}});
    oldUpdateProjectiles(dt);if(game.skills.dipirona&&game.elapsed<(p.dipironaUntil||0)&&p.hp<hpBefore){p.hp=hpBefore;burst(p.x,p.y,"#d6f2fa",5);}
  };

  showNextChoice=async function(){
    const isReplacementPrompt=clockRerollReplacementPrompt;
    clockRerollReplacementPrompt=false;
    if(!isReplacementPrompt)clockRerollUsedForPrompt=false;
    await oldShowNextChoice();if(!game||!game.paused||!modalRoot.querySelector(".level-modal"))return;
    if(clockRerollUsedForPrompt)return;
    const host=modalRoot.querySelector(".level-modal");
    if(hasWearable("xiaomi-watch")){
      host.insertAdjacentHTML("beforeend",'<div class="reroll-offer wearable-free-reroll"><span>Relógio Xiaomi: troque as três cartas sem acertar o relógio.</span><button type="button" class="btn btn-secondary" id="rerollWearableFree">Trocar cartas gratuitamente</button></div>');
      host.querySelector("#rerollWearableFree").addEventListener("click",function(){
        if(clockRerollUsedForPrompt)return;
        clockRerollUsedForPrompt=true;
        clockRerollReplacementPrompt=true;
        modalRoot.innerHTML="";game.paused=false;
        setTimeout(function(){if(game&&game.running&&!game.paused)showNextChoice();},120);
      });
      return;
    }
    host.insertAdjacentHTML("beforeend",'<div class="reroll-offer"><span>Troque as três cartas acertando o relógio.</span><button type="button" class="btn btn-secondary" id="rerollClockStart">Desafio do relógio · trocar opções</button></div>');
    host.querySelector("#rerollClockStart").addEventListener("click",function(){
      if(clockRerollUsedForPrompt)return;
      clockRerollUsedForPrompt=true;
      const offer=host.querySelector(".reroll-offer");if(offer)offer.remove();
      const h=1+Math.floor(Math.random()*12),m=Math.floor(Math.random()*60),answer=h+":"+(m<10?"0":"")+m,choices=[answer];
      while(choices.length<4){const hh=1+Math.floor(Math.random()*12),mm=Math.floor(Math.random()*60),v=hh+":"+(mm<10?"0":"")+mm;if(!choices.includes(v))choices.push(v);}choices.sort(()=>Math.random()-.5);
      const overlay=document.createElement("div"),ha=(h%12)*30+m*.5,ma=m*6;
      const ticks=Array.from({length:60},function(_,i){return '<span class="clock-tick '+(i%5===0?"major":"")+'" style="--tick-angle:'+(i*6)+'deg"></span>';}).join("");
      const numbers=Array.from({length:12},function(_,i){const n=i+1,a=n*Math.PI/6,left=50+Math.sin(a)*36,top=50-Math.cos(a)*36;return '<span class="clock-number" style="left:'+left+'%;top:'+top+'%">'+n+'</span>';}).join("");
      overlay.className="reroll-clock-overlay";
      overlay.innerHTML='<div class="reroll-clock-card"><div class="eyebrow">DESAFIO DE ATENÇÃO</div><h3>Que horas o relógio está marcando?</h3><div class="clock-face">'+ticks+numbers+'<i class="clock-hour" style="transform:rotate('+ha+'deg)"></i><i class="clock-minute" style="transform:rotate('+ma+'deg)"></i><b></b></div><div class="clock-time-left">Tempo: <strong id="rerollClockTimer">9,0</strong>s</div><div class="clock-answer-list">'+choices.map(v=>'<button type="button" class="btn btn-secondary" data-clock-answer="'+v+'">'+v+'</button>').join("")+'</div><p class="muted">Você tem uma tentativa por conjunto de cartas. Acerto troca as cartas; erro ou tempo esgotado mantém as originais.</p></div>';
      host.appendChild(overlay);let left=9,done=false;const timer=window.setInterval(()=>{left=Math.max(0,left-.1);const node=overlay.querySelector("#rerollClockTimer");if(node)node.textContent=left.toFixed(1).replace(".",",");if(left<=0)finish(false);},100);
      function finish(ok){if(done)return;done=true;window.clearInterval(timer);overlay.remove();if(ok){clockRerollReplacementPrompt=true;game.paused=false;toast("Relógio correto. Novas cartas sorteadas.");showNextChoice();}else toast("Relógio incorreto ou tempo esgotado. A única tentativa foi consumida; as cartas originais foram mantidas.");}
      overlay.querySelectorAll("[data-clock-answer]").forEach(btn=>btn.addEventListener("click",()=>finish(btn.dataset.clockAnswer===answer)));
    });
  };

  function extDrawCar(ctx,x,y,angle){
    ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.fillStyle="rgba(35,35,40,.25)";ctx.beginPath();ctx.ellipse(0,23,42,12,0,0,Math.PI*2);ctx.fill();
    ctx.fillStyle="#292b32";ctx.fillRect(-27,-19,12,9);ctx.fillRect(17,-19,12,9);ctx.fillRect(-27,11,12,9);ctx.fillRect(17,11,12,9);
    const g=ctx.createLinearGradient(0,-20,0,18);g.addColorStop(0,"#f3d7a5");g.addColorStop(1,"#b87949");ctx.fillStyle=g;ctx.strokeStyle="#684a3c";ctx.lineWidth=2;ctx.beginPath();ctx.roundRect(-37,-19,74,40,11);ctx.fill();ctx.stroke();
    ctx.fillStyle="#7cabb2";ctx.beginPath();ctx.roundRect(-19,-14,38,27,7);ctx.fill();ctx.fillStyle="#f8edcf";ctx.fillRect(-34,-12,5,8);ctx.fillRect(29,-12,5,8);ctx.fillStyle="#25252a";ctx.font="bold 8px system-ui";ctx.textAlign="center";ctx.fillText("UBER",0,5);ctx.restore();
  }
  function drawMapCreature(ctx,e,cx,cy){
    const x=e.x-cx,y=e.y-cy;ctx.save();ctx.translate(x,y);
    ctx.fillStyle="rgba(28,30,24,.2)";ctx.beginPath();ctx.ellipse(0,e.r*.72,e.r*1.05,e.r*.35,0,0,Math.PI*2);ctx.fill();
    if(e.type==="zooLion"){ctx.fillStyle="#9b6a39";ctx.strokeStyle="#553e2d";ctx.lineWidth=2.5;ctx.beginPath();ctx.arc(0,0,27,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.fillStyle="#d6a45d";ctx.beginPath();ctx.ellipse(0,-7,19,17,0,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.fillStyle="#edc98c";ctx.beginPath();ctx.ellipse(0,4,15,11,0,0,Math.PI*2);ctx.fill();ctx.fillStyle="#3d312b";ctx.beginPath();ctx.arc(-7,-8,2.5,0,Math.PI*2);ctx.arc(7,-8,2.5,0,Math.PI*2);ctx.fill();}
    else if(e.type==="zooMonkey"){ctx.fillStyle="#76513c";ctx.strokeStyle="#3e302a";ctx.lineWidth=2.4;ctx.beginPath();ctx.ellipse(0,3,17,22,0,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.fillStyle="#a8795c";ctx.beginPath();ctx.arc(0,-17,17,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.fillStyle="#d5a98a";ctx.beginPath();ctx.ellipse(0,-12,12,10,0,0,Math.PI*2);ctx.fill();ctx.fillStyle="#292725";ctx.beginPath();ctx.arc(-6,-19,2,0,Math.PI*2);ctx.arc(6,-19,2,0,Math.PI*2);ctx.fill();}
    else if(e.type==="zooElephant"){ctx.save();ctx.scale(1.18,1.18);ctx.fillStyle="#89969b";ctx.strokeStyle="#4a5c63";ctx.lineWidth=2.8;ctx.beginPath();ctx.ellipse(0,1,29,22,0,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.fillStyle="#a9b4b7";ctx.beginPath();ctx.ellipse(-23,-7,12,18,-.4,0,Math.PI*2);ctx.ellipse(23,-7,12,18,.4,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.strokeStyle="#66797f";ctx.lineWidth=8;ctx.lineCap="round";ctx.beginPath();ctx.moveTo(7,-5);ctx.bezierCurveTo(18,6,14,20,5,22);ctx.stroke();ctx.restore();}
    else if(e.type==="bodybuilder"){const skin=ctx.createLinearGradient(-23,-22,22,22);skin.addColorStop(0,"#e2b18d");skin.addColorStop(1,"#9a6554");ctx.fillStyle=skin;ctx.strokeStyle="#2d2726";ctx.lineWidth=2.5;ctx.beginPath();ctx.roundRect(-16,-35,32,62,9);ctx.fill();ctx.stroke();ctx.beginPath();ctx.arc(0,-42,12,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.strokeStyle="#cda984";ctx.lineWidth=7;ctx.lineCap="round";ctx.beginPath();ctx.moveTo(-18,-18);ctx.lineTo(-30,-31);ctx.moveTo(18,-18);ctx.lineTo(30,-31);ctx.stroke();ctx.strokeStyle="#e6c99f";ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(-33,-34);ctx.lineTo(33,-34);ctx.stroke();}
    ctx.restore();
  }
  drawEnemy=function(ctx,e,cx,cy){
    if(e.type==="zooLion"||e.type==="zooMonkey"||e.type==="zooElephant"||e.type==="bodybuilder"){drawMapCreature(ctx,e,cx,cy);return;}
    if(e.type==="uber"){extDrawCar(ctx,e.x-cx,e.y-cy,e.uberAngle||0);return;}
    if(e.type==="professor"){const x=e.x-cx,y=e.y-cy;ctx.save();ctx.translate(x,y);ctx.fillStyle="rgba(39,36,43,.2)";ctx.beginPath();ctx.ellipse(0,27,22,6,0,0,Math.PI*2);ctx.fill();ctx.fillStyle="#f2f0e9";ctx.strokeStyle="#77767b";ctx.lineWidth=1.6;ctx.beginPath();ctx.moveTo(-15,-8);ctx.lineTo(-19,24);ctx.lineTo(18,24);ctx.lineTo(14,-8);ctx.closePath();ctx.fill();ctx.stroke();ctx.fillStyle="#f0d0b5";ctx.beginPath();ctx.arc(0,-15,13,0,Math.PI*2);ctx.fill();ctx.fillStyle="#f8f6ef";ctx.beginPath();ctx.ellipse(6,-27,8,19,.25,0,Math.PI*2);ctx.fill();ctx.fillRect(8,-42,5,34);ctx.fillStyle="#fff";ctx.fillRect(-6,-4,12,15);ctx.strokeStyle="#d1d1d1";ctx.strokeRect(-6,-4,12,15);ctx.fillStyle="#383a46";ctx.beginPath();ctx.arc(-5,-17,1.4,0,Math.PI*2);ctx.arc(5,-17,1.4,0,Math.PI*2);ctx.fill();ctx.restore();return;}
    if(e.type==="claustrophobiaBoss"||e.type==="ignoradorBoss"){const x=e.x-cx,y=e.y-cy;ctx.save();ctx.translate(x,y);ctx.fillStyle=e.type==="claustrophobiaBoss"?"#776b9b":"#37394c";ctx.strokeStyle=e.type==="claustrophobiaBoss"?"#d1bce8":"#c2bed8";ctx.lineWidth=4;ctx.beginPath();ctx.arc(0,0,e.r+13+Math.sin(game.elapsed*3)*4,0,Math.PI*2);ctx.fill();ctx.stroke();if(e.type==="claustrophobiaBoss"){ctx.strokeStyle="#d8c2ef";ctx.lineWidth=5;for(let i=0;i<4;i++){const a=i*Math.PI/2+game.elapsed*.4;ctx.beginPath();ctx.arc(0,0,e.r+28,a,a+1.1);ctx.stroke();}ctx.fillStyle="#f9e8ff";ctx.font="bold 17px system-ui";ctx.textAlign="center";ctx.fillText("FECHA",0,6);}else{ctx.fillStyle="#f0e8ff";ctx.font="bold 29px system-ui";ctx.textAlign="center";ctx.fillText("…",0,9);ctx.strokeStyle="#a9a5bf";ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(-15,-18);ctx.lineTo(15,-18);ctx.stroke();}ctx.restore();return;}
    if(e.type==="astigmatismo"){ctx.save();ctx.filter="blur(3px)";oldDrawEnemy(ctx,e,cx,cy);ctx.restore();const x=e.x-cx,y=e.y-cy;ctx.save();ctx.globalAlpha=.22;ctx.strokeStyle="#d4d4e7";ctx.lineWidth=3;ctx.beginPath();ctx.arc(x,y,e.r+10+Math.sin(game.elapsed*8)*4,0,Math.PI*2);ctx.stroke();ctx.restore();return;}
    oldDrawEnemy(ctx,e,cx,cy);
  };
  function drawBrainEnemy(ctx,e,cx,cy){
    const x=e.x-cx,y=e.y-cy,pulse=1+Math.sin(game.elapsed*5+(e.phase||0))*.045;
    ctx.save();ctx.translate(x,y);ctx.rotate((e.brainAngle||0)*.12);ctx.scale(pulse,1/pulse);
    ctx.fillStyle="rgba(105,76,112,.10)";ctx.beginPath();ctx.ellipse(0,22,24,7,0,0,Math.PI*2);ctx.fill();
    const brain=ctx.createLinearGradient(-22,-30,22,29);brain.addColorStop(0,"#edb4e3");brain.addColorStop(.48,"#c77fc4");brain.addColorStop(1,"#925b9c");
    ctx.fillStyle=brain;ctx.strokeStyle="#78477f";ctx.lineWidth=2.6;ctx.lineJoin="round";ctx.beginPath();
    ctx.moveTo(-3,25);ctx.bezierCurveTo(-12,31,-25,24,-25,13);ctx.bezierCurveTo(-37,5,-34,-11,-24,-16);
    ctx.bezierCurveTo(-26,-29,-12,-36,-2,-29);ctx.bezierCurveTo(5,-42,22,-33,21,-23);
    ctx.bezierCurveTo(37,-19,38,-3,29,5);ctx.bezierCurveTo(34,19,19,29,9,23);
    ctx.bezierCurveTo(5,29,0,29,-3,25);ctx.closePath();ctx.fill();ctx.stroke();
    ctx.strokeStyle="rgba(255,225,250,.88)";ctx.lineWidth=2.2;ctx.lineCap="round";
    ctx.beginPath();ctx.moveTo(-2,-28);ctx.bezierCurveTo(-10,-25,-13,-18,-8,-12);ctx.bezierCurveTo(-18,-8,-18,1,-10,5);
    ctx.bezierCurveTo(-20,11,-14,19,-7,19);ctx.moveTo(2,-28);ctx.bezierCurveTo(12,-30,17,-22,11,-15);
    ctx.bezierCurveTo(23,-12,23,-3,15,2);ctx.bezierCurveTo(24,9,19,18,10,19);
    ctx.moveTo(-24,-12);ctx.bezierCurveTo(-17,-15,-13,-10,-16,-4);ctx.moveTo(25,-10);ctx.bezierCurveTo(19,-13,15,-8,18,-2);ctx.stroke();
    ctx.strokeStyle="rgba(111,61,119,.65)";ctx.lineWidth=1.8;ctx.beginPath();
    ctx.moveTo(-3,-25);ctx.bezierCurveTo(1,-17,-1,-9,2,-3);ctx.bezierCurveTo(5,5,1,12,3,20);
    ctx.moveTo(-17,3);ctx.bezierCurveTo(-11,-1,-7,1,-7,8);ctx.moveTo(17,6);ctx.bezierCurveTo(11,2,8,7,10,13);ctx.stroke();
    ctx.fillStyle="#f8e1f4";ctx.strokeStyle="#78477f";ctx.lineWidth=1.8;ctx.beginPath();
    ctx.moveTo(-4,22);ctx.quadraticCurveTo(-2,29,0,35);ctx.quadraticCurveTo(5,32,5,22);ctx.closePath();ctx.fill();ctx.stroke();
    ctx.restore();
  }
  const drawEnemyWithoutTags=drawEnemy;
  drawEnemy=function(ctx,e,cx,cy){
    if(e&&e.type==="migraine")drawBrainEnemy(ctx,e,cx,cy);else drawEnemyWithoutTags(ctx,e,cx,cy);
    if(e&&!e.dead&&game&&enemyDefs[e.type]){
      const screenX=e.x-cx,screenY=e.y-cy,visibleRadius=(e.r||18)+10;
      const onScreen=screenX+visibleRadius>=0&&screenX-visibleRadius<=game.width&&screenY+visibleRadius>=0&&screenY-visibleRadius<=game.height;
      if(onScreen&&!save.encounteredMonsters.includes(e.type)){
        save.encounteredMonsters.push(e.type);persist();checkVoucherUnlocks();
      }
    }
    if(e&&!e.dead&&game&&game.elapsed<(e.hitFlashUntil||0)){
      const x=e.x-cx,y=e.y-cy,remaining=(e.hitFlashUntil-game.elapsed)/.2;
      ctx.save();
      ctx.globalAlpha=.12+Math.min(1,remaining)*.13;
      ctx.fillStyle="#e1324e";ctx.shadowColor="#ff405c";ctx.shadowBlur=15;
      ctx.beginPath();ctx.arc(x,y,e.r+2,0,Math.PI*2);ctx.fill();
      ctx.globalAlpha=.48+Math.min(1,remaining)*.4;
      ctx.strokeStyle="#ff5369";ctx.lineWidth=2.6;ctx.shadowBlur=12;
      ctx.beginPath();ctx.arc(x,y,e.r+4,0,Math.PI*2);ctx.stroke();
      ctx.restore();
    }
  };
  drawProjectile=function(ctx,shot,cx,cy){
    oldDrawProjectile(ctx,shot,cx,cy);
    if(shot.type==="monkeyPoop"){
      const x=shot.x-cx,y=shot.y-cy;
      ctx.save();ctx.translate(x,y);ctx.rotate(Math.atan2(shot.vy,shot.vx));
      ctx.shadowColor="#5b3a29";ctx.shadowBlur=8;ctx.fillStyle="#805439";ctx.strokeStyle="#493023";ctx.lineWidth=1.8;ctx.lineJoin="round";
      ctx.beginPath();ctx.moveTo(-10,5);ctx.bezierCurveTo(-13,-2,-8,-10,-1,-8);ctx.bezierCurveTo(1,-16,12,-11,9,-4);ctx.bezierCurveTo(17,0,12,10,4,9);ctx.bezierCurveTo(-2,13,-8,10,-10,5);ctx.closePath();ctx.fill();ctx.stroke();
      ctx.shadowBlur=0;ctx.fillStyle="rgba(239,204,155,.8)";ctx.beginPath();ctx.ellipse(-3,-4,3.3,2,-.5,0,Math.PI*2);ctx.fill();ctx.restore();
    }
    if(shot.type==="boomerang"){
      const x=shot.x-cx,y=shot.y-cy;
      ctx.save();ctx.translate(x,y);ctx.rotate(Math.atan2(shot.vy,shot.vx));
      ctx.lineCap="round";ctx.lineJoin="round";ctx.strokeStyle="#765034";ctx.lineWidth=8;
      ctx.beginPath();ctx.moveTo(-12,5);ctx.quadraticCurveTo(-4,-15,13,-15);ctx.quadraticCurveTo(4,-1,18,7);ctx.stroke();
      ctx.strokeStyle="#e7bd77";ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(-12,4);ctx.quadraticCurveTo(-4,-15,13,-15);ctx.quadraticCurveTo(4,-1,18,7);ctx.stroke();
      ctx.strokeStyle="rgba(255,244,211,.9)";ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(-7,1);ctx.quadraticCurveTo(-1,-10,10,-11);ctx.stroke();
      ctx.restore();
    }else if(shot.type==="pingpong"){
      const x=shot.x-cx,y=shot.y-cy;
      ctx.save();ctx.fillStyle="rgba(255,255,255,.92)";ctx.beginPath();ctx.arc(x-2,y-2,2,0,Math.PI*2);ctx.fill();
      ctx.strokeStyle="rgba(244,255,183,.75)";ctx.lineWidth=2;ctx.beginPath();ctx.arc(x,y,shot.radius+3,0,Math.PI*2);ctx.stroke();ctx.restore();
    }
    if(shot.type==="professorFail"){const x=shot.x-cx,y=shot.y-cy;ctx.save();ctx.translate(x,y);ctx.rotate(Math.atan2(shot.vy,shot.vx));ctx.fillStyle="#fff8f6";ctx.strokeStyle="#9b4e68";ctx.lineWidth=2;ctx.beginPath();ctx.roundRect(-37,-12,74,24,5);ctx.fill();ctx.stroke();ctx.fillStyle="#a12d4d";ctx.font="bold 11px system-ui";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText("REPROVADA",0,1);ctx.restore();}else if(shot.type==="guacamoleAvocado"){ctx.save();ctx.shadowColor="#8fbd59";ctx.shadowBlur=18;ctx.fillStyle="#386d3d";ctx.strokeStyle="#1d492c";ctx.lineWidth=1.6;ctx.beginPath();ctx.ellipse(0,0,16,11,-.32,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.fillStyle="#9fc96a";ctx.beginPath();ctx.ellipse(0,0,11.8,7.6,-.32,0,Math.PI*2);ctx.fill();ctx.fillStyle="#79502f";ctx.beginPath();ctx.ellipse(2,0,4.2,5.2,-.32,0,Math.PI*2);ctx.fill();ctx.fillStyle="rgba(255,255,230,.8)";ctx.beginPath();ctx.ellipse(-6,-3,3.2,1.7,-.4,0,Math.PI*2);ctx.fill();ctx.restore();}};
  drawEffect=function(ctx,e,cx,cy){
    oldDrawEffect(ctx,e,cx,cy);const x=e.x-cx,y=e.y-cy,progress=1-e.life/e.max;ctx.save();ctx.translate(x,y);
    if(e.type==="soapBubbleTrail"){
      const fade=Math.max(0,e.life/Math.max(.01,e.max||1)),time=game?game.elapsed:0;
      const bubbles=[[-20.7,5.75,9.2],[0,-8.05,12.65],[23,9.2,6.9],[-4.6,19.55,5.75],[18.4,-18.4,5.75]];
      ctx.globalAlpha=.78*fade;
      bubbles.forEach(function(b,index){
        const drift=Math.sin(time*2.6+(e.phase||0)+index)*2;
        const bx=b[0]+drift,by=b[1]-progress*5;
        ctx.fillStyle="rgba(211,244,242,.22)";
        ctx.strokeStyle=index%2?"#9dd9df":"#d3f3ef";
        ctx.lineWidth=1.8;
        ctx.beginPath();ctx.arc(bx,by,b[2],0,Math.PI*2);ctx.fill();ctx.stroke();
        ctx.strokeStyle="rgba(255,255,255,.9)";ctx.lineWidth=1.7;
        ctx.beginPath();ctx.arc(bx-b[2]*.28,by-b[2]*.28,Math.max(1.5,b[2]*.24),Math.PI*1.05,Math.PI*1.8);ctx.stroke();
      });
    }else if(e.type==="monkeyPoopWarning"){
      const pulse=.9+.14*Math.sin(game.elapsed*18);
      ctx.globalAlpha=.8*(e.life/e.max);ctx.strokeStyle="#f1d38c";ctx.lineWidth=2.5;
      ctx.beginPath();ctx.arc(0,0,e.radius*pulse,0,Math.PI*2);ctx.stroke();
      ctx.fillStyle="#fff2c9";ctx.strokeStyle="#76513c";ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,-13,8,0,Math.PI*2);ctx.fill();ctx.stroke();
      ctx.fillStyle="#69452f";ctx.font="bold 12px monospace";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText("!",0,-12);
    }else if(e.type==="monkeyPoopLaunch"){
      ctx.globalAlpha=1-progress;ctx.rotate(e.angle||0);ctx.fillStyle="#795038";ctx.strokeStyle="#493023";ctx.lineWidth=1.6;
      ctx.beginPath();ctx.arc(0,0,5,0,Math.PI*2);ctx.arc(5,-4,4,0,Math.PI*2);ctx.arc(-4,-3,3.5,0,Math.PI*2);ctx.fill();ctx.stroke();
    }else if(e.type==="monkeyPoopHit"){
      ctx.globalAlpha=1-progress;ctx.fillStyle="#805238";ctx.strokeStyle="#503322";ctx.lineWidth=1.5;
      ctx.beginPath();ctx.ellipse(-5,2,e.radius*.62,e.radius*.25,-.2,0,Math.PI*2);ctx.ellipse(5,-2,e.radius*.44,e.radius*.2,.22,0,Math.PI*2);ctx.ellipse(0,-7,5,8,0,0,Math.PI*2);ctx.fill();ctx.stroke();
    }else if(e.type==="cuteGaze"){
      ctx.rotate(e.angle||0);
      const length=e.length||e.radius||430;
      const scale=e.attackAreaScale||1;
      ctx.globalAlpha=Math.max(.25,Math.min(1,e.life/.12));
      ctx.lineCap="round";
      ctx.shadowColor="#f08ab8";
      ctx.shadowBlur=16;
      ctx.strokeStyle="rgba(239,112,174,.78)";
      ctx.lineWidth=9.6*scale;
      ctx.beginPath();ctx.moveTo(2,0);ctx.lineTo(length,0);ctx.stroke();
      ctx.shadowBlur=8;
      ctx.strokeStyle="rgba(255,220,238,.98)";
      ctx.lineWidth=3.84*scale;
      ctx.beginPath();ctx.moveTo(2,0);ctx.lineTo(length,0);ctx.stroke();
      ctx.shadowBlur=0;
    }else if(e.type==="rageScream"){
      ctx.globalAlpha=1-progress;ctx.strokeStyle="#f3a5c3";ctx.lineWidth=12*(1-progress)+2;ctx.shadowColor="#ffd5e5";ctx.shadowBlur=24;
      ctx.beginPath();ctx.arc(0,0,e.radius*progress,0,Math.PI*2);ctx.stroke();
      ctx.fillStyle="rgba(243,165,195,.10)";ctx.beginPath();ctx.arc(0,0,e.radius*progress,0,Math.PI*2);ctx.fill();
    }else if(e.type==="tearsBurst"){
      const r=e.radius*(.35+progress*.85);ctx.globalAlpha=1-progress;ctx.strokeStyle="#a5ddf2";ctx.shadowColor="#d7f5ff";ctx.shadowBlur=18;ctx.lineWidth=7;
      ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.stroke();
      for(let i=0;i<7;i++){const a=i*Math.PI*2/7+progress*.7;ctx.fillStyle="#d7f4ff";ctx.beginPath();ctx.ellipse(Math.cos(a)*r*.7,Math.sin(a)*r*.7,4,7,a,0,Math.PI*2);ctx.fill();}
    }else if(e.type==="impactWave"){
      ctx.rotate(e.angle||0);ctx.globalAlpha=1-progress;ctx.strokeStyle="#f4d09a";ctx.shadowColor="#ffedc7";ctx.shadowBlur=15;ctx.lineWidth=7;
      ctx.beginPath();ctx.moveTo(0,-e.width);ctx.quadraticCurveTo(e.radius*.42,0,e.radius,0);ctx.quadraticCurveTo(e.radius*.42,0,0,e.width);ctx.stroke();
      ctx.beginPath();ctx.moveTo(0,-e.width*.45);ctx.lineTo(e.radius*.8,0);ctx.lineTo(0,e.width*.45);ctx.stroke();
    }else if(e.type==="benchShockwave"){
      const r=e.radius*(.12+.88*progress),inner=Math.max(0,r-e.radius*.13);
      ctx.globalAlpha=(1-progress)*.82;ctx.strokeStyle="#f1c879";ctx.shadowColor="#fff0bd";ctx.shadowBlur=24;ctx.lineWidth=8*(1-progress)+2;
      ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.stroke();
      ctx.globalAlpha=(1-progress)*.48;ctx.strokeStyle="#fff4d2";ctx.shadowBlur=14;ctx.lineWidth=3;
      ctx.beginPath();ctx.arc(0,0,inner,0,Math.PI*2);ctx.stroke();
      ctx.globalAlpha=(1-progress)*.12;ctx.fillStyle="#f6d998";ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.fill();
      ctx.globalAlpha=(1-progress)*.72;ctx.strokeStyle="#fff0c4";ctx.lineWidth=3;ctx.shadowBlur=13;
      for(let ray=0;ray<14;ray++){const a=ray*Math.PI*2/14+progress*.08,ri=r*.78,ro=r*.96;ctx.beginPath();ctx.moveTo(Math.cos(a)*ri,Math.sin(a)*ri);ctx.lineTo(Math.cos(a)*ro,Math.sin(a)*ro);ctx.stroke();}
    }else if(e.type==="pingpongServe"||e.type==="pingpongHit"||e.type==="boomerangHit"){
      ctx.globalAlpha=1-progress;ctx.strokeStyle=e.type==="boomerangHit"?"#e6bb74":"#e9f1a3";ctx.shadowColor=ctx.strokeStyle;ctx.shadowBlur=12;ctx.lineWidth=4;
      ctx.beginPath();ctx.arc(0,0,e.type==="pingpongServe"?e.radius*progress:e.radius*(.5+progress),0,Math.PI*2);ctx.stroke();
    }else if(e.type==="medkit"){
      ctx.globalAlpha=1-progress;ctx.strokeStyle="#f2a0a4";ctx.shadowColor="#ffd5d8";ctx.shadowBlur=14;ctx.lineWidth=5;
      ctx.beginPath();ctx.arc(0,0,e.radius*(.5+progress*.7),0,Math.PI*2);ctx.stroke();
      ctx.fillStyle="#fff0f0";ctx.fillRect(-5,-16,10,32);ctx.fillRect(-16,-5,32,10);
    }else if(e.type==="waterSlash"){ctx.rotate(e.angle||0);ctx.globalAlpha=1-progress*.8;ctx.lineCap="round";ctx.shadowColor="#8fe2ed";ctx.shadowBlur=18;const r=e.radius*(.8+.2*progress),g=ctx.createLinearGradient(0,-r,0,r);g.addColorStop(0,"rgba(180,244,250,.13)");g.addColorStop(.5,"rgba(97,201,221,.78)");g.addColorStop(1,"rgba(225,252,255,.18)");ctx.strokeStyle=g;ctx.lineWidth=18;ctx.beginPath();ctx.arc(0,0,r,-Math.PI/3,Math.PI/3);ctx.stroke();ctx.strokeStyle="rgba(255,255,255,.85)";ctx.lineWidth=3;ctx.beginPath();ctx.arc(0,0,r-10,-Math.PI/3,Math.PI/3);ctx.stroke();}
    else if(e.type==="biteMouth"){ctx.rotate(e.angle||0);ctx.globalAlpha=1-progress;ctx.fillStyle="#9f475e";ctx.strokeStyle="#542b42";ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(0,0,25+Math.sin(progress*Math.PI)*13,13,0,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.fillStyle="#fff5e8";ctx.beginPath();for(let i=0;i<5;i++){const xx=-19+i*9;ctx.moveTo(xx,-9);ctx.lineTo(xx+4,-9);ctx.lineTo(xx+2,-2);ctx.closePath();}ctx.fill();}
    else if(e.type==="pequiPuddle"){
      const rr=e.radius*(.88+.08*Math.sin(game.elapsed*5));
      ctx.globalAlpha=.62;ctx.fillStyle="#35452f";ctx.strokeStyle="#4b6035";ctx.lineWidth=2.5;
      ctx.beginPath();ctx.moveTo(-rr*.82,-rr*.16);ctx.lineTo(-rr*.72,-rr*.56);ctx.lineTo(-rr*.34,-rr*.68);
      ctx.lineTo(rr*.12,-rr*.64);ctx.lineTo(rr*.66,-rr*.48);ctx.lineTo(rr*.84,-rr*.12);
      ctx.lineTo(rr*.72,rr*.42);ctx.lineTo(rr*.28,rr*.61);ctx.lineTo(-rr*.34,rr*.58);
      ctx.lineTo(-rr*.78,rr*.34);ctx.closePath();ctx.fill();ctx.stroke();
      ctx.fillStyle="#9eac4d";ctx.fillRect(-rr*.62,-rr*.25,rr*1.12,rr*.48);
      ctx.fillStyle="#c1c968";ctx.fillRect(-rr*.38,-rr*.4,rr*.72,rr*.14);
      ctx.globalAlpha=.8;
      for(let i=0;i<7;i++){const a=i*Math.PI*2/7+game.elapsed*.3,px=Math.cos(a)*rr*.62,py=Math.sin(a)*rr*.36;ctx.fillStyle=i%2?"#d9d77b":"#e3d88b";ctx.fillRect(Math.round(px)-2,Math.round(py)-2,4,3);}
      ctx.fillStyle="#f0e2a0";ctx.globalAlpha=.65;ctx.fillRect(-rr*.14,-rr*.16,rr*.26,2);
    }
    else if(e.type==="paintTrail"){const scale=(e.radius||12)/12;ctx.globalAlpha=.76;ctx.strokeStyle=e.hue?"#ef80aa":"#69b9d0";ctx.lineWidth=5*scale;ctx.lineCap="round";ctx.beginPath();ctx.moveTo(-12*scale,5*scale);ctx.quadraticCurveTo(0,-8*scale,13*scale,5*scale);ctx.stroke();}
    
    else if(e.type==="dipironaShield"){ctx.globalAlpha=.52;ctx.strokeStyle="#c5ebf7";ctx.lineWidth=4;ctx.shadowColor="#dff9ff";ctx.shadowBlur=15;ctx.beginPath();ctx.arc(0,0,45,0,Math.PI*2);ctx.stroke();}
    else if(e.type==="pepperTrail"){
      ctx.rotate(e.angle||0);
      if(e.style==="paintOrbit"){
        const fade=(1-progress)*.52,reach=24+progress*13,spread=5+progress*4;
        ctx.globalAlpha=fade;ctx.fillStyle="rgba(218,91,54,.16)";
        ctx.beginPath();ctx.moveTo(1,0);ctx.quadraticCurveTo(reach*.48,-spread*1.35,reach,-spread*.72);
        ctx.quadraticCurveTo(reach+3,0,reach,spread*.72);ctx.quadraticCurveTo(reach*.48,spread*1.35,1,0);ctx.fill();
        ctx.globalAlpha=fade*.9;ctx.strokeStyle="rgba(224,105,63,.62)";ctx.lineWidth=1.8;ctx.lineCap="round";
        ctx.beginPath();ctx.moveTo(2,0);ctx.quadraticCurveTo(reach*.55,-1.5,reach,0);ctx.stroke();
        for(let i=0;i<7;i++){
          const t=.22+(i%4)*.2,side=Math.sin(i*2.17+progress*3)*(spread*.7),px=5+reach*t;
          ctx.globalAlpha=fade*(.52+(i%3)*.12);ctx.fillStyle=i%2?"#e6a454":"#b7c978";
          ctx.beginPath();ctx.arc(px,side,1.35+(i%2)*.55,0,Math.PI*2);ctx.fill();
        }
      }else{
        ctx.globalAlpha=.82*(1-progress*.65);ctx.lineCap="round";ctx.shadowColor="#ff694b";ctx.shadowBlur=13;
        ctx.strokeStyle="#d84d36";ctx.lineWidth=e.width*.72;ctx.beginPath();ctx.moveTo(0,0);ctx.quadraticCurveTo(e.length*.48,-e.width*.28,e.length,0);ctx.stroke();
        ctx.strokeStyle="rgba(255,214,143,.9)";ctx.lineWidth=2.2;ctx.beginPath();ctx.moveTo(0,-2);ctx.quadraticCurveTo(e.length*.48,-e.width*.28-2,e.length,0);ctx.stroke();
        for(let i=0;i<8;i++){const t=(i/7)*e.length;ctx.fillStyle=i%2?"#f3bd58":"#a6c96b";ctx.beginPath();ctx.ellipse(t,-Math.sin(i*1.8)*e.width*.23,2.4,1.5,i*.24,0,Math.PI*2);ctx.fill();}
      }
    }else if(e.type==="pepperArc"){
      ctx.rotate(e.angle||0);const half=(e.arc||Math.PI/2)/2,r=e.radius*(.94+.06*progress);
      ctx.globalAlpha=.78*(1-progress*.55);ctx.fillStyle="rgba(223,87,55,.18)";ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,r,-half,half);ctx.closePath();ctx.fill();
      ctx.strokeStyle="#df5737";ctx.shadowColor="#ff8b4f";ctx.shadowBlur=15;ctx.lineWidth=8;ctx.beginPath();ctx.arc(0,0,r,-half,half);ctx.stroke();
      ctx.strokeStyle="#ffd17c";ctx.lineWidth=2.2;ctx.beginPath();ctx.arc(0,0,r-5,-half,half);ctx.stroke();
      for(let i=0;i<11;i++){const a=-half+(i/10)*(half*2)+Math.sin(progress*5+i)*.025;ctx.fillStyle=i%2?"#f5c15c":"#9fc66d";ctx.beginPath();ctx.ellipse(Math.cos(a)*r,Math.sin(a)*r,3.2,2,a,0,Math.PI*2);ctx.fill();}
    }else if(e.type==="avocadoHit"){
      ctx.globalAlpha=1-progress;ctx.strokeStyle="#94bf61";ctx.shadowColor="#c5e68e";ctx.shadowBlur=13;ctx.lineWidth=4;ctx.beginPath();ctx.arc(0,0,e.radius*(.45+progress),0,Math.PI*2);ctx.stroke();
    }else if(e.type==="uberWarning"){ctx.rotate(e.angle||0);ctx.globalAlpha=.5+.25*Math.sin(game.elapsed*15);ctx.strokeStyle="#f7f2dd";ctx.lineWidth=4;ctx.setLineDash([24,17]);ctx.beginPath();ctx.moveTo(-e.length/2,-42);ctx.lineTo(e.length/2,-42);ctx.moveTo(-e.length/2,42);ctx.lineTo(e.length/2,42);ctx.stroke();ctx.setLineDash([]);ctx.strokeStyle="#e6a45c";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-e.length/2,0);ctx.lineTo(e.length/2,0);ctx.stroke();}
    ctx.restore();
  };
  drawSkills=function(ctx,x,y){
    oldDrawSkills(ctx,x,y);const p=game.player;
    if(game.skills.dipirona&&game.elapsed<(p.dipironaUntil||0)){ctx.save();ctx.strokeStyle="#c8edf8";ctx.shadowColor="#ddfaff";ctx.shadowBlur=18;ctx.lineWidth=3.5;ctx.beginPath();ctx.arc(x,y,39+Math.sin(game.elapsed*13)*3,0,Math.PI*2);ctx.stroke();ctx.fillStyle="rgba(201,239,248,.08)";ctx.beginPath();ctx.arc(x,y,37,0,Math.PI*2);ctx.fill();ctx.restore();}
    if(game.skills.paintOrbit||save.selectedAttack==="paintOrbit"){const paintAreaScale=(game.stats.area||1)*(game.stats.basicAttackArea||1);for(let i=0;i<2;i++){const a=game.elapsed*1.9+i*Math.PI,xx=x+Math.cos(a)*124*paintAreaScale,yy=y+Math.sin(a)*124*paintAreaScale;ctx.save();ctx.translate(xx,yy);ctx.rotate(a+.4);ctx.scale(paintAreaScale,paintAreaScale);ctx.fillStyle=i?"#ed86a9":"#73bacd";ctx.strokeStyle="#594b57";ctx.lineWidth=1.5;ctx.beginPath();ctx.roundRect(-3,-17,6,26,3);ctx.fill();ctx.stroke();ctx.fillStyle="#d2aa78";ctx.beginPath();ctx.moveTo(-5,-16);ctx.lineTo(0,-28);ctx.lineTo(5,-16);ctx.closePath();ctx.fill();ctx.restore();}}
    if(game.specialActive&&game.specialActive.id==="ciciSkates"&&game.elapsed<game.specialActive.until){for(let i=0;i<2;i++){const a=game.elapsed*3.3+i*Math.PI,xx=x+Math.cos(a)*112,yy=y+Math.sin(a)*112,handX=x+(i===0?-10:10),handY=y+3;ctx.save();ctx.strokeStyle="#e6cfaa";ctx.lineWidth=2.4;ctx.lineCap="round";ctx.shadowColor="rgba(230,207,170,.55)";ctx.shadowBlur=5;ctx.beginPath();ctx.moveTo(handX,handY);ctx.quadraticCurveTo(x+(xx-x)*.48+(i===0?-8:8),y+(yy-y)*.48-7,xx,yy);ctx.stroke();ctx.fillStyle="#d9c39d";ctx.beginPath();ctx.arc(handX,handY,2.2,0,Math.PI*2);ctx.fill();ctx.translate(xx,yy);ctx.rotate(a);ctx.strokeStyle=i?"#e8a6d0":"#8ccad5";ctx.lineWidth=4;ctx.shadowColor=ctx.strokeStyle;ctx.shadowBlur=12;ctx.beginPath();ctx.arc(0,0,13,0,Math.PI*2);ctx.stroke();ctx.fillStyle="#f5e8df";ctx.beginPath();ctx.arc(0,0,4,0,Math.PI*2);ctx.fill();ctx.restore();}}
  };
  const drawSkillsWithBrushes=drawSkills;
  drawSkills=function(ctx,x,y){
    drawSkillsWithBrushes(ctx,x,y);
    if(game.pequiShots&&game.pequiShots.length){game.pequiShots.forEach(function(jar){
      const xx=x+(jar.x-game.player.x),yy=y+(jar.y-game.player.y)-Math.sin(Math.PI*(1-jar.life/jar.max))*42;
      ctx.save();ctx.translate(xx,yy);ctx.rotate(Math.sin(game.elapsed*11)*.12);
      ctx.fillStyle="rgba(34,39,27,.24)";ctx.beginPath();ctx.ellipse(0,12,10,4,0,0,Math.PI*2);ctx.fill();
      ctx.fillStyle="#342b29";ctx.strokeStyle="#25242a";ctx.lineWidth=1.4;
      ctx.beginPath();ctx.moveTo(-6,-10);ctx.lineTo(-4,-13);ctx.lineTo(4,-13);ctx.lineTo(6,-10);
      ctx.lineTo(8,8);ctx.lineTo(5,12);ctx.lineTo(-5,12);ctx.lineTo(-8,8);ctx.closePath();ctx.fill();ctx.stroke();
      ctx.fillStyle="#9d713b";ctx.fillRect(-6,-8,12,17);
      ctx.fillStyle="#d5a54c";ctx.fillRect(-5,-7,10,14);
      ctx.fillStyle="#f0c96c";ctx.fillRect(-4,-6,3,9);ctx.fillRect(3,2,2,4);
      ctx.fillStyle="#f0dfab";ctx.fillRect(-5,-5,2,2);
      ctx.fillStyle="#56452d";ctx.fillRect(-7,-16,14,4);
      ctx.fillStyle="#dfc98d";ctx.fillRect(-6,-15,12,2);ctx.fillRect(-4,-17,8,1);
      ctx.fillStyle="#405b37";ctx.fillRect(-5,-1,10,7);
      ctx.fillStyle="#d5d18b";ctx.fillRect(-3,0,6,1);ctx.fillRect(-2,2,4,2);
      ctx.fillStyle="#f7e8b3";ctx.fillRect(-1,5,2,1);ctx.restore();
    });}
  };


  // Novas cartas e efeitos de combate.
  function applyImpactWave(target, shot) {
    if(!game || !target || !game.skills.impactWave) return;
    const level=game.skills.impactWave,angle=Math.atan2(shot.vy,shot.vx);
    const range=(86+level*34)*game.stats.area,width=19+level*7;
    const cos=Math.cos(angle),sin=Math.sin(angle);
    const hits=[];
    game.enemies.forEach(function(other){
      if(other.dead||other===target)return;
      const dx=other.x-target.x,dy=other.y-target.y;
      const along=dx*cos+dy*sin,across=Math.abs(-dx*sin+dy*cos);
      if(along>0&&along<range+other.r&&across<width+other.r)hits.push({enemy:other,along:along});
    });
    hits.sort(function(a,b){return a.along-b.along;}).slice(0,2+level).forEach(function(item){
      damageEnemy(item.enemy,shot.damage*(.18+level*.09)*skillDamageScale("impactWave",level),10,false,"impactWave");
    });
    if(hits.length)game.effects.push({type:"impactWave",x:target.x,y:target.y,angle:angle,radius:range,width:width,life:.32,max:.32});
  }

  const previousDamageWithCards=damageEnemy;
  damageEnemy=function(enemy,amount,knockback,basicAttack,sourceId){
    const alive=!!enemy&&!enemy.dead,x=enemy?enemy.x:0,y=enemy?enemy.y:0,hpBefore=enemy?enemy.hp:0;
    previousDamageWithCards(enemy,amount,knockback);
    if(alive&&enemy&&game&&enemy.hp<hpBefore){const actualDamage=Math.min(hpBefore,Math.max(0,hpBefore-enemy.hp));game.damageDealt=(game.damageDealt||0)+actualDamage;const source=sourceId||(basicAttack?"attack":"");if(source){game.damageBySkill=game.damageBySkill||{};game.damageBySkill[source]=(game.damageBySkill[source]||0)+actualDamage;}enemy.hitFlashUntil=game.elapsed+.2;}
    if(alive&&enemy.dead&&basicAttack&&game&&(game.skills.tears||0)>0){
      const level=game.skills.tears,radius=(62+level*14)*game.stats.area,damage=(10+level*7)*game.stats.damage*skillDamageScale("tears",level);
      game.effects.push({type:"tearsBurst",x:x,y:y,radius:radius,life:.48,max:.48});
      game.enemies.forEach(function(other){
        if(!other.dead&&other!==enemy&&Math.hypot(other.x-x,other.y-y)<radius+other.r)damageEnemy(other,damage,16,false,"tears");
      });
      burst(x,y,"#9ed8ef",10+level*3);
    }
  };

  const previousUpdateSkillsWithCards=updateSkills;
  updateSkills=function(dt){
    previousUpdateSkillsWithCards(dt);
    if(!game)return;
    const level=game.skills.boomerang||0;
    if(level&&game.elapsed>=(game.nextBoomerang||.8)){
      const target=nearestEnemy(),p=game.player;
      const angle=target?Math.atan2(target.y-p.y,target.x-p.x):Math.atan2(game.aim.y,game.aim.x);
      const speed=365+level*24;
      game.projectiles.push({
        x:getPlayerVisualPoint(angle,20,PLAYER_HAND_ORIGIN_OFFSET_Y).x,
        y:getPlayerVisualPoint(angle,20,PLAYER_HAND_ORIGIN_OFFSET_Y).y,
        vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,
        speed:speed,damage:(30+level*10)*game.stats.damage*skillDamageScale("boomerang",level),radius:9*game.stats.area,
        color:"#e6bb74",type:"boomerang",skillId:"boomerang",life:2.9,flightElapsed:0,outTime:.78+level*.08,
        returning:false,hitEnemies:[]
      });
      triggerPlayerAction("boomerangThrow",.34,angle);
      game.nextBoomerang=game.elapsed+Math.max(2.5,5.2-level*.48);
      playSkillCue("boomerang");
    }
  };

  const previousUpdateProjectilesWithCards=updateProjectiles;
  updateProjectiles=function(dt){
    if(!game)return;
    const custom=[];
    game.projectiles=game.projectiles.filter(function(shot){
      if(shot.type==="pingpong"||shot.type==="boomerang"){custom.push(shot);return false;}
      return true;
    });
    const homingPlayer=game.player;
    game.projectiles.forEach(function(shot){
      if(shot.type!=="guacamoleAvocado"||shot.dead)return;
      const dx=homingPlayer.x-shot.x,dy=homingPlayer.y-shot.y,dist=Math.max(1,Math.hypot(dx,dy)),speed=500+(game.skills.guacamole||1)*42;
      shot.vx=dx/dist*speed;shot.vy=dy/dist*speed;
    });
    previousUpdateProjectilesWithCards(dt);
    const p=game.player;
    custom.forEach(function(shot){
      if(shot.dead)return;
      if(shot.type==="boomerang"){
        shot.life-=dt;shot.flightElapsed=(shot.flightElapsed||0)+dt;
        if(!shot.returning&&shot.flightElapsed>=shot.outTime)shot.returning=true;
        if(shot.returning){
          const dx=p.x-shot.x,dy=p.y-shot.y,dist=Math.max(1,Math.hypot(dx,dy));
          shot.vx=dx/dist*(shot.speed||365);shot.vy=dy/dist*(shot.speed||365);
          if(dist<p.r+shot.radius+14){shot.dead=true;return;}
        }
      } else {
        shot.life-=dt;
      }
      shot.x+=shot.vx*dt;shot.y+=shot.vy*dt;
      if(shot.life<=0){shot.dead=true;return;}
      if(shot.type==="pingpong"){
        shot.hitEnemies=shot.hitEnemies||[];
        let target=null,best=Infinity;
        game.enemies.forEach(function(enemy){
          if(enemy.dead||enemy.type==="fart"||enemy.type==="uber"||shot.hitEnemies.includes(enemy))return;
          const d=Math.hypot(enemy.x-shot.x,enemy.y-shot.y);
          if(d<enemy.r+shot.radius+2&&d<best){target=enemy;best=d;}
        });
        if(target){
          damageEnemy(target,shot.damage,8,true);
          shot.hitEnemies.push(target);
          applyImpactWave(target,shot);
          game.effects.push({type:"pingpongHit",x:target.x,y:target.y,radius:26,life:.24,max:.24});
          burst(target.x,target.y,"#e9f1a3",4);
          shot.bounces-=1;
          if(shot.bounces>=0&&shot.life>0){
            let next=null,nextDistance=Infinity;
            game.enemies.forEach(function(enemy){
              if(enemy.dead||enemy.type==="fart"||enemy.type==="uber"||shot.hitEnemies.includes(enemy))return;
              const d=Math.hypot(enemy.x-target.x,enemy.y-target.y);
              if(d<nextDistance){next=enemy;nextDistance=d;}
            });
            const angle=next&&nextDistance<850?Math.atan2(next.y-target.y,next.x-target.x):Math.atan2(shot.vy,shot.vx)+(Math.random()-.5)*1.35;
            const speed=shot.speed||820;
            shot.x=target.x;shot.y=target.y;
            shot.vx=Math.cos(angle)*speed;shot.vy=Math.sin(angle)*speed;
            shot.damage*=.9;
          }else shot.dead=true;
        }
      } else if(shot.type==="boomerang"){
        shot.hitEnemies=shot.hitEnemies||[];
        game.enemies.forEach(function(enemy){
          if(enemy.dead||enemy.type==="fart"||enemy.type==="uber"||shot.dead||shot.hitEnemies.includes(enemy))return;
          if(Math.hypot(enemy.x-shot.x,enemy.y-shot.y)<enemy.r+shot.radius){
            damageEnemy(enemy,shot.damage,14,false,shot.skillId||"boomerang");
            shot.hitEnemies.push(enemy);
            game.effects.push({type:"boomerangHit",x:enemy.x,y:enemy.y,radius:24,life:.24,max:.24});
            burst(enemy.x,enemy.y,"#e6bb74",4);
          }
        });
      }
    });
    game.projectiles=game.projectiles.concat(custom.filter(function(shot){return !shot.dead;}));
  };

  const updateSkillsBeforeGuacamole=updateSkills;
  updateSkills=function(dt){
    updateSkillsBeforeGuacamole(dt);
    if(!game)return;
    const level=game.skills.guacamole||0;
    if(!level)return;
    if(game.elapsed>=(game.nextGuacamole||1.2)){
      const p=game.player,angle=Math.random()*Math.PI*2,distance=300+Math.random()*150;
      const x=Math.max(-BEACH.rx+80,Math.min(BEACH.rx-80,p.x+Math.cos(angle)*distance));
      const y=Math.max(-BEACH.ry+80,Math.min(BEACH.ry-80,p.y+Math.sin(angle)*distance));
      game.projectiles.push({x:x,y:y,vx:0,vy:0,damage:(25+level*13)*game.stats.damage*skillDamageScale("guacamole",level),radius:15+level,color:"#78a94e",type:"guacamoleAvocado",life:2.8,pierce:999,splash:0,hitEnemies:[]});
      burst(x,y,"#9cc56f",6);
      game.nextGuacamole=game.elapsed+Math.max(2.5,4.375-level*.375);
      playSkillCue("guacamole");
    }
  };

  // O Chilique, o kit médico e Sorte ou Azar são descartáveis: a carta precisa sair de novo para repetir.

  document.addEventListener("click", function (event) {
    const button = event.target.closest("[data-action]");
    if (!button) return;
    const action = button.dataset.action;
    if (action === "go-home") setScreen("home");
    if (action === "go-prep") setScreen("prep");
    if (action === "go-shop") setScreen("shop");
    if (action === "go-stats") setScreen("stats");
    if (action === "go-collection") setScreen("collection");
    if (action === "go-vouchers") setScreen("vouchers");
    if (action === "redeem-voucher") redeemVoucher(button.dataset.id);
    if (action === "open-options") showOptionsModal();
    if (action === "options-toggle-audio") { toggleAudio(); showOptionsModal(); }
    if (action === "options-toggle-music") { toggleMusic(); showOptionsModal(); }
    if (action === "exit-app") showExitModal();
    if (action === "close-home-dialog") modalRoot.innerHTML = "";
    if (action === "select-attack") {
      if (save.unlockedAttacks.includes(button.dataset.id)) { save.selectedAttack = button.dataset.id; persist(); renderPrep(); }
    }
    if (action === "select-special") {
      if (save.unlockedSpecials.includes(button.dataset.id)) { save.selectedSpecial = button.dataset.id; persist(); renderPrep(); }
    }
    if(action==="open-wearable-screen"){
      wearableDraftSelection=getStartingWearables();
      const preferred=["clothing","footwear","hand","head"].find(function(slot){const item=getWearable(wearableDraftSelection[slot]);return item&&canUseWearable(item);})||"hand";
      wearablePrepSlot=preferred;
      wearableSelectionId=wearableDraftSelection[preferred]||null;
      setScreen("wearables");
    }
    if(action==="wearable-slot-tab"){
      wearablePrepSlot=button.dataset.slot in wearableSlotLabels?button.dataset.slot:"hand";
      const current=getWearable(wearableSelectionId);
      if(!current||current.slot!==wearablePrepSlot)wearableSelectionId=(wearableDefs.find(function(item){return item.slot===wearablePrepSlot&&canUseWearable(item);})||{}).id||null;
      renderWearablesScreen();
    }
    if(action==="select-wearable-preview"){
      const item=getWearable(button.dataset.id);
      if(item&&canUseWearable(item)){wearableSelectionId=item.id;renderWearablesScreen();}
    }
    if(action==="equip-wearable-preview"){
      const item=getWearable(button.dataset.id);
      if(item&&canUseWearable(item)){
        const nextSelection=Object.assign({},getStartingWearables(),wearableDraftSelection||{});
        nextSelection[item.slot]=item.id;
        wearableDraftSelection=nextSelection;
        save.selectedStartingWearables=Object.assign({},nextSelection);
        save.selectedStartingWearableId=save.selectedStartingWearables.hand||defaults.selectedStartingWearableId;
        persist();
        wearableSelectionId=item.id;
        renderWearablesScreen();
      }
    }
    if(action==="remove-wearable-preview"){
      const slot=button.dataset.slot;
      if(slot in wearableSlotLabels&&wearableDraftSelection){
        const nextSelection=Object.assign({},getStartingWearables(),wearableDraftSelection);
        nextSelection[slot]=null;
        wearableDraftSelection=nextSelection;
        save.selectedStartingWearables=Object.assign({},nextSelection);
        save.selectedStartingWearableId=save.selectedStartingWearables.hand||defaults.selectedStartingWearableId;
        persist();
        wearableSelectionId=null;
        renderWearablesScreen();
      }
    }
    if(action==="confirm-wearable-loadout"){
      save.selectedStartingWearables=Object.assign({},getStartingWearables(),wearableDraftSelection||{});
      save.selectedStartingWearableId=save.selectedStartingWearables.hand||defaults.selectedStartingWearableId;
      persist();
      wearableDraftSelection=null;
      setScreen("prep");
      toast("Equipamento da Letilça atualizado.");
    }
    if(action==="cancel-wearable-loadout"){
      wearableDraftSelection=null;
      setScreen("prep");
    }
    if(action==="toggle-test-mode"){
      const active=save.testMode!==true;
      save.testMode=active;
      save.infiniteCoins=active;
      save.allWearablesMode=active;
      save.allMapsMode=active;
      save.activeUpgrades={hp:true,speed:true,damage:true,magnet:true,xp:true};
      if(!active){
        const selected=getStartingWearables();
        Object.keys(wearableSlotLabels).forEach(function(slot){
          const item=getWearable(selected[slot]);
          if(item&&!(save.discoveredWearables||[]).includes(item.id))selected[slot]=null;
        });
        save.selectedStartingWearables=selected;
        save.selectedStartingWearableId=selected.hand||null;
        if(!save.unlockedMaps.includes(save.selectedMapId)){
          const fallback=mapDefs.slice().reverse().find(function(item){return save.unlockedMaps.includes(item.id);})||mapDefs[0];
          save.selectedMapId=fallback.id;
        }
      }
      persist();renderPrep();
      toast(active?"Modo teste ativado: moedas, itens, mapas, coleção e escolhas de cartas liberados.":"Modo normal ativado. A progressão foi restaurada.");
    }
    if(action==="select-map"){const id=button.dataset.id;if(mapDefs.some(function(item){return item.id===id;})&&(save.allMapsMode||save.unlockedMaps.includes(id))){save.selectedMapId=id;persist();renderPrep();}}
    if (action === "start-game") { screen = "game"; render(); }
    if (action === "shop-tab") { shopTab = button.dataset.tab; shopSelectionId = null; renderShop(); }
    if (action === "select-shop-detail") { shopSelectionId = button.dataset.id; renderShop(); }
    if (action === "collection-tab") { collectionTab = button.dataset.tab; collectionSelectionId = null; renderCollection(); }
    if (action === "select-collection-item") { collectionSelectionId = button.dataset.id; renderCollection(); }
    if (action === "buy-item") buyItem(button.dataset.id);
    if (action === "buy-upgrade") buyUpgrade(button.dataset.id);
    if (action === "buy-monster") buyMonster(button.dataset.id);
    if (action === "toggle-audio") toggleAudio();
    if (action === "toggle-music") toggleMusic();
    if (action === "toggle-fullscreen") toggleGameFullscreen();
    if (action === "open-wearable-inventory") showWearableInventoryModal();
    if (action === "quit-game") { stopGame(); setScreen("home"); }
  });

  document.addEventListener("keydown", function (event) {
    if (event.key !== "Enter" && event.key !== " ") return;
    const card = event.target.closest && event.target.closest('article[data-action="select-shop-detail"], article[data-action="select-collection-item"]');
    if (!card || event.target !== card) return;
    event.preventDefault();
    card.click();
  });

  // A navegação usa o mesmo estado das telas para facilitar a versão responsiva.
  document.querySelectorAll(".nav-link").forEach(function (button) {
    button.addEventListener("click", function () {
      const next = button.dataset.screen;
      if (next === "prep" || next === "shop" || next === "collection" || next === "stats" || next === "home") setScreen(next);
    });
  });

  document.addEventListener("fullscreenchange", function(){
    syncModalRootFullscreenHost();
    updateFullscreenButton();
    if(game&&game.running)resizeGame();
  });
  document.addEventListener("webkitfullscreenchange", function(){
    syncModalRootFullscreenHost();
    updateFullscreenButton();
    if(game&&game.running)resizeGame();
  });

  updateWallet();
  render();
})();
// Relatorio detalhado da partida e revelacao visual das recompensas de chefes.
