// Lokaler Export für Linkvorschauen. Wie bei make-pdfs.js wird Playwright benötigt.
// Im Projektordner ausführen mit node scripts/make-previews.js
const { chromium } = require("playwright");
const fs = require("node:fs");
const path = require("node:path");
const root = path.join(__dirname, "..", "img");
const out = path.join(root, "preview");

// Alle wichtigen Motive liegen auch im mittigen quadratischen Ausschnitt.
const cards = [
  ["index", "KMU-Toolbox", "orange", "gruen"],
  ["booster", "Beteiligungsbooster", "pink", "blau"],
  ["agenda", "Agenda vorbereiten", "lila", "pink"],
  ["agenda-vorort", "Agenda vor Ort", "lila", "blau"],
  ["ampel", "Stimmungsampel", "orange", "gruen"],
  ["begriffe", "Begriffssammlung", "blau", "gruen"],
  ["meeting", "Meeting planen", "pink", "lila"],
  ["projekt", "Unser Projekt", "orange", "pink"],
  ["pdf", "Zum Ausdrucken", "pink", "blau"],
  ["brainwriting", "Brainwriting", "orange", "blau"],
  ["kartenkarussell", "Kartenkarussell", "orange", "pink"],
  ["murmelrunde", "Murmelrunde", "orange", "gruen"],
  ["parkplatz", "Noch offen?", "orange", "lila"],
  ["perspektiven-memory", "Perspektiven-Memory", "orange", "blau"],
  ["perspektivwuerfel", "Perspektivwürfel", "orange", "pink"],
  ["winwin", "Win-Win-Methode", "orange", "gruen"]
];

async function render({cards, sources}) {
  const img = {};
  await Promise.all(Object.entries(sources).map(async ([name,src]) => {
    img[name] = new Image();
    img[name].src = src;
    await img[name].decode();
  }));
  await document.fonts.load('900 80px brevia');
  await document.fonts.ready;
  const canvas = document.createElement('canvas'), c = canvas.getContext("2d");
  const C = {creme:"#F2ECE1",orange:"#DE5A27",pink:"#E66FA8",lila:"#B488BC",blau:"#88C1D8",gruen:"#CEE1A7"};
  const {creme,orange,pink,lila,blau,gruen}=C, ink="#2B211C", white="#fff";
  function at(x,y,deg,draw) {
    c.save(); c.translate(x,y); c.rotate(deg*Math.PI/180); draw(); c.restore();
  }
  function box(x,y,w,h,color) { c.fillStyle=color; c.fillRect(x,y,w,h); }
  function dot(x,y,r,color) {
    c.fillStyle=color; c.beginPath(); c.arc(x,y,r,0,Math.PI*2); c.fill();
  }
  function path(d,fill,stroke,width=8) {
    const p=new Path2D(d);
    if(fill){c.fillStyle=fill;c.fill(p);}
    if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke(p);}
  }
  function photo(key,x,y,w,r=0) {
    const im=img[key], h=w*im.height/im.width;
    at(x,y,r,()=>c.drawImage(im,-w/2,-h/2,w,h));
  }
  function font(n){c.font='900 '+n+'px brevia, "Brevia", "Arial Black", sans-serif';}
  function type(t,x,y,size,color,ang=0) {
    at(x,y,ang,()=>{
      font(size);c.textAlign="center";c.fillStyle=color;
      const m=c.measureText(t);
      c.fillText(t,0,(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2);
    });
  }
  function star(x,y,r,color) {
    at(x,y,8,()=>{c.scale(r/50,r/50);path("M0 -55 Q3 -5 49 0 Q4 5 0 55 Q-6 4 -49 0 Q-5 -4 0 -55",color);});
  }
  function burst(x,y,deg,color){
    at(x,y,deg,()=>path("M-47 -24 L-88 -71 L-65 -88 L-29 -35 Z M-12 -43 L-11 -114 L18 -112 L7 -42 Z M33 -34 L73 -92 L96 -73 L47 -20 Z",color));
  }
  function face(x,y,deg=0,s=1) {
    at(x,y,deg,()=>{
      c.scale(s,s);
      for(const i of [-1,1]) {
        at(i*31,0,0,()=>{c.scale(.75,1);dot(0,0,43,white);dot(6,5,21,ink);dot(11,-1,6,white);});
      }
      path("M-23 51 Q-3 76 24 48",null,ink,8);
    });
  }
  function page(x,y,deg,color) {
    at(x,y,deg,()=>{
      box(0,-143,183,300,ink);
      box(-33,-161,201,304,color);
      box(-62,-139,204,302,white);
      box(-34,-102,148,34,orange);
      for(let j=0;j<5;j++) box(-36,-43+j*35,j===4?86:151,9,ink);
    });
  }
  function bubble(x,y,ang,color,flip=1) {
    at(x,y,ang,()=>{
      c.scale(flip,1);
      path("M-112 61 C-225 -51 -60 -148 63 -105 C208 -68 161 112 3 109 Q-26 109 -41 98 L-128 145 Z",color,ink,9);
    });
  }
  function card(x,y,rot,color,sign){
    at(x,y,rot,()=>{
      box(-95,-136,200,280,ink);box(-103,-145,200,280,white);
      box(-90,-132,174,254,color);
      type(sign,0,-8,158,ink);
    });
  }
  function scene(slug) {
    switch(slug) {
      case "index":
        photo("closed",598,260,725,-5);burst(834,136,43,orange);break;
      case "booster":
        path("M475 350 Q380 456 188 465 M462 315 Q320 405 227 378",null,orange,12);
        photo("booster",602,250,449,-4);star(833,216,51,white);star(420,130,38,pink);break;
      case "agenda":
        photo("notes",591,253,489,-2);type("?",503,242,184,orange,-13);
        path("M627 239 l35 34 l69 -88",null,ink,20);burst(822,144,36,pink);break;
      case "agenda-vorort":
        bubble(523,204,-13,white);type("?",521,199,160,lila,-12);
        bubble(695,314,8,pink,-1);type("!",697,309,146,white,8);burst(778,138,33,orange);break;
      case "ampel":
        photo("ampel-foto",597,247,156,12);burst(757,164,50,orange);
        type("!",439,246,162,pink,-13);type("?",755,331,135,ink,14);break;
      case "begriffe":
        photo("mouth",533,240,371,-10);type("A",699,212,149,orange,-16);
        type("!",792,160,119,pink,14);type("a",722,329,113,ink,13);break;
      case "meeting":
        photo("clock",557,254,598,-12);burst(390,179,-42,pink);
        dot(743,337,104,orange);path("M690 333 l39 40 l67 -80",null,white,20);break;
      case "projekt":
        photo("mouth",510,172,212,-27);photo("booster",682,170,235,-14);
        photo("open",603,303,662,-2);star(809,93,37,orange);break;
      case "pdf":
        page(518,236,-11,pink);dot(706,289,115,ink);
        path("M705 213 V310 M660 272 L705 321 L750 272 M652 361 H758",null,white,19);break;
      case "brainwriting":
        page(515,250,-6,lila);
        at(676,247,38,()=>{
          box(-49,-175,98,318,ink);box(-42,-168,84,310,orange);box(-15,-160,30,300,pink);
          path("M-49 140 L0 223 L49 140 Z",creme,ink,8);path("M-19 191 L0 223 L19 191 Z",ink);
          box(-45,-184,90,35,pink);box(-49,-149,98,14,ink);
        });star(797,110,33,white);break;
      case "kartenkarussell":
        card(470,270,-24,blau,"?");card(601,208,-2,pink,"!");card(736,263,18,gruen,"+");break;
      case "murmelrunde":
        bubble(511,200,-10,white);face(507,181,-10,.92);
        bubble(692,289,11,pink,-1);face(686,261,10,.9);break;
      case "parkplatz":
        photo("notes",608,254,474,4);type("?",520,251,188,ink,-10);type("?",693,241,129,pink,3);break;
      case "perspektiven-memory":
        card(481,265,-12,gruen,"");card(716,228,11,gruen,"");
        for (const [x,y,a] of [[481,265,-12],[716,228,11]]) at(x,y,a,()=>{
          path("M-75 0 Q0 -102 75 0 Q0 102 -75 0 Z",white,ink,6);
          dot(0,0,33,pink);dot(0,0,17,ink);dot(7,-7,5,white);
        });
        break;
      case "perspektivwuerfel":
        at(606,247,-11,()=>{
          path("M-166 -100 L0 -180 L166 -100 L0 -20 Z",white,ink,9);
          path("M-166 -100 L0 -20 V173 L-166 94 Z",blau,ink,9);
          path("M166 -100 L0 -20 V173 L166 94 Z",orange,ink,9);
          c.save();c.scale(1,.48);dot(0,-205,28,ink);c.restore();
          for(const [x,y] of [[-126,-36],[-48,104],[50,99],[86,42],[123,-35]])dot(x,y,20,ink);
        });burst(797,151,35,pink);break;
      case "winwin":
        for(const [x,y,color,a] of [[486,234,orange,-10],[718,254,pink,10]]){
          dot(x+6,y+9,145,ink);dot(x,y,143,color);face(x,y-20,a,1.22);
        }
        star(597,104,53,white);break;
    }
  }
  function draw([id,title,label,bg]) {
    canvas.width=1200;canvas.height=630;
    c.lineJoin="round";c.lineCap="round";
    box(0,0,1200,630,creme);
    // Seitliche Druckraster und schräger Ausschnitt wie auf dem Werkzeugkasten.
    for(const [x,y] of [[4,564],[1034,6]]) for(let j=0;j<10;j++)for(let i=0;i<11;i++)
      dot(x+i*18,y+j*18,4.4-j*.29,C[bg]);
    at(601,270,-12,()=>{c.scale(1.19,1);dot(0,0,210,C[bg]);});
    star(272,316,51,C[label]);star(944,354,35,C[label]);star(995,304,16,ink);
    if(id!=="index")at(0,71,-4,()=>{
      box(-10,-32,282,64,orange);type("KMU-Toolbox",133,0,35,white);
    });
    scene(id);
    let sz=78;
    while(sz>30){font(sz);if(c.measureText(title).width<=505)break;sz--;}
    const w=c.measureText(title).width+67;
    at(600,514,-4,()=>{
      box(-w/2+13,-sz*.75+15,w,sz*1.53,ink);
      box(-w/2,-sz*.75,w,sz*1.53,C[label]);
      type(title,0,0,sz,white);
    });
    return canvas.toDataURL("image/jpeg",.91);
  }
  const images=Object.fromEntries(cards.map(card=>[card[0]+".jpg",draw(card)]));
  canvas.width=canvas.height=192;
  box(0,0,192,192,orange);face(94,82,-6,1.12);
  images["icon.png"]=canvas.toDataURL();
  return images;
}

(async () => {
  const browser=await chromium.launch(process.env.CHROME ? {executablePath:process.env.CHROME} : {});
  try {
    const page=await browser.newPage();
    await page.setContent('<link rel="stylesheet" href="https://use.typekit.net/tjh6ilw.css">');
    const sources={};
    for (const name of ["closed","open","clock","mouth","notes","booster","ampel-foto"]) {
      sources[name]="data:image/webp;base64,"+fs.readFileSync(path.join(root,name+".webp")).toString("base64");
    }
    const images=await page.evaluate(render,{cards,sources});
    fs.mkdirSync(out,{recursive:true});
    for(const [name,data] of Object.entries(images)){
      const buffer=Buffer.from(data.split(",")[1],"base64");
      if(buffer.length>=600000)throw new Error(name+" ist zu groß für die Vorschau.");
      fs.writeFileSync(path.join(out,name),buffer);
    }
    console.log(cards.length+" Vorschaubilder und Icon exportiert.");
  } finally {await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
