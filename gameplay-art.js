/* Camada estética da partida: acabamento ilustrado 2D, luz suave e contorno de HQ. */
(function(root){
  "use strict";

  const FILTERS = {
    world: "saturate(1.12) contrast(1.035)",
    character: "saturate(1.14) contrast(1.055) drop-shadow(0 2px 1px rgba(48,20,42,.34))",
    enemy: "saturate(1.13) contrast(1.055) drop-shadow(0 1px 0 rgba(48,22,42,.78)) drop-shadow(1px 0 0 rgba(48,22,42,.52)) drop-shadow(0 3px 3px rgba(35,15,34,.30))",
    boss: "saturate(1.18) contrast(1.065) drop-shadow(0 1px 0 rgba(47,18,43,.9)) drop-shadow(1px 0 0 rgba(47,18,43,.72)) drop-shadow(0 4px 5px rgba(31,12,32,.42))",
    projectile: "saturate(1.2) contrast(1.075) drop-shadow(0 0 4px rgba(245,178,207,.36))",
    effect: "saturate(1.18) contrast(1.05) drop-shadow(0 0 5px rgba(239,159,201,.22))",
    pickup: "saturate(1.12) contrast(1.055) drop-shadow(0 2px 2px rgba(48,19,42,.32))"
  };

  const MAP_LIGHT = {
    beach: ["rgba(245,151,184,.10)","rgba(243,204,151,.07)"],
    snow: ["rgba(203,185,241,.10)","rgba(228,220,255,.07)"],
    farm: ["rgba(232,192,132,.08)","rgba(154,205,146,.07)"],
    restaurant: ["rgba(232,158,125,.10)","rgba(222,183,133,.06)"],
    zoo: ["rgba(177,204,145,.09)","rgba(240,195,125,.06)"],
    gym: ["rgba(201,166,216,.09)","rgba(229,173,186,.07)"]
  };

  function withFinish(ctx, kind, render){
    if(!ctx||typeof render!=="function"){if(typeof render==="function")render();return;}
    ctx.save();
    try{
      if("filter" in ctx)ctx.filter=FILTERS[kind]||FILTERS.world;
      render();
    }finally{ctx.restore();}
  }

  function drawContactShadow(ctx,x,y,r,boss){
    const radius=Math.max(9,Number(r)||12),wide=radius*(boss?1.42:1.16),height=Math.max(4,radius*.27);
    ctx.save();
    ctx.globalAlpha=boss?.36:.28;
    const shadow=ctx.createRadialGradient(x,y+radius*.52,1,x,y+radius*.52,wide);
    shadow.addColorStop(0,"rgba(42,19,40,.76)");
    shadow.addColorStop(.55,"rgba(65,28,55,.35)");
    shadow.addColorStop(1,"rgba(65,28,55,0)");
    ctx.fillStyle=shadow;
    ctx.beginPath();ctx.ellipse(x,y+radius*.52,wide,height,0,0,Math.PI*2);ctx.fill();
    ctx.restore();
  }

  function drawBossHalo(ctx,x,y,r,game){
    const radius=Math.max(24,Number(r)||28),pulse=.96+.04*Math.sin((game&&game.elapsed||0)*3.2);
    ctx.save();
    const glow=ctx.createRadialGradient(x,y,Math.max(2,radius*.35),x,y,radius*1.85);
    glow.addColorStop(0,"rgba(220,111,157,.19)");
    glow.addColorStop(.52,"rgba(168,76,125,.10)");
    glow.addColorStop(1,"rgba(168,76,125,0)");
    ctx.fillStyle=glow;ctx.beginPath();ctx.arc(x,y,radius*1.85,0,Math.PI*2);ctx.fill();
    ctx.globalAlpha=.28;
    ctx.strokeStyle="#f0bdc9";ctx.lineWidth=1.5;
    ctx.beginPath();ctx.ellipse(x,y+radius*.12,radius*1.18*pulse,radius*.43,0,0,Math.PI*2);ctx.stroke();
    ctx.strokeStyle="#efc58e";ctx.lineWidth=1;
    for(let i=0;i<4;i++){
      const a=(game&&game.elapsed||0)*.32+i*Math.PI/2,dist=radius*1.15;
      const sx=x+Math.cos(a)*dist,sy=y+Math.sin(a)*dist*.42;
      ctx.beginPath();ctx.moveTo(sx-3,sy);ctx.lineTo(sx+3,sy);ctx.moveTo(sx,sy-3);ctx.lineTo(sx,sy+3);ctx.stroke();
    }
    ctx.restore();
  }

  function drawPlayerGroundGlow(ctx,x,y,game){
    const pulse=1+.035*Math.sin((game&&game.elapsed||0)*4.6);
    ctx.save();
    const glow=ctx.createRadialGradient(x,y+25,1,x,y+25,42);
    glow.addColorStop(0,"rgba(231,122,164,.24)");
    glow.addColorStop(.5,"rgba(190,91,137,.12)");
    glow.addColorStop(1,"rgba(190,91,137,0)");
    ctx.fillStyle=glow;ctx.beginPath();ctx.ellipse(x,y+25,42*pulse,17*pulse,0,0,Math.PI*2);ctx.fill();
    ctx.globalAlpha=.55;ctx.strokeStyle="rgba(255,221,202,.36)";ctx.lineWidth=1;
    ctx.beginPath();ctx.ellipse(x,y+25,24*pulse,8*pulse,0,0,Math.PI*2);ctx.stroke();
    ctx.restore();
  }

  function drawPickupAura(ctx,item,camX,camY,game){
    if(!item||!item.type)return;
    const x=item.x-camX,y=item.y-camY;
    const color=item.type==="coin"?"rgba(246,202,121,.28)":item.type==="heal"?"rgba(246,139,174,.28)":item.type==="xp"?"rgba(151,226,213,.24)":"rgba(238,190,147,.20)";
    const pulse=1+.08*Math.sin((game&&game.elapsed||0)*5+x*.012);
    ctx.save();
    const glow=ctx.createRadialGradient(x,y,1,x,y,22*pulse);
    glow.addColorStop(0,color);glow.addColorStop(1,"rgba(255,255,255,0)");
    ctx.fillStyle=glow;ctx.beginPath();ctx.arc(x,y,22*pulse,0,Math.PI*2);ctx.fill();
    ctx.restore();
  }

  function drawMapRim(ctx,w,h,camX,camY,game,traceIsland){
    if(typeof traceIsland!=="function")return;
    const id=game&&game.mapId||"beach";
    const colors={beach:"#f4c1bd",snow:"#d8d4f0",farm:"#d9c18c",restaurant:"#e8ad93",zoo:"#c7d99b",gym:"#d2b5dc"};
    const color=colors[id]||"#e8b59b";
    ctx.save();
    ctx.globalAlpha=.28;ctx.strokeStyle=color;ctx.lineWidth=6;ctx.lineJoin="round";
    ctx.beginPath();traceIsland(ctx,-camX,-camY,1.008);ctx.stroke();
    ctx.globalAlpha=.48;ctx.strokeStyle="rgba(255,237,218,.68)";ctx.lineWidth=1.35;
    ctx.beginPath();traceIsland(ctx,-camX,-camY,1.002);ctx.stroke();
    ctx.restore();
  }

  function drawEffectPolish(ctx,effect,progress,game){
    if(!effect||!effect.type)return;
    const type=effect.type,fade=Math.max(0,1-progress),r=Math.max(8,Number(effect.radius)||28);
    const sparkTypes=["impact","bottleImpact","tennisSplash","saltCrit","tsukiScratch","barbieStomp","rageScream","medkit","batTeleport","wearableAbsorb","rose"];
    if(sparkTypes.indexOf(type)<0)return;
    ctx.save();ctx.globalAlpha=fade*.62;ctx.lineCap="round";ctx.lineJoin="round";
    if(type==="impact"||type==="bottleImpact"||type==="tennisSplash"||type==="medkit"){
      const outer=r*(.48+progress*.52);
      ctx.strokeStyle=type==="medkit"?"rgba(255,216,221,.88)":"rgba(244,195,169,.82)";
      ctx.shadowColor=type==="medkit"?"#f08aa7":"#f2b58b";ctx.shadowBlur=12;ctx.lineWidth=2.2;
      ctx.beginPath();ctx.arc(0,0,outer,0,Math.PI*2);ctx.stroke();
      ctx.strokeStyle="rgba(255,240,219,.78)";ctx.lineWidth=1;
      ctx.beginPath();ctx.arc(0,0,outer*.84,0,Math.PI*2);ctx.stroke();
      for(let i=0;i<8;i++){
        const a=i*Math.PI/4+(game&&game.elapsed||0)*.18,inner=outer*.62,far=outer*(.8+(i%2)*.12);
        ctx.beginPath();ctx.moveTo(Math.cos(a)*inner,Math.sin(a)*inner);ctx.lineTo(Math.cos(a)*far,Math.sin(a)*far);ctx.stroke();
      }
    }else if(type==="tsukiScratch"){
      ctx.rotate(effect.angle||0);ctx.strokeStyle="#fff0f6";ctx.shadowColor="#e7a8d1";ctx.shadowBlur=14;ctx.lineWidth=1.5;
      for(let i=0;i<3;i++){const y=(i-1)*13;ctx.beginPath();ctx.moveTo(-r*.32,y+8);ctx.quadraticCurveTo(0,y-4,r*.4,y-10);ctx.stroke();}
    }else if(type==="saltCrit"||type==="rageScream"){
      ctx.strokeStyle="#ffe2ae";ctx.shadowColor="#e995b7";ctx.shadowBlur=12;ctx.lineWidth=2;
      for(let i=0;i<12;i++){
        const a=i*Math.PI/6+(game&&game.elapsed||0)*.06,inner=r*(.52+progress*.12),outer=r*(.68+progress*.25);
        ctx.beginPath();ctx.moveTo(Math.cos(a)*inner,Math.sin(a)*inner);ctx.lineTo(Math.cos(a)*outer,Math.sin(a)*outer);ctx.stroke();
      }
    }else if(type==="barbieStomp"||type==="rose"){
      ctx.strokeStyle="#ffd8e8";ctx.shadowColor="#df77a7";ctx.shadowBlur=15;ctx.lineWidth=1.8;
      const outer=r*(.38+progress*.72);
      ctx.beginPath();ctx.ellipse(0,0,outer,outer*.46,0,0,Math.PI*2);ctx.stroke();
      for(let i=0;i<6;i++){
        const a=i*Math.PI/3+(game&&game.elapsed||0)*.2,dist=outer*.78;
        const sx=Math.cos(a)*dist,sy=Math.sin(a)*dist*.46;
        ctx.beginPath();ctx.moveTo(sx-3,sy);ctx.lineTo(sx+3,sy);ctx.moveTo(sx,sy-3);ctx.lineTo(sx,sy+3);ctx.stroke();
      }
    }else if(type==="batTeleport"){
      ctx.strokeStyle="#e5d9fa";ctx.shadowColor="#a58bc9";ctx.shadowBlur=15;ctx.lineWidth=1.7;
      ctx.beginPath();ctx.arc(0,0,25+progress*r,0,Math.PI*2);ctx.stroke();
    }else if(type==="wearableAbsorb"){
      ctx.strokeStyle="#f7e1ff";ctx.shadowColor="#c8b0e7";ctx.shadowBlur=14;ctx.lineWidth=1.5;
      for(let i=0;i<3;i++){ctx.beginPath();ctx.arc(0,0,r*(.45+progress*.4),i*2.1+progress,i*2.1+progress+1.4);ctx.stroke();}
    }
    ctx.restore();
  }

  function drawArenaAtmosphere(ctx,w,h,game){
    const id=game&&game.mapId||"beach",lights=MAP_LIGHT[id]||MAP_LIGHT.beach;
    const pulse=.94+.06*Math.sin((game&&game.elapsed||0)*.48);
    ctx.save();
    ctx.globalCompositeOperation="soft-light";
    const warm=ctx.createRadialGradient(w*.22,h*.08,0,w*.22,h*.08,Math.max(w,h)*.88);
    warm.addColorStop(0,lights[0]);warm.addColorStop(1,"rgba(255,255,255,0)");
    ctx.fillStyle=warm;ctx.fillRect(0,0,w,h);
    const cool=ctx.createRadialGradient(w*.84,h*.9,0,w*.84,h*.9,Math.max(w,h)*.72);
    cool.addColorStop(0,lights[1]);cool.addColorStop(1,"rgba(255,255,255,0)");
    ctx.fillStyle=cool;ctx.fillRect(0,0,w,h);
    ctx.globalCompositeOperation="source-over";
    ctx.globalAlpha=.15*pulse;
    const vignette=ctx.createRadialGradient(w*.5,h*.48,Math.min(w,h)*.22,w*.5,h*.48,Math.max(w,h)*.76);
    vignette.addColorStop(0,"rgba(42,16,40,0)");
    vignette.addColorStop(.72,"rgba(42,16,40,.035)");
    vignette.addColorStop(1,"rgba(31,12,32,.42)");
    ctx.fillStyle=vignette;ctx.fillRect(0,0,w,h);
    ctx.globalAlpha=.14;
    ctx.strokeStyle="rgba(255,226,201,.56)";ctx.lineWidth=1;
    ctx.beginPath();ctx.moveTo(12,h*.17);ctx.quadraticCurveTo(w*.22,h*.05,w*.38,8);ctx.stroke();
    ctx.beginPath();ctx.moveTo(w-12,h*.82);ctx.quadraticCurveTo(w*.78,h*.95,w*.62,h-8);ctx.stroke();
    ctx.restore();
  }

  root.GameplayArt={withFinish,drawContactShadow,drawBossHalo,drawPlayerGroundGlow,drawPickupAura,drawMapRim,drawEffectPolish,drawArenaAtmosphere};
})(window);
