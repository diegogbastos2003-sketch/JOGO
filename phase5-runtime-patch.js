/* Phase 5 runtime patch: sprites, per-enemy motion, hit/death response and hostile projectiles.
   It patches the source before the game initializes, preserving the original combat rules. */
(function () {
  "use strict";
  const xhr = new XMLHttpRequest();
  xhr.open("GET", "./game.js?phase5-runtime-source=20270101b", false);
  xhr.send(null);
  if (xhr.status < 200 || xhr.status >= 300) throw new Error("Fase 5: não foi possível carregar game.js (" + xhr.status + ").");
  let source = xhr.responseText;
  if (source.indexOf("ENEMY_MOTION_PROFILES") !== -1) { new Function(source)(); return; }

  function replaceOne(pattern, replacement, label) {
    const next = source.replace(pattern, replacement);
    if (next === source) throw new Error("Fase 5: ponto de integração não encontrado: " + label);
    source = next;
  }

  const spriteBlock = String.raw`  const enemyCombatSpriteCache = Object.create(null);

  function getEnemyCombatSprite(id) {
    if (!id) return null;
    const isCommon = MONSTER_ICON_ORDER.indexOf(id) >= 0;
    const isZooLion = id === "zooLion";
    const isElite = ELITE_ENEMY_ICON_ORDER.indexOf(id) >= 0;
    if (!isCommon && !isZooLion && !isElite) return null;
    if (isCommon && !monsterIconSheetRequested) preloadMonsterIconSheet();
    if (isZooLion && !zooLionIconRequested) preloadZooLionIcon();
    if (isElite && !eliteEnemyIconSheetRequested) preloadEliteEnemyIconSheet();
    const source = isElite ? eliteEnemyIconSprites[id] : monsterIconSprites[id];
    if (!source) return null;
    let sprite = enemyCombatSpriteCache[id];
    if (!sprite || sprite._enemySpriteSource !== source) {
      sprite = new Image();
      sprite.decoding = "async";
      sprite._enemySpriteSource = source;
      sprite.src = source;
      enemyCombatSpriteCache[id] = sprite;
    }
    return sprite.complete && sprite.naturalWidth > 0 ? sprite : null;
  }

  function drawEnemyDeathSpriteEffect(ctx, effect, progress) {
    const sprite = getEnemyCombatSprite(effect.spriteId);
    const alpha = Math.max(0, 1 - progress);
    const size = Math.max(30, (effect.radius || 14) * 2.65 * (effect.sizeMultiplier || 1));
    const scale = 1 + progress * .12 - progress * progress * .48;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(0, -progress * 7);
    ctx.rotate((effect.phase || 0) * progress * .18);
    ctx.scale(scale, scale);
    if (sprite) ctx.drawImage(sprite, -size / 2, -size / 2, size, size);
    else {
      ctx.fillStyle = "rgba(245,190,212," + (.72 * alpha) + ")";
      ctx.beginPath();
      ctx.arc(0, 0, (effect.radius || 14) * (1 - progress * .3), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = (1 - progress) * .72;
    ctx.strokeStyle = "#f4c3d9";
    ctx.lineWidth = 2.2 * (1 - progress * .35);
    ctx.shadowColor = "#f8d9e8";
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.arc(0, 0, (effect.radius || 14) * (.7 + progress * 1.15), 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 6; i++) {
      const angle = i * Math.PI / 3 + (effect.phase || 0);
      const distance = (effect.radius || 14) * (.55 + progress * 1.25);
      ctx.fillStyle = i % 2 ? "#f8d9e8" : "#f4c3d9";
      ctx.beginPath();
      ctx.arc(Math.cos(angle) * distance, Math.sin(angle) * distance, 2.2 * (1 - progress), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

` ;

  const motionBlock = String.raw`  const ENEMY_MOTION_PROFILES = Object.freeze({
    hand:{frequency:8,bob:2.5,tilt:.075,squash:.035}, onion:{frequency:7.1,bob:3,tilt:.052,squash:.055},
    pickle:{frequency:5.2,bob:1.8,tilt:.105,squash:.025}, crowd:{frequency:10.5,bob:2.5,tilt:.025,squash:.035},
    snake:{frequency:7.8,bob:1.7,tilt:.095,squash:.018}, soap:{frequency:4.8,bob:2.2,tilt:.12,squash:.025},
    migraine:{frequency:4.1,bob:1.5,tilt:.035,squash:.06}, milk:{frequency:6.7,bob:2.6,tilt:.045,squash:.045},
    fart:{frequency:5,bob:2.4,tilt:.035,squash:.075}, mosquito:{frequency:14,bob:1.35,tilt:.115,squash:.02},
    mathematician:{frequency:5.6,bob:1.8,tilt:.04,squash:.025}, uber:{frequency:3.2,bob:.8,tilt:.018,squash:.012},
    astigmatismo:{frequency:6.2,bob:1.3,tilt:.065,squash:.05}, professor:{frequency:5.5,bob:1.9,tilt:.048,squash:.025},
    zooMonkey:{frequency:9,bob:3,tilt:.105,squash:.06}, zooElephant:{frequency:3.4,bob:1.9,tilt:.035,squash:.045},
    bodybuilder:{frequency:4.1,bob:1.6,tilt:.035,squash:.065}, bananinhaBoss:{frequency:4.2,bob:2.9,tilt:.065,squash:.045},
    handBoss:{frequency:5,bob:2.3,tilt:.115,squash:.035}, tsukiBoss:{frequency:7.4,bob:2.9,tilt:.085,squash:.075},
    snakeQueenBoss:{frequency:4.5,bob:2.2,tilt:.105,squash:.025}, claustrophobiaBoss:{frequency:2.7,bob:1.45,tilt:.045,squash:.075},
    ignoradorBoss:{frequency:3.5,bob:1.2,tilt:.05,squash:.025}, zooLion:{frequency:4.3,bob:2.1,tilt:.07,squash:.04}
  });
  const DEFAULT_ENEMY_MOTION = Object.freeze({frequency:6.2,bob:1.8,tilt:.04,squash:.025});

  function drawEnemyCombatAura(ctx,enemy,size,phase) {
    const colors={bananinhaBoss:"#e8b36c",handBoss:"#e8a0bd",tsukiBoss:"#d8b0f0",snakeQueenBoss:"#a9cd78",claustrophobiaBoss:"#b9a5d6",ignoradorBoss:"#d5a4b8"};
    const elite=ELITE_ENEMY_ICON_ORDER.indexOf(enemy.type)>=0;
    if(!enemy.boss&&!elite)return;
    const color=colors[enemy.type]||(enemy.type==="zooElephant"?"#b5c9d1":"#e6adbd");
    const pulse=.5+.5*Math.sin(game.elapsed*(enemy.boss?3.2:2.5)+phase);
    ctx.save();ctx.globalAlpha=enemy.boss?.12+pulse*.09:.065+pulse*.045;
    ctx.strokeStyle=color;ctx.lineWidth=enemy.boss?2.2:1.6;ctx.shadowColor=color;ctx.shadowBlur=enemy.boss?15:8;
    ctx.beginPath();ctx.ellipse(0,size*.29,size*(.49+pulse*.025),size*.16,0,0,Math.PI*2);ctx.stroke();
    if(enemy.boss)for(let i=0;i<3;i++){
      const a=game.elapsed*(.48+i*.05)+phase+i*Math.PI*2/3;
      ctx.globalAlpha=.2+pulse*.2;ctx.fillStyle=color;ctx.beginPath();
      ctx.arc(Math.cos(a)*size*.52,Math.sin(a*1.15)*size*.31,1.8+pulse*.8,0,Math.PI*2);ctx.fill();
    }
    ctx.restore();
  }

  function drawEnemyCombatSprite(ctx,enemy,sizeMultiplier) {
    const sprite=getEnemyCombatSprite(enemy.type);
    if(!sprite)return false;
    const phase=Number.isFinite(enemy.phase)?enemy.phase:0;
    const profile=ENEMY_MOTION_PROFILES[enemy.type]||DEFAULT_ENEMY_MOTION;
    const t=game.elapsed,gait=Math.sin(t*profile.frequency+phase),breathing=Math.sin(t*3.15+phase*.7);
    const hit=enemy.hitUntil>t?Math.max(0,Math.min(1,(enemy.hitUntil-t)/.16)):0;
    const recoil=hit>0?Math.sin((1-hit)*Math.PI):0,hitAngle=Number.isFinite(enemy.hitAngle)?enemy.hitAngle:0;
    const size=Math.max(30,(enemy.r||14)*2.65*(sizeMultiplier||1));
    ctx.save();
    ctx.translate(Math.cos(hitAngle)*recoil*2.5,gait*profile.bob+Math.sin(hitAngle)*recoil*2.5-hit*.7);
    ctx.rotate(gait*profile.tilt+recoil*.065);
    const squash=gait*profile.squash;
    ctx.scale((1+squash*.16)*(1-hit*.105),(1-squash*.12)*(1+breathing*.01+hit*.08));
    drawEnemyCombatAura(ctx,enemy,size,phase);
    if(hit>.01&&"filter" in ctx)ctx.filter="brightness("+(1+hit*.78)+") saturate("+(1-hit*.42)+")";
    ctx.drawImage(sprite,-size/2,-size/2,size,size);
    if(enemy.type==="soap"){
      ctx.save();ctx.globalAlpha=.24+.12*(.5+.5*Math.sin(t*5+phase));ctx.strokeStyle="#effffb";ctx.lineWidth=1.4;ctx.shadowColor="#baf4ed";ctx.shadowBlur=6;
      for(let i=0;i<2;i++){const a=t*2.1+phase+i*Math.PI;ctx.beginPath();ctx.arc(Math.cos(a)*size*.33,Math.sin(a*1.4)*size*.27-size*.12,size*(.035+i*.009),0,Math.PI*2);ctx.stroke();}
      ctx.restore();
    } else if(enemy.type==="migraine"||enemy.type==="astigmatismo"){
      const pulse=.5+.5*Math.sin(t*7+phase);ctx.save();ctx.globalAlpha=.1+pulse*.12;
      ctx.strokeStyle=enemy.type==="migraine"?"#bd9cdb":"#9bcbd0";ctx.lineWidth=1.5;
      ctx.beginPath();ctx.ellipse(0,0,size*(.51+pulse*.025),size*(.47+pulse*.025),0,0,Math.PI*2);ctx.stroke();ctx.restore();
    } else if(enemy.type==="professor"||enemy.type==="bodybuilder"){
      const sparkle=.5+.5*Math.sin(t*5.4+phase);ctx.save();ctx.globalAlpha=sparkle*.45;
      ctx.strokeStyle=enemy.type==="professor"?"#f7e6a7":"#f3c1d0";ctx.lineWidth=1.4;
      ctx.beginPath();ctx.moveTo(size*.29,-size*.34);ctx.lineTo(size*.29,-size*.25);ctx.moveTo(size*.245,-size*.295);ctx.lineTo(size*.335,-size*.295);ctx.stroke();ctx.restore();
    }
    ctx.restore();
    if(hit>.08){ctx.save();ctx.globalAlpha=hit*.52;ctx.strokeStyle="#fff0d8";ctx.lineWidth=2;ctx.shadowColor="#fff0d8";ctx.shadowBlur=9;
      ctx.beginPath();ctx.ellipse(0,0,(enemy.r||14)*1.18,(enemy.r||14)*1.08,0,0,Math.PI*2);ctx.stroke();ctx.restore();}
    return true;
  }

  function drawEnemyAttackTelegraph(ctx,enemy) {
    let target=null,windup=0,duration=0,color="#a7c879";
    if(enemy.type==="snake"&&enemy.spitWindup>0){target=enemy.spitTarget;windup=enemy.spitWindup;duration=.48;color="#a7c879";}
    else if(enemy.type==="bananinhaBoss"&&enemy.bottleWindup>0){target=enemy.bottleTarget;windup=enemy.bottleWindup;duration=.72;color="#e5b36f";}
    if(!target||!Number.isFinite(target.x)||!Number.isFinite(target.y))return;
    const dx=target.x-enemy.x,dy=target.y-enemy.y,progress=Math.max(0,Math.min(1,1-windup/duration));
    const pulse=.5+.5*Math.sin(game.elapsed*15),angle=Math.atan2(dy,dx);
    ctx.save();ctx.globalAlpha=.13+progress*.12;ctx.strokeStyle=color;ctx.lineWidth=2;ctx.setLineDash([5,8]);ctx.lineDashOffset=-game.elapsed*22;
    ctx.beginPath();ctx.moveTo(Math.cos(angle)*((enemy.r||14)*.48),Math.sin(angle)*((enemy.r||14)*.48));ctx.lineTo(dx,dy);ctx.stroke();
    ctx.setLineDash([]);ctx.globalAlpha=.48+pulse*.22;ctx.shadowColor=color;ctx.shadowBlur=10;
    ctx.beginPath();ctx.arc(dx,dy,9+pulse*2+progress*3,0,Math.PI*2);ctx.stroke();
    ctx.beginPath();ctx.moveTo(dx-5,dy);ctx.lineTo(dx+5,dy);ctx.moveTo(dx,dy-5);ctx.lineTo(dx,dy+5);ctx.stroke();ctx.restore();
  }

` ;

  replaceOne("  function drawEnemy(ctx, enemy, camX, camY) {",spriteBlock+motionBlock+"  function drawEnemy(ctx, enemy, camX, camY) {","integração dos sprites da Coleção");

  replaceOne(
    "    ctx.translate(0, bob);\n    if(enemy.rhinitisUntil>game.elapsed){",
    "    ctx.translate(0, bob);\n    drawEnemyAttackTelegraph(ctx,enemy);\n    if(enemy.rhinitisUntil>game.elapsed){",
    "aviso visual dos ataques"
  );

  replaceOne(
    "      if(enemy.type===\"tsukiBoss\"){",
    "      if(!drawEnemyCombatSprite(ctx,enemy,1.28)){\n      if(enemy.type===\"tsukiBoss\"){",
    "sprites dos chefes"
  );
  replaceOne(
    "      else{ctx.scale(1.9,1.9);drawHandEnemy(ctx,enemy.phase);}\n      ctx.restore();",
    "      else{ctx.scale(1.9,1.9);drawHandEnemy(ctx,enemy.phase);}\n      }\n      ctx.restore();",
    "fechamento do fallback dos chefes"
  );
  replaceOne(
    "    if(enemy.type===\"hand\"){ctx.rotate(Math.atan2(game.player.y-enemy.y,game.player.x-enemy.x)+Math.PI/2);drawHandEnemy(ctx,enemy.phase);}",
    "    if(drawEnemyCombatSprite(ctx,enemy)) { /* arte da Coleção */ }\n    else if(enemy.type===\"hand\"){ctx.rotate(Math.atan2(game.player.y-enemy.y,game.player.x-enemy.x)+Math.PI/2);drawHandEnemy(ctx,enemy.phase);}",
    "sprites dos monstros comuns"
  );

  const projectileBlock = String.raw`  function drawEnemyProjectileCore(ctx,shot,pulse) {
    const r=Math.max(5,shot.radius||7),shimmer=.5+.5*Math.sin(game.elapsed*15+pulse*2);
    ctx.save();
    if(shot.type==="venom"){
      ctx.rotate(Math.PI/2);
      const g=ctx.createRadialGradient(-r*.34,-r*.42,1,0,0,r*1.45);
      g.addColorStop(0,"#e6f6bd");g.addColorStop(.42,"#b0d47b");g.addColorStop(1,"#587c42");
      ctx.shadowColor="#b4e382";ctx.shadowBlur=13+shimmer*5;ctx.fillStyle=g;ctx.strokeStyle="#557a42";ctx.lineWidth=1.5;
      ctx.beginPath();ctx.moveTo(0,-r*1.42);ctx.bezierCurveTo(r*.38,-r*.8,r*1.15,r*.08,r*.62,r*.78);
      ctx.bezierCurveTo(r*.22,r*1.28,-r*.58,r*1.08,-r*.7,r*.42);ctx.bezierCurveTo(-r*1.08,-r*.08,-r*.28,-r*.92,0,-r*1.42);
      ctx.closePath();ctx.fill();ctx.stroke();ctx.fillStyle="rgba(245,255,218,.78)";ctx.beginPath();ctx.ellipse(-r*.24,-r*.35,r*.17,r*.32,-.35,0,Math.PI*2);ctx.fill();
      ctx.globalAlpha=.48;ctx.fillStyle="#d8f2a5";ctx.beginPath();ctx.arc(-r*1.05,r*.55,1.7,0,Math.PI*2);ctx.arc(r*.95,-r*.32,1.3,0,Math.PI*2);ctx.fill();
    } else if(shot.type==="monkeyPoop"){
      const g=ctx.createRadialGradient(-r*.34,-r*.4,1,0,0,r*1.55);
      g.addColorStop(0,"#c99a70");g.addColorStop(.48,"#8b5d3f");g.addColorStop(1,"#4e3329");
      ctx.shadowColor="#a87953";ctx.shadowBlur=10+shimmer*3;ctx.fillStyle=g;ctx.strokeStyle="#4b3026";ctx.lineWidth=1.5;
      ctx.beginPath();ctx.arc(-r*.34,r*.12,r*.66,0,Math.PI*2);ctx.arc(r*.35,r*.16,r*.72,0,Math.PI*2);ctx.arc(0,-r*.33,r*.69,0,Math.PI*2);ctx.fill();ctx.stroke();
      ctx.fillStyle="rgba(255,224,185,.62)";ctx.beginPath();ctx.arc(-r*.28,-r*.32,r*.16,0,Math.PI*2);ctx.fill();
      ctx.globalAlpha=.5;ctx.fillStyle="#d2ad85";ctx.fillRect(r*.4,r*.2,2,2);ctx.fillRect(-r*.55,r*.42,1.8,1.8);
    } else if(shot.type==="bananinhaBottle"){
      ctx.rotate(Math.PI/2+Math.sin(game.elapsed*4.2+pulse)*.07);
      const g=ctx.createLinearGradient(-r,0,r,0);g.addColorStop(0,"#9a5a37");g.addColorStop(.28,"#e8c28c");g.addColorStop(.62,"#b96f42");g.addColorStop(1,"#6b402e");
      ctx.shadowColor="#e6b276";ctx.shadowBlur=12+shimmer*4;ctx.fillStyle=g;ctx.strokeStyle="#59382b";ctx.lineWidth=1.8;
      ctx.beginPath();ctx.roundRect(-r*.66,-r*.95,r*1.32,r*2.08,r*.28);ctx.fill();ctx.stroke();
      ctx.fillStyle="#d8aa68";ctx.beginPath();ctx.roundRect(-r*.28,-r*1.34,r*.56,r*.5,r*.08);ctx.fill();ctx.stroke();
      ctx.fillStyle="#f3dfa9";ctx.globalAlpha=.8;ctx.fillRect(-r*.38,-r*.46,r*.15,r*.86);ctx.fillStyle="#e5c77b";ctx.globalAlpha=.85;ctx.fillRect(-r*.38,r*.22,r*.78,r*.34);
    } else if(shot.type==="migraineWave"){
      ctx.globalAlpha=.82;ctx.strokeStyle="#c8a9e8";ctx.shadowColor="#b79add";ctx.shadowBlur=16+shimmer*6;ctx.lineWidth=3;
      ctx.beginPath();ctx.arc(0,0,r*(.75+shimmer*.12),0,Math.PI*2);ctx.stroke();
      ctx.globalAlpha=.5;ctx.lineWidth=1.7;ctx.beginPath();ctx.arc(0,0,r*(.35+shimmer*.08),0,Math.PI*2);ctx.stroke();
      ctx.globalAlpha=.58;ctx.fillStyle="#e8d7fa";
      for(let i=0;i<4;i++){const a=game.elapsed*2.3+i*Math.PI/2;ctx.beginPath();ctx.arc(Math.cos(a)*r*1.12,Math.sin(a)*r*1.12,1.7,0,Math.PI*2);ctx.fill();}
    } else {ctx.fillStyle=shot.color||"#a7c879";ctx.shadowColor=shot.color||"#a7c879";ctx.shadowBlur=12;ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.fill();}
    ctx.restore();
  }

` ;
  replaceOne("  function drawProjectile(ctx,shot,camX,camY){",projectileBlock+"  function drawProjectile(ctx,shot,camX,camY){","projéteis hostis");

  const oldHostileBlock = String.raw`    if (shot.fromEnemy) {
      const poisonPulse = 0.55 + 0.25 * (0.5 + 0.5 * Math.sin(game.elapsed * 16 + projectilePhase));
      ctx.save();
      ctx.globalAlpha = poisonPulse;
      ctx.strokeStyle = "#c4e49a";
      ctx.lineWidth = 2;
      ctx.shadowColor = "#a9d37e";
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.ellipse(-3, 0, (shot.radius || 7) * 1.55, (shot.radius || 7) * 1.12, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    if(shot.type==="note"){` ;
  const newHostileBlock = String.raw`    if (shot.fromEnemy) {
      drawEnemyProjectileCore(ctx,shot,projectilePulse);
      ctx.restore();
      return;
    }
    if(shot.type==="note"){` ;
  replaceOne(oldHostileBlock,newHostileBlock,"renderização dos projéteis hostis");

  replaceOne(
    "    if(effect.type===\"noteBurst\"){",
    "    if(effect.type===\"enemyDeathSprite\"){drawEnemyDeathSpriteEffect(ctx,effect,progress);}\n    else if(effect.type===\"noteBurst\"){",
    "animação de morte"
  );

  replaceOne(
    "    enemy.hp -= amount;\n    if (knockback) {\n      const angle = Math.atan2(enemy.y - game.player.y, enemy.x - game.player.x);",
    "    enemy.hp -= amount;\n    enemy.hitUntil = game.elapsed + 0.16;\n    enemy.hitAngle = Math.atan2(enemy.y - game.player.y, enemy.x - game.player.x);\n    if (knockback) {\n      const angle = enemy.hitAngle;",
    "reação ao dano"
  );
  replaceOne(
    "    if (enemy.hp <= 0) {\n      enemy.dead = true;",
    "    if (enemy.hp <= 0) {\n      game.effects.push({type:\"enemyDeathSprite\",spriteId:enemy.type,x:enemy.x,y:enemy.y,radius:enemy.r,sizeMultiplier:enemy.boss?1.28:(enemy.sizeScale||1)*(enemy.tripleHealth?1.2:1),phase:enemy.phase||0,life:.38,max:.38});\n      enemy.dead = true;",
    "efeito de morte dos sprites"
  );

  new Function(source)();
})();