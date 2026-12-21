// Plan B: en fristående miniatyrgård bakom startmenyn. Ändrar inte spelvärlden eller en sparning.
import * as T from 'three';
import { BufferGeometryUtils } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const TAU = Math.PI * 2;
const menuPeriod = 12;
const yAxis = new T.Vector3(0, 1, 0), v = (x, y, z) => new T.Vector3(x, y, z);
const smooth = (t) => t * t * (3 - 2 * t);
const mix = T.MathUtils.lerp;
let active = null;

function buildMenuFarm() {
  const scene = new T.Scene();
  scene.fog = new T.FogExp2(0xe5b68f, .019);
  const geos = new Set(), mats = new Set(), maps = new Set(), movers = [];
  const g = (p, x = 0, y = 0, z = 0) => {
    const n = new T.Group(); n.position.set(x, y, z); p.add(n); return n;
  };
  const geo = (o) => (geos.add(o), o);
  const material = (color, opts = {}) => {
    const m = new T.MeshStandardMaterial({ color, roughness: .81, ...opts });
    m.color.convertSRGBToLinear(); if (opts.emissive) m.emissive.convertSRGBToLinear();
    mats.add(m); return m;
  };
  const texture = (w, h, draw) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; maps.add(t); return t;
  };
  const mesh = (p, shape, mat, x, y, z) => {
    const m = new T.Mesh(shape, mat); m.castShadow=true;m.receiveShadow=true;m.position.set(x, y, z); p.add(m); return m;
  };
  let seed = 314;
  const rand = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
  const unit = geo(new T.BoxGeometry()), ball = geo(new T.SphereGeometry(1, 12, 8));
  const ico = geo(new T.IcosahedronGeometry(1, 1)), cylinder = geo(new T.CylinderGeometry(1, 1, 1, 12));
  const box = (p, m, x, y, z, w, h, d) => {
    const o = mesh(p, unit, m, x, y, z); o.scale.set(w, h, d); return o;
  };
  const ell = (p, m, x, y, z, w, h, d, shape = ball) => {
    const o = mesh(p, shape, m, x, y, z); o.scale.set(w, h, d); return o;
  };
  const round = (p, m, x, y, z, r, h) => ell(p, m, x, y, z, r, h, r, cylinder);
  const bar = (p, m, r) => round(p, m, 0, 0, 0, r, 1);
  function poseBar(o, a, b) {
    const d = b.clone().sub(a);
    o.position.copy(a).lerp(b, .5); o.scale.y = d.length();
    o.quaternion.setFromUnitVectors(yAxis, d.normalize());
  }
  const link = (p, m, a, b, r) => { const o = bar(p, m, r); poseBar(o, a, b); return o; };

  // Himlen går från varm horisont till blått. En grupp moln sitter bakom fälten.
  const skyMat = new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false,
    vertexShader: 'varying vec3 p; void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 p;void main(){vec3 d=normalize(p);float y=smoothstep(-.028,.45,d.y);
    vec3 c=mix(vec3(.99,.74,.56),vec3(.21,.41,.58),pow(y,.64));
    float gl=pow(max(0.,dot(d,normalize(vec3(-.7,.09,-1.)))),17.);
    c=mix(c,vec3(1.,.84,.55),gl*.69);
    gl_FragColor=vec4(c,1.);}`,
  });
  mats.add(skyMat); mesh(scene, geo(new T.SphereGeometry(115, 24, 16)), skyMat, 0, 0, 0).renderOrder = -1;
  scene.add(new T.HemisphereLight(0xfff0d7, 0x795b54, .69));
  const sun = new T.DirectionalLight(0xffc98d, 2.34); sun.position.set(-8,5.1,1.1);sun.target.position.set(3.2,0,1.2);scene.add(sun.target);
  sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.camera.left=-10;sun.shadow.camera.right=10;
  sun.shadow.camera.top=8;sun.shadow.camera.bottom=-8;sun.shadow.camera.far=26;sun.shadow.normalBias=.023;sun.shadow.bias=-.0002;
  scene.add(sun);
  const bounce = new T.DirectionalLight(0xc8dfff, .56); bounce.position.set(6, 4, -5); scene.add(bounce);
  const warm = new T.PointLight(0xffa354, 2.42, 7, 1.37); warm.position.set(4.0, 2.58, .36); scene.add(warm);

  const groundMap=texture(256,256,(c,w,h)=>{
    c.fillStyle='#bab68a';c.fillRect(0,0,w,h);
    for(let i=0;i<3800;i++){
      const x=rand()*w,y=rand()*h;
      c.fillStyle=i%3?'rgba(75,67,38,.14)':'rgba(250,238,183,.22)';
      c.fillRect(x,y,1+rand()*2.9,1+rand()*2.4);
    }
    for(let i=0;i<42;i++){
      const x=rand()*w,y=rand()*h,r=4+rand()*28;
      const b=c.createRadialGradient(x,y,0,x,y,r);b.addColorStop(0,i%2?'rgba(63,57,38,.18)':'rgba(242,229,169,.16)');b.addColorStop(1,'rgba(120,116,76,0)');
      c.fillStyle=b;c.fillRect(x-r,y-r,2*r,2*r);
    }
  });
  groundMap.wrapS=groundMap.wrapT=T.RepeatWrapping;groundMap.repeat.set(28,24);groundMap.anisotropy=4;
  const grass = material(0x839554,{map:groundMap});
  const dirt = material(0xb39368), soil = material(0x613620), soilLight = material(0x805034);
  const ground = box(scene, grass, 0, -.13, -17, 100, .25, 77);
  ground.receiveShadow = true;ground.castShadow=false;
  const hill = [material(0x537656), material(0x709354), material(0xa6aa60), material(0x7d9952)];
  for (let i = 0; i < 13; i++) ell(scene, hill[i % 4], (i - 5) * 7, -.75, -16 - (i % 3) * 6,
    9 + rand() * 6, 1.2 + rand() * 3.4, 5 + rand() * 6);
  // Långa, tunna moln ger skala utan att stjäla uppmärksamheten från leveransen.
  const haze=texture(256,64,(c,w,h)=>{
    for(let i=0;i<20;i++){
      const x=35+i*9.5,y=31+4*Math.sin(i*.45)+5*rand(),r=13+rand()*12;
      c.save();c.translate(x,y);c.scale(1.35,.49);
      const grad=c.createRadialGradient(0,0,0,0,0,r);
      grad.addColorStop(0,'rgba(255,215,181,.21)');grad.addColorStop(1,'rgba(255,215,181,0)');
      c.fillStyle=grad;c.fillRect(-r,-r,r*2,r*2);c.restore();
    }
  });
  const wisp=new T.SpriteMaterial({map:haze,opacity:.72,transparent:true,depthWrite:false,fog:false});
  mats.add(wisp);
  for(const [x,y,z,sz] of [[-12,9.9,-41,18],[4,10.8,-44,22],[23,7.0,-38,15],[31,6.45,-44,22]]){
    const puff=new T.Sprite(wisp);puff.position.set(x,y,z);puff.scale.set(sz,sz*.25,1);scene.add(puff);
  }
  for(const [x,y,z,wx,hy,dz,k] of [[19,-1,-30,18,4,7,0],[32,-1,-24,8,2.8,5,1],[11,-1,-27,9,2.5,6,0]]){
    ell(scene,hill[k],x,y,z,wx,hy,dz);
  }

  const woodMap = texture(96, 256, (c, w, h) => {
    c.fillStyle = '#e0b88e'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 85; i++) {
      const x = rand() * w;
      c.strokeStyle = i % 4 ? 'rgba(71,35,18,.14)' : 'rgba(255,235,195,.21)';
      c.lineWidth = .4 + rand() * 1.9; c.beginPath(); c.moveTo(x, 0);
      c.bezierCurveTo(x + rand() * 18 - 9, h * .33, x + rand() * 14 - 7, h * .72, x, h); c.stroke();
    }
    for (let i = 0; i < 5; i++) {
      c.strokeStyle = 'rgba(98,49,26,.17)'; c.beginPath();
      c.ellipse(w * rand(), h * rand(), 1 + rand() * 4, 4 + rand() * 17, -.08, 0, TAU); c.stroke();
    }
  });
  const wood = [0xa75e34, 0xc07b49, 0xb36a3d, 0xcd8c55, 0xaf6138].map(x => material(x, { map: woodMap }));
  const woodInner=[0x72402b,0x874c30,0x7e452b,0x754027,0x83492d].map(x=>material(x,{map:woodMap}));
  const beam = material(0x754028, { map: woodMap }), trim = material(0xb6804c, { map: woodMap });
  const roof = [material(0x5b5040), material(0x655844), material(0x6e5d48)];
  const dark = material(0x2d3527), steel = material(0x727d73, { metalness: .25, roughness: .38 });
  const brass = material(0xdca734, { metalness: .22, roughness: .51 });
  const cream = material(0xf0d99c), olive = material(0x677644);
  const glow = material(0xffe49c, { emissive: 0xffc05c, emissiveIntensity: .9 });
  const glass = material(0x879a68, { emissive: 0x7c5c24, emissiveIntensity: .5, roughness: .38 });
  const burlap = material(0x9e7545), potatoMat = [material(0xd4a15b), material(0xba864c), material(0xe6b670)];
  const pale = material(0xf8ebbd), leaf = [material(0x446d32), material(0x668d37), material(0x829c42), material(0xa2ac4a)];
  const potato = (p, x, y, z, s = 1, i = 0) => {
    const o = ell(p, potatoMat[i % 3], x, y, z, .147 * s, .103 * s, .111 * s, ico);
    o.rotation.set(.16 * i, -.48 * i, .12 * i); return o;
  };

  const shadowTex = texture(64, 64, (ctx, w, h) => {
    const grad = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    grad.addColorStop(0, 'rgba(55,30,18,0.62)'); grad.addColorStop(.55, 'rgba(55,30,18,0.33)'); grad.addColorStop(1, 'rgba(55,30,18,0)');
    ctx.fillStyle = grad; ctx.fillRect(0, 0, w, h);
  });
  const shMat = new T.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 });
  mats.add(shMat);
  const flat = geo(new T.PlaneGeometry(1, 1));
  function shadow(x, z, w, d, y = .015) {
    const m = mesh(scene, flat, shMat, x, y, z); m.rotation.x = -Math.PI / 2; m.castShadow=false;m.scale.set(w, d, 1); return m;
  }

  // Böljande grusgång och staket; vänstersidan har lugn silhuett bakom texten.
  const path = new T.Shape(); path.moveTo(-2.3, 12); path.bezierCurveTo(-3.55, 8, -2.35, 3.8, 1.9, 1.46);
  path.lineTo(3.8, 1.45); path.bezierCurveTo(-.3, 3.72, -2.1, 7.55, -.12, 12); path.closePath();
  const pathMesh = mesh(scene, geo(new T.ShapeGeometry(path)), dirt, 0, .006, 0);
  pathMesh.rotation.x = Math.PI / 2;pathMesh.castShadow=false; dirt.side = T.DoubleSide;
  const gravel=material(0x9d8a69), gravelLight=material(0xc3ac85);
  const inward=new T.CubicBezierCurve3(v(-2.3,0,12),v(-3.55,0,8),v(-2.35,0,3.8),v(1.9,0,1.46));
  const outward=new T.CubicBezierCurve3(v(-.12,0,12),v(-2.1,0,7.55),v(-.3,0,3.72),v(3.8,0,1.45));
  const edges=Array.from({length:51},(_,i)=>[inward.getPoint(i/50),outward.getPoint(i/50)]);
  for(let i=0;i<200;i++){
    const t=rand(), point=inward.getPoint(t).lerp(outward.getPoint(t),rand());
    const o=ell(scene,i%3===0?gravelLight:gravel,point.x,.015,point.z,.013+rand()*.051,.010+rand()*.009,.014+rand()*.028,ico);
    o.castShadow=false;
  }
  for (let i = 0; i < 8; i++) {
    const x = -15 + i * 1.72, z = -2.65 + Math.sin(i * .38) * 1.15;
    box(scene, trim, x, .46, z, .14, .92, .16);
    if (i < 7) for (const y of [.29, .68]) {
      const z2 = -2.65 + Math.sin((i + 1) * .38) * 1.15;
      const r = box(scene, wood[1], x + .86, y, (z + z2) / 2, Math.hypot(1.72, z2 - z), .105, .078);
      r.rotation.y = -Math.atan2(z2 - z, 1.72);
    }
  }
  // Träd grupperade bakom skjulet.
  for (const [x, z, s] of [[-2.7,-5.7,1.05],[.3,-4.8,1.3],[6.9,-5.2,1.55],[8.65,-4.5,1.2],[-9,-9,.73],[-11,-8,.6]]) {
    round(scene, beam, x, 1.0 * s, z, .15 * s, 2 * s);
    for (let j = 0; j < 13; j++) {
      const a = j * 2.4, r = (.22 + rand() * .97) * s;
      ell(scene, leaf[j % leaf.length], x + Math.cos(a)*r, (2.35 + rand() * .96) * s, z + Math.sin(a)*r,
        s * (.57 + rand() * .4), s * (.55 + rand() * .35), s * (.6 + rand() * .45), ico);
    }
  }

  // Träskjul med en ljus verkstad, synligt golv och öppna dörrblad.
  const shed = g(scene, 3.50, 0, -.64), W = 6.32, D = 4.45, E = 3.16, peak = 1.49, front = D / 2;
  shadow(3.6, -.42, 9.5, 6);
  box(shed, material(0x9f907a), 0, .055, 0, W + .09, .11, D + .1);
  for (let i = 0; i < 14; i++) box(shed, wood[i % 5], 0, .125, (i / 14 - .47) * D, W - .12, .035, .30);
  function wall(x1, x2, z, h = E) {
    const n = Math.ceil((x2 - x1) / .29), sw = (x2-x1)/n;
    for (let i = 0; i < n; i++) box(shed, z<0 ? woodInner[i % 5] : wood[i % 5], x1 + (i + .5)*sw, h/2, z, sw - .009, h, .145);
  }
  wall(-W/2, W/2, -front); wall(-W/2, -1.17, front); wall(2.42, W/2, front);
  for (const side of [-1, 1]) for (let i = 0; i < 15; i++) {
    box(shed, wood[(i+2)%5], side*W/2, E/2, -front + (i+.5)*D/15, .16, E, D/15 -.009);
  }
  // Gaveln har samma brädor som väggarna, inte en platt skylt.
  for (const z of [-front, front]) for (let x = -W/2+.11; x < W/2; x += .23) {
    const h = Math.max(.02, peak * (1 - (Math.abs(x)+.10)/(W/2)));
    box(shed, wood[Math.floor((x+4)*14)%5], x, E+h/2-.022, z, .223, h+.05, .159);
  }
  box(shed, beam, 0, E-.051, front+.087, W+.10, .20, .17);
  for (const x of [-W/2, -1.2, 2.44, W/2]) box(shed, beam, x, E/2, front+.13, .15, E, .2);
  for (const side of [-1, 1]) {
    const slope = peak/(W/2), run = W/2+.305;
    const deck=box(shed,beam,side*run/2,E+peak-run*slope/2+.011,0,run*Math.hypot(1,slope),.09,D+.54);
    deck.rotation.z=-side*Math.atan(slope);
    for (let i = 0; i < 22; i++) {
      const member = box(shed, roof[i%3], side*run/2, E+peak-run*slope/2+.06, -front-.27+(i+.5)*(D+.54)/22,
        run*Math.hypot(1,slope), .13, (D+.54)/22-.014);
      member.rotation.z = -side*Math.atan(slope);
    }
    for (const z of [-front-.29, front+.29]) {
      const fascia = box(shed, beam, side*run/2, E+peak-run*slope/2, z, run*Math.hypot(1,slope)+.09, .18, .16);
      fascia.rotation.z = -side*Math.atan(slope);
    }
  }
  box(shed, roof[2], 0, E+peak+.13, 0, .29, .12, D+.7);
  // En sidolucka ger silhuetten djup från den sneda kameran.
  for(const z of [-.76,.59]){
    box(shed,beam,-W/2-.099,1.71,z,.14,1.28,1.03);
    for(const u of [-.228,.228])for(const y of [1.451,1.969])box(shed,glass,-W/2-.18,y,z+u,.035,.462,.405);
    box(shed,trim,-W/2-.17,1.073,z,.29,.12,1.17);
  }
  const window = g(shed, -2.12, 1.68, front+.095);
  box(window, beam, 0, 0, 0, 1.06, 1.19, .12);
  for (const x of [-.23, .23]) for (const y of [-.25,.25]) box(window, glass, x, y, .071, .408, .447, .05);
  box(window, trim, 0, -.60, .12, 1.19, .11, .26);
  for (const [x, side] of [[-1.18, -1],[2.43, 1]]) {
    const door = g(shed, x, .16, front+.17); door.rotation.y = side * -.58;
    for (let j=0;j<5;j++) box(door, wood[j], side*(j+.5)*.24, 1.38, 0, .232, 2.73, .1);
    for (const y of [.25,2.52]) box(door, trim, side*.61, y, .06, 1.22, .13, .06);
    const cross = box(door, trim, side*.61, 1.38, .065, .12, 2.55, .055); cross.rotation.z = side*-.40;
  }
  const plaqueTex = texture(512, 96, (ctx, w, h) => {
    ctx.fillStyle='#efe2b8';ctx.fillRect(0,0,w,h);ctx.strokeStyle='#5e6946';ctx.lineWidth=7;ctx.strokeRect(9,9,w-18,h-18);
    ctx.font='700 47px Georgia';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#435437';
    ctx.fillText('THE POTATO SHED',w/2,h/2+2);
  });
  box(shed, material(0xffffff,{map:plaqueTex}), .43, 3.68, front+.09, 2.12, .397, .045);
  round(shed, dark, .63, 2.91, .30, .30, .12);
  ell(shed, glow, .63, 2.835, .30, .205, .058, .205);
  for (const y of [1.32,2.08]) {
    box(shed, trim, -1.25, y, -1.86, 2.1, .123, .49);
    for (let i=0;i<5;i++) round(shed, i%2 ? olive : burlap, -2.08+i*.39, y+.26, -1.83, .115, .40);
  }
  for (let i=0;i<3;i++) {
    const x=-2.72+i*.39,z=1.38-i*.21; ell(shed,burlap,x,.33,z,.24,.31,.25);
    round(shed,trim,x,.61,z,.113,.057);
  }
  function crate(p, x, y, z, size = 1, loaded = true) {
    const a = g(p, x, y, z); a.scale.setScalar(size);
    box(a, beam, 0, -.18, 0, .92, .10, .57);
    for (let j = 0; j < 3; j++) for (const sign of [-1,1]) {
      box(a, wood[(j+1)%5], 0, -.076+j*.111, sign*.285, .94, .095, .047);
      box(a, wood[(j+2)%5], sign*.452, -.076+j*.111, 0, .037, .095, .56);
    }
    for (const x of [-.38,.38]) for (const z of [-.307,.307]) box(a, olive, x,.035,z,.055,.40,.037);
    if (loaded) for (let j=0;j<8;j++) potato(a, -.32+(j%4)*.21, .22+(j%3)*.035, j<4?-.108:.09, 1.0, j);
    return a;
  }
  crate(scene, .35, .29, 2.05, 1.18); crate(scene, -.59,.19,2.20,.85); crate(shed, -1.54,.21,1.37,.91);

  // Lugn verkstad i bakgrunden: hyllor och leveransplats utan rörliga maskiner.
  const bench = g(shed, 1.65, 0, -.99);
  box(bench, trim,0,.92,0,1.94,.13,.68);
  for(const x of [-.84,.84]) for(const z of [-.24,.24]) box(bench,beam,x,.46,z,.11,.92,.123);
  crate(bench,.41,1.13,0,.68);
  crate(shed,2.38,.292,-1.62,.79,false);
  crate(shed,2.43,.625,-1.62,.68,false);
  box(shed,beam,1.16,1.88,-front+.126,1.70,.19,.075);
  for(const x of [.48,.99,1.5,2.0])round(shed,steel,x,1.89,-front+.058,.035,.16).rotation.x=Math.PI/2;
  for(const y of [.23,1.06,1.88]){
    box(shed,beam,-2.61,y,-.6,.47,.093,1.48);
    for(let i=0;i<3;i++) round(shed,i%2?olive:burlap,-2.59,y+.20,-1.08+i*.39,.112,.29);
  }
  // Ett varmt glas över dörren gör verkstaden läsbar även på liten skärm.
  for(const x of [-1.34,2.59]){
    round(shed, dark, x, 2.60, front+.20, .118, .092);
    ell(shed,glow,x,2.49,front+.20,.075,.09,.075);
    round(shed,dark,x,2.387,front+.20,.087,.031);
  }
  // Fasta länklängder: IK väljer armbågen i rörelseplanet, aldrig ett skalat teleskopben.
  function robot(parent, origin, scale, lengths, pinch, label) {
    const root=g(parent, ...origin);root.scale.setScalar(scale);root.userData.animated=true;root.name=label;
    const axle=material(0x232b30,{metalness:.63,roughness:.36});
    const rim=material(0xb7bdac,{metalness:.38,roughness:.3});
    box(root,olive,0,.075,0,.58,.15,.49);
    for(const x of [-.227,.227])for(const z of [-.187,.187])round(root,rim,x,.161,z,.032,.026);
    round(root,axle,0,.186,0,.22,.07);
    round(root,steel,0,.255,0,.193,.094);
    const power=material(0x859c59,{emissive:0x70863f,emissiveIntensity:.67});
    box(root,power,0,.255,.19,.076,.028,.018);
    const beams=[.092,.075].map(r=>bar(root,cream,r));
    const actuators=[.033,.027].map(r=>bar(root,axle,r));
    const joints=[.142,.119,.076].map((r)=>{
      const h=g(root);
      const n=round(h,axle,0,0,0,r,.176);n.rotation.x=Math.PI/2;
      for(const z of [-.096,.096]){
        const end=round(h,steel,0,0,z,r*.84,.03);end.rotation.x=Math.PI/2;
        const bolt=round(h,rim,0,0,z*1.25,r*.35,.042);bolt.rotation.x=Math.PI/2;
      }
      return h;
    });
    const grip=g(root);grip.name=label+' · grip';
    box(grip,axle,0,0,0,.188,.095,.123);
    const claws=[-1,1].map(side=>{
      const finger=g(grip);
      box(finger,rim,0,-.071,0,.035,.15,.055);
      box(finger,axle,-side*.009,-.143,0,.041,.039,.060);
      return finger;
    });
    const base=v(0,.334,0), pole=v(.07,1,-.38);
    const pose=(parentPoint,closing)=>{
      const wrist=parentPoint.clone().sub(root.position).divideScalar(scale);
      const d=wrist.clone().sub(base), [upper,lower]=lengths;
      const len=Math.max(.001,d.length()); d.divideScalar(len);
      const reach=Math.min(upper+lower-.001,Math.max(Math.abs(upper-lower)+.001,len));
      const along=(upper*upper-lower*lower+reach*reach)/(2*reach);
      const up=pole.clone().addScaledVector(d,-pole.dot(d)).normalize();
      const elbow=base.clone().addScaledVector(d,along).addScaledVector(up,Math.sqrt(Math.max(0,upper*upper-along*along)));
      const actual=base.clone().addScaledVector(d,reach);
      const chain=[base,elbow,actual];
      for(let j=0;j<2;j++){
        poseBar(beams[j],chain[j],chain[j+1]);
        const bump=v(0,.065,.067);
        poseBar(actuators[j],chain[j].clone().lerp(chain[j+1],.13).add(bump),chain[j].clone().lerp(chain[j+1],.86).add(bump));
      }
      chain.forEach((pt,j)=>joints[j].position.copy(pt));
      grip.position.copy(actual);
      for(let j=0;j<2;j++) {
        const side=j?1:-1;claws[j].position.x=side*mix(.202,pinch,closing);
        claws[j].rotation.z=side*mix(.18,.022,closing);
      }
    };
    return {root,pose,limits:lengths,beams,grip};
  }
  const elapsed=(t,a,b)=>smooth(Math.max(0,Math.min(1,(t-a)/(b-a))));
  function pathAt(steps,t){
    const j=steps.findIndex(([when])=>when>=t);
    if(j<=0)return steps[j===0?0:steps.length-1][1].clone();
    const [left,a]=steps[j-1], [right,b]=steps[j];
    return a.clone().lerp(b,elapsed(t,left,right));
  }
  const crop = g(scene,4.58,.012,4.48); crop.rotation.y=-.24;
  shadow(4.48,4.50,5.6,3.8);
  const dig=v(-1.48,.083,.69), bin=v(.18,.147,1.02);
  for (let row=0;row<3;row++) {
    const cz=-.72+row*.7;
    if(row===2){
      ell(crop,soil,-2.12,.055,cz,.26,.121,.254);
      ell(crop,soilLight,-2.12,.084,cz,.198,.093,.19);
      ell(crop,soil,1.30,.052,cz,1.04,.124,.275);
      ell(crop,soilLight,1.3,.088,cz,1.00,.103,.19);
    }else{
      ell(crop,soil,0,.052,cz,2.35,.124,.275);
      ell(crop,soilLight,0,.088,cz,2.29,.103,.19);
    }
    for(let j=0;j<8;j++) {
      const x=-1.87+j*.47; if(row===2&&x<.34)continue;
      const p=g(crop,x,.113,cz+(rand()-.5)*.10);
      const s=.68+rand()*.45;
      for(let k=0;k<5;k++) {
        const a=k*2.38+j*.63;
        const l=ell(p,leaf[(j+k)%4],Math.cos(a)*.12*s,.13*s+k*.020,Math.sin(a)*.11*s,.14*s,.047*s,.084*s,ico);
        l.rotation.y=-a; l.rotation.z=.38;
      }
      if(j%3===0) {
        round(p,leaf[1],0,.21,0,.012,.22);
        for(let k=0;k<5;k++) ell(p,pale,Math.sin(k*TAU/5)*.039,.327,Math.cos(k*TAU/5)*.039,.032,.016,.028);
        ell(p,brass,0,.331,0,.028,.018,.028);
      }
    }
  }
  for(let i=0;i<85;i++){
    const x=rand()*4.29-2.13,row=i%3,z=-.72+row*.7+(rand()-.5)*.37;
    if(row===2&&x<.34)continue;
    ell(crop,i%3===0?soilLight:soil,x,.10+rand()*.057,z,.023+rand()*.029,.028,.024,ico);
  }

  // Armen lyfter från en urgröpning och sänker samma potatis bakom lådans kant.
  const pitGeo=geo(new T.LatheGeometry([
    new T.Vector2(.003,.004),new T.Vector2(.15,.011),new T.Vector2(.21,.045),
    new T.Vector2(.275,.140),new T.Vector2(.313,.166),new T.Vector2(.37,.131),
    new T.Vector2(.47,.062),new T.Vector2(.57,.011),
  ],32));
  const pit=mesh(crop,pitGeo,material(0x593926,{side:T.DoubleSide}),dig.x,.004,dig.z);
  pit.scale.set(1,1,.75);
  for(let i=0;i<23;i++){
    const a=TAU*i/23,r=.31+rand()*.15;
    ell(crop,i%3?soilLight:soil,dig.x+Math.sin(a)*r,.105+rand()*.055,dig.z+Math.cos(a)*r*.77,.030+rand()*.045,.019+rand()*.031,.042,ico);
  }
  const harvestCrate=crate(crop,bin.x,.192,bin.z,.86,false);
  box(harvestCrate,woodInner[0],0,-.014,.226,.84,.337,.033);
  box(harvestCrate,woodInner[0],-.419,-.014,0,.033,.337,.47);
  const arm=robot(crop,[-.62,.023,.70],1,[.77,.67],.167,'Field harvester');
  const item=potato(crop,dig.x,dig.y,dig.z,1.11,0);
  item.name='Harvested potato';item.userData.animated=true;
  const chips=Array.from({length:6},()=>{const c=ell(crop,soilLight,0,0,0,.027,.023,.024,ico);c.userData.animated=true;return c;});
  const harvestPeriod=5.18, harvestOffset=3.14, pickAt=.92, releaseAt=3.48;
  const aboveDig=dig.clone().add(v(.26,.42,.02));
  const steps=[
    [0,aboveDig],[.59,dig],[pickAt,dig],
    [1.71,dig.clone().add(v(0,.54,0))],[2.67,bin.clone().add(v(0,.47,0))],
    [releaseAt,bin],[3.70,bin],[4.12,bin.clone().add(v(0,.41,0))],
    [harvestPeriod,aboveDig],
  ];
  const harvest=t=>{
    // Direkt tillbaka efter nästa potatis, oberoende av drönarens längre slinga.
    const f=(t+harvestOffset)%harvestPeriod, tip=pathAt(steps,f);
    const holding=f>=pickAt&&f<releaseAt;
    const rise=elapsed(f,pickAt,pickAt+.46);
    item.position.copy(f>=releaseAt?bin:holding?tip:dig);
    item.scale.set(.147*1.11,.103*1.11,.111*1.11);
    item.visible=holding?rise>.02:f>=releaseAt&&f<4.64;
    const fCrumbs=(f-pickAt-.13)/.60;
    chips.forEach((c,i)=>{
      c.visible=fCrumbs>0&&fCrumbs<1;
      const a=i*2.4;
      c.position.set(dig.x+Math.cos(a)*fCrumbs*.22,.148+Math.sin(Math.PI*fCrumbs)*(.094+i*.018),dig.z+Math.sin(a)*fCrumbs*.17);
    });
    const target=tip.clone().add(v(0,.142,0));
    arm.pose(target,elapsed(f,.59,pickAt)-elapsed(f,releaseAt,3.7));
    return {f,target,item,arm,holding,dig,bin};
  };
  movers.push(harvest);

  // Drönaren passerar den öppna porten, svänger in bakom den fasta väggen och ställer ned lådan.
  const unloadPad=v(2.07,.343,-.37), deliveryPeriod=menuPeriod, dropAt=5.20;
  const droneRoute=[
    [0,v(19,5.3,-1.8)],[.85,v(13,4.0,-.55)],[1.75,v(8.15,3.0,2.87)],
    [2.78,v(5.18,2.36,3.78)],[3.58,v(3.76,1.97,2.46)],[4.24,v(3.72,1.70,.29)],
    [4.78,v(2.07,1.36,-.37)],[5.16,v(2.07,1.025,-.37)],[5.24,v(2.07,1.025,-.37)],
    [5.56,v(2.38,1.67,-.23)],[6.02,v(3.79,1.93,.36)],[6.76,v(3.95,2.27,3.95)],
    [7.85,v(6.71,3.2,5.15)],[9.15,v(13.13,4.67,5.77)],[10.45,v(23,6.42,6.9)],[12,v(25,6.5,6.9)]
  ];
  const turns=[
    [0,-.96],[1.75,-.76],[2.78,-.31],[3.58,-.06],[4.24,-.12],[4.78,-.23],[5.12,0],
    [5.32,0],[6.02,.1],[6.76,.36],[7.85,.88],[10.45,1.10],[12,1.10],
  ];
  const heading=t=>{
    const i=turns.findIndex(([when])=>when>=t);
    if(i<=0)return turns[i===0?0:turns.length-1][1];
    const [a,y]=turns[i-1],[b,z]=turns[i];
    return mix(y,z,smooth((t-a)/(b-a)));
  };
  // Mjuka tangenter mellan flygets märken, utan överskjutning mot dörr eller bord.
  function flightAt(t){
    const j=droneRoute.findIndex(([when])=>when>=t);
    if(j<1)return droneRoute[j===0?0:droneRoute.length-1][1].clone();
    const [at,a]=droneRoute[j-1], [bt,b]=droneRoute[j],dt=bt-at;
    const [pt,p]=droneRoute[Math.max(0,j-2)], [nt,n]=droneRoute[Math.min(droneRoute.length-1,j+1)];
    const f=(t-at)/dt,f2=f*f,f3=f2*f,result=v(0,0,0);
    const tangent=(a,b)=>a*b<=0?0:2*a*b/(a+b);
    for(const axis of ['x','y','z']){
      const segment=(b[axis]-a[axis])/dt;
      const ma=tangent((a[axis]-p[axis])/Math.max(.001,at-pt),segment);
      const mb=tangent(segment,(n[axis]-b[axis])/Math.max(.001,nt-bt));
      result[axis]=(2*f3-3*f2+1)*a[axis]+(f3-2*f2+f)*dt*ma+(-2*f3+3*f2)*b[axis]+(f3-f2)*dt*mb;
    }
    return result;
  }
  function drone() {
    const d=g(scene);d.userData.animated=true;d.name='Delivery drone';
    const enamel=material(0xeecc7b,{roughness:.48}), nav=material(0xffdf83,{emissive:0xffae28,emissiveIntensity:1.04});
    ell(d,enamel,0,.002,0,.39,.188,.29);ell(d,olive,0,-.073,0,.34,.112,.25);
    box(d,dark,0,-.02,.261,.31,.095,.051);
    for(const x of [-.079,.079])box(d,nav,x,-.02,.294,.041,.026,.015);
    round(d,steel,0,.168,0,.137,.036);
    const rotors=[];
    for(const sx of [-1,1])for(const sz of [-1,1]){
      const p=v(sx*.55,.077,sz*.37);link(d,olive,v(sx*.16,.033,sz*.12),p,.052);
      round(d,steel,p.x,p.y,p.z,.111,.117);
      const ring=mesh(d,geo(new T.TorusGeometry(.23,.021,7,24)),olive,p.x,p.y+.081,p.z);
      ring.rotation.x=Math.PI/2;
      const r=g(d,p.x,p.y+.079,p.z);rotors.push(r);
      ell(r,dark,0,0,0,.218,.012,.034);ell(r,dark,0,0,0,.037,.012,.218);
      if(sz===1)ell(d,nav,p.x,.066,p.z+.244,.029,.026,.029);
    }
    const footprint=shadow(0,0,1.64,1.14);
    const cargo=crate(scene,0,0,0,.94);
    cargo.userData.animated=true;cargo.name='Delivered potato crate';
    const slings=[-1,1].flatMap(x=>[-1,1].map(z=>link(d,steel,v(x*.18,-.116,z*.17),v(x*.40,-.548,z*.241),.012)));
    const draw=t=>{
      const phase=t%deliveryPeriod;
      d.position.copy(flightAt(phase));d.rotation.y=heading(phase);
      const speedX=flightAt(Math.min(deliveryPeriod,phase+.06)).x-flightAt(Math.max(0,phase-.06)).x;
      d.rotation.z=-Math.max(-.093,Math.min(.093,speedX*.26));
      const delivered=phase>=dropAt, inFrame=phase>.05&&phase<10.55;
      const offset=v(0,-.682,0).applyEuler(d.rotation);
      cargo.position.copy(delivered?unloadPad:d.position.clone().add(offset));
      cargo.rotation.copy(delivered?new T.Euler():d.rotation);cargo.visible=inFrame||delivered;
      slings.forEach(i=>i.visible=!delivered);
      d.visible=inFrame;
      footprint.visible=inFrame&&d.position.z>2.12;footprint.position.x=d.position.x;footprint.position.z=d.position.z;
      rotors.forEach((r,j)=>{r.rotation.y=t*(j%2?49:-49)+j;});
      return {phase,delivered,crate:cargo,ship:d};
    };
    movers.push(draw);return draw;
  }
  const delivery=drone();

  // Små grupper av grässtrån och blommor ramar in gården, utan ytterligare rörelser.
  const blade=new T.BufferGeometry();
  blade.setAttribute('position',new T.Float32BufferAttribute([-.032,0,0,.03,0,0,.05,.18,.017, -.032,0,0,.05,.18,.017,-.005,.168,.026, -.005,.168,.026,.05,.18,.017,.089,.37,.075],3));
  blade.computeVertexNormals();geo(blade);
  const bladeMat=material(0xe4dd9e,{side:T.DoubleSide});
  const blades=new T.InstancedMesh(blade,bladeMat,1800);
  const tf=new T.Object3D();
  let i=0;
  const colors=[material(0x4c6030),material(0x6a7c3d),material(0x8d934b),material(0xa6a15b)];
  const clusters=[[5.1,7.15,.85],[8.65,5.5,.75],[8.15,3.85,.56],[1.23,6,.46],[-.65,6.5,.65],[-2.2,5.45,.75],[6.68,6.5,.71],[9.2,3.35,.65],[9.2,7.5,1.06],[7.54,8.17,.92],[3.3,7.9,.61],[2.5,5.1,.38]];
  for(let n=0;n<460;n++){
    const [cx,cz,size]=clusters[n%clusters.length];
    const x=cx+(rand()-.5)*size*2,z=cz+(rand()-.5)*size*1.6;
    if(edges.some(([a,b])=>Math.abs((a.z+b.z)*.5-z)<.15 && x>a.x-.13 && x<b.x+.13)) continue;
    for(let k=0;k<3;k++){
      tf.position.set(x+(rand()-.5)*.11,.008,z+(rand()-.5)*.11);
      tf.rotation.set((rand()-.5)*.24,rand()*TAU,(rand()-.5)*.58);
      tf.scale.set(.55+rand()*.68,(.31+rand()*.85)*size,.96);tf.updateMatrix();blades.setMatrixAt(i,tf.matrix);
      blades.setColorAt(i++,colors[Math.floor(rand()*colors.length)].color);
    }
    if(n%7===0&&n%4!==3){
      const h=.13+rand()*.26*size;
      link(scene,leaf[1],v(x,0,z),v(x+.04,h,z),.008);
      for(let j=0;j<4;j++){
        const a=j*TAU/4;
        ell(scene,pale,x+.04+.023*Math.cos(a),h,z+.023*Math.sin(a),.024,.012,.024,ico);
      }
      ell(scene,brass,x+.04,h+.009,z,.016,.014,.017,ico);
    }
  }
  blades.count=i;blades.receiveShadow=true;scene.add(blades);
  // Slå samman stilla modeller per material: många träbrädor, få ritningar.
  scene.updateMatrixWorld(true);
  const staticGroups=new Map();
  scene.traverse((o)=>{
    if(!o.isMesh||o.isInstancedMesh||o.material.transparent||o.material===skyMat||o.material===dirt)return;
    for(let p=o;p;p=p.parent)if(p.userData.animated)return;
    if(!staticGroups.has(o.material))staticGroups.set(o.material,[]);
    staticGroups.get(o.material).push(o);
  });
  for(const [mat,objects] of staticGroups) if(objects.length>1){
    const baked=objects.map(o=>(o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(o.matrixWorld));
    const merged=BufferGeometryUtils.mergeBufferGeometries(baked);
    for(const a of baked)a.dispose();
    if(merged){
      const combined=new T.Mesh(geo(merged),mat);
      combined.castShadow=objects.some(o=>o.castShadow);combined.receiveShadow=objects.some(o=>o.receiveShadow);
      scene.add(combined);
      for(const o of objects)o.parent.remove(o);
    }
  }
  return { scene, movers, delivery, harvest, dispose:()=>{geos.forEach(o=>o.dispose());mats.forEach(o=>o.dispose());maps.forEach(o=>o.dispose());} };
}

export function startFarmMenu(host) {
  if (!host || active) return false;
  let renderer, farm;
  try {
    renderer = new T.WebGLRenderer({ antialias:true, alpha:false, powerPreference:'low-power' });
    renderer.outputEncoding=T.sRGBEncoding; renderer.toneMapping=T.ACESFilmicToneMapping; renderer.toneMappingExposure=.96;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
    farm=buildMenuFarm();
  } catch (e) { renderer?.dispose(); renderer?.forceContextLoss(); farm?.dispose(); return false; }
  const cv=renderer.domElement; cv.id='farmMenu3d'; cv.setAttribute('aria-hidden','true');
  host.prepend(cv); host.classList.add('farm-menu-live');
  const camera = new T.PerspectiveCamera(36,1,.1,135), reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let raf=0, last=0, t=0, short=false;
  const draw = (second) => {
    for (const fn of farm.movers) fn(second);
    const slide=Math.cos(second*TAU/menuPeriod), tilt=Math.sin(second*TAU/menuPeriod);
    camera.position.set(short ? -1.6+slide*.075 : -3.50+slide*.12, (short?3.09:3.26)+tilt*.025, short ? 14.5 : 14.05);
    camera.lookAt(short ? 4.12 : 1.48, short ? 2.27 : 2.2, .32);
    renderer.render(farm.scene,camera);
  };
  const fit = () => {
    const w=cv.clientWidth,h=cv.clientHeight;if(!w||!h)return;
    const pix=Math.min(Math.max(1,devicePixelRatio),1.75,Math.sqrt(1950000/(w*h)));
    renderer.setPixelRatio(pix);renderer.setSize(w,h,false);
    camera.aspect=w/h;short=matchMedia('(max-width:820px)').matches;camera.fov=short ? 32 : camera.aspect>1.3 ? 38 : 46;
    camera.updateProjectionMatrix();draw(t);
  };
  const loop = (now) => {
    raf=0;
    if(document.hidden||reduced.matches)return;
    if(!last||now-last>=31){
      if(last)t+=Math.min(.075,(now-last)/1000);
      last=now;draw(t);
    }
    raf=requestAnimationFrame(loop);
  };
  const sync=()=>{
    cancelAnimationFrame(raf);raf=0;last=0;
    if(!document.hidden&&!reduced.matches)raf=requestAnimationFrame(loop);
    else if(reduced.matches)draw(0);
  };
  const fail=(e)=>{e.preventDefault();stopFarmMenu();};
  active={stop(){
    cancelAnimationFrame(raf);removeEventListener('resize',fit);document.removeEventListener('visibilitychange',sync);
    reduced.removeEventListener('change',sync);cv.removeEventListener('webglcontextlost',fail);
    host.classList.remove('farm-menu-live');cv.remove();farm.dispose();renderer.dispose();renderer.forceContextLoss();
    if(import.meta.env.DEV)delete window.__farmMenu;
  }};
  cv.addEventListener('webglcontextlost',fail);
  addEventListener('resize',fit);document.addEventListener('visibilitychange',sync);reduced.addEventListener('change',sync);
  fit();sync();
  if(import.meta.env.DEV)window.__farmMenu={draw,scene:farm.scene,camera,renderer,delivery:farm.delivery,harvest:farm.harvest};
  return true;
}
export function stopFarmMenu(){const runtime=active;active=null;runtime?.stop();}
