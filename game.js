"use strict";
/* =========================================================
   ЛОГИКА ИГРЫ
   ========================================================= */

/* ---------- Утилиты ---------- */
const $ = id => document.getElementById(id);
const clamp = (v,a,b) => Math.max(a, Math.min(b, v));
const lerp = (a,b,t) => a + (b-a)*t;
const fmt = n => Math.round(n).toLocaleString("ru-RU");
const esc = s => String(s).replaceAll("&","&amp;").replaceAll("<","&lt;")
  .replaceAll(">","&gt;").replaceAll('"',"&quot;").replaceAll("'","&#39;");

function loadJSON(k,fb){ try{const v=localStorage.getItem(k);
  return v?JSON.parse(v):fb}catch(e){return fb} }
function saveJSON(k,v){ try{localStorage.setItem(k,JSON.stringify(v));return true}
  catch(e){return false} }
function visual(seed){ const n=Math.sin(seed*127.1+311.7)*43758.5453;
  return n-Math.floor(n) }

/* ---------- Данные ---------- */
const EPISODES=[
 {number:"I",title:"ГРАЖДАНСКАЯ ВОЙНА В РЕСПУБЛИКЕ",subtitle:"Искра войны",
  paragraphs:[
   "Галактическая Республика расколота. На окраинах вспыхивают восстания, а армии автоматонов занимают одну систему за другой.",
   "Магистры Александр и Влодимир отправляются на фронт. Им предстоит защитить миры Республики и узнать, кто объединяет силы противника.",
   "В тени действует Дарт Дариус. Его войска охраняют чертежи секретной орбитальной станции..."]},
 {number:"II",title:"ТЕНИ НАД СЕКТОРОМ",subtitle:"Падение и надежда",
  paragraphs:[
   "Первые победы не принесли миру спокойствия. Война распространяется на новые системы, а связь с пограничными гарнизонами прерывается.",
   "Республика изучает захваченные чертежи. Тем временем Дарт Дариус ищет древнее хранилище, связанное с Силой.",
   "На фронте появляется Дарт Вейдер. Его намерения остаются загадкой даже для союзников..."]},
 {number:"III",title:"ПОСЛЕДНИЙ РУБЕЖ",subtitle:"Судьба Республики",
  paragraphs:[
   "Вражеские флоты приближаются к сердцу Республики. Столицу защищают последние рубежи и истощённые армии.",
   "Джедаи узнали назначение древнего хранилища. Оно не должно попасть ни к Дариусу, ни к Вейдеру.",
   "Пока флот готовится к решающему сражению, Александр, Влодимир и их союзники собирают силы для последнего наступления..."]}
];

const MISSIONS=[
 {episode:"I",name:"Первый рубеж",sector:"АРКОН",planets:15,blue:6,red:4,
  blueFleet:2,redFleet:1,turns:12,money:700,objective:"forts",goal:2,
  heroes:["alexander"],enemies:[],
  text:"Удержите штаб и две из трёх крепостей до конца операции.",
  story:"Магистр Александр прибывает на пограничный рубеж."},
 {episode:"I",name:"Раскол",sector:"ВЕЙРА",planets:20,blue:7,red:6,
  blueFleet:2,redFleet:2,turns:16,money:800,objective:"factory",goal:3,
  heroes:["vlodimir"],enemies:[],
  text:"Захватите завод и удерживайте его три хода подряд.",
  story:"Влодимир готовит удар по производству автоматонов."},
 {episode:"I",name:"Мёртвая зона",sector:"ЭРДАН",planets:22,blue:8,red:7,
  blueFleet:3,redFleet:2,turns:18,money:900,objective:"stations",goal:2,
  heroes:["alexander","sera"],enemies:[],
  text:"Одновременно захватите обе станции связи.",
  story:"Александр и Сера Венн восстанавливают связь с флотом."},
 {episode:"I",name:"Стальное кольцо",sector:"КОРДАН",planets:24,blue:10,red:9,
  blueFleet:3,redFleet:3,turns:21,money:1000,objective:"rescue",goal:2,
  heroes:["vlodimir"],enemies:["darius"],
  text:"Спасите две окружённые дивизии и удержите коридор два хода.",
  story:"Влодимир пытается прорвать ловушку Дарта Дариуса."},
 {episode:"I",name:"Последний бастион",sector:"СОЛАРИС",planets:28,blue:13,red:13,
  blueFleet:5,redFleet:4,turns:26,money:1200,objective:"control",goal:.60,
  earliest:8,heroes:["alexander","vlodimir"],enemies:["darius"],
  text:"Сохраните столицу и после восьмого хода контролируйте 60% сектора.",
  story:"У столицы хранятся захваченные данные о секретной станции."},
 {episode:"II",name:"Пепел Вейры",sector:"ВЕЙРА",planets:20,blue:8,red:8,
  blueFleet:3,redFleet:2,turns:18,money:950,objective:"factory",goal:3,
  heroes:["sera"],enemies:["darius"],
  text:"Отбейте завод и удерживайте его три хода.",
  story:"Сера обнаруживает производство новых тяжёлых дроидов."},
 {episode:"II",name:"Голос из темноты",sector:"НЕМОС",planets:23,blue:9,red:9,
  blueFleet:3,redFleet:3,turns:20,money:1000,objective:"stations",goal:2,
  heroes:["vlodimir","taren"],enemies:[],
  text:"Захватите обе станции связи.",
  story:"Тарен Келл и Влодимир исследуют древний сигнал."},
 {episode:"II",name:"Появление Вейдера",sector:"ТАРОС",planets:24,blue:10,red:11,
  blueFleet:4,redFleet:3,turns:21,money:1100,objective:"forts",goal:2,
  heroes:["alexander"],enemies:["vader"],
  text:"Удержите штаб и две крепости до конца операции.",
  story:"В систему прибывает флот Дарта Вейдера."},
 {episode:"II",name:"Разорванная цепь",sector:"ЛЮМЕН",planets:25,blue:11,red:10,
  blueFleet:4,redFleet:4,turns:22,money:1150,objective:"rescue",goal:2,
  heroes:["sera","taren"],enemies:["darius"],
  text:"Спасите гарнизон и удержите путь снабжения два хода.",
  story:"Сера и Тарен выводят учёных из окружения."},
 {episode:"II",name:"Хранилище Силы",sector:"ОРИОН",planets:28,blue:12,red:13,
  blueFleet:4,redFleet:4,turns:24,money:1250,objective:"control",goal:.60,
  earliest:7,heroes:["alexander","sera"],enemies:["darius","vader"],
  text:"Установите контроль над 60% сектора после седьмого хода.",
  story:"Республика должна опередить Дариуса и Вейдера."},
 {episode:"III",name:"Тревога на границе",sector:"АТЛАС",planets:21,blue:9,red:9,
  blueFleet:3,redFleet:3,turns:18,money:1000,objective:"forts",goal:2,
  heroes:["vlodimir","taren"],enemies:["darius"],
  text:"Удержите штаб и две крепости до конца операции.",
  story:"Влодимир и Тарен занимают последний безопасный рубеж."},
 {episode:"III",name:"Тропа разведчика",sector:"КАССИЯ",planets:24,blue:10,red:10,
  blueFleet:3,redFleet:3,turns:20,money:1050,objective:"stations",goal:2,
  heroes:["sera"],enemies:["vader"],
  text:"Захватите обе станции связи.",
  story:"Сера ищет безопасный маршрут для флота Республики."},
 {episode:"III",name:"Цена спасения",sector:"ЭЙРА",planets:26,blue:11,red:11,
  blueFleet:4,redFleet:3,turns:22,money:1150,objective:"rescue",goal:2,
  heroes:["alexander","vlodimir"],enemies:["darius"],
  text:"Спасите окружённые дивизии и удержите коридор два хода.",
  story:"Александр и Влодимир возглавляют спасательную операцию."},
 {episode:"III",name:"Осада столицы",sector:"СОЛАРИС",planets:28,blue:13,red:14,
  blueFleet:5,redFleet:5,turns:24,money:1350,objective:"forts",goal:2,
  heroes:["alexander","vlodimir","sera"],enemies:["vader"],
  text:"Защитите столицу и две крепости до конца операции.",
  story:"Флот Вейдера выходит к столице сектора."},
 {episode:"III",name:"Рассвет Республики",sector:"ЦИТАДЕЛЬ",planets:30,blue:14,red:15,
  blueFleet:5,redFleet:5,turns:28,money:1500,objective:"control",goal:.65,
  earliest:8,heroes:["alexander","vlodimir","sera","taren"],
  enemies:["darius","vader"],
  text:"После восьмого хода установите контроль над 65% сектора.",
  story:"Республиканский флот начинает решающее наступление."}
];

const HEROES={
 alexander:{name:"Магистр Александр",short:"Александр",side:"blue",faction:"jedi",
  hair:"short",hairColor:"#493428",skin:"#d4a47f",robe:"#b9aa90",saber:"#58baff",
  attack:145,defense:130,space:20},
 vlodimir:{name:"Магистр Влодимир",short:"Влодимир",side:"blue",faction:"jedi",
  hair:"balding",hairColor:"#a8a39a",skin:"#d8ae8a",robe:"#c4b59a",saber:"#68df9b",
  attack:130,defense:150,space:20},
 sera:{name:"Сера Венн",short:"Сера",side:"blue",faction:"jedi",
  hair:"tied",hairColor:"#352b2a",skin:"#b67b60",robe:"#9c927f",saber:"#79d9ff",
  attack:140,defense:115,space:24},
 taren:{name:"Тарен Келл",short:"Тарен",side:"blue",faction:"jedi",
  hair:"short",hairColor:"#342b27",skin:"#bd8b68",robe:"#8b847b",saber:"#d2a7ff",
  attack:125,defense:125,space:25},
 darius:{name:"Дарт Дариус",short:"Дариус",side:"red",faction:"sith",
  hair:"long",hairColor:"#20191b",skin:"#c49a82",robe:"#2c2631",saber:"#ff414e",
  attack:160,defense:125,space:25},
 vader:{name:"Дарт Вейдер",short:"Вейдер",side:"red",faction:"sith",
  hair:"helmet",hairColor:"#111318",skin:"#111318",robe:"#181a20",saber:"#ff3448",
  attack:170,defense:155,space:30}
};

const UNIT_TYPES={
 line:{name:"Линейная дивизия",attack:78,defense:84,space:23,cost:120},
 assault:{name:"Штурмовая дивизия",attack:102,defense:69,space:24,cost:160},
 armor:{name:"Бронетанковая дивизия",attack:110,defense:95,space:29,cost:210},
 scout:{name:"Разведывательная дивизия",attack:64,defense:62,space:22,cost:95},
 guard:{name:"Гарнизонная дивизия",attack:55,defense:116,space:19,cost:110},
 medic:{name:"Медицинская дивизия",attack:50,defense:72,space:19,cost:135},
 frigate:{name:"Фрегат",attack:24,defense:20,space:88,cost:140,fleet:true},
 cruiser:{name:"Крейсер",attack:34,defense:28,space:126,cost:220,fleet:true},
 carrier:{name:"Авианосец",attack:42,defense:32,space:145,cost:290,fleet:true},
 battleship:{name:"Линкор",attack:52,defense:40,space:185,cost:370,fleet:true}
};
for(const [k,h] of Object.entries(HEROES)){
 UNIT_TYPES["hero_"+k]={name:h.name,attack:h.attack,defense:h.defense,
  space:h.space,cost:0,hero:true,heroKey:k};
}

const BUILDINGS={
 fort:{name:"Укрепления",cost:80,time:1,description:"+25% обороны"},
 barracks:{name:"Казармы",cost:110,time:1,description:"Набор и восстановление войск"},
 factory:{name:"Завод",cost:150,time:2,description:"+55 кредитов за ход"},
 shield:{name:"Генератор щита",cost:190,time:2,description:"Снижает потери обороны"},
 radar:{name:"Радиолокатор",cost:130,time:1,description:"Наблюдение на две позиции"},
 yard:{name:"Космическая верфь",cost:230,time:2,description:"Строительство и ремонт кораблей"}
};

const BIOMES=[
 {name:"Пустынная",sky:"#604239",ground:"#a17b50",rock:"#735237",accent:"#e1ca91"},
 {name:"Лесистая",sky:"#173c43",ground:"#426a4d",rock:"#294c39",accent:"#88b877"},
 {name:"Ледяная",sky:"#315875",ground:"#8baabd",rock:"#58758b",accent:"#ddf5ff"},
 {name:"Вулканическая",sky:"#3e202a",ground:"#593a3c",rock:"#302931",accent:"#ff7742"},
 {name:"Промышленная",sky:"#1b3348",ground:"#4b5d69",rock:"#263b4b",accent:"#83a3b9"},
 {name:"Каменистая",sky:"#252c3b",ground:"#64606a",rock:"#41414d",accent:"#ae9e91"}
];

const PLANET_NAMES=["Норис","Талос","Келла","Вестар","Гелион","Мирен","Астер",
 "Лира","Тарос","Вельт","Ортис","Кордан","Эйра","Дельта","Кира","Вега","Терон",
 "Равен","Альта","Рион","Эридан","Солис","Кассия","Вейра","Фарос","Атлас","Аркон",
 "Люмен","Немос","Орион"];

/* Экспортируем для graphics.js */
window.BIOMES = BIOMES;
window.HEROES = HEROES;
window.unitTypes = UNIT_TYPES;

/* ---------- Штаб ---------- */
const DEATH_STAR_BUILD_COST={credits:3000,metal:2200,data:1200};
const DEATH_STAR_SHOT_COST=1500;

const RESEARCH={
 armor:{name:"Усиленная броня",description:"+8% обороны за уровень",max:3,
  cost:l=>({credits:250+l*150,metal:120+l*80,data:40+l*30})},
 blasters:{name:"Улучшенные бластеры",description:"+8% атаки за уровень",max:3,
  cost:l=>({credits:280+l*160,metal:100+l*70,data:60+l*35})},
 fleet:{name:"Модернизация флота",description:"+8% мощи кораблей за уровень",max:3,
  cost:l=>({credits:350+l*180,metal:180+l*100,data:70+l*40})},
 intelligence:{name:"Военная разведка",
  description:"+1 заряд разведки за уровень в новой операции",max:2,
  cost:l=>({credits:220+l*150,metal:60+l*40,data:120+l*80})}
};

function makeDefaultHQ(){return{
 version:2,resources:{credits:700,metal:350,data:150},
 research:{armor:0,blasters:0,fleet:0,intelligence:0},
 blueprints:{deathStar:false},
 projects:{deathStarBuilt:false},
 wins:[],rewardedMissions:[],
 history:["Штаб кампании создан."]}}

function loadHQ(){
 const d=makeDefaultHQ();
 const s=loadJSON(HQ_KEY,null);
 if(!s||s.version!==2)return d;
 return{...d,...s,
  resources:{...d.resources,...s.resources},
  research:{...d.research,...s.research},
  blueprints:{...d.blueprints,...s.blueprints},
  projects:{...d.projects,...s.projects},
  wins:Array.isArray(s.wins)?s.wins:[],
  rewardedMissions:Array.isArray(s.rewardedMissions)?s.rewardedMissions:[],
  history:Array.isArray(s.history)?s.history:d.history};
}
const HQ_KEY="frontline_v2_hq";
const SAVE_KEY="frontline_v2_op";
let HQ=loadHQ();

function saveHQ(){ if(!saveJSON(HQ_KEY,HQ)) alert("Не удалось сохранить штаб."); }
function hqReport(m){ HQ.history.unshift(m); HQ.history=HQ.history.slice(0,30); }
function canAfford(cost){ return HQ.resources.credits>=(cost.credits||0) &&
 HQ.resources.metal>=(cost.metal||0) && HQ.resources.data>=(cost.data||0); }
function payHQ(cost){ if(!canAfford(cost))return false;
 HQ.resources.credits-=cost.credits||0;
 HQ.resources.metal-=cost.metal||0;
 HQ.resources.data-=cost.data||0; return true; }
function costText(cost){ return `${fmt(cost.credits||0)} кредитов · `+
 `${fmt(cost.metal||0)} металла · ${fmt(cost.data||0)} данных`; }

/* ---------- Состояние ---------- */
let game=null;
let selectedUnit=null, selectedPlanet=null, orderMode="";
let busy=false;
let soundEnabled=false;
let crawlTimer=null, crawlDone=null;

const currentMission=()=>game?MISSIONS[game.missionIndex]:null;
const getPlanet=id=>game?.planets?.[id]||null;
const getUnit=id=>game?.units?.find(u=>u.id===id)||null;
const livingUnits=(side=null)=>!game?[]:game.units.filter(u=>u.hp>0&&(!side||u.side===side));
const unitsAtPlanet=(id,side=null)=>livingUnits(side).filter(u=>
 u.location.kind==="planet"&&u.location.id===id);
const selectedFriendlyUnit=()=>{ const u=getUnit(selectedUnit);
 return u&&u.hp>0&&u.side==="blue"?u:null; };
const isFleet=u=>!!(u&&UNIT_TYPES[u.type]&&UNIT_TYPES[u.type].fleet);
const isHero=u=>!!(u&&UNIT_TYPES[u.type]&&UNIT_TYPES[u.type].hero);
const enemyOf=s=>s==="blue"?"red":"blue";
const ownedPlanets=side=>!game?[]:game.planets.filter(p=>p.owner===side&&!p.destroyed);
const hasBuilding=(p,t)=>!!p&&Array.isArray(p.buildings)&&p.buildings.includes(t);

function showHint(m){ const el=$("hint"); if(el) el.textContent=m; }
function addLog(m){ if(!game)return; game.log.unshift({turn:game.turn,text:m});
 game.log=game.log.slice(0,100); }
function saveGame(){ if(!game||busy)return;
 if(!saveJSON(SAVE_KEY,game)) showHint("Не удалось сохранить операцию."); }

const moneyField=s=>s==="blue"?"money":"enemyMoney";
const sideMoney=s=>game[moneyField(s)]||0;
function spendMissionMoney(side,amount){
 amount=Math.max(0,Math.floor(amount));
 const f=moneyField(side);
 if(game[f]<amount)return false;
 game[f]-=amount; return true;
}

/* ---------- Генератор карты ---------- */
function distance(a,b){ return Math.hypot(a.x-b.x,a.y-b.y); }
function edgeKey(a,b){ return a<b?`${a}:${b}`:`${b}:${a}`; }

function generatePlanetPositions(count){
 const pts=[];
 const minGap=count>25?140:160;
 const maxAttempts=count*400;
 for(let a=0;a<maxAttempts&&pts.length<count;a++){
  const c={x:100+rand()*820,y:90+rand()*840};
  if(pts.every(p=>distance(p,c)>=minGap))pts.push(c);
 }
 while(pts.length<count){
  let best=null,bestGap=-1;
  for(let i=0;i<120;i++){
   const c={x:85+rand()*850,y:85+rand()*850};
   const gap=pts.length?Math.min(...pts.map(p=>distance(p,c))):1000;
   if(gap>bestGap){best=c;bestGap=gap;}
  }
  pts.push(best);
 }
 return pts;
}

function generateEdges(planets){
 if(planets.length<2)return[];
 const edges=[], keys=new Set(), connected=new Set([0]);
 const add=(a,b)=>{ const k=edgeKey(a,b); if(keys.has(k))return false;
  keys.add(k); edges.push([a,b]); return true; };
 while(connected.size<planets.length){
  let best=null;
  for(const a of connected) for(let b=0;b<planets.length;b++){
   if(connected.has(b))continue;
   const d=distance(planets[a],planets[b]);
   if(!best||d<best.d)best={a,b,d};
  }
  if(!best)break;
  add(best.a,best.b); connected.add(best.b);
 }
 const candidates=[];
 for(let a=0;a<planets.length;a++) for(let b=a+1;b<planets.length;b++){
  if(keys.has(edgeKey(a,b)))continue;
  const d=distance(planets[a],planets[b]);
  if(d<360)candidates.push({a,b,d});
 }
 candidates.sort((x,y)=>x.d-y.d);
 const degree=Array(planets.length).fill(0);
 for(const [a,b] of edges){ degree[a]++; degree[b]++; }
 let extras=Math.floor(planets.length/3.5);
 for(const c of candidates){
  if(extras<=0)break;
  const {a,b}=c;
  if(degree[a]>=4||degree[b]>=4)continue;
  if(add(a,b)){ degree[a]++; degree[b]++; extras--; }
 }
 return edges;
}

function neighborsOf(id){
 if(!game)return[];
 const r=[];
 for(const [a,b] of game.edges){ if(a===id)r.push(b); else if(b===id)r.push(a); }
 return r.filter(n=>{ const p=getPlanet(n); return p&&!p.destroyed; });
}
const areNeighbors=(a,b)=>neighborsOf(a).includes(b);

function farthestPlanetPair(ps){
 let best=[0,Math.max(0,ps.length-1)], bd=-1;
 for(let a=0;a<ps.length;a++) for(let b=a+1;b<ps.length;b++){
  const d=distance(ps[a],ps[b]);
  if(d>bd){ bd=d; best=[a,b]; }
 }
 return best;
}

function shuffledCopy(items){
 const r=items.slice();
 for(let i=r.length-1;i>0;i--){
  const j=Math.floor(rand()*(i+1));
  [r[i],r[j]]=[r[j],r[i]];
 }
 return r;
}

function rand(){ game.seed=(Math.imul(game.seed,1664525)+1013904223)>>>0;
 return game.seed/4294967296; }

function createPlanet(id,pos,name){
 return { id,name,x:pos.x,y:pos.y,
  biome:Math.floor(rand()*BIOMES.length),
  radius:15+rand()*5, owner:"neutral", destroyed:false, capital:null,
  discovered:false, buildings:[], construction:null,
  income:40, population:1+Math.floor(rand()*3), objective:null };
}

function distributeTerritory(planets,blueCap,redCap,blueCount,redCount){
 const avail=new Set(planets.map(p=>p.id));
 function claim(id,side,capital=false){
  const p=planets[id]; p.owner=side; p.discovered=side==="blue";
  p.capital=capital?side:null; avail.delete(id);
 }
 claim(blueCap,"blue",true); claim(redCap,"red",true);
 function claimNearest(capId,side,count){
  const cap=planets[capId];
  const ordered=[...avail].sort((a,b)=>
   distance(planets[a],cap)-distance(planets[b],cap));
  for(const id of ordered.slice(0,Math.max(0,count-1))) claim(id,side);
 }
 let bl=Math.max(0,blueCount-1), rl=Math.max(0,redCount-1);
 while(avail.size&&(bl||rl)){
  if(bl&&avail.size){ claimNearest(blueCap,"blue",2); bl--; }
  if(rl&&avail.size){ claimNearest(redCap,"red",2); rl--; }
 }
}

function generateMap(mission){
 const count=Math.max(6,Number(mission.planets)||10);
 const pos=generatePlanetPositions(count);
 const names=shuffledCopy(PLANET_NAMES);
 const planets=pos.map((p,id)=>createPlanet(id,p,names[id%names.length]));
 const edges=generateEdges(planets);
 const [blueCap,redCap]=farthestPlanetPair(planets);
 const bc=clamp(Number(mission.blue)||2,1,count-1);
 const rc=clamp(Number(mission.red)||2,1,count-bc);
 distributeTerritory(planets,blueCap,redCap,bc,rc);
 const blue=planets[blueCap], red=planets[redCap];
 blue.buildings.push("barracks","yard");
 red.buildings.push("barracks","yard");
 const enemies=planets.filter(p=>p.owner==="red");
 if(mission.objective==="forts"){
  for(const p of enemies.slice(0,2)){ p.buildings.push("fort"); p.objective="fort"; }
 } else if(mission.objective==="factory"){
  const t=enemies.find(p=>p.id!==redCap)||red;
  t.buildings.push("factory"); t.objective="factory";
 } else if(mission.objective==="stations"){
  for(const p of enemies.slice(0,2)){ p.buildings.push("radar"); p.objective="station"; }
 } else if(mission.objective==="rescue"){
  const t=enemies.find(p=>p.id!==redCap)||red; t.objective="rescue";
 }
 return { planets, edges, blueCapital:blueCap, redCapital:redCap };
}

function locationPosition(loc){
 if(!loc||!game)return null;
 if(loc.kind==="planet"){
  const p=getPlanet(loc.id);
  return p&&!p.destroyed?{x:p.x,y:p.y}:null;
 }
 if(loc.kind==="space"){
  const a=getPlanet(loc.from), b=getPlanet(loc.to);
  if(!a||!b)return null;
  const t=clamp(Number(loc.t)||0,0,1);
  return { x:lerp(a.x,b.x,t), y:lerp(a.y,b.y,t) };
 }
 return null;
}

/* ---------- Войска ---------- */
const WARP_RANGE=470, WARP_COST=180;

function createUnit(side,type,planetId,overrides={}){
 const data=UNIT_TYPES[type];
 if(!data)return null;
 const unit={ id:game.nextUnitId++, side, type, name:data.name||type,
  location:{kind:"planet",id:planetId}, hp:100,maxHp:100,morale:100,
  moved:false,acted:false,defending:false,supplied:true,
  support:false,route:null, ...overrides };
 game.units.push(unit);
 return unit;
}

function initialGroundForSide(side,capitalId){
 createUnit(side,"line",capitalId);
 createUnit(side,"line",capitalId);
 createUnit(side,"assault",capitalId);
 createUnit(side,"armor",capitalId);
 createUnit(side,"medic",capitalId);
 const other=ownedPlanets(side).filter(p=>p.id!==capitalId);
 for(const p of other){
  createUnit(side,"line",p.id);
  if(rand()<0.45) createUnit(side,"guard",p.id);
 }
}

function initialFleetForSide(side,capitalId,amount){
 const count=clamp(Math.floor(Number(amount)||1),1,8);
 for(let i=0;i<count;i++){
  const type=i===0?"cruiser":i===1?"carrier":i===2?"battleship":"frigate";
  createUnit(side,type,capitalId);
 }
}

function addMissionHeroes(mission,side,planetId){
 const list=side==="blue"?mission.heroes:mission.enemies;
 if(!Array.isArray(list))return;
 for(const k of list){
  const t="hero_"+k;
  if(UNIT_TYPES[t]) createUnit(side,t,planetId);
 }
}

function newMissionState(index){
 const mission=MISSIONS[index];
 const seed=((Date.now()^Math.floor(Math.random()*0x7fffffff))>>>0)||1;
 game={ version:2, missionIndex:index, seed, initialSeed:seed,
  turn:1, money:Number(mission.money)||1000,
  enemyMoney:Number(mission.money)||1000,
  planets:[], edges:[], units:[], nextUnitId:1,
  blueCapital:null, redCapital:null,
  headquartersLost:{blue:false,red:false},
  objectiveState:{rescued:false,completed:false},
  scans:2+(HQ.research.intelligence||0),
  log:[], lastBattle:null, result:null };
 const map=generateMap(mission);
 game.planets=map.planets;
 game.edges=map.edges;
 game.blueCapital=map.blueCapital;
 game.redCapital=map.redCapital;
 initialGroundForSide("blue",map.blueCapital);
 initialGroundForSide("red",map.redCapital);
 initialFleetForSide("blue",map.blueCapital,mission.blueFleet);
 initialFleetForSide("red",map.redCapital,mission.redFleet);
 addMissionHeroes(mission,"blue",map.blueCapital);
 addMissionHeroes(mission,"red",map.redCapital);
 return game;
}

function beginMission(index){
 try {
  if(!MISSIONS[index]||!missionUnlocked(index)) return;
  newMissionState(index);
  selectedUnit=null; selectedPlanet=game.blueCapital;
  orderMode=""; busy=false;
  const home=getPlanet(game.blueCapital);
  if(home) GFX.setCamera({x:home.x, y:home.y, zoom:1});
  $("menu").classList.add("hidden");
  $("game").classList.remove("hidden");
  addLog(`Операция «${MISSIONS[index].name}» началась.`);
  addLog("Выберите планету или подразделение на карте.");
  GFX.setGame(game);
  GFX.resize();
  GFX.draw();
  saveGame();
  renderAll();
 } catch(err){
  console.error("beginMission error:", err);
  showHint("Ошибка запуска миссии: " + err.message);
 }
}

function continueMission(){
 const saved=loadJSON(SAVE_KEY,null);
 if(!saved||saved.version!==2||!Array.isArray(saved.planets)||
    !Array.isArray(saved.edges)||!Array.isArray(saved.units)||
    !MISSIONS[saved.missionIndex]||saved.result){
  message("Сохранение","Продолжить операцию не удалось.");
  return;
 }
 game=saved; selectedUnit=null; selectedPlanet=game.blueCapital;
 orderMode=""; busy=false;
 const home=getPlanet(game.blueCapital);
 if(home) GFX.setCamera({x:home.x, y:home.y, zoom:1});
 $("menu").classList.add("hidden");
 $("game").classList.remove("hidden");
 GFX.setGame(game);
 GFX.resize();
 GFX.draw();
 renderAll();
}

function returnToMenu(){
 if(busy){ showHint("Дождитесь окончания действия."); return; }
 if(game&&!game.result) saveGame();
 selectedUnit=null; selectedPlanet=null; orderMode="";
 $("game").classList.add("hidden");
 $("menu").classList.remove("hidden");
 renderCampaign();
}

/* ---------- Приказы ---------- */
function canIssueOrder(u){
 if(!u||u.hp<=0)return false;
 if(game.result||busy)return false;
 return !u.moved;
}

function locationLabel(u){
 if(!u||!u.location)return "Неизвестно";
 if(u.location.kind==="planet"){
  const p=getPlanet(u.location.id);
  return p?p.name:"Неизвестная планета";
 }
 if(u.location.kind==="space"){
  const a=getPlanet(u.location.from), b=getPlanet(u.location.to);
  const pct=Math.round(clamp(u.location.t,0,1)*100);
  return `Космос: ${a?a.name:"?"} → ${b?b.name:"?"}, ${pct}%`;
 }
 return "Неизвестно";
}

function moveGroundUnit(unit,destId){
 if(!canIssueOrder(unit)||isFleet(unit))return false;
 if(unit.location.kind!=="planet")return false;
 const src=getPlanet(unit.location.id), dst=getPlanet(destId);
 if(!src||!dst||dst.destroyed)return false;
 if(!areNeighbors(src.id,dst.id))return false;
 if(dst.owner!==unit.side){
  showHint("Для атаки выберите вражескую планету приказом боя.");
  return false;
 }
 unit.location={kind:"planet",id:dst.id};
 unit.moved=true; unit.defending=false;
 addLog(`${unit.name}: переход на ${dst.name}.`);
 return true;
}

function fleetCanReachNormally(unit,destId){
 if(!isFleet(unit)||!canIssueOrder(unit))return false;
 const dst=getPlanet(destId);
 if(!dst||dst.destroyed)return false;
 const loc=unit.location;
 if(loc.kind==="planet") return loc.id!==destId&&areNeighbors(loc.id,destId);
 if(loc.kind==="space") return destId===loc.from||destId===loc.to;
 return false;
}

function fleetArrivalIntent(unit,destId,mode="normal"){
 if(!unit||!isFleet(unit)||!canIssueOrder(unit))
  return {ok:false,reason:"Флот уже действовал."};
 const dst=getPlanet(destId);
 if(!dst||dst.destroyed)return {ok:false,reason:"Планета недоступна."};
 if(mode==="normal"&&!fleetCanReachNormally(unit,destId))
  return {ok:false,reason:"Нет доступного маршрута."};
 if(mode==="warp"){
  const pos=locationPosition(unit.location);
  if(!pos)return {ok:false,reason:"Положение флота неизвестно."};
  if(unit.location.kind==="planet"&&unit.location.id===destId)
   return {ok:false,reason:"Флот уже здесь."};
  if(distance(pos,dst)>WARP_RANGE)
   return {ok:false,reason:"Планета вне дальности варпа."};
  if(sideMoney(unit.side)<WARP_COST)
   return {ok:false,reason:"Недостаточно кредитов на варп."};
 }
 const enemy=enemyOf(unit.side);
 const defenders=unitsAtPlanet(destId,enemy).filter(isFleet);
 return { ok:true, unitId:unit.id, destinationId:destId, mode,
  cost:mode==="warp"?WARP_COST:0,
  battleRequired:defenders.length>0,
  defenderIds:defenders.map(u=>u.id) };
}

function completeFleetArrival(intent){
 if(!intent||!intent.ok)return false;
 const unit=getUnit(intent.unitId), dst=getPlanet(intent.destinationId);
 if(!unit||unit.hp<=0||!dst||dst.destroyed)return false;
 if(intent.cost){
  const f=moneyField(unit.side);
  if(game[f]<intent.cost)return false;
  game[f]-=intent.cost;
 }
 unit.location={kind:"planet",id:dst.id};
 unit.moved=true; unit.defending=false; unit.route=null;
 addLog(`${unit.name}: прибытие к планете ${dst.name}.`);
 return true;
}

function patrolBetween(unit,destId){
 if(!canIssueOrder(unit)||!isFleet(unit))return false;
 if(unit.location.kind!=="planet")return false;
 const srcId=unit.location.id, dst=getPlanet(destId);
 if(!dst||dst.destroyed||!areNeighbors(srcId,destId)){
  showHint("Выберите соседнюю планету.");
  return false;
 }
 unit.location={kind:"space",from:srcId,to:destId,t:0.5};
 unit.moved=true; unit.defending=false; unit.route=null;
 addLog(`${unit.name}: патруль между ${getPlanet(srcId).name} и ${dst.name}.`);
 return true;
}

function stopFleetInSpace(unit){
 if(!unit||!isFleet(unit)||!canIssueOrder(unit))return false;
 if(unit.location.kind!=="space"){ showHint("Корабль не в космосе."); return false; }
 unit.moved=true; unit.route=null;
 addLog(`${unit.name}: остановлен в межпланетном пространстве.`);
 return true;
}

/* ---------- Экономика и снабжение ---------- */
const BASE_PLANET_INCOME=40, CAPITAL_INCOME=120, FACTORY_INCOME=55, UNSUPPLIED_DAMAGE=5;

function supplySources(side){
 const hqLost=!!game.headquartersLost[side];
 const capId=side==="blue"?game.blueCapital:game.redCapital;
 const cap=getPlanet(capId);
 if(!hqLost&&cap&&!cap.destroyed&&cap.owner===side)return [cap.id];
 return ownedPlanets(side).filter(p=>hasBuilding(p,"yard")).map(p=>p.id);
}

function suppliedPlanetIds(side){
 const visited=new Set(), queue=supplySources(side);
 for(const id of queue) visited.add(id);
 for(let i=0;i<queue.length;i++){
  const id=queue[i];
  for(const n of neighborsOf(id)){
   if(visited.has(n))continue;
   const p=getPlanet(n);
   if(!p||p.destroyed||p.owner!==side)continue;
   visited.add(n); queue.push(n);
  }
 }
 return visited;
}

function updateSupply(side){
 const sup=suppliedPlanetIds(side);
 for(const u of livingUnits(side)){
  const loc=u.location;
  if(loc.kind==="planet") u.supplied=sup.has(loc.id);
  else if(loc.kind==="space") u.supplied=sup.has(loc.from)||sup.has(loc.to);
  else u.supplied=false;
 }
 return sup;
}

function applySupplyEffects(side){
 updateSupply(side);
 let affected=0;
 for(const u of livingUnits(side)){
  if(u.supplied){ u.morale=clamp(u.morale+3,0,100); continue; }
  u.morale=clamp(u.morale-8,0,100);
  u.hp=Math.max(1,u.hp-UNSUPPLIED_DAMAGE);
  affected++;
 }
 if(side==="blue"&&affected) addLog(`Без снабжения: ${affected} подразделений.`);
}

function planetIncome(planet,side,supplied){
 if(!planet||planet.destroyed||planet.owner!==side)return 0;
 let inc=Number(planet.income)||BASE_PLANET_INCOME;
 if(hasBuilding(planet,"factory")) inc+=FACTORY_INCOME;
 if(planet.capital===side&&!game.headquartersLost[side]) inc+=CAPITAL_INCOME;
 if(!supplied.has(planet.id)) inc=Math.floor(inc*0.5);
 if(game.headquartersLost[side]) inc=Math.floor(inc*0.75);
 return inc;
}
function calculateIncome(side){
 const sup=suppliedPlanetIds(side);
 return ownedPlanets(side).reduce((s,p)=>s+planetIncome(p,side,sup),0);
}
function collectIncome(side){
 const amount=calculateIncome(side);
 game[moneyField(side)]+=amount;
 if(side==="blue") addLog(`Доход за ход: +${fmt(amount)} кредитов.`);
 return amount;
}

function buildingCost(type){ const d=BUILDINGS[type];
 return d?Math.max(0,Number(d.cost)||0):Infinity; }

function canBuildAt(planet,side,type){
 const data=BUILDINGS[type];
 if(!planet||planet.destroyed||planet.owner!==side)
  return {ok:false,reason:"Планета не под вашим контролем."};
 if(!data)return {ok:false,reason:"Неизвестное строение."};
 if(planet.construction)return {ok:false,reason:"Уже идёт строительство."};
 if(hasBuilding(planet,type))return {ok:false,reason:"Уже построено."};
 if(sideMoney(side)<buildingCost(type))
  return {ok:false,reason:"Недостаточно кредитов."};
 return {ok:true};
}
function startConstruction(planetId,side,type){
 const planet=getPlanet(planetId);
 const check=canBuildAt(planet,side,type);
 if(!check.ok){ if(side==="blue")showHint(check.reason); return false; }
 if(!spendMissionMoney(side,buildingCost(type)))return false;
 planet.construction={type,side,remaining:Math.max(1,BUILDINGS[type].time||1)};
 if(side==="blue") addLog(`${planet.name}: начато «${BUILDINGS[type].name}».`);
 return true;
}
function progressConstruction(side){
 for(const p of game.planets){
  const pr=p.construction;
  if(!pr||pr.side!==side)continue;
  if(p.destroyed||p.owner!==side){ p.construction=null; continue; }
  pr.remaining--;
  if(pr.remaining<=0){
   if(!hasBuilding(p,pr.type)) p.buildings.push(pr.type);
   const name=BUILDINGS[pr.type]?BUILDINGS[pr.type].name:pr.type;
   p.construction=null;
   if(side==="blue") addLog(`${p.name}: «${name}» завершено.`);
  }
 }
}

function recruitmentCost(type){ const d=UNIT_TYPES[type];
 return d?Math.max(0,Number(d.cost)||0):Infinity; }
function canRecruitAt(planet,side,type){
 const data=UNIT_TYPES[type];
 if(!planet||planet.destroyed||planet.owner!==side)
  return {ok:false,reason:"Планета не под вашим контролем."};
 if(!data||data.hero)return {ok:false,reason:"Нельзя нанять."};
 if(data.fleet&&!hasBuilding(planet,"yard"))
  return {ok:false,reason:"Нужна верфь."};
 if(!data.fleet&&!hasBuilding(planet,"barracks"))
  return {ok:false,reason:"Нужны казармы."};
 if(!suppliedPlanetIds(side).has(planet.id))
  return {ok:false,reason:"Планета без снабжения."};
 if(sideMoney(side)<recruitmentCost(type))
  return {ok:false,reason:"Недостаточно кредитов."};
 return {ok:true};
}
function recruitUnit(planetId,side,type){
 const planet=getPlanet(planetId);
 const check=canRecruitAt(planet,side,type);
 if(!check.ok){ if(side==="blue")showHint(check.reason); return null; }
 if(!spendMissionMoney(side,recruitmentCost(type)))return null;
 const unit=createUnit(side,type,planetId,{moved:true,acted:true});
 if(side==="blue"&&unit) addLog(`${planet.name}: набрано «${unit.name}».`);
 return unit;
}

function loseHeadquarters(side,cause="захвачен"){
 if(game.headquartersLost[side])return false;
 game.headquartersLost[side]=true;
 for(const u of livingUnits(side)) u.morale=clamp(u.morale-30,0,100);
 const label=side==="blue"?"Штаб Республики":"Штаб противника";
 addLog(`${label} ${cause}. Мораль упала.`);
 return true;
}
const headquartersCombatMultiplier=side=>game.headquartersLost[side]?0.75:1;

function capturePlanet(planetId,newOwner){
 const planet=getPlanet(planetId);
 if(!planet||planet.destroyed||planet.owner===newOwner||
    !["blue","red"].includes(newOwner))return false;
 const oldOwner=planet.owner;
 if((oldOwner==="blue"||oldOwner==="red")&&planet.capital===oldOwner)
  loseHeadquarters(oldOwner,"захвачен");
 planet.owner=newOwner;
 planet.construction=null;
 if(newOwner==="blue") planet.discovered=true;
 if(planet.objective==="rescue"&&newOwner==="blue"){
  game.objectiveState.rescued=true;
  planet.objective=null;
  addLog("Пленные освобождены.");
 }
 addLog(`${planet.name}: контроль перешёл ${
  newOwner==="blue"?"Республике":"противнику"}.`);
 updateSupply("blue"); updateSupply("red");
 return true;
}

function resetSideOrders(side){
 for(const u of livingUnits(side)){ u.moved=false; u.acted=false; u.support=false; }
}
function upkeepSide(side){
 progressConstruction(side);
 collectIncome(side);
 applySupplyEffects(side);
 resetSideOrders(side);
}

/* ---------- Бой ---------- */
function combatValue(unit,domain){
 const type=UNIT_TYPES[unit.type];
 if(!type)return {attack:0,defense:1};
 const fleet=isFleet(unit);
 const rl=unit.side==="blue"?HQ.research:{armor:0,blasters:0,fleet:0};
 const morale=0.5+clamp(unit.morale,0,100)/200;
 const health=clamp(unit.hp/Math.max(1,unit.maxHp),0.1,1);
 const supply=unit.supplied?1:0.75;
 const cmd=headquartersCombatMultiplier(unit.side);
 let attack=Math.max(1,Number(type.attack)||1);
 let defense=Math.max(1,Number(type.defense)||1);
 if(domain==="space"&&fleet&&Number(type.space)) attack=Number(type.space);
 attack*=1+0.08*(rl.blasters||0);
 defense*=1+0.08*(rl.armor||0);
 if(fleet){ const b=1+0.08*(rl.fleet||0); attack*=b; defense*=b; }
 if(unit.defending) defense*=1.2;
 return { attack:attack*morale*health*supply*cmd,
  defense:defense*morale*health*supply*cmd };
}
function snapshotCombatant(u){
 return {id:u.id,side:u.side,type:u.type,name:u.name,
  hp:u.hp,maxHp:u.maxHp,morale:u.morale};
}
function combatGroupPower(units,domain,defending,planet){
 let total=0;
 for(const u of units){
  const v=combatValue(u,domain);
  total+=defending?v.defense+v.attack*0.35:v.attack+v.defense*0.25;
 }
 if(defending&&planet&&domain==="ground"){
  if(hasBuilding(planet,"fort")) total*=1.25;
  if(hasBuilding(planet,"shield")) total*=1.12;
 }
 if(defending&&planet&&domain==="space"){
  if(hasBuilding(planet,"shield")) total*=1.12;
 }
 return total;
}
function damageGroup(units,amount){
 const alive=units.filter(u=>u.hp>0);
 if(!alive.length||amount<=0)return;
 const ordered=shuffledCopy(alive);
 let remaining=Math.ceil(amount);
 for(let i=0;i<ordered.length&&remaining>0;i++){
  const left=ordered.length-i;
  const share=Math.max(1,Math.ceil(remaining/left));
  const u=ordered[i];
  const actual=Math.min(u.hp,share);
  u.hp-=actual; remaining-=actual;
  u.morale=clamp(u.morale-Math.ceil(actual/6),0,100);
 }
}
function removeDeadUnits(){
 game.units=game.units.filter(u=>u.hp>0);
 if(selectedUnit!==null&&!getUnit(selectedUnit)) selectedUnit=null;
}
function resolveStrategicBattle(attackerIds,defenderIds,domain,planetId){
 const attackers=attackerIds.map(getUnit).filter(u=>u&&u.hp>0);
 const defenders=defenderIds.map(getUnit).filter(u=>u&&u.hp>0);
 if(!attackers.length)return {won:false,reason:"Нет атакующих."};
 const planet=getPlanet(planetId);
 const record={ seed:game.seed>>>0, domain, planetId,
  attackers:attackers.map(snapshotCombatant),
  defenders:defenders.map(snapshotCombatant),
  rounds:0, winner:null };
 updateSupply("blue"); updateSupply("red");
 for(let round=0;round<6;round++){
  const a=attackers.filter(u=>u.hp>0), d=defenders.filter(u=>u.hp>0);
  if(!a.length||!d.length)break;
  const ap=combatGroupPower(a,domain,false,planet);
  const dp=combatGroupPower(d,domain,true,planet);
  const ar=clamp(ap/Math.max(1,dp),0.3,3);
  const dr=clamp(dp/Math.max(1,ap),0.3,3);
  const dmgD=(14+12*ar)*(0.85+rand()*0.3)*a.length;
  const dmgA=(12+11*dr)*(0.85+rand()*0.3)*d.length;
  damageGroup(defenders,dmgD);
  damageGroup(attackers,dmgA);
  record.rounds++;
 }
 const sa=attackers.filter(u=>u.hp>0), sd=defenders.filter(u=>u.hp>0);
 const won=sa.length>0&&sd.length===0;
 record.winner=won?attackers[0].side:enemyOf(attackers[0].side);
 record.attackerResult=attackers.map(snapshotCombatant);
 record.defenderResult=defenders.map(snapshotCombatant);
 game.lastBattle=record;
 removeDeadUnits();
 return {won,record,
  survivingAttackerIds:sa.map(u=>u.id),
  survivingDefenderIds:sd.map(u=>u.id)};
}

function issueFleetMove(unitId,destinationId,mode="normal"){
 const unit=getUnit(unitId);
 if(!unit)return false;
 const intent=fleetArrivalIntent(unit,destinationId,mode);
 if(!intent.ok){
  if(unit.side==="blue") showHint(intent.reason);
  return false;
 }
 const fromPos=locationPosition(unit.location);
 if(intent.cost&&!spendMissionMoney(unit.side,intent.cost)){
  if(unit.side==="blue") showHint("Недостаточно кредитов на варп.");
  return false;
 }
 intent.cost=0;
 if(intent.battleRequired){
  const result=resolveStrategicBattle([unit.id],intent.defenderIds,
    "space",destinationId);
  if(!result.won){
   const survivor=getUnit(unitId);
   if(survivor) survivor.moved=true;
   addLog("Орбитальная атака отражена.");
   checkMissionOutcome();
   return false;
  }
 }
 const arrived=completeFleetArrival(intent);
 if(arrived&&mode==="warp"&&fromPos){
  const dst=getPlanet(destinationId);
  if(dst) GFX.startWarpEffect(fromPos.x,fromPos.y,dst.x,dst.y);
 }
 checkMissionOutcome();
 return arrived;
}

function issueGroundAttack(sourceId,destinationId,side){
 const source=getPlanet(sourceId), destination=getPlanet(destinationId);
 if(!source||!destination||source.destroyed||destination.destroyed||
    source.owner!==side||destination.owner===side||
    !areNeighbors(sourceId,destinationId)){
  if(side==="blue") showHint("Недоступная цель.");
  return false;
 }
 const attackers=groundAt(sourceId,side).filter(u=>canIssueOrder(u)&&!u.acted);
 if(!attackers.length){
  if(side==="blue") showHint("Нет готовых войск.");
  return false;
 }
 if(!friendlyFleetAt(sourceId,side).length){
  if(side==="blue") showHint("Нужен корабль у исходной планеты.");
  return false;
 }
 const enemy=enemyOf(side);
 if(friendlyFleetAt(destinationId,enemy).length){
  if(side==="blue") showHint("Сначала очистите орбиту.");
  return false;
 }
 const defenders=groundAt(destinationId,enemy);
 for(const u of attackers){ u.moved=true; u.acted=true; u.defending=false; }
 let won=true, survivors=attackers;
 if(defenders.length){
  const result=resolveStrategicBattle(attackers.map(u=>u.id),
    defenders.map(u=>u.id),"ground",destinationId);
  won=result.won;
  survivors=result.survivingAttackerIds.map(getUnit).filter(Boolean);
 }
 if(!won){
  addLog(`Высадка на ${destination.name} отражена.`);
  checkMissionOutcome();
  return false;
 }
 for(const u of survivors) u.location={kind:"planet",id:destinationId};
 capturePlanet(destinationId,side);
 checkMissionOutcome();
 return true;
}

const friendlyFleetAt=(id,side)=>unitsAtPlanet(id,side).filter(isFleet);
const groundAt=(id,side)=>unitsAtPlanet(id,side).filter(u=>!isFleet(u));

/* ---------- Цели ---------- */
function objectiveProgress(){
 if(!game)return {done:false,text:""};
 const mission=currentMission();
 const targets=game.planets.filter(p=>p.objective);
 switch(mission.objective){
  case "forts":{
   const forts=targets.filter(p=>p.objective==="fort");
   const cleared=forts.filter(p=>p.destroyed||p.owner==="blue"||
     !hasBuilding(p,"fort")).length;
   return {done:forts.length>0&&cleared===forts.length,
    text:`Укрепления: ${cleared}/${forts.length}`};
  }
  case "factory":{
   const f=targets.find(p=>p.objective==="factory");
   const done=!!f&&(f.destroyed||f.owner==="blue"||!hasBuilding(f,"factory"));
   return {done,text:done?"Завод нейтрализован.":"Нейтрализуйте завод."};
  }
  case "stations":{
   const st=targets.filter(p=>p.objective==="station");
   const cleared=st.filter(p=>p.destroyed||p.owner==="blue"||
     !hasBuilding(p,"radar")).length;
   return {done:st.length>0&&cleared===st.length,
    text:`Станции: ${cleared}/${st.length}`};
  }
  case "rescue":
   return {done:!!game.objectiveState.rescued,
    text:game.objectiveState.rescued?"Пленные освобождены.":"Захватите планету с пленными."};
  case "control":{
   const req=Math.max(1,Number.isFinite(Number(mission.goal))?
    Number(mission.goal):Math.ceil(game.planets.length/2));
   const ctrl=ownedPlanets("blue").length;
   const earliest=Number(mission.earliest)||1;
   return {done:ctrl>=req&&game.turn>=earliest,
    text:`Планеты: ${ctrl}/${req}; с хода ${earliest}.`};
  }
  default:
   return {done:!!game.headquartersLost.red,
    text:"Захватите или уничтожьте штаб противника."};
 }
}

function missionReward(index){
 return {credits:500+index*70,metal:260+index*35,data:120+index*20};
}
function awardMissionVictory(index){
 if(!HQ.wins.includes(index)) HQ.wins.push(index);
 if(!HQ.rewardedMissions.includes(index)){
  const reward=missionReward(index);
  HQ.resources.credits+=reward.credits;
  HQ.resources.metal+=reward.metal;
  HQ.resources.data+=reward.data;
  HQ.rewardedMissions.push(index);
  hqReport(`Победа: ${MISSIONS[index].name}. Награда: ${costText(reward)}.`);
  if(index===4&&!HQ.blueprints.deathStar){
   HQ.blueprints.deathStar=true;
   hqReport("Захвачены чертежи Звезды Смерти.");
  }
 }
 saveHQ();
}
function finishMission(won,reason){
 if(!game||game.result)return;
 game.result={won,reason,turn:game.turn};
 if(won) awardMissionVictory(game.missionIndex);
 addLog(`${won?"Победа":"Поражение"}: ${reason}`);
 saveJSON(SAVE_KEY,game);
 const rewardNote=won?"<p>Награда передана в штаб.</p>":"";
 showModal(won?"Операция завершена":"Операция провалена",
  `<p>${esc(reason)}</p>${rewardNote}`,
  [{text:"В главное меню",action:()=>{ busy=false; returnToMenu(); }}]);
}
function checkMissionOutcome(){
 if(!game||game.result)return;
 const mission=currentMission();
 if(mission.objective==="rescue"&&!game.objectiveState.rescued){
  const rp=game.planets.find(p=>p.objective==="rescue");
  if(rp&&rp.destroyed){ finishMission(false,"Планета с пленными уничтожена."); return; }
 }
 const progress=objectiveProgress();
 if(progress.done){ game.objectiveState.completed=true;
  finishMission(true,progress.text); return; }
 if(!ownedPlanets("blue").length){
  finishMission(false,"Республика потеряла все планеты."); return; }
 if(game.turn>mission.turns){ finishMission(false,"Время операции истекло."); }
}

/* ---------- Звезда Смерти ---------- */
function canFireDeathStar(planetId){
 if(!game||game.result||busy)
  return {ok:false,reason:"Сейчас нельзя стрелять."};
 if(!HQ.projects.deathStarBuilt)
  return {ok:false,reason:"Звезда Смерти не построена."};
 const p=getPlanet(planetId);
 if(!p||p.destroyed)return {ok:false,reason:"Выберите планету."};
 if(game.money<DEATH_STAR_SHOT_COST)
  return {ok:false,reason:`Нужно ${fmt(DEATH_STAR_SHOT_COST)} кредитов.`};
 return {ok:true};
}
function fireDeathStar(planetId){
 const check=canFireDeathStar(planetId);
 if(!check.ok){ showHint(check.reason); return false; }
 const planet=getPlanet(planetId), oldOwner=planet.owner;
 if((oldOwner==="blue"||oldOwner==="red")&&planet.capital===oldOwner)
  loseHeadquarters(oldOwner,"уничтожен");
 game.money-=DEATH_STAR_SHOT_COST;
 let lost=0;
 for(const u of game.units){
  const l=u.location;
  const onPlanet=l.kind==="planet"&&l.id===planetId;
  const onRoute=l.kind==="space"&&(l.from===planetId||l.to===planetId);
  if(onPlanet||onRoute){ u.hp=0; lost++; }
 }
 planet.destroyed=true; planet.owner="neutral";
 planet.buildings=[]; planet.construction=null;
 game.edges=game.edges.filter(([a,b])=>a!==planetId&&b!==planetId);
 removeDeadUnits();
 updateSupply("blue"); updateSupply("red");
 addLog(`Звезда Смерти уничтожила ${planet.name}. Потери: ${lost}.`);
 GFX.startPlanetDestructionEffect(planet.x,planet.y);
 checkMissionOutcome();
 if(!game.result) saveGame();
 renderAll();
 return true;
}
function confirmDeathStarShot(planetId){
 const check=canFireDeathStar(planetId);
 if(!check.ok){ showHint(check.reason); return; }
 const p=getPlanet(planetId);
 const warn=p.objective==="rescue"&&!game.objectiveState.rescued
  ?"<p><b>Уничтожение провалит спасательную миссию.</b></p>":"";
 showModal("Подтвердить выстрел",
  `<p>Уничтожить <b>${esc(p.name)}</b>?</p>
   <p>Стоимость: ${fmt(DEATH_STAR_SHOT_COST)} кредитов.</p>${warn}`,
  [{text:"Отмена"},{text:"Огонь",action:()=>fireDeathStar(planetId)}]);
}

/* ---------- ИИ ---------- */
function aiPlanetScore(planet,side){
 if(!planet||planet.destroyed)return -Infinity;
 let s=0;
 if(planet.owner===enemyOf(side)) s+=30;
 if(planet.owner==="neutral") s+=15;
 if(planet.capital===enemyOf(side)) s+=35;
 if(planet.objective) s+=12;
 if(hasBuilding(planet,"factory")) s+=8;
 if(hasBuilding(planet,"yard")) s+=8;
 s-=groundAt(planet.id,enemyOf(side)).length*5;
 return s;
}
function aiBuildAndRecruit(){
 const side="red", planets=ownedPlanets(side);
 for(const p of planets){
  if(!p.construction&&!hasBuilding(p,"factory")&&
     sideMoney(side)>=buildingCost("factory")+150){
   startConstruction(p.id,side,"factory"); break;
  }
 }
 const rp=planets.filter(p=>hasBuilding(p,"barracks")&&
  suppliedPlanetIds(side).has(p.id));
 if(!rp.length)return;
 rp.sort((a,b)=>groundAt(a.id,side).length-groundAt(b.id,side).length);
 const target=rp[0];
 const type=rand()<0.3?"assault":"line";
 recruitUnit(target.id,side,type);
}
function aiFleetOrders(){
 const fleets=livingUnits("red").filter(u=>isFleet(u)&&canIssueOrder(u)).slice();
 for(const fleet of fleets){
  if(!getUnit(fleet.id)||game.result)break;
  const loc=fleet.location;
  let candidates=[];
  if(loc.kind==="planet") candidates=neighborsOf(loc.id).map(getPlanet).filter(Boolean);
  else if(loc.kind==="space") candidates=[getPlanet(loc.from),getPlanet(loc.to)]
   .filter(p=>p&&!p.destroyed);
  if(!candidates.length)continue;
  candidates.sort((a,b)=>aiPlanetScore(b,"red")-aiPlanetScore(a,"red"));
  const target=candidates[0];
  const enemyShips=friendlyFleetAt(target.id,"blue");
  if(enemyShips.length>1&&fleet.hp<75)continue;
  issueFleetMove(fleet.id,target.id,"normal");
 }
}
function aiGroundOrders(){
 const sources=ownedPlanets("red").slice();
 for(const source of sources){
  if(game.result)break;
  const ready=groundAt(source.id,"red").filter(u=>canIssueOrder(u)&&!u.acted);
  if(!ready.length||!friendlyFleetAt(source.id,"red").length)continue;
  const candidates=neighborsOf(source.id).map(getPlanet)
   .filter(p=>p&&p.owner!=="red"&&!p.destroyed)
   .filter(p=>!friendlyFleetAt(p.id,"blue").length);
  if(!candidates.length)continue;
  candidates.sort((a,b)=>aiPlanetScore(b,"red")-aiPlanetScore(a,"red"));
  const target=candidates[0];
  const defenders=groundAt(target.id,"blue");
  if(ready.length>=defenders.length||rand()<0.2)
   issueGroundAttack(source.id,target.id,"red");
 }
}
function endPlayerTurn(){
 if(!game||busy||game.result)return;
 orderMode=""; selectedUnit=null;
 addLog("Ход противника.");
 upkeepSide("red");
 aiBuildAndRecruit();
 aiGroundOrders();
 if(!game.result) aiFleetOrders();
 if(game.result){ renderAll(); GFX.draw(); return; }
 game.turn++;
 checkMissionOutcome();
 if(!game.result){
  upkeepSide("blue");
  addLog(`Ход Республики: ${game.turn}.`);
  checkMissionOutcome();
 }
 if(!game.result) saveGame();
 renderAll();
 GFX.draw();
}

/* ---------- Панели ---------- */
const setText=(id,v)=>{ const e=$(id); if(e)e.textContent=String(v); };
const setDisabled=(id,d)=>{ const e=$(id); if(e)e.disabled=!!d; };
const selectedPlanetObject=()=>selectedPlanet===null?null:getPlanet(selectedPlanet);

function cancelOrder(){ orderMode=""; showHint("Приказ отменён."); renderAll(); }
function beginTargetOrder(mode,hint){
 if(!game||game.result||busy)return;
 orderMode=mode; showHint(hint); renderAll();
}
function selectMapPlanet(id){
 const planet=getPlanet(id);
 if(!planet||!game||busy||game.result)return;
 const unit=selectedFriendlyUnit();
 if(orderMode==="deathStar"){
  orderMode=""; selectedPlanet=id;
  confirmDeathStarShot(id);
  renderAll(); GFX.draw(); return;
 }
 if(orderMode==="groundAttack"){
  const source=selectedPlanetObject();
  orderMode="";
  if(source) issueGroundAttack(source.id,id,"blue");
  selectedPlanet=id; selectedUnit=null;
  if(!game.result) saveGame();
  renderAll(); GFX.draw(); return;
 }
 if(orderMode&&unit){
  const mode=orderMode;
  orderMode="";
  if(mode==="move"){
   if(isFleet(unit)) issueFleetMove(unit.id,id,"normal");
   else moveGroundUnit(unit,id);
  } else if(mode==="patrol") patrolBetween(unit,id);
  else if(mode==="warp") issueFleetMove(unit.id,id,"warp");
  selectedPlanet=id;
  if(!game.result) saveGame();
  renderAll(); GFX.draw(); return;
 }
 orderMode=""; selectedPlanet=id; selectedUnit=null;
 if(!planet.discovered&&planet.owner!=="blue")
  showHint("Планета не разведана. Нажмите «Разведка».");
 renderAll(); GFX.draw();
}
function selectPlayerUnit(id){
 const unit=getUnit(id);
 if(!unit||unit.side!=="blue"||unit.hp<=0)return;
 selectedUnit=unit.id; orderMode="";
 if(unit.location.kind==="planet") selectedPlanet=unit.location.id;
 else selectedPlanet=null;
 showHint(`${unit.name}: ${locationLabel(unit)}.`);
 renderAll(); GFX.draw();
}

function renderStats(){
 const mission=currentMission();
 setText("missionName",mission.name);
 setText("turn",`Ход ${game.turn}/${mission.turns}`);
 $("stats").textContent=
  `Кредиты: ${fmt(game.money)} · Доход: +${fmt(calculateIncome("blue"))}/ход · `+
  `Планеты: ${ownedPlanets("blue").length} · Разведка: ${game.scans}`;
 setText("objective",mission.text||"Выполните задачу.");
 setText("objectiveProgress",objectiveProgress().text);
 setDisabled("endTurn",busy||!!game.result);
}

function renderPlanetPanel(){
 const planet=selectedPlanetObject();
 const info=$("planetInfo"), list=$("localUnits");
 list.innerHTML="";
 if(!planet){
  info.textContent="Планета не выбрана.";
  for(const id of["surfaceBtn","buildBtn","recruitBtn","shipBtn","scanBtn","deathStarBtn"])
   setDisabled(id,true);
  return;
 }
 const visible=planet.discovered||planet.owner==="blue";
 const owner=planet.destroyed?"уничтожена":planet.owner==="blue"?"Республика":
  visible?(planet.owner==="red"?"противник":"нейтральная"):"неизвестно";
 const details=[planet.name,`Владелец: ${owner}`];
 if(visible&&!planet.destroyed){
  const b=BIOMES[planet.biome];
  details.push(`Мир: ${b?b.name:"неизвестный"}`);
  if(planet.buildings.length) details.push("Строения: "+
   planet.buildings.map(t=>BUILDINGS[t]?BUILDINGS[t].name:t).join(", "));
  if(planet.construction){
   const pr=planet.construction,d=BUILDINGS[pr.type];
   details.push(`Строится: ${d?d.name:pr.type}, осталось: ${pr.remaining}`);
  }
  if(planet.objective) details.push("Объект задания.");
  if(planet.capital) details.push("Столица.");
 }
 info.textContent=details.join(" · ");
 const local=game.units.filter(u=>u.hp>0&&u.location.kind==="planet"&&
  u.location.id===planet.id&&(u.side==="blue"||visible));
 for(const u of local){
  const btn=document.createElement("button");
  btn.textContent=`${u.side==="blue"?"◆":"◆ Враг:"} ${u.name} · ${Math.ceil(u.hp)} HP`;
  if(u.side==="blue") btn.addEventListener("click",()=>selectPlayerUnit(u.id));
  else btn.disabled=true;
  list.appendChild(btn);
 }
 const own=planet.owner==="blue"&&!planet.destroyed;
 setDisabled("surfaceBtn",planet.destroyed);
 setDisabled("buildBtn",!own||busy);
 setDisabled("recruitBtn",!own||busy);
 setDisabled("shipBtn",!own||busy);
 setDisabled("scanBtn",planet.destroyed||game.scans<=0||busy);
 setDisabled("deathStarBtn",planet.destroyed||!HQ.projects.deathStarBuilt||busy);
}

function renderUnitPanel(){
 const unit=selectedFriendlyUnit();
 if(!unit){
  setText("unitInfo","Подразделение не выбрано.");
  for(const id of["moveBtn","defendBtn","supportBtn","evacBtn",
   "patrolBtn","warpBtn","stopBtn","findBtn"])
   setDisabled(id,true);
  return;
 }
 const status=[unit.name,locationLabel(unit),
  `HP: ${Math.ceil(unit.hp)}/${unit.maxHp}`,
  `мораль: ${Math.ceil(unit.morale)}`,
  unit.supplied?"снабжается":"без снабжения",
  unit.moved?"движение использовано":"готов"];
 setText("unitInfo",status.join(" · "));
 const ready=canIssueOrder(unit);
 setDisabled("moveBtn",!ready);
 setDisabled("patrolBtn",!ready||!isFleet(unit)||unit.location.kind!=="planet");
 setDisabled("warpBtn",!ready||!isFleet(unit));
 setDisabled("stopBtn",!ready||!isFleet(unit)||unit.location.kind!=="space");
 setDisabled("defendBtn",busy||unit.acted);
 setDisabled("supportBtn",busy||unit.acted);
 setDisabled("findBtn",false);
 setDisabled("evacBtn",true);
}

function renderRoster(){
 const box=$("roster");
 box.innerHTML="";
 const units=livingUnits("blue");
 if(!units.length){ box.textContent="Подразделений нет."; return; }
 for(const u of units){
  const btn=document.createElement("button");
  btn.textContent=`${u.name} · ${locationLabel(u)} · ${Math.ceil(u.hp)} HP`;
  if(u.id===selectedUnit) btn.setAttribute("aria-current","true");
  btn.addEventListener("click",()=>selectPlayerUnit(u.id));
  box.appendChild(btn);
 }
}
function renderLog(){
 const box=$("log");
 box.innerHTML="";
 for(const entry of (game.log||[]).slice(-30).reverse()){
  const line=document.createElement("div");
  line.textContent=String(entry.text||entry);
  box.appendChild(line);
 }
}
function renderAll(){
 if(!game)return;
 updateSupply("blue"); updateSupply("red");
 renderStats();
 renderPlanetPanel();
 renderUnitPanel();
 renderRoster();
 renderLog();
 setDisabled("cancelBtn",!orderMode);
 setDisabled("replayBtn",!game.lastBattle||busy);
}

/* ---------- Меню строительства и набора ---------- */
function openBuildMenu(){
 const planet=selectedPlanetObject();
 if(!planet||planet.owner!=="blue"||planet.destroyed)return;
 showModal(`Строительство: ${planet.name}`,
  `<p>Кредиты: ${fmt(game.money)}</p><div id="buildChoices" class="shop"></div>`,
  [{text:"Закрыть"}]);
 const box=$("buildChoices");
 for(const [type,data] of Object.entries(BUILDINGS)){
  const btn=document.createElement("button");
  const check=canBuildAt(planet,"blue",type);
  btn.innerHTML=`<span>${esc(data.name)}<small>${esc(data.description||"")}</small></span>`+
   `<span>${fmt(data.cost)}</span>`;
  btn.disabled=!check.ok;
  btn.addEventListener("click",()=>{
   if(startConstruction(planet.id,"blue",type)){
    closeModal(); saveGame(); renderAll(); GFX.draw();
   }
  });
  box.appendChild(btn);
 }
}
function openRecruitMenu(){
 const planet=selectedPlanetObject();
 if(!planet||planet.owner!=="blue"||planet.destroyed)return;
 showModal(`Набор: ${planet.name}`,
  `<p>Кредиты: ${fmt(game.money)}</p><div id="recruitChoices" class="shop"></div>`,
  [{text:"Закрыть"}]);
 const box=$("recruitChoices");
 for(const [type,data] of Object.entries(UNIT_TYPES)){
  if(data.hero)continue;
  const btn=document.createElement("button");
  const check=canRecruitAt(planet,"blue",type);
  btn.innerHTML=`<span>${esc(data.name)}<small>${
   data.fleet?"Корабль":"Наземное"} · Атака ${data.attack} · Защита ${data.defense}</small></span>`+
   `<span>${fmt(data.cost)}</span>`;
  btn.disabled=!check.ok;
  btn.addEventListener("click",()=>{
   if(recruitUnit(planet.id,"blue",type)){
    closeModal(); saveGame(); renderAll(); GFX.draw();
   }
  });
  box.appendChild(btn);
 }
}
function doScan(){
 const planet=selectedPlanetObject();
 if(!planet||game.scans<=0)return;
 game.scans--;
 planet.discovered=true;
 addLog(`${planet.name}: разведка выполнена.`);
 saveGame(); renderAll(); GFX.draw();
}
function defendSelected(){
 const u=selectedFriendlyUnit();
 if(!u)return;
 u.defending=true; u.acted=true;
 addLog(`${u.name}: приказ на оборону.`);
 saveGame(); renderAll();
}
function supportSelected(){
 const u=selectedFriendlyUnit();
 if(!u)return;
 u.support=true; u.acted=true;
 addLog(`${u.name}: огневая поддержка.`);
 saveGame(); renderAll();
}
function findSelected(){
 const u=selectedFriendlyUnit();
 if(!u)return;
 const pos=locationPosition(u.location);
 if(pos) GFX.setCamera({x:pos.x,y:pos.y});
 GFX.draw();
}

/* ---------- Модалки ---------- */
function closeModal(){
 $("modal").classList.add("hidden");
 $("modalBody").innerHTML="";
 $("modalActions").innerHTML="";
}
function showModal(title,html,buttons=[]){
 $("modalTitle").textContent=title;
 $("modalBody").innerHTML=html;
 const actions=$("modalActions");
 actions.innerHTML="";
 for(const item of buttons){
  const btn=document.createElement("button");
  btn.textContent=item.text;
  if(item.className)btn.className=item.className;
  btn.addEventListener("click",()=>{
   if(item.close!==false) closeModal();
   if(item.action) item.action();
  });
  actions.appendChild(btn);
 }
 $("modal").classList.remove("hidden");
}
function message(title,text){
 showModal(title,`<p>${esc(text)}</p>`,[{text:"Понятно"}]);
}

/* ---------- Кампания ---------- */
function missionUnlocked(index){
 if(index===0)return true;
 return HQ.wins.includes(index-1);
}
function renderCampaign(){
 const container=$("campaign");
 container.innerHTML="";
 for(const ep of EPISODES){
  const section=document.createElement("section");
  section.className="episode";
  const heading=document.createElement("h3");
  heading.textContent=`Эпизод ${ep.number}. ${ep.title}`;
  section.appendChild(heading);
  MISSIONS.forEach((m,i)=>{
   if(m.episode!==ep.number)return;
   const btn=document.createElement("button");
   const unlocked=missionUnlocked(i), won=HQ.wins.includes(i);
   btn.className="missionButton";
   btn.disabled=!unlocked;
   btn.textContent=`${won?"✓ ":unlocked?"":"🔒 "}${i+1}. ${m.name}`;
   btn.addEventListener("click",()=>showMissionBriefing(i));
   section.appendChild(btn);
  });
  container.appendChild(section);
 }
 $("continueBtn").disabled=!loadJSON(SAVE_KEY,null);
}
function showMissionBriefing(index){
 const mission=MISSIONS[index];
 if(!mission||!missionUnlocked(index))return;
 const episode=EPISODES.find(e=>e.number===mission.episode);
 const isEpisodeStart=index===0||MISSIONS[index-1].episode!==mission.episode;
 const text=`
  <p><b>Эпизод ${esc(mission.episode)}:</b> ${esc(episode?episode.title:"")}</p>
  <p><b>Сектор:</b> ${esc(mission.sector)}</p>
  <p>${esc(mission.text||"")}</p>
  <p><b>Лимит:</b> ${fmt(mission.turns)} ходов.</p>
  ${index===4?"<p><b>Сюжетная награда:</b> чертежи Звезды Смерти.</p>":""}
 `;
 showModal(mission.name,text,[
  {text:"Назад"},
  {text:"Начать операцию",action:()=>{
   if(isEpisodeStart) playEpisodeCrawl(mission.episode,()=>beginMission(index));
   else beginMission(index);
  }}
 ]);
}

/* ---------- Штаб ---------- */
function resourceLine(r){
 return [`Кредиты: ${fmt(r.credits||0)}`,`металл: ${fmt(r.metal||0)}`,
  `данные: ${fmt(r.data||0)}`].join(" · ");
}
function openHeadquarters(){
 const body=`
  <p><b>Ресурсы штаба</b><br>${esc(resourceLine(HQ.resources))}</p>
  <p>Ресурсы штаба не равны бюджету миссии. Награды за пройденную миссию повторно не выдаются.</p>
  <h3 class="hqHeading">Исследования</h3>
  <div id="hqResearch" class="shop"></div>
  <h3 class="hqHeading">Особый проект</h3>
  <div id="hqProject"></div>
  <h3 class="hqHeading">Журнал штаба</h3>
  <div id="hqHistory"></div>
 `;
 showModal("Штаб кампании",body,[{text:"Закрыть"}]);
 const box=$("hqResearch");
 for(const [key,info] of Object.entries(RESEARCH)){
  const level=HQ.research[key]||0;
  const row=document.createElement("div");
  row.style.marginBottom="12px";
  const desc=document.createElement("div");
  desc.textContent=`${info.name}: ${level}/${info.max} — ${info.description||""}`;
  row.appendChild(desc);
  const btn=document.createElement("button");
  if(level>=info.max){
   btn.textContent="Исследовано";
   btn.disabled=true;
  } else {
   const cost=info.cost(level);
   btn.textContent=`Улучшить: ${costText(cost)}`;
   btn.disabled=!canAfford(cost);
   btn.addEventListener("click",()=>{
    if(!canAfford(cost))return;
    payHQ(cost);
    HQ.research[key]=level+1;
    hqReport(`${info.name}: уровень ${level+1}.`);
    saveHQ();
    openHeadquarters();
   });
  }
  row.appendChild(btn);
  box.appendChild(row);
 }
 const projectBox=$("hqProject");
 if(HQ.projects.deathStarBuilt){
  projectBox.innerHTML=`<p><b>Звезда Смерти построена.</b></p>
   <p>Выстрел стоит ${fmt(DEATH_STAR_SHOT_COST)} кредитов миссии.</p>`;
 } else if(!HQ.blueprints.deathStar){
  projectBox.innerHTML=`<p>Чертежи Звезды Смерти ещё не захвачены.</p>`;
 } else {
  const desc=document.createElement("p");
  desc.textContent=`Чертежи получены. Стоимость: ${costText(DEATH_STAR_BUILD_COST)}.`;
  projectBox.appendChild(desc);
  const build=document.createElement("button");
  build.textContent="Построить Звезду Смерти";
  build.disabled=!canAfford(DEATH_STAR_BUILD_COST);
  build.addEventListener("click",()=>{
   if(!canAfford(DEATH_STAR_BUILD_COST))return;
   payHQ(DEATH_STAR_BUILD_COST);
   HQ.projects.deathStarBuilt=true;
   hqReport("Звезда Смерти построена.");
   saveHQ();
   openHeadquarters();
  });
  projectBox.appendChild(build);
 }
 const hist=$("hqHistory");
 for(const entry of (HQ.history||[]).slice(-8).reverse()){
  const d=document.createElement("div");
  d.textContent=entry;
  hist.appendChild(d);
 }
}

/* ---------- Заставка ---------- */
function finishCrawl(){
 if(crawlTimer!==null){ clearTimeout(crawlTimer); crawlTimer=null; }
 $("crawlScreen").classList.add("hidden");
 const cb=crawlDone;
 crawlDone=null;
 if(cb){
  try { cb(); }
  catch(err){
   console.error("crawl callback error:", err);
   showHint("Ошибка после заставки: " + err.message);
  }
 }
}
function playEpisodeCrawl(number,callback){
 const ep=EPISODES.find(e=>e.number===number);
 if(!ep){ callback(); return; }
 if(crawlTimer!==null) clearTimeout(crawlTimer);
 crawlDone=callback;
 $("crawlIntro").textContent="Давным-давно, в далёкой-далёкой галактике...";
 $("crawlLogo").textContent="ЗВЁЗДНЫЕ ВОЙНЫ";
 const paragraphs=ep.paragraphs.map(p=>`<p>${esc(p)}</p>`).join("");
 $("crawlText").innerHTML=`<h2>ЭПИЗОД ${esc(String(number))}</h2>
  <h1>${esc(ep.title)}</h1><h3>${esc(ep.subtitle||"")}</h3>${paragraphs}`;
 const stars=$("crawlStars");
 stars.innerHTML="";
 const sr=visual(1000+number);
 for(let i=0;i<80;i++){
  const s=document.createElement("i");
  s.style.position="absolute";
  s.style.left=`${sr()*100}%`;
  s.style.top=`${sr()*100}%`;
  s.style.width=s.style.height=`${1+Math.floor(sr()*2)}px`;
  s.style.background="white";
  s.style.opacity=String(.3+sr()*.7);
  stars.appendChild(s);
 }
 $("crawlScreen").classList.remove("hidden");
 const text=$("crawlText");
 text.style.animation="none";
 void text.offsetWidth;
 text.style.animation="";
 const reducedMotion=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
 crawlTimer=setTimeout(finishCrawl,reducedMotion?8000:30000);
}

/* ---------- Звук ---------- */
function toggleSound(){
 soundEnabled=!soundEnabled;
 $("soundBtn").textContent=soundEnabled?"🔊":"🔇";
 $("menuSound").textContent=`Звук: ${soundEnabled?"вкл.":"выкл."}`;
}

/* ---------- Инициализация ---------- */
function init(){
 window.addEventListener("error",e=>{
  console.error("Global error:",e.error);
  const hint=document.getElementById("hint");
  if(hint) hint.textContent="Ошибка: "+(e.error?.message||e.message);
 });

 $("continueBtn").addEventListener("click",continueMission);
 $("headquartersBtn").addEventListener("click",openHeadquarters);
 $("helpMenuBtn").addEventListener("click",()=>message("Как играть",
  "Выбирайте планету, стройте, набирайте войска и двигайте флот. " +
  "Захват или уничтожение столицы противника снижает его боеспособность. " +
  "Для высадки нужен корабль у исходной планеты. " +
  "Корабли могут патрулировать, останавливаться в космосе и совершать варп-прыжок."));
 $("menuSound").addEventListener("click",toggleSound);

 $("soundBtn").addEventListener("click",toggleSound);
 $("helpGameBtn").addEventListener("click",()=>message("Помощь",
  "Корабли: патруль, остановка в космосе, варп-прыжок. " +
  "Звезда Смерти уничтожает планету за 1500 кредитов миссии."));
 $("menuBtn").addEventListener("click",returnToMenu);

 $("zoomInBtn").addEventListener("click",()=>{
  const c=GFX.getCamera();
  GFX.setCamera({zoom:clamp(c.zoom*1.2,0.4,3)});
  GFX.draw();
 });
 $("zoomOutBtn").addEventListener("click",()=>{
  const c=GFX.getCamera();
  GFX.setCamera({zoom:clamp(c.zoom/1.2,0.4,3)});
  GFX.draw();
 });
 $("resetCamBtn").addEventListener("click",()=>{
  const home=getPlanet(game?.blueCapital);
  GFX.setCamera({zoom:1, x:home?home.x:500, y:home?home.y:500});
  GFX.draw();
 });
 $("focusBtn").addEventListener("click",findSelected);
 $("fullscreenBtn").addEventListener("click",()=>{
  const el=$("mapFrame");
  if(!document.fullscreenElement) el.requestFullscreen?.();
  else document.exitFullscreen?.();
 });
 $("viewBtn").addEventListener("click",()=>message("Поверхность",
  "Ландшафт планеты и наземные бои отображаются схематично."));

 $("surfaceBtn").addEventListener("click",()=>message("Осмотр",
  "Планета под вашим контролем. Используйте «Строить» и «Войска»."));
 $("buildBtn").addEventListener("click",openBuildMenu);
 $("recruitBtn").addEventListener("click",openRecruitMenu);
 $("shipBtn").addEventListener("click",openRecruitMenu);
 $("scanBtn").addEventListener("click",doScan);
 $("replayBtn").addEventListener("click",()=>{
  if(!game.lastBattle)return;
  message("Повтор боя","Анимация повтора пока не реализована.");
 });
 $("deathStarBtn").addEventListener("click",()=>{
  const p=selectedPlanetObject();
  if(!p)return;
  orderMode="deathStar";
  showHint("Выберите планету для выстрела Звезды Смерти.");
  renderAll();
 });

 $("moveBtn").addEventListener("click",()=>beginTargetOrder("move","Выберите планету."));
 $("patrolBtn").addEventListener("click",()=>beginTargetOrder("patrol","Выберите соседнюю планету."));
 $("warpBtn").addEventListener("click",()=>beginTargetOrder("warp","Выберите планету в радиусе варпа."));
 $("stopBtn").addEventListener("click",()=>{
  const u=selectedFriendlyUnit();
  if(u&&stopFleetInSpace(u)){ saveGame(); renderAll(); GFX.draw(); }
 });
 $("defendBtn").addEventListener("click",defendSelected);
 $("supportBtn").addEventListener("click",supportSelected);
 $("findBtn").addEventListener("click",findSelected);
 $("evacBtn").addEventListener("click",()=>showHint("Эвакуация пока недоступна."));
 $("cancelBtn").addEventListener("click",cancelOrder);

 $("endTurn").addEventListener("click",()=>{ endPlayerTurn(); });
 $("skipCrawl").addEventListener("click",finishCrawl);

 /* Обработчики канваса */
 GFX.canvas.addEventListener("pointerdown",e=>{
  GFX.canvas.setPointerCapture(e.pointerId);
  GFX._pointers = GFX._pointers || new Map();
  GFX._pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(GFX._pointers.size===2){
   const p=[...GFX._pointers.values()];
   GFX._pinch={startDist:Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y),
    startZoom:GFX.getCamera().zoom};
   return;
  }
  GFX._drag={startX:e.clientX,startY:e.clientY, moved:false};
 });
 GFX.canvas.addEventListener("pointermove",e=>{
  if(!GFX._pointers||!GFX._pointers.has(e.pointerId))return;
  GFX._pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(GFX._pinch){
   const p=[...GFX._pointers.values()];
   const d=Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y);
   const zoom=clamp(GFX._pinch.startZoom*(d/GFX._pinch.startDist),0.4,3);
   GFX.setCamera({zoom});
   GFX.draw();
   return;
  }
  if(GFX._drag){
   const dx=e.clientX-GFX._drag.startX;
   const dy=e.clientY-GFX._drag.startY;
   const c=GFX.getCamera();
   GFX.setCamera({x:c.x-dx/c.zoom, y:c.y-dy/c.zoom});
   GFX._drag.startX=e.clientX;
   GFX._drag.startY=e.clientY;
   GFX._drag.moved=true;
   GFX.draw();
  }
 });
 GFX.canvas.addEventListener("pointerup",e=>{
  if(GFX._pointers) GFX._pointers.delete(e.pointerId);
  if(GFX._pointers&&GFX._pointers.size<2) GFX._pinch=null;
  if(GFX._drag && !GFX._drag.moved){
   const rect=GFX.canvas.getBoundingClientRect();
   const id=GFX.hitPlanet(e.clientX-rect.left,e.clientY-rect.top);
   if(id!==null) selectMapPlanet(id);
  }
  GFX._drag=null;
 });
 GFX.canvas.addEventListener("pointercancel",e=>{
  if(GFX._pointers) GFX._pointers.delete(e.pointerId);
  GFX._drag=null;
  GFX._pinch=null;
 });

 window.addEventListener("resize",()=>{ GFX.resize(); GFX.draw(); });
 GFX.resize();
 renderCampaign();
 window.addEventListener("beforeunload",()=>{ if(game&&!game.result)saveGame(); });
}

init();
