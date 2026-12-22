"use strict";
/* =========================================================
   ГРАФИКА: канвас, камера, отрисовка, эффекты
   Экспортирует объект GFX в глобальную область.
   ========================================================= */
window.GFX = (function(){
  const canvas = document.getElementById("map");
  const ctx = canvas.getContext("2d", { alpha: false });
  const TAU = Math.PI * 2;
  const BLUE="#64d8ff", RED="#ff6b7d", GOLD="#ffd57e", WHITE="#e4f1fc";

  let W = 800, H = 600;
  let camera = { x: 500, y: 500, zoom: 1 };
  let effects = [];
  let starField = [];
  let gameRef = null;
  let reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function initStars(){
    starField = [];
    for(let i=0;i<260;i++){
      const s = Math.sin(i*1.7)*43758.5453;
      const sx = s - Math.floor(s);
      const s2 = Math.sin(i*3.1+5)*43758.5453;
      const sy = s2 - Math.floor(s2);
      const s3 = Math.sin(i*5.3)*43758.5453;
      const sr = s3 - Math.floor(s3);
      const s4 = Math.sin(i*7.9)*43758.5453;
      const sa = s4 - Math.floor(s4);
      starField.push({x:sx,y:sy,r:0.5+sr*1.5,a:0.15+sa*0.6});
    }
  }
  initStars();

  function resize(){
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio||1, 2);
    W = rect.width; H = rect.height;
    canvas.width = W*dpr; canvas.height = H*dpr;
    ctx.setTransform(dpr,0,0,dpr,0,0);
  }

  function setGame(g){ gameRef = g; }
  function setCamera(c){ Object.assign(camera, c); }
  function getCamera(){ return camera; }

  function screenToWorld(sx,sy){
    return {
      x:(sx-W/2)/camera.zoom + camera.x,
      y:(sy-H/2)/camera.zoom + camera.y
    };
  }

  function hitPlanet(sx,sy){
    if(!gameRef) return null;
    const w = screenToWorld(sx,sy);
    let best=null, bd=Infinity;
    for(const p of gameRef.planets){
      if(p.destroyed) continue;
      const d = Math.hypot(w.x-p.x, w.y-p.y);
      if(d < p.radius+12 && d < bd){ bd=d; best=p.id; }
    }
    return best;
  }

  function sideColor(s){
    return s==="blue"?BLUE:s==="red"?RED:"#91a9bb";
  }

  /* ---------- Отрисовка ---------- */
  function draw(){
    if(!gameRef) return;
    ctx.save();
    ctx.fillStyle = "#030a13";
    ctx.fillRect(0,0,W,H);

    /* Звёзды */
    ctx.save();
    for(const s of starField){
      ctx.globalAlpha = s.a;
      ctx.fillStyle = "#dff2ff";
      ctx.beginPath();
      ctx.arc(s.x*W, s.y*H, s.r, 0, TAU);
      ctx.fill();
    }
    ctx.restore();

    ctx.save();
    ctx.translate(W/2,H/2);
    ctx.scale(camera.zoom, camera.zoom);
    ctx.translate(-camera.x, -camera.y);

    /* Рёбра с градиентом */
    for(const [a,b] of gameRef.edges){
      const pa = gameRef.planets[a], pb = gameRef.planets[b];
      if(!pa||!pb||pa.destroyed||pb.destroyed) continue;
      const grd = ctx.createLinearGradient(pa.x,pa.y,pb.x,pb.y);
      grd.addColorStop(0,"#1e3a50");
      grd.addColorStop(.5,"#3d6d8a");
      grd.addColorStop(1,"#1e3a50");
      ctx.strokeStyle = grd;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(pa.x,pa.y);
      ctx.lineTo(pb.x,pb.y);
      ctx.stroke();
    }

    /* Планеты */
    for(const p of gameRef.planets){
      if(p.destroyed) continue;
      drawPlanet(p);
    }

    /* Корабли */
    for(const u of gameRef.units){
      if(u.hp<=0 || !isFleet(u)) continue;
      const pos = locationPosition(u.location);
      if(!pos) continue;
      drawShip(u, pos.x, pos.y);
    }

    /* Наземные */
    for(const u of gameRef.units){
      if(u.hp<=0 || isFleet(u) || u.location.kind!=="planet") continue;
      const p = gameRef.planets[u.location.id];
      if(!p || p.destroyed) continue;
      drawGround(u, p);
    }

    /* Герои */
    for(const u of gameRef.units){
      if(u.hp<=0 || !isHero(u)) continue;
      const pos = locationPosition(u.location);
      if(!pos) continue;
      drawHero(u, pos.x, pos.y);
    }

    ctx.restore();
    ctx.restore();

    /* Эффекты поверх (в экранных координатах, но используем world) */
    drawEffects();
  }

  function drawPlanet(p){
    const b = BIOMES[p.biome] || {ground:"#555",rock:"#333",accent:"#aaa"};
    const r = p.radius;
    ctx.save();
    ctx.translate(p.x, p.y);

    /* Ореол */
    const glow = ctx.createRadialGradient(0,0,r*0.3, 0,0,r*2.4);
    glow.addColorStop(0, sideColor(p.owner)+"44");
    glow.addColorStop(1, "transparent");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0,0,r*2.4,0,TAU);
    ctx.fill();

    /* Тело: 24 полигона для сглаженности */
    const g = ctx.createRadialGradient(-r*0.4,-r*0.4,r*0.15, 0,0,r);
    g.addColorStop(0, b.accent);
    g.addColorStop(.55, b.ground);
    g.addColorStop(1, b.rock);
    ctx.fillStyle = g;
    ctx.beginPath();
    const segs = 24;
    for(let i=0;i<=segs;i++){
      const a = i/segs*TAU;
      const rr = r * (1 + Math.sin(i*3.7+p.id)*0.03);
      const x = Math.cos(a)*rr, y = Math.sin(a)*rr;
      if(i===0) ctx.moveTo(x,y); else ctx.lineTo(x,y);
    }
    ctx.closePath();
    ctx.fill();

    /* Контур */
    ctx.lineWidth = 2;
    ctx.strokeStyle = sideColor(p.owner);
    ctx.stroke();

    /* Внутренний свет */
    ctx.beginPath();
    ctx.arc(-r*0.3,-r*0.3,r*0.35,0,TAU);
    ctx.fillStyle = "rgba(255,255,255,0.06)";
    ctx.fill();

    /* Капитал */
    if(p.capital){
      ctx.fillStyle = GOLD;
      ctx.beginPath();
      ctx.arc(0,0,r*0.3,0,TAU);
      ctx.fill();
      ctx.strokeStyle = "rgba(0,0,0,0.4)";
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    /* Цель */
    if(p.objective){
      ctx.fillStyle = GOLD;
      ctx.font = "bold 15px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("★", 0, -r - 8);
    }

    /* Название */
    ctx.fillStyle = WHITE;
    ctx.font = "11px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(p.name, 0, r + 15);

    ctx.restore();
  }

  function drawShip(u, x, y){
    ctx.save();
    ctx.translate(x,y);
    /* Корпус */
    const s = sideColor(u.side);
    ctx.fillStyle = s;
    ctx.strokeStyle = "rgba(255,255,255,0.7)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0,-9);
    ctx.lineTo(6,-2);
    ctx.lineTo(4,6);
    ctx.lineTo(0,4);
    ctx.lineTo(-4,6);
    ctx.lineTo(-6,-2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    /* Двигатель */
    if(u.moved){
      ctx.fillStyle = "rgba(255,255,255,0.5)";
      ctx.beginPath();
      ctx.arc(0,-11,2.5,0,TAU);
      ctx.fill();
    }
    /* Полоса HP */
    if(u.hp < u.maxHp){
      ctx.fillStyle = RED;
      ctx.fillRect(-8, 9, 16*(u.hp/u.maxHp), 2);
    }
    /* Метка патруля */
    if(u.location.kind==="space"){
      ctx.fillStyle = GOLD;
      ctx.font = "10px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("◌", 0, -16);
    }
    ctx.restore();
  }

  function drawGround(u, p){
    const s = sideColor(u.side);
    ctx.save();
    ctx.fillStyle = s;
    ctx.beginPath();
    ctx.arc(p.x + 8, p.y + 8, 4.5, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.5)";
    ctx.lineWidth = 1;
    ctx.stroke();
    if(isHero(u)){
      ctx.strokeStyle = GOLD;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(p.x + 8, p.y + 8, 7, 0, TAU);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawHero(u, x, y){
    const type = unitTypes[u.type];
    if(!type || !type.heroKey) return;
    const h = HEROES[type.heroKey];
    if(!h) return;
    ctx.save();
    ctx.translate(x,y);
    /* Плащ */
    ctx.fillStyle = h.robe;
    ctx.beginPath();
    ctx.moveTo(-6,6);
    ctx.lineTo(6,6);
    ctx.lineTo(4,-2);
    ctx.lineTo(-4,-2);
    ctx.closePath();
    ctx.fill();
    /* Голова */
    ctx.fillStyle = h.skin;
    ctx.beginPath();
    ctx.arc(0,-4,4,0,TAU);
    ctx.fill();
    /* Меч */
    if(u.side==="blue"){
      ctx.strokeStyle = h.saber;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(5,-6);
      ctx.lineTo(12,-14);
      ctx.stroke();
    }
    ctx.restore();
  }

  /* ---------- Эффекты ---------- */
  function startPlanetDestructionEffect(x,y){
    effects.push({type:"destruction",x,y,start:performance.now(),duration:2600});
  }

  function startWarpEffect(fromX,fromY,toX,toY){
    effects.push({type:"warp",fromX,fromY,toX,toY,
      start:performance.now(),duration:1200});
  }

  function drawEffects(){
    const now = performance.now();
    ctx.save();
    /* Переводим в мировые координаты для эффектов */
    ctx.translate(W/2,H/2);
    ctx.scale(camera.zoom, camera.zoom);
    ctx.translate(-camera.x, -camera.y);

    for(const e of effects){
      const t = (now - e.start) / e.duration;
      if(e.type==="destruction"){
        ctx.save();
        ctx.translate(e.x,e.y);
        ctx.globalAlpha = Math.max(0, 1-t);
        const r = 12 + t*200;
        const g = ctx.createRadialGradient(0,0,0, 0,0,r);
        g.addColorStop(0,"#ffffff");
        g.addColorStop(.2,"#8ff");
        g.addColorStop(.6,"#f80");
        g.addColorStop(1,"transparent");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0,0,r,0,TAU);
        ctx.fill();
        ctx.restore();
      } else if(e.type==="warp"){
        ctx.save();
        ctx.globalAlpha = 1 - t;
        const midX = (e.fromX + e.toX)/2;
        const midY = (e.fromY + e.toY)/2;
        const r = 40 * Math.sin(t*Math.PI);
        const g = ctx.createRadialGradient(midX,midY,0, midX,midY,r+20);
        g.addColorStop(0,"#ffffff");
        g.addColorStop(.4,"#64d8ff");
        g.addColorStop(1,"transparent");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(midX,midY,r+20,0,TAU);
        ctx.fill();
        /* Линия */
        ctx.strokeStyle = "rgba(100,216,255,"+(1-t)+")";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(e.fromX,e.fromY);
        ctx.lineTo(e.toX,e.toY);
        ctx.stroke();
        ctx.restore();
      }
    }
    ctx.restore();

    /* Очистка */
    const before = effects.length;
    effects = effects.filter(e => now - e.start < e.duration);
    if(effects.length !== before) return;
  }

  function update(){
    draw();
  }

  /* Запуск цикла только когда есть эффекты */
  let rafActive = false;
  function ensureLoop(){
    if(rafActive) return;
    rafActive = true;
    const step = () => {
      draw();
      if(effects.length > 0){
        requestAnimationFrame(step);
      } else {
        rafActive = false;
      }
    };
    requestAnimationFrame(step);
  }

  return {
    canvas, ctx,
    resize,
    setGame,
    setCamera,
    getCamera,
    draw,
    update,
    screenToWorld,
    hitPlanet,
    startPlanetDestructionEffect,
    startWarpEffect,
    ensureLoop,
    sideColor
  };
})();
