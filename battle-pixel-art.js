/* Arte de batalha neo-16-bit: sprites em grade, contorno uniforme e detalhes em clusters. */
(function (root) {
  "use strict";

  const OUTLINE = "#352a2d";
  const CREAM = "#f3dfc3";
  const ROSE = "#d98ba2";
  const DARK_ROSE = "#8c4c66";
  const GOLD = "#d6ae70";
  const spriteCache = Object.create(null);
  const spriteImages = Object.create(null);

  function rect(ctx, x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h)));
  }

  function box(ctx, x, y, w, h, fill, outline) {
    rect(ctx, x - 1, y - 1, w + 2, h + 2, outline || OUTLINE);
    rect(ctx, x, y, w, h, fill);
  }

  function rows(ctx, spans, y, fill, outline) {
    const ink = outline || OUTLINE;
    spans.forEach(function (span, index) {
      if (!span) return;
      const left = span[0], right = span[1], yy = y + index;
      rect(ctx, left - 1, yy, right - left + 3, 1, ink);
      rect(ctx, left, yy, right - left + 1, 1, fill);
    });
    if (spans.length) {
      const first = spans[0], last = spans[spans.length - 1];
      rect(ctx, first[0] - 1, y - 1, first[1] - first[0] + 3, 1, ink);
      rect(ctx, last[0] - 1, y + spans.length, last[1] - last[0] + 3, 1, ink);
    }
  }

  function pixelLine(ctx, x1, y1, x2, y2, color, thickness) {
    let x = Math.round(x1), y = Math.round(y1);
    const dx = Math.abs(Math.round(x2) - x), dy = Math.abs(Math.round(y2) - y);
    const sx = x < x2 ? 1 : -1, sy = y < y2 ? 1 : -1;
    let err = dx - dy;
    const size = thickness || 1;
    while (true) {
      rect(ctx, x, y, size, size, color);
      if (x === Math.round(x2) && y === Math.round(y2)) break;
      const e2 = err * 2;
      if (e2 > -dy) { err -= dy; x += sx; }
      if (e2 < dx) { err += dx; y += sy; }
    }
  }

  function face(ctx, eyeY, eyeLeft, eyeRight, mouthY, palette) {
    rect(ctx, eyeLeft, eyeY, 2, 2, palette.eye || OUTLINE);
    rect(ctx, eyeRight, eyeY, 2, 2, palette.eye || OUTLINE);
    rect(ctx, Math.round((eyeLeft + eyeRight) / 2), mouthY, 2, 1, palette.mouth || DARK_ROSE);
    rect(ctx, eyeLeft - 1, eyeY + 3, 3, 1, palette.blush || ROSE);
    rect(ctx, eyeRight, eyeY + 3, 3, 1, palette.blush || ROSE);
  }

  function paletteFor(type, variant) {
    const palettes = {
      hand: ["#cf967f", "#a96f63", "#f0c4a6", "#7e4d4e"],
      onion: ["#d9bd89", "#a17b52", "#f2dfb8", "#71844f"],
      pickle: ["#73964b", "#456a39", "#b3c77a", "#d7d38a"],
      crowd: ["#71817b", "#465e61", "#d4a181", "#a87961"],
      snake: ["#6e9659", "#416846", "#b3cf83", "#d3b16e"],
      soap: ["#c1e1dc", "#77adb1", "#f1fff0", "#91c8d2"],
      migraine: ["#bd8bc4", "#81558f", "#e8c2e7", "#d9a1d0"],
      milk: ["#eee6d5", "#b9a994", "#fff8e8", "#bc7180"],
      fart: ["#aebd82", "#718b60", "#e5edb9", "#c6d59a"],
      mosquito: ["#70717b", "#414453", "#c5d7d5", "#dd8e9d"],
      mathematician: ["#82718e", "#51455f", "#d8ac92", "#e8d8b8"],
      zooLion: ["#b98345", "#80502f", "#ebc17c", "#f3d8a6"],
      zooMonkey: ["#895c42", "#553a31", "#d4a27d", "#f1d1ae"],
      zooElephant: ["#9caab0", "#647b82", "#d5e0dc", "#e6b5a8"],
      bodybuilder: ["#c18c6e", "#8c5f50", "#e9bc9b", "#b8a079"],
      professor: ["#d9d5c8", "#817b79", "#e5b899", "#8e5a78"],
      uber: ["#cf5d62", "#7d394d", "#f0b1a0", "#e7d7bd"],
      astigmatismo: ["#88a3b6", "#526c85", "#e0eff0", "#d99ca9"],
      bananinhaBoss: ["#a34e37", "#65322f", "#e8bf75", "#f0d7a4"],
      handBoss: ["#c88d7a", "#87575a", "#f0c6a7", "#dfb271"],
      tsukiBoss: ["#a4a4a0", "#56565b", "#e3e0d5", "#d985a6"],
      snakeQueenBoss: ["#729b5c", "#3c6347", "#c5d88b", "#e6c579"],
      claustrophobiaBoss: ["#887ca9", "#504568", "#d9c8ec", "#e99ab6"],
      ignoradorBoss: ["#555465", "#302d3d", "#c3b7cf", "#de86a3"]
    };
    const base = palettes[type] || palettes.crowd;
    const shift = type === "crowd" ? (variant || 0) % 3 : 0;
    if (!shift) return { main: base[0], shade: base[1], light: base[2], accent: base[3], eye: OUTLINE, mouth: DARK_ROSE };
    const alt = [["#7b6c89", "#4b405e", "#d9b4bd", "#a5a0c2"], ["#92724f", "#5d4637", "#e2c096", "#a5b38a"]][shift - 1];
    return { main: alt[0], shade: alt[1], light: alt[2], accent: alt[3], eye: OUTLINE, mouth: DARK_ROSE };
  }

  function drawOnion(ctx, p) {
    rows(ctx, [[9,10],[7,12],[5,14],[4,15],[3,16],[2,17],[2,17],[3,16],[3,16],[4,15],[5,14],[6,13],[7,12],[8,11],[9,10]], 7, p.main);
    rect(ctx, 9, 2, 2, 6, "#617b4e");
    rect(ctx, 5, 4, 5, 2, "#66854e"); rect(ctx, 10, 3, 5, 2, "#829b5b");
    rect(ctx, 6, 9, 3, 2, p.light); rect(ctx, 11, 11, 3, 2, p.shade);
    rect(ctx, 5, 15, 2, 2, p.shade); rect(ctx, 14, 15, 2, 2, p.light);
    face(ctx, 13, 7, 12, 17, p);
    pixelLine(ctx, 9, 21, 7, 23, "#8d7350", 1); pixelLine(ctx, 10, 21, 10, 23, "#8d7350", 1); pixelLine(ctx, 11, 21, 13, 23, "#8d7350", 1);
  }

  function drawPickle(ctx, p) {
    rows(ctx, [[9,10],[7,12],[6,13],[5,14],[4,15],[4,15],[4,15],[4,15],[5,14],[5,14],[6,13],[7,12],[8,11],[9,10]], 4, p.main);
    rect(ctx, 8, 6, 3, 3, p.light); rect(ctx, 6, 11, 2, 3, p.shade);
    [[6,8],[12,10],[8,15],[13,17],[7,19],[11,6],[14,14]].forEach(function(pt,i){rect(ctx,pt[0],pt[1],2,1,i%2?p.shade:p.light);});
    face(ctx, 11, 7, 12, 15, p);
    rect(ctx, 8, 1, 4, 2, "#496f3c");
  }

  function drawHand(ctx, p) {
    box(ctx, 7, 10, 8, 11, p.main);
    box(ctx, 3, 1, 3, 13, p.main);
    box(ctx, 7, 0, 3, 13, p.main);
    box(ctx, 11, 2, 3, 11, p.main);
    box(ctx, 15, 6, 3, 8, p.main);
    box(ctx, 2, 11, 5, 4, p.main);
    rect(ctx, 4, 3, 1, 7, p.light); rect(ctx, 8, 2, 1, 7, p.light);
    rect(ctx, 12, 4, 1, 6, p.light); rect(ctx, 8, 13, 5, 2, p.shade);
    rect(ctx, 9, 17, 4, 1, p.light);
    if (p.accent) rect(ctx, 10, 20, 3, 2, p.accent);
  }

  function drawHuman(ctx, p, variant) {
    box(ctx, 7, 1, 7, 7, p.accent);
    rect(ctx, 8, 2, 5, 2, p.shade);
    rect(ctx, 9, 4, 1, 1, CREAM); rect(ctx, 12, 4, 1, 1, CREAM);
    rect(ctx, 10, 6, 2, 1, DARK_ROSE);
    box(ctx, 6, 9, 9, 9, p.main);
    rect(ctx, 7, 10, 2, 6, p.light); rect(ctx, 13, 12, 1, 4, p.shade);
    box(ctx, 3, 10, 3, 8, p.accent);
    box(ctx, 15, 10, 3, 8, p.accent);
    rect(ctx, 7, 18, 3, 5, p.shade); rect(ctx, 12, 18, 3, 5, p.shade);
    rect(ctx, 6, 22, 5, 2, OUTLINE); rect(ctx, 12, 22, 5, 2, OUTLINE);
    if (variant === "math") {
      rect(ctx, 10, 11, 2, 1, CREAM); rect(ctx, 9, 13, 4, 1, CREAM);
      rect(ctx, 10, 15, 2, 1, CREAM);
    } else if (variant === "professor") {
      rect(ctx, 7, 3, 4, 2, CREAM); rect(ctx, 11, 3, 4, 2, CREAM);
      rect(ctx, 10, 11, 2, 5, CREAM);
    } else if (variant === "strong") {
      rect(ctx, 2, 9, 4, 5, p.main); rect(ctx, 15, 9, 4, 5, p.main);
      rect(ctx, 7, 9, 8, 3, p.light);
    }
  }

  function drawSnake(ctx, p, queen) {
    pixelLine(ctx, 3, 19, 4, 13, p.shade, 4);
    pixelLine(ctx, 4, 13, 8, 12, p.main, 4);
    pixelLine(ctx, 8, 12, 9, 18, p.main, 4);
    pixelLine(ctx, 9, 18, 14, 18, p.shade, 4);
    pixelLine(ctx, 14, 18, 16, 13, p.main, 4);
    box(ctx, 12, 4, 7, 7, p.main);
    rect(ctx, 14, 6, 4, 2, p.light); rect(ctx, 15, 9, 2, 1, DARK_ROSE);
    rect(ctx, 16, 6, 1, 1, CREAM); rect(ctx, 18, 6, 1, 1, OUTLINE);
    rect(ctx, 5, 14, 3, 2, p.light); rect(ctx, 10, 17, 3, 1, p.light);
    rect(ctx, 17, 11, 1, 3, p.accent);
    if (queen) {
      rect(ctx, 12, 1, 7, 2, GOLD); rect(ctx, 13, 0, 1, 2, CREAM);
      rect(ctx, 16, 0, 1, 2, CREAM); rect(ctx, 18, 0, 1, 2, CREAM);
      rect(ctx, 14, 2, 1, 2, p.shade); rect(ctx, 17, 2, 1, 2, p.shade);
    }
  }

  function drawSoap(ctx, p) {
    box(ctx, 3, 8, 14, 11, p.main);
    rect(ctx, 5, 9, 9, 2, p.light); rect(ctx, 5, 15, 10, 2, p.shade);
    rect(ctx, 7, 12, 2, 2, CREAM); rect(ctx, 12, 13, 2, 2, p.accent);
    rect(ctx, 13, 4, 3, 3, "#eaf8ef"); rect(ctx, 16, 2, 2, 2, "#b8dfe0");
    rect(ctx, 4, 4, 2, 2, "#eaf8ef");
    face(ctx, 12, 7, 12, 16, p);
  }

  function drawBrain(ctx, p) {
    rows(ctx, [[8,12],[5,15],[3,17],[2,18],[2,18],[3,17],[2,18],[3,17],[4,16],[5,15],[7,13],[8,12]], 6, p.main);
    rect(ctx, 5, 8, 4, 2, p.light); rect(ctx, 12, 7, 4, 2, p.light);
    rect(ctx, 4, 12, 3, 2, p.shade); rect(ctx, 13, 12, 3, 2, p.shade);
    rect(ctx, 8, 16, 4, 2, p.accent); rect(ctx, 8, 19, 4, 2, CREAM);
    face(ctx, 13, 7, 12, 17, p);
  }

  function drawMilk(ctx, p) {
    rows(ctx, [[8,12],[6,14],[5,15],[4,16],[4,16],[4,16],[4,16],[4,16],[4,16],[4,16],[4,16],[4,16],[4,16],[5,15],[5,15]], 5, p.main);
    rect(ctx, 8, 1, 5, 3, p.accent); rect(ctx, 9, 2, 3, 1, CREAM);
    rect(ctx, 6, 7, 8, 2, p.light); rect(ctx, 7, 11, 6, 5, CREAM);
    rect(ctx, 9, 12, 2, 3, p.accent); rect(ctx, 7, 18, 7, 2, p.shade);
    rect(ctx, 8, 21, 4, 1, p.shade);
  }

  function drawFart(ctx, p) {
    rows(ctx, [[8,12],[5,15],[3,17],[2,18],[1,18],[2,18],[3,17],[4,16],[6,14]], 8, p.main);
    rect(ctx, 5, 10, 5, 2, p.light); rect(ctx, 12, 13, 4, 2, p.shade);
    rect(ctx, 7, 15, 2, 1, p.accent); rect(ctx, 12, 16, 2, 1, p.accent);
    rect(ctx, 8, 5, 2, 2, p.light); rect(ctx, 14, 6, 3, 2, p.light);
    pixelLine(ctx, 9, 18, 8, 21, p.accent, 1); pixelLine(ctx, 12, 18, 14, 21, p.accent, 1);
  }

  function drawMosquito(ctx, p) {
    box(ctx, 9, 8, 3, 8, p.main);
    rect(ctx, 10, 4, 2, 5, p.accent);
    box(ctx, 9, 2, 4, 3, p.main);
    rect(ctx, 10, 3, 1, 1, CREAM);
    box(ctx, 3, 5, 6, 3, p.light); rect(ctx, 4, 6, 4, 1, CREAM);
    box(ctx, 12, 5, 6, 3, p.light); rect(ctx, 13, 6, 4, 1, CREAM);
    pixelLine(ctx, 9, 13, 4, 19, p.shade, 1); pixelLine(ctx, 11, 14, 16, 20, p.shade, 1);
    pixelLine(ctx, 10, 15, 9, 22, p.shade, 1); pixelLine(ctx, 11, 15, 13, 22, p.shade, 1);
    rect(ctx, 13, 9, 5, 1, p.accent);
  }

  function drawLion(ctx, p) {
    rows(ctx, [[8,12],[5,15],[3,17],[2,18],[2,18],[2,18],[3,17],[3,17],[4,16],[5,15],[6,14],[7,13]], 5, p.accent);
    rows(ctx, [[8,12],[6,14],[6,14],[7,13],[7,13],[8,12],[8,12]], 8, p.main);
    rect(ctx, 6, 10, 3, 2, p.light); rect(ctx, 12, 10, 3, 2, p.light);
    rect(ctx, 7, 13, 2, 2, OUTLINE); rect(ctx, 12, 13, 2, 2, OUTLINE);
    rect(ctx, 9, 16, 3, 2, p.shade); rect(ctx, 10, 18, 1, 2, OUTLINE);
    rect(ctx, 4, 7, 3, 3, GOLD); rect(ctx, 14, 7, 3, 3, GOLD);
    rect(ctx, 7, 20, 6, 2, p.shade);
  }

  function drawMonkey(ctx, p) {
    box(ctx, 3, 8, 5, 6, p.shade); box(ctx, 13, 8, 5, 6, p.shade);
    rows(ctx, [[8,12],[5,15],[4,16],[3,17],[3,17],[4,16],[5,15],[6,14],[7,13]], 5, p.main);
    rows(ctx, [[7,13],[6,14],[7,13],[8,12]], 10, p.light);
    rect(ctx, 6, 8, 3, 2, p.accent); rect(ctx, 13, 8, 2, 2, p.accent);
    face(ctx, 10, 7, 12, 15, p);
    rect(ctx, 9, 18, 3, 2, p.shade);
  }

  function drawElephant(ctx, p) {
    box(ctx, 2, 8, 6, 10, p.main); box(ctx, 13, 8, 6, 10, p.main);
    rows(ctx, [[8,12],[6,14],[5,15],[4,16],[4,16],[4,16],[5,15],[6,14],[7,13]], 5, p.main);
    rect(ctx, 6, 8, 2, 6, p.light); rect(ctx, 14, 8, 2, 6, p.light);
    rect(ctx, 10, 11, 2, 2, OUTLINE); rect(ctx, 15, 11, 2, 2, OUTLINE);
    pixelLine(ctx, 11, 14, 13, 18, p.shade, 3); pixelLine(ctx, 13, 18, 11, 22, p.shade, 3);
    rect(ctx, 5, 20, 4, 3, p.shade); rect(ctx, 13, 20, 4, 3, p.shade);
  }

  function drawCat(ctx, p) {
    pixelLine(ctx, 4, 10, 3, 2, p.shade, 4); pixelLine(ctx, 3, 2, 9, 7, p.shade, 3);
    pixelLine(ctx, 16, 10, 17, 2, p.shade, 4); pixelLine(ctx, 17, 2, 11, 7, p.shade, 3);
    rows(ctx, [[7,12],[5,14],[4,15],[3,16],[3,16],[3,16],[4,15],[5,14],[6,13],[7,12]], 6, p.main);
    rect(ctx, 5, 8, 3, 3, p.light); rect(ctx, 13, 8, 3, 3, p.light);
    rect(ctx, 7, 12, 2, 2, p.eye); rect(ctx, 13, 12, 2, 2, p.eye);
    rect(ctx, 10, 15, 2, 2, p.accent);
    rect(ctx, 6, 17, 3, 1, CREAM); rect(ctx, 13, 17, 3, 1, CREAM);
    pixelLine(ctx, 3, 15, 0, 14, p.light, 1); pixelLine(ctx, 16, 15, 19, 14, p.light, 1);
    rect(ctx, 8, 21, 4, 2, p.shade);
  }

  function drawElephantOrCar(ctx, p, isCar) {
    if (isCar) {
      rows(ctx, [[9,10],[7,12],[6,13],[5,14],[4,15],[3,16],[3,16],[3,16],[4,15],[4,15],[5,14],[6,13],[7,12]], 5, p.main);
      rect(ctx, 7, 7, 6, 3, p.light); rect(ctx, 7, 12, 6, 3, p.shade);
      rect(ctx, 2, 9, 2, 4, OUTLINE); rect(ctx, 16, 9, 2, 4, OUTLINE);
      rect(ctx, 8, 2, 4, 2, CREAM); rect(ctx, 7, 18, 6, 2, p.accent);
      rect(ctx, 6, 20, 2, 2, OUTLINE); rect(ctx, 13, 20, 2, 2, OUTLINE);
    }
  }

  function drawBodybuilder(ctx, p) {
    box(ctx, 7, 2, 7, 7, p.accent);
    rect(ctx, 8, 3, 5, 2, p.shade); rect(ctx, 9, 6, 1, 1, CREAM); rect(ctx, 12, 6, 1, 1, CREAM);
    box(ctx, 5, 10, 10, 9, p.main);
    box(ctx, 1, 10, 5, 6, p.main); box(ctx, 14, 10, 5, 6, p.main);
    rect(ctx, 7, 11, 3, 4, p.light); rect(ctx, 11, 11, 3, 4, p.shade);
    rect(ctx, 7, 19, 3, 4, p.shade); rect(ctx, 12, 19, 3, 4, p.shade);
    rect(ctx, 5, 22, 5, 2, OUTLINE); rect(ctx, 12, 22, 5, 2, OUTLINE);
  }

  function drawEye(ctx, p) {
    rows(ctx, [[9,10],[6,13],[3,16],[2,17],[1,18],[2,17],[3,16],[6,13],[9,10]], 7, p.light);
    rect(ctx, 4, 10, 12, 4, CREAM); rect(ctx, 8, 8, 5, 9, p.accent);
    rect(ctx, 9, 9, 3, 7, p.shade); rect(ctx, 10, 10, 2, 5, OUTLINE);
    rect(ctx, 6, 11, 2, 2, p.main); rect(ctx, 14, 11, 2, 2, p.main);
    rect(ctx, 4, 6, 4, 2, p.accent); rect(ctx, 13, 6, 4, 2, p.accent);
  }

  function drawBottle(ctx, p) {
    box(ctx, 8, 1, 5, 4, p.accent);
    rows(ctx, [[8,12],[7,13],[6,14],[4,16],[3,17],[3,17],[3,17],[3,17],[4,16],[4,16],[5,15],[5,15],[6,14],[7,13],[8,12]], 5, p.main);
    rect(ctx, 5, 10, 10, 3, p.light); rect(ctx, 6, 14, 8, 5, p.shade);
    rect(ctx, 8, 15, 4, 2, CREAM); rect(ctx, 9, 20, 3, 1, p.accent);
    rect(ctx, 10, 2, 1, 2, GOLD);
  }

  function drawCageBoss(ctx, p) {
    box(ctx, 3, 4, 14, 16, p.shade);
    rect(ctx, 5, 6, 10, 11, p.main);
    rect(ctx, 7, 8, 2, 2, CREAM); rect(ctx, 12, 8, 2, 2, CREAM);
    rect(ctx, 8, 12, 5, 2, p.accent); rect(ctx, 9, 15, 3, 1, p.light);
    for (let x = 4; x < 18; x += 4) rect(ctx, x, 3, 2, 18, p.light);
    rect(ctx, 2, 2, 16, 2, p.accent); rect(ctx, 2, 20, 16, 2, p.accent);
    rect(ctx, 8, 1, 4, 1, GOLD); rect(ctx, 8, 22, 4, 1, GOLD);
  }

  function drawGhostBoss(ctx, p) {
    rows(ctx, [[8,11],[6,13],[4,15],[3,16],[2,17],[2,17],[3,16],[3,16],[4,15],[4,15],[5,14],[6,13],[7,12],[8,11],[8,11],[7,12],[6,8],[12,14]], 3, p.main);
    rect(ctx, 5, 8, 11, 8, p.shade);
    rect(ctx, 7, 10, 2, 2, p.light); rect(ctx, 13, 10, 2, 2, p.light);
    rect(ctx, 8, 14, 2, 2, ROSE); rect(ctx, 11, 14, 2, 2, ROSE); rect(ctx, 14, 14, 2, 2, ROSE);
    rect(ctx, 4, 5, 3, 2, p.accent); rect(ctx, 14, 5, 3, 2, p.accent);
  }

  function buildSprite(type, variant) {
    const key = type + ":" + (variant || 0);
    if (spriteCache[key]) return spriteCache[key];
    const canvas = document.createElement("canvas");
    canvas.width = 20; canvas.height = 24;
    const ctx = canvas.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    const p = paletteFor(type, variant || 0);

    switch (type) {
      case "onion": drawOnion(ctx, p); break;
      case "pickle": drawPickle(ctx, p); break;
      case "hand":
      case "handBoss":
        drawHand(ctx, p);
        rect(ctx, 5, 20, 11, 3, type === "handBoss" ? GOLD : p.shade);
        if (type === "handBoss") { rect(ctx, 9, 20, 3, 2, ROSE); rect(ctx, 10, 21, 1, 1, CREAM); }
        break;
      case "crowd": drawHuman(ctx, p, "crowd"); break;
      case "snake": drawSnake(ctx, p, false); break;
      case "snakeQueenBoss": drawSnake(ctx, p, true); break;
      case "soap": drawSoap(ctx, p); break;
      case "migraine": drawBrain(ctx, p); break;
      case "milk": drawMilk(ctx, p); break;
      case "fart": drawFart(ctx, p); break;
      case "mosquito": drawMosquito(ctx, p); break;
      case "mathematician": drawHuman(ctx, p, "math"); break;
      case "zooLion": drawLion(ctx, p); break;
      case "zooMonkey": drawMonkey(ctx, p); break;
      case "zooElephant": drawElephant(ctx, p); break;
      case "bodybuilder": drawBodybuilder(ctx, p); break;
      case "professor": drawHuman(ctx, p, "professor"); break;
      case "uber": drawElephantOrCar(ctx, p, true); break;
      case "astigmatismo": drawEye(ctx, p); break;
      case "bananinhaBoss": drawBottle(ctx, p); break;
      case "tsukiBoss": drawCat(ctx, p); break;
      case "claustrophobiaBoss": drawCageBoss(ctx, p); break;
      case "ignoradorBoss": drawGhostBoss(ctx, p); break;
      default: drawHuman(ctx, p, "crowd");
    }
    spriteCache[key] = canvas;
    return canvas;
  }

  function setSpriteAssets(sources) {
    if (!sources) return;
    Object.keys(sources).forEach(function (type) {
      const src = sources[type];
      if (!src) return;
      const current = spriteImages[type];
      if (current && current._battleSpriteSource === src) return;
      const image = new Image();
      image.decoding = "async";
      image._battleSpriteSource = src;
      image.onload = function () { spriteImages[type] = image; };
      image.onerror = function () {
        if (spriteImages[type] === image) delete spriteImages[type];
      };
      spriteImages[type] = image;
      image.src = src;
    });
  }

  function bossColor(type) {
    const colors = {
      bananinhaBoss: "#e8b865", handBoss: "#e59b89", tsukiBoss: "#e88caf",
      snakeQueenBoss: "#a9ce79", claustrophobiaBoss: "#b7a1de",
      ignoradorBoss: "#d88db4"
    };
    return colors[type] || GOLD;
  }

  function drawBossAura(ctx, side, time, color) {
    ctx.save();
    ctx.rotate(time * .42);
    ctx.globalAlpha = .38;
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.setLineDash([Math.max(7, side * .11), Math.max(4, side * .055)]);
    ctx.lineDashOffset = -time * 24;
    ctx.beginPath();
    ctx.ellipse(0, 0, side * .66, side * .48, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = .7;
    for (let i = 0; i < 6; i++) {
      const angle = i * Math.PI / 3;
      const x = Math.cos(angle) * side * .65;
      const y = Math.sin(angle) * side * .48;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle + Math.PI / 4);
      ctx.fillStyle = i % 2 ? CREAM : color;
      ctx.fillRect(-3, -3, 6, 6);
      ctx.restore();
    }
    ctx.restore();
  }

  function drawEnemy(ctx, enemy, camX, camY, game) {
    if (!enemy || enemy.dead) return;
    const type = enemy.type || "crowd";
    const time = game ? game.elapsed : 0;
    const phase = enemy.phase || 0;
    const image = spriteImages[type];
    const hasArt = !!(image && image.complete && image.naturalWidth > 0);
    const sprite = hasArt ? image : buildSprite(type, type === "crowd" ? (enemy.variant || 0) : 0);
    const size = enemy.boss
      ? Math.max(108, Math.min(148, (enemy.r || 34) * 3.45))
      : Math.max(46, Math.min(70, (enemy.r || 18) * 2.65));
    const width = hasArt ? size : size * .84;
    const height = hasArt ? size : size * 1.0;
    const x = enemy.x - camX;
    const bob = Math.sin(phase + time * (type === "mosquito" ? 5 : 2.6)) * (enemy.boss ? 2.8 : 1.8);
    const breathe = 1 + Math.sin(time * 3.1 + phase) * (enemy.boss ? .026 : .018);
    const sideSway = type === "snake" ? Math.sin(time * 3.8 + phase) * .045 :
      type === "mosquito" ? Math.sin(time * 13 + phase) * .10 : 0;
    const y = enemy.y - camY + bob;
    const angle = type === "hand" || type === "crowd"
      ? Math.atan2(game.player.y - enemy.y, game.player.x - enemy.x) + Math.PI / 2
      : type === "snake" ? Math.atan2(game.player.y - enemy.y, game.player.x - enemy.x)
      : sideSway;

    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    if (enemy.boss) drawBossAura(ctx, size, time + phase, bossColor(type));
    ctx.fillStyle = "rgba(42,31,39,.24)";
    ctx.beginPath();
    ctx.ellipse(0, size * .40, size * (enemy.boss ? .39 : .34), enemy.boss ? 7 : 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.rotate(angle);
    ctx.scale(breathe, 1 / breathe);
    if (type === "mosquito") ctx.scale(1 + Math.sin(time * 18 + phase) * .035, 1 - Math.sin(time * 18 + phase) * .035);

    const halfW = width / 2, halfH = height / 2;
    ctx.fillStyle = enemy.boss ? "#392b35" : "#392d32";
    ctx.beginPath();
    ctx.roundRect(-halfW - 3, -halfH - 3, width + 6, height + 6, enemy.boss ? 15 : 11);
    ctx.fill();

    ctx.fillStyle = enemy.boss ? "#f2d5a7" : "#e9d4bd";
    ctx.beginPath();
    ctx.roundRect(-halfW, -halfH, width, height, enemy.boss ? 12 : 9);
    ctx.fill();
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(-halfW + 2, -halfH + 2, width - 4, height - 4, enemy.boss ? 10 : 7);
    ctx.clip();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    if (hasArt) {
      ctx.drawImage(sprite, -halfW + 2, -halfH + 2, width - 4, height - 4);
    } else {
      const contain = Math.min((width - 12) / sprite.width, (height - 12) / sprite.height);
      const sw = sprite.width * contain, sh = sprite.height * contain;
      ctx.drawImage(sprite, -sw / 2, -sh / 2, sw, sh);
    }
    ctx.restore();

    ctx.lineWidth = enemy.boss ? 3 : 2;
    ctx.strokeStyle = enemy.boss ? bossColor(type) : "#4a3439";
    ctx.beginPath();
    ctx.roundRect(-halfW, -halfH, width, height, enemy.boss ? 12 : 9);
    ctx.stroke();
    ctx.fillStyle = "#fff0d9";
    ctx.globalAlpha = .82;
    ctx.fillRect(-halfW + 7, -halfH + 5, Math.max(5, width * .13), 2);
    ctx.globalAlpha = 1;

    if (enemy.boss) {
      const glint = Math.sin(time * 6 + phase);
      ctx.fillStyle = CREAM;
      ctx.globalAlpha = .85;
      ctx.fillRect(halfW - 12, -halfH + 7 + glint * 2, 4, 4);
      ctx.fillStyle = bossColor(type);
      ctx.fillRect(-halfW + 8, halfH - 10, 5, 5);
      ctx.globalAlpha = 1;
    }

    if (enemy.markedUntil > time) {
      ctx.save();
      ctx.rotate(-time * 1.8);
      ctx.strokeStyle = ROSE;
      ctx.lineWidth = 3;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.roundRect(-halfW - 7, -halfH - 7, width + 14, height + 14, 14);
      ctx.stroke();
      ctx.restore();
    }
    if (enemy.rhinitisUntil > time || enemy.bleedUntil > time) {
      const statusColor = enemy.rhinitisUntil > time ? "#a9cc78" : "#dc7183";
      ctx.fillStyle = "#3b2b33";
      ctx.beginPath();
      ctx.arc(halfW - 2, -halfH + 3, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = statusColor;
      ctx.beginPath();
      ctx.arc(halfW - 2, -halfH + 3, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    if (enemy.hitFlashUntil > time) {
      ctx.globalCompositeOperation = "screen";
      ctx.globalAlpha = .48;
      ctx.fillStyle = "#fff1df";
      ctx.beginPath();
      ctx.roundRect(-halfW + 2, -halfH + 2, width - 4, height - 4, 8);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawGroundTexture(ctx, width, height, camX, camY, mapId) {
    const palettes = {
      beach: ["#fff0d4","#d7ab98","#e7bdc0","#b78d7d"],
      snow: ["#f3f4e9","#a9c8d8","#c8c6e2","#7e9eaf"],
      farm: ["#d4d69b","#87ac72","#b8c58b","#5e855c"],
      restaurant: ["#e3c39a","#a98260","#d9a78c","#765440"],
      zoo: ["#c8d79b","#7da36d","#a9c18b","#557b50"],
      gym: ["#c7c2cb","#85858c","#b4a3bb","#55515e"]
    };
    const colors = palettes[mapId] || palettes.beach;
    const step = 24;
    const startX = Math.floor(camX / step) * step - step;
    const startY = Math.floor(camY / step) * step - step;
    ctx.save();
    ctx.globalAlpha = .17;
    for (let wx = startX; wx < camX + width + step; wx += step) {
      for (let wy = startY; wy < camY + height + step; wy += step) {
        const seedValue = Math.sin(wx * .071 + wy * .113 + 17.3) * 43758.5453;
        const seed = seedValue - Math.floor(seedValue);
        if (seed < .69) continue;
        const sx = Math.round((wx - camX + seed * 7) / 4) * 4;
        const sy = Math.round((wy - camY + (1 - seed) * 7) / 4) * 4;
        ctx.fillStyle = colors[Math.floor(seed * colors.length) % colors.length];
        rect(ctx, sx, sy, seed > .95 ? 6 : 4, seed > .9 ? 4 : 3, ctx.fillStyle);
        if (seed > .94) {
          ctx.fillStyle = colors[(Math.floor(seed * 11) + 1) % colors.length];
          rect(ctx, sx + 5, sy + 3, 3, 2, ctx.fillStyle);
        }
      }
    }
    ctx.restore();
  }

  function drawProjectileAccent(ctx, shot, camX, camY) {
    if (!shot) return;
    const x = shot.x - camX, y = shot.y - camY;
    const angle = Math.atan2(shot.vy || 0, shot.vx || 1);
    const time = shot.phase || 0;
    const palettes = {
      note: ["#f5d5df", "#fff1d7", "#b96b91"],
      tennis: ["#dce57d", "#fff0bd", "#8eae55"],
      venom: ["#a6ce79", "#e8f1ad", "#5d8748"],
      kunai: ["#d7dce4", "#fff3dc", "#8c8797"],
      zoltraak: ["#c7b8ef", "#fff2fa", "#8374be"],
      hairPellet: ["#e6c8ad", "#fff0d9", "#9d7466"]
    };
    const p = palettes[shot.type] || ["#e6a1b5", "#fff0d8", "#8c5b75"];
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    if (typeof shot.prevX === "number" && typeof shot.prevY === "number") {
      const dx = shot.prevX - shot.x, dy = shot.prevY - shot.y;
      const distance = Math.min(42, Math.hypot(dx, dy));
      for (let i = 1; i <= 5; i++) {
        const t = i / 6;
        const px = Math.round((-distance * t) / 3) * 3;
        const py = Math.round((dy / Math.max(1, Math.abs(dx) + Math.abs(dy))) * distance * t / 3) * 3;
        rect(ctx, px, py, i < 3 ? 4 : 3, i < 3 ? 4 : 3, p[i % p.length]);
      }
    }

    if (shot.type === "note") {
      rect(ctx, -6, -7, 3, 9, p[2]);
      rect(ctx, -3, -7, 8, 3, p[0]);
      rect(ctx, 3, -7, 3, 8, p[0]);
      rect(ctx, -7, 1, 6, 4, p[0]);
      rect(ctx, 2, 0, 6, 4, p[1]);
      rect(ctx, -1, -12, 3, 3, p[1]);
    } else if (shot.type === "tennis" || shot.type === "pingpong") {
      ctx.strokeStyle = p[1]; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, 0, 11 + Math.sin(time * 8) * 2, -.95, .95); ctx.stroke();
      rect(ctx, -15, -3, 4, 3, p[0]); rect(ctx, -22, 2, 3, 3, p[1]);
    } else if (shot.type === "venom") {
      rect(ctx, -13, -4, 5, 5, p[0]); rect(ctx, -19, 2, 3, 3, p[1]);
      rect(ctx, 5, -8, 3, 3, p[1]); rect(ctx, 8, 5, 4, 3, p[2]);
      ctx.strokeStyle = p[0]; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-10, 0); ctx.lineTo(-20, -5); ctx.lineTo(-27, -2); ctx.stroke();
    } else if (shot.type === "kunai") {
      ctx.strokeStyle = p[1]; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-15, 0); ctx.lineTo(-25, 0); ctx.moveTo(-9, -7); ctx.lineTo(-14, -12); ctx.moveTo(-9, 7); ctx.lineTo(-14, 12); ctx.stroke();
      rect(ctx, 5, -2, 5, 2, p[0]);
    } else if (shot.type === "zoltraak") {
      ctx.strokeStyle = p[0]; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, 0, 18 + Math.sin(time * 10) * 2, -.65, .65); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, 25, 2.1, 2.8); ctx.stroke();
      for (let i = 0; i < 4; i++) {
        const a = i * Math.PI / 2 + time * .8;
        rect(ctx, Math.cos(a) * 24 - 2, Math.sin(a) * 24 - 2, 4, 4, p[1]);
      }
    } else if (shot.type === "hairPellet") {
      ctx.strokeStyle = p[0]; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(-22, -4); ctx.quadraticCurveTo(-10, -10, 0, -1); ctx.quadraticCurveTo(9, 7, 20, 1); ctx.stroke();
      ctx.strokeStyle = p[1]; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(-18, 4); ctx.quadraticCurveTo(-5, -2, 7, 6); ctx.stroke();
    } else {
      rect(ctx, -10, -3, 4, 4, p[0]); rect(ctx, 6, 4, 3, 3, p[1]);
    }
    ctx.restore();
  }

  function drawEffectAccent(ctx, effect, camX, camY, game) {
    if (!effect || !effect.type) return;
    const supported = [
      "impactWave","waterSlash","waterRing","lily","shellWave","barbieStomp","tennisSplash",
      "bottleImpact","saltCrit","tsukiScratch","rose","rageScream","special_barbie",
      "special_letisla","special_xoxo","avocadoHit","monkeyPoopHit","medkit","wearableDinosaur"
    ];
    if (supported.indexOf(effect.type) < 0) return;
    const progress = Math.max(0, Math.min(1, 1 - effect.life / Math.max(.001, effect.max || 1)));
    const fade = Math.max(0, 1 - progress * .88);
    const pulse = 1 + Math.sin((game ? game.elapsed : 0) * 11) * .05;
    const radius = Math.max(16, Math.min(160, effect.radius || 36)) * (.42 + progress * .58);
    const x = effect.x - camX, y = effect.y - camY;
    const palettes = {
      impactWave: ["#eaa5b7","#fff0d8","#9e526f"],
      waterSlash: ["#8ed9dc","#e8fff0","#397d9b"],
      waterRing: ["#8ed9dc","#e8fff0","#397d9b"],
      lily: ["#b3eadc","#f3fff0","#6daaa2"],
      shellWave: ["#dfc8a0","#fff2da","#8d6e65"],
      barbieStomp: ["#ee8fbd","#fff0dc","#a64c7e"],
      special_barbie: ["#ed90bd","#fff2db","#a34b7d"],
      tennisSplash: ["#dbe58d","#fff3c2","#7b9b55"],
      bottleImpact: ["#de9b82","#fff0d4","#8e5148"],
      saltCrit: ["#f0cc81","#fff6da","#ab7e43"],
      tsukiScratch: ["#d78da3","#fff0e0","#59414c"],
      rose: ["#df83a7","#ffe1e8","#963e67"],
      rageScream: ["#eaa2bc","#fff0d8","#8e476a"],
      special_letisla: ["#ee7eaa","#fff0dc","#8c315f"],
      special_xoxo: ["#ef9fc8","#fff0e5","#a84d83"],
      avocadoHit: ["#afd17b","#eff5c4","#5e8748"],
      monkeyPoopHit: ["#a9835b","#efcf9e","#5c3d2e"],
      medkit: ["#e8b9a6","#fff3dc","#a34d59"],
      wearableDinosaur: ["#a9c77d","#f0edc8","#597e50"]
    };
    const p = palettes[effect.type] || palettes.impactWave;
    const chip = function(px, py, size, color) { rect(ctx, Math.round(px), Math.round(py), size, size, color); };
    const spark = function(px, py, size, color) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(px, py - size);
      ctx.lineTo(px + size * .32, py - size * .32);
      ctx.lineTo(px + size, py);
      ctx.lineTo(px + size * .32, py + size * .32);
      ctx.lineTo(px, py + size);
      ctx.lineTo(px - size * .32, py + size * .32);
      ctx.lineTo(px - size, py);
      ctx.lineTo(px - size * .32, py - size * .32);
      ctx.closePath();
      ctx.fill();
    };
    ctx.save();
    ctx.translate(x, y);
    ctx.globalAlpha = fade;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    if (effect.type === "impactWave" || effect.type === "shellWave") {
      ctx.strokeStyle = p[0]; ctx.lineWidth = effect.type === "shellWave" ? 5 : 4;
      ctx.beginPath(); ctx.ellipse(0, 0, radius * pulse, radius * .58 * pulse, 0, .08, Math.PI * 1.9); ctx.stroke();
      ctx.strokeStyle = p[1]; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(0, 0, radius * .78, radius * .4, 0, Math.PI, Math.PI * 2); ctx.stroke();
      for (let i = 0; i < 10; i++) {
        const a = i * Math.PI * 2 / 10 + progress * .35;
        const d = radius * (i % 2 ? .9 : 1.12);
        chip(Math.cos(a) * d, Math.sin(a) * d * .58, i % 3 ? 4 : 6, i % 2 ? p[0] : p[2]);
      }
    } else if (effect.type === "waterSlash" || effect.type === "waterRing" || effect.type === "lily") {
      ctx.strokeStyle = p[0]; ctx.lineWidth = 4;
      for (let i = 0; i < 3; i++) {
        const angle = i * Math.PI * 2 / 3 + progress * 1.8;
        ctx.save(); ctx.rotate(angle);
        ctx.beginPath(); ctx.ellipse(radius * .28, 0, radius * .78, radius * .25, -.18, -.8, 1.0); ctx.stroke();
        ctx.restore();
      }
      for (let i = 0; i < 8; i++) {
        const a = i * Math.PI / 4 - progress;
        chip(Math.cos(a) * radius * .94, Math.sin(a) * radius * .58, i % 2 ? 4 : 6, p[i % 3]);
      }
    } else if (effect.type === "barbieStomp" || effect.type === "special_barbie") {
      ctx.strokeStyle = p[0]; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.ellipse(0, 0, radius * .9, radius * .54, 0, .12, Math.PI * 1.8); ctx.stroke();
      for (let i = 0; i < 8; i++) {
        const a = i * Math.PI / 4 + progress * .6;
        const px = Math.cos(a) * radius, py = Math.sin(a) * radius * .58;
        spark(px, py, i % 2 ? 6 : 9, i % 2 ? p[1] : p[0]);
      }
      chip(-radius * .17, -radius * .72, 5, p[2]);
      chip(radius * .25, -radius * .76, 5, p[2]);
    } else if (effect.type === "tennisSplash") {
      ctx.strokeStyle = p[0]; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(0, 0, radius * .76, -.3, Math.PI * 1.3); ctx.stroke();
      ctx.strokeStyle = p[1]; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, 0, radius * .48, Math.PI * .1, Math.PI * 1.5); ctx.stroke();
      for (let i = 0; i < 7; i++) {
        const a = i * Math.PI * 2 / 7 + progress;
        chip(Math.cos(a) * radius, Math.sin(a) * radius, 4, i % 2 ? p[0] : p[1]);
      }
    } else if (effect.type === "bottleImpact") {
      for (let i = 0; i < 9; i++) {
        const a = i * Math.PI * 2 / 9 + progress * .8;
        const d = radius * (.6 + (i % 3) * .14);
        ctx.save(); ctx.translate(Math.cos(a) * d, Math.sin(a) * d); ctx.rotate(a);
        ctx.fillStyle = i % 2 ? p[0] : p[1];
        ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(4, 1); ctx.lineTo(1, 7); ctx.lineTo(-3, 2); ctx.closePath(); ctx.fill();
        ctx.restore();
      }
    } else if (effect.type === "saltCrit" || effect.type === "medkit") {
      for (let i = 0; i < 12; i++) {
        const a = i * Math.PI / 6 + progress * .5;
        const d = radius * (.65 + (i % 2) * .25);
        spark(Math.cos(a) * d, Math.sin(a) * d * .65, i % 3 ? 5 : 8, i % 2 ? p[0] : p[1]);
      }
      if (effect.type === "medkit") {
        ctx.fillStyle = p[2]; ctx.fillRect(-5, -13, 10, 26); ctx.fillRect(-13, -5, 26, 10);
      }
    } else if (effect.type === "tsukiScratch") {
      ctx.rotate(effect.angle || 0);
      for (let i = 0; i < 3; i++) {
        ctx.strokeStyle = i === 1 ? p[1] : p[0];
        ctx.lineWidth = i === 1 ? 5 : 3;
        ctx.beginPath(); ctx.moveTo(-radius * .48, -radius * .4 + i * radius * .3);
        ctx.quadraticCurveTo(-radius * .06, -radius * .08 + i * radius * .3, radius * .48, -radius * .32 + i * radius * .3);
        ctx.stroke();
      }
    } else if (effect.type === "rose" || effect.type === "special_xoxo") {
      for (let i = 0; i < 9; i++) {
        const a = i * Math.PI * 2 / 9 + progress * (effect.type === "rose" ? 2 : -1.5);
        const px = Math.cos(a) * radius * (.55 + (i % 2) * .3);
        const py = Math.sin(a) * radius * .48;
        if (effect.type === "rose") {
          ctx.save(); ctx.translate(px, py); ctx.rotate(a);
          ctx.fillStyle = p[0]; ctx.beginPath(); ctx.ellipse(0, 0, 7, 3.5, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = p[1]; ctx.fillRect(-2, -1, 4, 2); ctx.restore();
        } else {
          ctx.save(); ctx.translate(px, py); ctx.scale(.5, .5);
          ctx.fillStyle = p[0]; ctx.beginPath(); ctx.moveTo(0, 8); ctx.bezierCurveTo(-18, -4, -11, -18, 0, -8); ctx.bezierCurveTo(11, -18, 18, -4, 0, 8); ctx.fill();
          ctx.restore();
        }
      }
    } else if (effect.type === "rageScream" || effect.type === "special_letisla") {
      const direction = effect.angle || 0;
      ctx.rotate(direction);
      ctx.strokeStyle = p[0]; ctx.lineWidth = 5;
      for (let i = 0; i < 4; i++) {
        const start = radius * (.2 + i * .11);
        ctx.beginPath(); ctx.moveTo(start, -radius * (.38 + i * .05)); ctx.lineTo(start + radius * .55, 0); ctx.lineTo(start, radius * (.38 + i * .05)); ctx.stroke();
      }
      for (let i = 0; i < 8; i++) chip(Math.cos(i * Math.PI / 4) * radius, Math.sin(i * Math.PI / 4) * radius * .6, 4, p[1]);
    } else if (effect.type === "avocadoHit" || effect.type === "monkeyPoopHit" || effect.type === "wearableDinosaur") {
      for (let i = 0; i < 12; i++) {
        const a = i * Math.PI / 6 + progress;
        const d = radius * (.68 + (i % 2) * .3);
        chip(Math.cos(a) * d, Math.sin(a) * d * .62, i % 3 ? 5 : 7, i % 2 ? p[0] : p[1]);
      }
      if (effect.type === "avocadoHit") {
        ctx.fillStyle = p[2]; ctx.beginPath(); ctx.ellipse(0, 0, 10, 7, -.3, 0, Math.PI * 2); ctx.fill();
      } else if (effect.type === "wearableDinosaur") {
        ctx.strokeStyle = p[2]; ctx.lineWidth = 6; ctx.beginPath(); ctx.ellipse(0, 0, radius * .66, radius * .42, 0, 0, Math.PI * 2); ctx.stroke();
      }
    }
    ctx.restore();
  }

  root.BattlePixelArt = {
    setSpriteAssets: setSpriteAssets,
    drawEnemy: drawEnemy,
    drawGroundTexture: drawGroundTexture,
    drawProjectileAccent: drawProjectileAccent,
    drawEffectAccent: drawEffectAccent,
    getBuffer: function (game, width, height) {
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(width));
      canvas.height = Math.max(1, Math.round(height));
      const ctx = canvas.getContext("2d", { alpha: false });
      return { canvas: canvas, ctx: ctx, scaleX: 1, scaleY: 1 };
    }
  };
})(window);
