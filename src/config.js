import {FARM_SKILLS,FARM_RESEARCH} from './farming-rules.js';
import {REPAIR_SKILLS,REPAIR_RESEARCH} from './repair-rules.js';
import { RUMOUR } from './rumour-rules.js';
import { currentSoloWorld, mountedHostSave } from './save-store.js';
import { coopRole, coopRoom } from './coop-config.js';
// Alla balansvärden samlade på ett ställe. Ändra här, inte i spelkoden.

// Provbalans i Plan B. Avbetalningen är räntefri och har ingen förfallodag.
export const SHED_DEED = { total: 10_000_000, payments: [25, 100, 1_000, 10_000, 100_000, 1_000_000], milestones: [100, 500, 1000] };
export const loanMoney = (n) => `$${n.toLocaleString('en-US')}`;

// Kryddor. v = värdefaktor på påspriset.
export const FLAVORS = [
  { id: 'salt', n: 'Salted', c: '#2a6fdb', v: 1 },
  { id: 'sourcream', n: 'Sour cream & onion', c: '#2b9a55', v: 1.1 },
  { id: 'paprika', n: 'Paprika', c: '#d8342c', v: 1.1 },
  { id: 'dill', n: 'Dill', c: '#7d45c0', v: 1.15 },
  { id: 'bbq', n: 'BBQ', c: '#7a3b1c', v: 1.2 },
  { id: 'vinegar', n: 'Salt & vinegar', c: '#1aa3a3', v: 1.2 },
  { id: 'chili', n: 'Chili lime', c: '#5fae1e', v: 1.3 },
  { id: 'truffle', n: 'Truffle', c: '#2b2b2b', v: 1.6 },
  // Otto 2026-12-14: tom kryddtrumma ger osaltade chips. De går alltid att sälja, men billigare.
  { id: 'unsalted', n: 'Unsalted', c: '#9c9384', v: 0.75, none: true },
  // Next 22: ostchips. Ligger sist så att Unsalted behåller sitt index (8) i gamla sparningar.
  { id: 'cheese', n: 'Cheese', c: '#e8b923', v: 1.2 },
  { id: 'sour-cream-base', n: 'Sour Cream', c: '#e4d7ae', v: 1.06, ingredient: true },
  { id: 'onion-base', n: 'Onion', c: '#c88c56', v: 1.07, ingredient: true },
];
export const UNSALTED = FLAVORS.findIndex((f) => f.none);
export const flavorById = (id) => FLAVORS.findIndex((f) => f.id === id);

// ---------- chipssorter och recept (Next 6) ----------
// Varje del i ett recept påverkar priset (v), tiden på sin station (t) och potatisens inköpspris (cost).
export const VARIETIES = {
  russet: { n: 'Russet', d: 'Floury all-rounder', cost: 1, v: 1, c: 0xc9a46a },
  yukon: { n: 'Yukon Gold', d: 'Firm and buttery, fries golden', cost: 1.4, v: 1.25, c: 0xe0c060 },
  sweet: { n: 'Sweet potato', d: 'Sweet and orange', cost: 2, v: 1.6, c: 0xd9782e },
};
export const CUTS = {
  regular: { n: 'Regular', v: 1, t: 1 },
  thin: { n: 'Thin', v: 1.15, t: 1.25 },
  crinkle: { n: 'Crinkle', v: 1.2, t: 1.35 },
};
export const FRIES = {
  regular: { n: 'Regular', v: 1, t: 1 },
  kettle: { n: 'Deep fried', v: 1.35, t: 8 / 3.5 }, // längre i oljan, krispigare. Otto 2026-12-16: 8 s till gröna fältet vid handfritering (FRY_IDEAL × t)
};
export const BAGS = {
  regular: { n: 'Regular bag', v: 1, t: 1 },
  maxi: { n: 'Maxi bag', v: 1.9, t: 1.6 }, // dubbel portion
};
// Namngivna recept (Otto 2026-12-14): de upptäcks när man gör kombinationen på en linje, köps inte.
// Andra kombinationer får ett namn av sina delar (t.ex. "Crinkle Cut Paprika"). price används inte längre.
export const RECIPES = [
  { id: 'classic', n: 'Classic Salted', variety: 'russet', cut: 'regular', fry: 'regular', flavor: 0, bag: 'regular', price: 0 },
  { id: 'thinsco', n: 'Thin Sour Cream', variety: 'russet', cut: 'thin', fry: 'regular', flavor: 1, bag: 'regular', price: 80 },
  { id: 'crinkpap', n: 'Crinkle Paprika', variety: 'russet', cut: 'crinkle', fry: 'regular', flavor: 2, bag: 'regular', price: 120 },
  { id: 'kettledill', n: 'Golden Kettle Dill', variety: 'yukon', cut: 'regular', fry: 'kettle', flavor: 3, bag: 'regular', price: 220 },
  { id: 'maxibbq', n: 'Maxi BBQ Crinkle', variety: 'russet', cut: 'crinkle', fry: 'regular', flavor: 4, bag: 'maxi', price: 260 },
  { id: 'vinegar', n: 'Sharp Salt & Vinegar', variety: 'yukon', cut: 'thin', fry: 'regular', flavor: 5, bag: 'regular', price: 300 },
  { id: 'sweetchili', n: 'Sweet Potato Chili Lime', variety: 'sweet', cut: 'thin', fry: 'kettle', flavor: 6, bag: 'regular', price: 420 },
  { id: 'truffle', n: 'Truffle Kettle Deluxe', variety: 'yukon', cut: 'thin', fry: 'kettle', flavor: 7, bag: 'regular', price: 700 },
];
// ---------- kartonger och grossister (Next 7) ----------
export const CARTON = {
  size: 12, // påsar per kartong, samma recept
  packHold: 4, // sekunder man håller E för att packa en kartong för hand (15 steg: vika, 12 påsar, stänga, tejpa). Trycker man E går det fortare.
  packerCost: 3500, // kartongmaskin per linje (Otto: maskiner ska vara dyra)
  packerTime: 6, // sekunder per kartong för maskinen
};
export const WHOLESALE = {
  shopBags: 50, // sålda chipspåsar över den egna disken innan orderforskningen visas
  every: 200, // sekunder mellan nya erbjudanden
  maxOffers: 3, maxAccepted: 3,
  premium: 1.25, // grossisten betalar mer per påse än butikerna (plus upp till +25 % med bra rykte)
  repStart: 50, repWin: 4, repLoss: 12,
};
// Kartonger utan order (Otto 2026-12-15): bensinmackar och restauranger tar dem till ett lägre pris än en order.
export const LOOSE_CARTON = {
  pay: 0.95, // mot grossistorderns 1,25–1,5 (WHOLESALE.premium + rykte)
  perDay: 6, // så många kartonger tar de per speldag
  buyers: ['Local restaurants', 'Roadside cafés', 'Highway diners'],
};
// Kunder vid skjulet (Otto 2026-12-15): säljbordet är en disk där folk köar och köper påsar direkt.
// Bättre kvalitet ger fler kunder.
export const WALKIN = {
  every: 32, // sekunder mellan kunder vid 50 % kvalitet
  qLo: 0.5, qHi: 1.6, // kundflödet vid 0 % och 100 % kvalitet
  want: [1, 3], // påsar per kund
  pay: 1.1, // pris per påse jämfört med hörnbutiken (ingen mellanhand)
  queue: 6, // max antal i kön
  patience: 55, // sekunder en kund väntar på påsar innan den går
  serve: 1.5, // sekunder vid disken per kund
  walk: 1.3, // gånghastighet, m/s
  // Otto 2026-12-16: mycket färre kunder på natten. Flödet följer klockan: fullt 08–20,
  // night (andel av dagflödet) 23–05, och mjuka övergångar 05–08 och 20–23.
  night: 0.12, dayFrom: 8, dayTo: 20, nightFrom: 23, nightTo: 5,
  // Otto 2026-12-16: en gammal lanthandel. Kunden plockar själv påsar ur chipshyllan och går till disken,
  // där spelaren håller in E vid kassaapparaten för att ta betalt.
  take: 0.7, // sekunder per påse som kunden plockar ur hyllan
  ring: 0.7, // sekunder man håller E vid kassan
  payPatience: 90, // sekunder kunden väntar vid disken innan den lägger tillbaka påsarna och går
};
// Säljdisken och chipshyllan i butiksytans lokala koordinater. Spelaren står på den lokala +z-sidan,
// kunderna på -z-sidan. Hyllan har 3 plan med 2 rader om 5 påsar = CRATE_SIZE.
export const SHOP = {
  counter: { dx: 0, dz: 0.95, w: 2.0, d: 0.62, h: 1.0 },
  shelf: { dx: 2.1, dz: 0.55, w: 1.7, d: 0.62, ys: [0.08, 0.68, 1.28], top: 1.9, cols: 5, rows: 2 },
};
export const TEST_KITCHEN = { unlockSold: 60, cost: 50 }; // egna recept efter 60 sålda påsar, varje test kostar $50


// Produktionsstegen i ordning. hold = sekunder man håller in E för handarbete, base = maskinens grundtid i sekunder.
export const STATIONS = [
  { id: 'in', parts: ['filter', 'gear', 'belt'], hold: 0.6, name: 'Inspection', verb: 'Take a potato from the sack', n: 1, base: 2.4, cost: 15, info: 'Potatoes come in from storage. By hand you weigh and check each one and throw rotten, green or damaged ones in the rejects bin. The machine washes them in a water flume instead.' },
  { id: 'skal', parts: ['roller', 'gear', 'belt'], hold: 1.8, name: 'Peeling', verb: 'Peel', n: 3, base: 2.0, cost: 25, info: 'In the peeling drum the potatoes tumble against rough rollers that scrub the skin off in a few seconds.' },
  { id: 'skiv', parts: ['blade', 'gear', 'belt'], hold: 1.5, name: 'Slicing', verb: 'Slice', n: 3, base: 1.6, cost: 35, info: 'A centrifuge flings the potatoes against fixed blades. The slices end up about one and a half millimetres thin.' },
  { id: 'fry', parts: ['heater', 'pump'], hold: 0, name: 'Frying', verb: 'Fry', n: 0, base: 3.0, cost: 60, info: 'The slices float through hot oil for a couple of minutes. The water boils off and a crispy chip is left. Too short turns pale, too long turns burnt.' },
  { id: 'krydd', parts: ['nozzle', 'gear', 'belt'], hold: 1.2, name: 'Seasoning', verb: 'Season', n: 2, base: 2.0, cost: 30, info: 'A rotating drum tumbles the chips while the seasoning is dusted over, so every slice gets its share.' },
  { id: 'pase', parts: ['jaw', 'gear', 'belt'], hold: 1.6, name: 'Bagging', verb: 'Bag', n: 3, base: 2.4, cost: 45, info: 'A scale portions the chips and the machine forms, fills and seals the bag. The air is swapped for nitrogen so the chips stay crisp.' },
  { id: 'salj', parts: ['tyre', 'belt'], hold: 0.8, name: 'Sales', verb: 'Sell the bags', n: 1, base: 12, cost: 75, info: 'Full crates are loaded onto the truck and driven out to the shops.' },
];

// Maskinnivåer. Index 0 = handarbete. mul = prisfaktor, brk = chans att gå sönder per behandlad vara, spd = tidsfaktor, q = kvalitetsfaktor.
// brk = chans att gå sönder per potatis maskinen behandlar (Otto: Used 1 på 30)
export const TIERS = [
  { n: 'Manual' },
  { n: 'Used', mul: 1, brk: 1 / 30, spd: 1, q: 0.95, d: 'Cheap but breaks down often' },
  { n: 'New', mul: 4, brk: 1 / 100, spd: 0.8, q: 0.98, d: 'Breaks down sometimes, a bit faster' },
  { n: 'Industrial', mul: 12, brk: 1 / 300, spd: 0.6, q: 1, d: 'Almost never breaks down' },
  { n: 'Robotics', mul: 24, brk: 1 / 500, spd: 0.42, q: 1, d: 'Robotic handling, fastest production and fewest breakdowns' },
];

// Reservdelar. Varje station har 2–3 delar (parts i STATIONS) som kan gå sönder.
// Delarna köps på kontorsdatorn och ligger i lagret tills de behövs.
export const PARTS = {
  filter: { n: 'Flume filter', price: 4 },
  gear: { n: 'Gear', price: 6 },
  belt: { n: 'Drive belt', price: 5 },
  roller: { n: 'Peeling roller', price: 8 },
  blade: { n: 'Blade set', price: 7 },
  heater: { n: 'Heating element', price: 12 },
  pump: { n: 'Oil pump', price: 10 },
  nozzle: { n: 'Seasoning nozzle', price: 4 },
  jaw: { n: 'Sealing jaw', price: 9 },
  tyre: { n: 'Tyre', price: 8 },
};
export const REPAIR = { open: 1.0, replace: 2.0 }; // sekunder man håller E för att öppna luckan och byta delen

// Lokaler. Spelet börjar i träskjulet och byggs ut i steg (Next 5): skjul → verkstad → fabrikshall.
// Flytten sker via kontorsdatorn och maskinerna följer med. Mått i meter.
const evenX = (n, step, x0) => Array.from({ length: n }, (_, i) => x0 + i * step);
// Företagets golvstandard följer med vid utbyggnad och flytt; farten gäller huvudlokalens golvyta.
export const FLOORING = [
  { n: 'Original Floor', d: 'The flooring that came with the building.', price: 0, speed: 1 },
  { n: 'Sealed Tile', d: 'Warm, speckled tiles with a sealed, even finish.', price: 85, speed: 1.10 },
  { n: 'Industrial Epoxy', d: 'A seamless, grippy green floor for fast movement.', price: 240, speed: 1.20 },
];
export const floorLevel = (lv) => Number.isInteger(lv) && lv >= 0 && lv < FLOORING.length ? lv : 0;

export const SHED_EXPANSION = {
  from: 'starter', to: 'starter_extended', research: 'shedextension',
  price: 150, researchSeconds: 15, usedSlicer: { x: 13.35, z: -2.35 },
};
// Den gamla 34×9-lokalen finns kvar för redan sparade fabriker. Nybyggt behåller sina koordinater vid utbyggnad.
const starterShed = {
  name: 'Wooden shed', style: 'wood', next: SHED_EXPANSION.to, folded: true,
  w: 18, d: 13.6, x0: -9.5, wallH: 4.5, roofH: 7.5,
  layoutVersion: 10, previousFootprint: { w: 19, d: 15 },
  lineZ: [-4.35], lineCost: [0],
  // Följ gången från säckarna: upp längs vänsterväggen och sedan åt höger längs bakväggen.
  // Skärbänken har marginal mot förrådsdörren även med fem banor och XL-brickor.
  stationX: [-9.93, -9.93, -9.93, -4.15, -0.35, 3.45, 4.75],
  stationZ: [4.1, 0.4, -3.18, -6.50, -6.50, -6.50, -4.35],
  stationTurn: [true, true, true, false, false, false, false],
  rearBenchZ: -7.23, // bänkskivans bakkant 27 cm från väggen, som vid station 1–3
  // Försäljning vid framväggen, mittemot produktionen. En egen kunddörr håller gången bakom disken fri.
  salesWall: { x: 2.35, z: 6.05, doorX: 3.24, doorHalf: 2.5, doorHead: 3.2, laneX: 3.60, exitX: 4.96, pathDepth: 7.65 },
  // Öppningen i den låga skärmen är 2,21 m för personalen, skild från den breda entrén.
  shopDivider: { left: -1.15, right: 8.5, z: 2.45, staffFrom: 1.66, staffTo: 3.87 },
  // Kartongbordet fortsätter raden efter Bagging. Lämna arbetsgången framför.
  cartonTable: { x: 6.55, z: -6.17, stack: { x: 7.60, z: -6.48 } },
  entry: { std: 1.78, fry: 2.2 }, shelfW: 0.8, loadingBay: false,
  office: { x: 6.8, z: 0.15 }, // själva bordet är 1,4 m bakom spelarens plats
  start: { x: 0.35, z: 0.85, yaw: Math.PI / 2 },
  store: { positions: [
    { x: -4.76, z: 5.85, front: true }, { x: 7.1, z: -3.22, front: false }, { x: 7.1, z: 5.85, front: true },
    { x: -4.85, z: 3.70, front: true }, { x: 7.1, z: 3.13, front: false }, { x: -4.80, z: 1.64, front: true },
  ] },
  spice: { x0: -9.1, slots: 2 }, annexDoor: -5.47, annexWall: 'west', annexDoorW: 2.4,
  // Lasthyllan står med ryggen mot högerväggen, mellan kontorsdatorn och kartongbordet (Otto 2026-12-28).
  bagShelfAisle: { x: 8.18, z: -1.98, turned: true },
  // Kaffebordet har flyttat längs samma vägg, till kontorsdatorn.
  sideTable: { x: 8.18, z: -0.40, facing: 3 },
  // Behåll utrymmet för äldre fabriker där en spelare har byggt i den nya nischen.
  bagShelf: { x: -6.75, z: 6.47 }, rent: 25, slots: 6, price: 0,
};
export const PREMISES = {
  starter: starterShed,
  starter_extended: {
    ...starterShed, name: 'Extended wooden shed', next: 'workshop', w: starterShed.w + 8,
    previousFootprint: { w: 27, d: 15 },
    // Högerväggen är öppnad här, så hyllan står kvar fritt i gången och kaffebordet vid den nya gaveln.
    bagShelfAisle: { x: 7.20, z: -1.98, turned: true }, sideTable: null,
    opening: { x: starterShed.x0 + starterShed.w, half: starterShed.d / 2 - 1.25, top: 3.95 },
    price: SHED_EXPANSION.price, d1: 'Open the end wall and extend the same room. Makes space for a used slicer.',
  },
  shed: {
    name: 'Wooden shed', style: 'wood', next: 'workshop',
    // Ottos önskemål: ett trångt skjul där linjen står mot bakväggen och lagret mot framväggen.
    // Otto 2026-12-16: startskjulet ska kännas som en "starter area", så stationerna står tätt och skjulet är kortare (förut 40 m).
    w: 34, d: 9, wallH: 4.5, roofH: 7.5, // innermått och höjder
    lineZ: [-2.0], // linjernas z-läge: nära bakväggen men med en gång bakom (Otto vill kunna gå runt stationerna)
    lineCost: [0], // pris för att bygga varje linje
    stationX: [-12.8, -9, -5.2, -0.65, 3.9, 7.7, 11.5], // stationernas x-läge längs linjen, så tätt som hyllorna tillåter
    entry: { std: 1.4, fry: 2.2 }, shelfW: 0.8, // kortare avstånd till IN/OUT-hyllorna och smalare hyllor än i de större lokalerna
    office: { x: -14.8, z: 2.5 },
    store: { x0: -8.0, front: true }, // lagret står längs framväggen, till höger om dörren
    loadingBay: true, // lastport i bakväggen där skåpbilen står utanför
    rent: 25, // hyra per speldag
    slots: 6, // lagerplatser längs bakväggen (Next 7d)
    spice: { x0: 10.1, slots: 2 }, // Next 24: kryddhyllor längs framväggen, till höger om potatislagret
    annexDoor: -1.9, // Next 24: dörren till förrådsrummet i högra gaveln (z-läge för dörrens mitt)
    price: 0,
  },
  workshop: {
    name: 'Workshop', style: 'metal', next: 'hall',
    w: 56, d: 22, wallH: 6, roofH: 9.5,
    lineZ: [-6, 3],
    lineCost: [0, 300],
    stationX: [-20, -13.5, -7, 0, 7, 13.5, 21],
    office: { x: -25.5, z: 8.9 }, prototypeBenchPos: [3.15,-1.85],
    rent: 70, slots: 10,
    spice: { x0: -4, slots: 4 }, annexDoor: -1.5,
    price: 600, d1: 'Two lines and room for 10 storage units. Rent $70 per day.',
  },
  hall: {
    name: 'Factory hall', style: 'factory', next: null,
    w: 72, d: 34, wallH: 9, roofH: 13,
    lineZ: [-11, -2, 7],
    lineCost: [0, 300, 700],
    stationX: evenX(7, 8.5, -26).map((x, i) => (i === 6 ? x + 1 : x)),
    office: { x: -33.5, z: 14.9 }, prototypeBenchPos: [3.15,-1.85],
    rent: 160, slots: 16,
    spice: { x0: -6, slots: 6 }, annexDoor: 2.5,
    price: 3000, d1: 'Three long lines and room for 16 storage units. Rent $160 per day.',
  },
};
// Prototypen delar varken speldata, dagskopior eller vald plats med det vanliga spelet.
export const SLOTS = 3;
export const SLOT_SELECTION_KEY = 'potatogame-slot';
const SAVE_PREFIX = 'potatogame-v4';
export const slotKey = (n) => n === 1 ? SAVE_PREFIX : SAVE_PREFIX + '-s' + n;
function activeSlot() {
  try { const n = +localStorage.getItem(SLOT_SELECTION_KEY); return n >= 1 && n <= SLOTS ? n : 1; } catch (e) { return 1; }
}
export const SLOT = activeSlot(); // vald sparplats för den här sidladdningen; byte av plats laddar om sidan
export const SAVE_KEY = slotKey(SLOT);
// Daglig autosparning (Otto 2026-12-15): varje ny speldag sparas en kopia per sparplats. De AUTOSAVES senaste finns kvar,
// så att man kan gå tillbaka 1, 2 eller 3 dagar från Load game.
export const AUTOSAVES = 3;
export const autoKey = (n) => slotKey(n) + '-auto';

// Vilken lokal gäller läses från sparningen när spelet laddas. En flytt sparar och laddar om sidan.
function savedPremises() {
  const valid = id => typeof id === 'string' && Object.hasOwn(PREMISES,id);
  try {
    if (coopRole === 'guest') {
      const hint = new URLSearchParams(location.hash.slice(1)).get('premises');
      return valid(hint) ? hint : SHED_EXPANSION.from;
    }
    const s = coopRole === 'host' ? mountedHostSave(coopRoom)?.world : currentSoloWorld();
    return (s && !s.bankrupt && (valid(s.premises) ? s.premises : 'shed')) || SHED_EXPANSION.from;
  } catch (e) { return SHED_EXPANSION.from; }
}
export const PREMISES_ID = savedPremises();

// Only call with data from the invite's verified host. The fragment is a local
// geometry hint, not authorization or save data. No extra room/seat is created.
export function alignGuestPremises(id) {
  if(coopRole!=='guest')return false;
  const prem=id==null ? SHED_EXPANSION.from : id;
  if(typeof prem!=='string'||!Object.hasOwn(PREMISES,prem)||prem===PREMISES_ID)return false;
  const url = new URL(location.href), h = new URLSearchParams(url.hash.slice(1));
  if(prem===SHED_EXPANSION.from)h.delete('premises');else h.set('premises',prem);
  url.hash=h.toString();
  // Fragment navigation alone does not run the game's module boot again.
  history.replaceState(null,'',url.href);
  location.reload();
  return true;
}
export const PLACE = PREMISES[PREMISES_ID];
PLACE.start ??= { x: PLACE.office.x, z: PLACE.office.z - 2, yaw: -Math.PI / 2 };
PLACE.beltStart = PLACE.stationX[0] - 3.5;

export const ROOM_LEFT = PLACE.x0 ?? -PLACE.w / 2;
export const ROOM_RIGHT = ROOM_LEFT + PLACE.w;
export const STATION_X = PLACE.stationX;
export const LINE_Z = PLACE.lineZ;
export const LINE_COST = PLACE.lineCost;
export const BELT_START = PLACE.beltStart;
export const CRATE_X = STATION_X[6];
export const BELT_END = CRATE_X - 1.8;
export const OFFICE = PLACE.office;
export const CRATE_SIZE = 30;
export const BELT_SPEED = 3;
export const BELT_Y = 0.75; // bandets och hyllornas höjd (spelaren är ca 1,9 m)
export const MAX_LEVEL = 4;
export const FRY_ZONE = 0.6; // sekunder åt varje håll från det perfekta som är det gröna fältet (Otto: matcha strecket)
export const POTATO_SPREAD = 0.08; // varje potatis får en egen kvalitet, ± så här mycket runt lagrets snitt
export const FRY_IDEAL = 3.5; // sekunder i oljan för perfekt gyllene chips vid handfritering

// Ekonomi
export const DAY_LENGTH = 600; // sekunder verklig tid per speldag (Otto: ungefär 10 minuter)
export const CALENDAR = { year: 2027, month: 3, day: 1, startHour: 6 }; // måndag, samma start som spelets arbetsvecka
export const START = { money: 15, potatoes: 20 };
export const POTATO_PACKS = [ // bulk ger lägre styckpris
  { n: 10, price: 10 },
  { n: 50, price: 40 },
  { n: 200, price: 120 },
];
// Next 7d: fysiskt lager. Potatisen ligger synligt i förvaring längs bakväggen.
// Kapaciteten är summan av förvaringen man har köpt. Lokalen bestämmer hur många platser det finns.
export const STORAGE_UNITS = {
  sack: { n: 'Sack', d: 'A jute sack on the floor.', cap: 25, price: 20, w: 1.1 },
  pallet: { n: 'Pallet', d: 'A pallet with crates of potatoes.', cap: 60, price: 60, w: 1.5 },
  shelf: { n: 'Shelf rack', d: 'A tall rack with three shelves.', cap: 150, price: 160, w: 2.2 },
};
export const START_STORAGE = ['sack', 'sack', 'sack']; // förvaringen man börjar med i skjulet

// Next 24: kryddlager och förråd (Otto 2026-12-14).
// Kryddan står som burkar i smakens färg på kryddhyllor. En burk rymmer SPICE_JAR portioner.
// jars = så många burkar hyllan rymmer, w = bredd i meter. Hyllorna ställs automatiskt på fasta platser (PLACE.spice).
export const SPICE_JAR = 10;
// Otto 2026-12-15: kryddstationen har flera kryddkar framme på bänken. Man stegar mellan dem med 1/2/3 eller styrkorset,
// och det valda karet är det som kryddar. Varje kar rymmer CONSUME.hopper portioner av en smak.
export const SPICE_TUBS = 3;
export const SPICE_RACKS = {
  small: { n: 'Spice shelf', d: 'A small wall shelf for seasoning jars.', jars: 10, price: 30, w: 1.0 },
  rack: { n: 'Spice rack', d: 'A tall rack with four shelves of jars.', jars: 24, price: 110, w: 1.4 },
};
export const START_SPICE_RACKS = ['small'];
// Förrådsrummet: ett extra rum bakom en dörr i högra gaveln. Kostar att bygga och sedan hyra per dag.
// w, d = rummets mått i meter, slots = extra platser för potatisförvaring, spiceSlots = extra platser för kryddhyllor,
// build = sekunder innan rummet är klart.
export const ANNEX = { n: 'Store room', price: 450, rent: 20, w: 10, d: 9, slots: 3, spiceSlots: 4, build: 60, doorW: 2 };
export const DELIVERY = { potatoes: 45, machine: 60, parts: 30, equipment: 30 };

// Next 9: leverantörer, kontorsuppgradering och supply chain
// price = faktor på potatispriset, q = kvalitet på potatisen (påverkar påsens kvalitet), eta = leveranstid i sekunder
export const SUPPLIERS = {
  local: { n: 'Local farm', d: 'Normal potatoes, normal delivery time.', price: 1, q: 1, eta: 45 },
  budget: { n: 'Budget wholesale', d: 'Cheap, but some potatoes are bruised and the trucks are slow.', price: 0.8, q: 0.9, eta: 90 },
  premium: { n: 'Premium grower', d: 'Hand-picked potatoes and a fast courier.', price: 1.25, q: 1.08, eta: 30, need: { sold: 250, rep: 60 } },
  // Otto 2026-12-14: specialister på vissa sorter, låses upp med total försäljning och rykte. best = prisfaktor för de sorterna.
  golden: { n: 'Golden Valley Farms', d: 'Yukon Gold specialists: cheaper and better Yukon, normal price for the rest.', price: 1, q: 1.05, eta: 50, best: { yukon: 0.8 }, need: { sold: 500, rep: 65 } },
  sunbelt: { n: 'Sunbelt Imports', d: 'Ships sweet potatoes from the south: cheaper sweet potatoes, slow trucks.', price: 1.1, q: 1.02, eta: 80, best: { sweet: 0.75 }, need: { sold: 900, rep: 75 } },
};
export const OFFICE_LEVELS = [ // wage = lön per speldag
  { n: 'Desk', d: 'One screen. You order everything yourself.', price: 0, wage: 0 },
  { n: 'Planning desk', d: 'A second screen with demand forecast, stock planning and supplier contracts.', price: 350, wage: 0 },
  { n: 'Purchasing clerk', d: 'A hired buyer who follows your auto-buy rules, so storage never runs dry.', price: 900, wage: 30 },
];
export const CONTRACT = { discount: 0.12, sizes: [20, 50, 100], max: 3 }; // daglig leverans till rabatterat pris
// Next 12: export med lastbilar. Marknaderna vill ha olika recept och betalar mer ju längre bort de ligger.
// trip = sekunder enkel resa (betalning vid framkomst, lastbilen är tillbaka efter dubbla tiden), fee = transportkostnad per resa.
export const EXPORT = {
  price: 800, // exportavtal, ger första lastbilen
  truckPrice: 900, maxTrucks: 3, truckCap: 10, // kartonger per lastbil
  hotBonus: 0.3, // dagens favoritrecept på en marknad betalar 30 % extra
  markets: {
    nordic: { n: 'Nordic countries', trip: 240, fee: 60, mult: 1.45, likes: ['kettledill', 'thinsco', 'classic'] },
    germany: { n: 'Germany', trip: 300, fee: 80, mult: 1.55, likes: ['crinkpap', 'maxibbq', 'classic'] },
    uk: { n: 'United Kingdom', trip: 360, fee: 110, mult: 1.6, likes: ['vinegar', 'thinsco', 'classic'] },
    usa: { n: 'United States', trip: 600, fee: 240, mult: 1.9, likes: ['maxibbq', 'sweetchili', 'crinkpap'] },
    japan: { n: 'Japan', trip: 780, fee: 320, mult: 2.2, likes: ['truffle', 'sweetchili', 'kettledill'] },
  },
};

// Next 16: utbud och efterfrågan. Varje recept har en efterfrågan i påsar per dag på hemmamarknaden.
// Säljer man mer än så faller priset, men bara vid industriella mängder (Otto: efterfrågan ska vara STOR).
// Dyrare recept har mindre efterfrågan: demand / recipeMult^demandPow.
export const MARKET = {
  demand: 1500, // påsar per dag för Classic Salted på hemmamarknaden
  demandPow: 0.8,
  memory: 1, // dagar: hur länge marknaden minns det man sålt (utjämning med exponentiellt avtagande)
  slope: 0.9, // hur snabbt priset faller när utbudet är större än efterfrågan
  floor: 0.45, // lägsta prisfaktor
  shelf: 1, // köparnas lager: så många dagars efterfrågan tar de emot innan priset börjar falla (Otto: marknaden ska inte glömma efter en dag)
  noise: 0.08, // dagligt brus i priset, ±8 %
  exportShare: 0.5, // varje exportmarknad tål hälften så mycket som hemmamarknaden
  history: 10, // dagar som visas i grafen
};
// Efterfrågetabell (Otto 2026-12-14): alla kombinationer ska inte vara lika säljbara. Vanliga saltchips och
// vanliga paprika säljer mest. Varje finare del (snitt, kettle, sort, maxi) ger bättre pris per påse (v i
// tabellerna ovan) men färre köpare. Efterfrågan = MARKET.demand × smak × snitt × fritering × sort × påse,
// och de kända recepten (RECIPES med pris) har en bonus eftersom folk känner igen dem.
// Nya potatissorter (Otto 2026-12-14): låses upp av sålda påsar, rykte (0–100, under Sales → Orders) och
// kontrollerade potatisar. Varje sort har ett huvudkrav (main) och två mindre krav. Alla tre måste nås.
export const VARIETY_UNLOCK = {
  yukon: { main: 'checked', checked: 400, sold: 150, rep: 55 }, // Yukon: man lär sig potatisen vid vågen
  sweet: { main: 'rep', rep: 80, sold: 400, checked: 250 }, // söt potatis: köparna måste lita på en
};
export const DEMAND = {
  flavor: [1, 0.7, 0.9, 0.35, 0.6, 0.6, 0.3, 0.12, 0.08, 0.65, 0.48, 0.46], // samma ordning som FLAVORS (Unsalted på plats 8, Cheese på 9)
  cut: { regular: 1, thin: 0.6, crinkle: 0.5 },
  fry: { regular: 1, kettle: 0.45 },
  variety: { russet: 1, yukon: 0.55, sweet: 0.3 },
  bag: { regular: 1, maxi: 0.4 },
  famous: 1.5, // kända recept, t.ex. Crinkle Paprika och Sharp Salt & Vinegar
  // Korsningar (Otto: "korspollinera" alla sätt att skära, fritera och krydda): vissa delar passar ihop och
  // lockar fler köpare, andra passar dåligt. Alla villkor i en rad måste stämma, x multipliceras in.
  pairs: [
    { cut: 'crinkle', flavor: 2, x: 1.3, n: 'Crinkle cut holds paprika well' },
    { cut: 'crinkle', flavor: 4, x: 1.25, n: 'Crinkle cut holds BBQ well' },
    { cut: 'thin', fry: 'kettle', x: 1.3, n: 'Thin kettle chips are a favourite' },
    { cut: 'thin', flavor: 5, x: 1.2, n: 'Thin chips and vinegar go together' },
    { fry: 'kettle', flavor: 7, x: 1.4, n: 'Truffle belongs on kettle chips' },
    { cut: 'crinkle', flavor: 9, x: 1.25, n: 'Crinkle cut holds cheese well' },
    { variety: 'sweet', flavor: 6, x: 1.3, n: 'Sweet potato and chili lime' },
    { variety: 'sweet', flavor: 0, x: 0.7, n: 'Sweet potato with only salt is odd' },
    { bag: 'maxi', flavor: 7, x: 0.5, n: 'Nobody buys a maxi bag of truffle' },
    { fry: 'kettle', flavor: 8, x: 0.6, n: 'Unsalted kettle chips taste of nothing' },
  ],
};

// Next 19: kvalitetsnivåer. Varje påse får en kvalitet i procent (1–100) och en nivå per 10 % (1–10).
// Kvaliteten byggs av fyra delar (0–1 var), viktade med w:
// proc = hur väl varan behandlats (potatisens kvalitet, maskinernas noggrannhet, fritering, olja),
// equip = maskinernas nivå längs linjen, craft = färdigheterna i fabrikens steg, recipe = hur fint receptet är.
export const QUALITY = {
  w: { proc: 0.2, equip: 0.35, craft: 0.25, recipe: 0.2 }, // start för hand ger runt 10 % (Otto)
  procLo: 0.75, procHi: 1.1, // varans kvalitetsfaktor som ger 0 respektive full poäng
  craftLevel: 8, // genomsnittlig nivå i fabrikens färdigheter som ger full poäng
  recipeTop: 2, // receptets värde (utan påsstorlek) över 1 som ger full poäng
  priceLo: 0.8, priceHi: 1.35, // prisfaktor vid 0 % och 100 % kvalitet
};

// Köpare för externa kartongordrar. Bra leveranser öppnar nästa etapp permanent.
export const BUYERS = {
  corner: { n: 'Corner Shop', kind: 'Small shop', minG: 1, rep: 0, cartons: 1, likes: null },
  kiosk: { n: 'Kiosk & Co', kind: 'Kiosks', minG: 2, rep: 54, cartons: 2, likes: null },
  fuel: { n: 'FuelStop', kind: 'Petrol stations', minG: 3, rep: 58, cartons: 3, likes: null },
  grocer: { n: 'Northside Grocers', kind: 'Supermarket chain', minG: 4, rep: 66, cartons: 4, likes: null },
  cinema: { n: 'Silver Screen', kind: 'Cinemas', minG: 5, rep: 74, cartons: 4, likes: ['classic', 'maxibbq', 'sweetchili', 'crinkpap'] },
  deli: { n: 'Gourmet Deli', kind: 'Delicatessen', minG: 7, rep: 82, cartons: 4, likes: ['kettledill', 'truffle', 'sweetchili', 'thinsco', 'vinegar'] },
  resto: { n: 'Bellman Restaurant Group', kind: 'Restaurant group', minG: 8, rep: 94, cartons: 4, likes: ['truffle', 'kettledill', 'sweetchili'] },
};

// Next 18: säsonger och väder. Ett år = 4 säsonger × days speldagar. Spelet börjar på våren.
// potato = faktor på potatispriset, demand = faktor på chipsens efterfrågan, grow = växtfart på fältet, plant = går att sätta potatis.
export const SEASON = {
  days: 3,
  list: [
    { id: 'spring', n: 'Spring', potato: 1.25, demand: 1, grow: 1.1, plant: true, w: { sun: 0.35, cloud: 0.3, rain: 0.35 } },
    { id: 'summer', n: 'Summer', potato: 1.1, demand: 1.25, grow: 1.2, plant: true, w: { sun: 0.5, cloud: 0.2, rain: 0.15, heat: 0.15 } },
    { id: 'autumn', n: 'Autumn', potato: 0.8, demand: 0.95, grow: 0.9, plant: true, w: { sun: 0.2, cloud: 0.4, rain: 0.4 } },
    { id: 'winter', n: 'Winter', potato: 1, demand: 0.85, grow: 0.5, plant: false, w: { cloud: 0.3, snow: 0.45, frost: 0.25 } },
  ],
  weekend: 1.15, // dag 6 och 7 i varje vecka säljer mer
  badHarvest: 0.3, badHarvestPrice: 1.2, // chans per år för dålig skörd, då är potatisen dyrare från hösten och ett år framåt
  // grow = växtfart, light = dagsljus genom fönstren
  weather: {
    sun: { n: 'Sunny', grow: 1.15, light: 1.1 }, cloud: { n: 'Cloudy', grow: 1, light: 0.75 }, rain: { n: 'Rain', grow: 1.3, light: 0.55 },
    heat: { n: 'Heatwave', grow: 0.7, light: 1.2 }, snow: { n: 'Snow', grow: 0.3, light: 0.7 }, frost: { n: 'Frost', grow: 0.4, light: 0.85 },
  },
};

// Next 8: egen potatisodling på ett fält utanför ytterdörren.
export const FARM = {
  price: 500, // låser upp fältet (dörren öppnas)
  plots: 6, expandPlots: 6, expandPrice: 400, // rutor från start och utbyggnad
  seedPack: 5, seedPrice: 6, // 5 sättpotatisar, en per ruta
  yield: 12, quality: 1.05, // potatisar per skördad ruta och deras kvalitet (färsk egen potatis)
  grow: 240, // sekunder från sättning till skörd (Farmer: 10 % snabbare)
  plantHold: 4.2, harvestHold: 6, // sekunder man håller E
  planter: { price: 850, every: 7 }, harvester: { price: 1250, every: 7 }, // maskiner som sätter och skördar själva
  plot: 2, gap: 0.7, // rutans storlek och mellanrum i meter
};
// Bara Plan B: preliminära testpriser. Markköpet ändrar varken odlingsrutorna eller skörden.
export const FARM_SITE = {
  width: 8, landPrice: 300, shedPrice: 250, shedW: 4, shedD: 3,
  landResearch: 'grassland', shedResearch: 'fieldshelter', researchSeconds: 15,
};
export const AUTO_BUY = { maxRules: 4, every: 10 }; // inköparen tittar på lagret var 10:e sekund

// Utan band bär spelaren varorna mellan stationerna. Bättre bärredskap köps på datorn.
export const CARRY = [
  { n: 'Bare hands', cap: 1, price: 0 },
  { n: 'Basket', cap: 5, price: 20 },
  { n: 'Wooden crate', cap: 12, price: 95 },
];
// Ryggsäckar (Otto): en egen plats som går att kombinera med korg eller trälåda. cap = extra potatisar.
export const BACKPACKS = [
  { n: 'No backpack', cap: 0, price: 0 },
  { n: 'Small backpack', cap: 5, price: 70 },
  { n: 'Hiking backpack', cap: 10, price: 110 },
  { n: 'Expedition pack', cap: 20, price: 140 },
];
export const FACTORY_GRID = { cell:.25, beltWidth:.56, beltSpeed:1.65, beltGap:.62, minCells:5, maxCells:145, maxBelts:12, beltCellPrice:20, armReachCells:9, armReachUpgradeCells:12 };
export const GRID_BELT_RESEARCH = "conveyor_belts";
export const TRANSFER_ARMS = { price:250, sensorPrice:120, max:8 };
export const BELT_COST = 4000; // transportband för en linje, köps i maskinbutiken
// Lasthylla för färdiga påsar (Otto 2026-12-14): man kan ställa undan påsar och vänta med att sälja.
export const BAG_SHELF = { cap: 24, dx: -2.5, z: 3.75 }; // dx = x-läge mot säljbordet, z = avstånd framför linjen
// Otto: hyllan ska stå mot väggen. Främsta linjen får den mot framväggen, övriga står mellan linjerna.
export const bagShelfX = PLACE.bagShelf?.x ?? CRATE_X + BAG_SHELF.dx;
export const bagShelfZ = (i) => (i === LINE_Z.length - 1 ? (PLACE.bagShelf?.z ?? PLACE.d / 2 - 0.3) - LINE_Z[i] : BAG_SHELF.z);
// Skärmaskinens magasin och parallella kanaler: nivåerna delar recept men inte varor.
export const SLICER_MACHINE = { hopper: 12, channels: 2, spareOutTrays: 1 };
export const TRAY_CAP = 6; // max antal varor på varje hylla (in och ut) vid en station
export const ITEM_GAP = 0.45; // avstånd mellan varor på bandet // leveranstid i sekunder från beställning på datorn
export const BILLS = {
  electricityPerMachine: 4, // per maskin och dag
  waterBase: 2, // per dag
  waterPerMachine: 1, // per maskin och dag
  upkeepRate: 0.05, // maskinunderhåll per dag, andel av maskinens pris
};

// Lokalen kan ha egna avstånd (PLACE.entry), det trånga skjulet har kortare.
export const entryOffset = (k) => { const e = PLACE.entry || { std: 1.6, fry: 2.5 }; return STATIONS[k].id === 'fry' ? e.fry : e.std; };
export const SHELF_W = PLACE.shelfW || 0.95; // IN/OUT-hyllornas bredd
// Otto 2026-12-13: maskinerna ska vara DYRA, tusentals dollar, så att handverktygen blir mellansteget.
export const MACHINE_PRICE = 40;
export const STANDARD_MACHINE_TIER = 3;
export const ROBOTICS_TIER = 4;
export const buyCost = (k, t) => STATIONS[k].cost * TIERS[t].mul * MACHINE_PRICE;
export const upgradeCost = (k, t, l) => Math.round(STATIONS[k].cost * TIERS[t].mul * MACHINE_PRICE * 0.3 * (l + 1));
export const money = (v) => (v < 0 ? '−$' : '$') + Math.abs(v);
export const bagPrice = (q, mult = 1) => Math.round((4 + 6 * q) * mult); // mult kommer från receptet

// Spelarklasser. Bonusarna är multiplikatorer: work och farm < 1 betyder kortare tid.
// I multiplayer har varje spelare sin klass. Worker och Farmer gäller den som gör jobbet,
// Managerns pris-bonus gäller hela företaget så länge en Manager är med.
export const CLASSES = {
  worker: { n: 'Worker', d: 'Does all factory work 15% faster: hand work at the stations and repairs.', work: 1 / 1.15 },
  manager: { n: 'Manager', d: 'Gets 10% better prices: everything you buy is 10% cheaper and every sale pays 10% more.', buy: 0.9, sell: 1.1 },
  farmer: { n: 'Farmer', d: 'Works 10% faster with everything on the farm and pays 10% less for seeds. ', farm: 1 / 1.1, seeds: 0.9 },
};

// Next 13: handkontroll. deadzone = spakens döda zon, lookSpeed = radianer per sekund vid fullt utslag.
// repeatDelay/repeatRate = paus innan ett hållet styrkors/spak börjar upprepa i menyer, och takten sedan (sekunder).
// rowSlack = px: knappar inom så mycket från närmaste raden räknas som samma rad när man stegar.
export const PAD = { deadzone: 0.15, lookSpeed: 2.6, invertY: false, repeatDelay: 0.32, repeatRate: 0.11, rowSlack: 10 };
// Otto 2026-12-16: man måste titta mot bordet för att använda en station, inte bara stå i ringen på golvet.
// angle = största vinkeln (grader) i sidled mellan blicken och bordet, down = hur mycket kameran minst måste luta nedåt i förstaperson.
// Tempo för upprepad lastning vid lager och bordsytor, i sekunder.
export const ITEM_TRANSFER = { first: 0.38, next: 0.28 };
export const LOOK_AT = { angle: 45, down: 0.12 };

// ---------- färdigheter (Next 14) och Skills/Research (Next 29) ----------
// Learn by doing: varje steg man gör ger erfarenhet (XP) i den färdigheten.
// Nivå l kräver base * growth^(l-1) XP mer än nivån före. Varje nivå ger en poäng till färdighetens eget träd.
export const SKILLS = {
  wash: { n: 'Washing', k: 0, d: 'Taking potatoes in and washing them' },
  peel: { n: 'Peeling', k: 1, d: 'Peeling potatoes' },
  slice: { n: 'Slicing', k: 2, d: 'Slicing potatoes' },
  fry: { n: 'Frying', k: 3, d: 'Frying the slices' },
  season: { n: 'Seasoning', k: 4, d: 'Seasoning the chips' },
  bag: { n: 'Bagging', k: 5, d: 'Bagging and packing cartons' },
  sell: { n: 'Selling', k: 6, d: 'Stocking the shop and fulfilling wholesale orders' },
  repair: { n: 'Repairing', d: 'Inspecting, servicing and repairing equipment' },
  farm: { n: 'Farming', d: 'Planting and harvesting on the field' },
};
export const SKILL = {
  perPlayerLevel: 5, // fem färdighetsnivåer ger en spelarnivå och en skill point
  base: 40, growth: 1.4, maxLevel: 20,
  xpHand: 10, // per vara man gör för hand
  xpMachine: 1, // per vara en maskin gör (mindre än handarbete, men inte noll)
  xpRepair: 25, xpFarm: 8, xpPack: 5,
  speed: 0.03, // varje nivå gör handarbetet i färdigheten 3 % snabbare
  sellBonus: 0.01, sellCap: 0.2, // Selling: +1 % på försäljningen per nivå, högst +20 %
  classXp: 1.1, // Worker får 10 % mer XP i fabriken, Farmer 10 % mer på fältet
};
// Next 29 (Otto 2026-12-16): Skills är personliga, ett träd per station. Poängen från en färdighet går bara till dess eget träd.
// br = gren (0 = fart till vänster, 1 = kvalitet till höger), par = noden ovanför (saknas = direkt under roten),
// lvl = nivå som krävs i färdigheten, pts = poäng, v = nodens värde (används i logic.js). Noderna är dolda tills man når dem.
export const SKILL_NODES = [
  { id: 'wash_turn', skill: 'wash', br: 0, row: 0, lvl: 2, pts: 1, v: 1, n: 'Brush Turn', d: 'Turn the potato during a brush stroke without losing progress. Reach some of the underside before rinsing.' },
  { id: 'wash_spot', skill: 'wash', br: 0, row: 1, par: 'wash_turn', lvl: 4, pts: 1, v: 1, n: 'Spot Brush', d: 'Target a remaining clump. More soil lifts directly instead of breaking into loose dirt.' },
  { id: 'wash_angle', skill: 'wash', br: 1, row: 0, lvl: 2, pts: 1, v: 1, n: 'Rinse Angle', d: 'Tilt the potato into the water to rinse the underside.' },
  { id: 'wash_batch', skill: 'wash', br: 1, row: 1, par: 'wash_angle', lvl: 5, pts: 2, v: 1, n: 'Batch Rinse', needsWashTrough: true, d: 'Rinse two already brushed potatoes together in the larger Rinse trough. You still inspect them individually.' },
  { id: 'wash_tell', skill: 'wash', br: 2, row: 0, lvl: 3, pts: 1, v: 1, n: 'Dirt or Damage', d: 'See whether a low score comes from remaining dirt or from real damage.' },
  { id: 'wash_recheck', skill: 'wash', br: 2, row: 1, par: 'wash_tell', lvl: 6, pts: 2, v: 1, n: 'Second Look', d: 'Set one low-scoring potato aside and check it again after rinsing away the last dirt.' },
  { id: 'quickrinse', skill: 'wash', legacy: true, br: 0, lvl: 2, pts: 1, v: 1.15, n: 'Quick rinse', d: 'Washing and checking by hand goes 15% faster.' },
  { id: 'doublebasket', skill: 'wash', legacy: true, br: 0, par: 'quickrinse', lvl: 6, pts: 2, v: 2, n: 'Double basket', d: 'Wash two potatoes at a time by hand.' },
  { id: 'sharpeye', skill: 'wash', legacy: true, br: 1, lvl: 3, pts: 1, v: 1.03, n: 'Sharp eye', d: 'You spot the bad ones: every potato you check by hand gets 3% better quality.' },
  { id: 'watersaver', skill: 'wash', legacy: true, br: 1, par: 'sharpeye', lvl: 8, pts: 2, v: 0.8, n: 'Water saver', d: 'Water costs 20% less per day.' },
  { id: 'fastpeel', skill: 'peel', legacy: true, br: 0, lvl: 2, pts: 1, v: 1.15, n: 'Fast peeler', d: 'Peeling by hand goes 15% faster.' },
  { id: 'steadyhand', skill: 'peel', legacy: true, br: 0, par: 'fastpeel', lvl: 5, pts: 2, v: 0.1, n: 'Steady hand', d: '10% less waste: now and then a potato you peel by hand gives an extra portion.' },
  { id: 'cleanpeel', skill: 'peel', legacy: true, br: 1, lvl: 3, pts: 1, v: 1.05, n: 'Clean peel', d: 'Everything you peel by hand gets 5% better quality.' },
  { id: 'peelquickturn', skill: 'peel', br: 0, row: 0, lvl: 2, pts: 1, v: 1, n: 'Quick Turn', d: 'Press 1 to turn the potato and keep peeling the next side.' },
  { id: 'peelregrip', skill: 'peel', br: 0, row: 1, par: 'peelquickturn', lvl: 4, pts: 1, v: 1, n: 'Regrip', d: 'Turn the potato during a stroke without briefly pausing the peel.' },
  { id: 'peelspiral', skill: 'peel', br: 0, row: 2, par: 'peelregrip', lvl: 7, pts: 2, v: 1, n: 'Spiral Peel', d: 'Switch to a spiral stroke with 2 and peel around the potato in one continuous pass.' },
  { id: 'peelreverse', skill: 'peel', br: 0, row: 3, par: 'peelspiral', lvl: 10, pts: 2, v: 1, n: 'Reverse Stroke', d: 'Switch to a reverse finishing stroke to work back over the remaining peel.' },
  { id: 'peeltip', skill: 'peel', br: 1, row: 0, lvl: 2, pts: 1, v: 1, n: 'Tip Control', d: 'Guide the tip of the peeler to work on a smaller area.' },
  { id: 'peelspot', skill: 'peel', br: 1, row: 1, par: 'peeltip', lvl: 4, pts: 1, v: 1, n: 'Spot Trim', d: 'Use a targeted trim on a stubborn patch rather than peeling the whole side again.' },
  { id: 'peeleyes', skill: 'peel', br: 1, row: 2, par: 'peelspot', lvl: 7, pts: 2, v: 1, n: 'Eye Scoop', d: 'Select a potato eye and scoop it out with the tip.' },
  { id: 'peelbruise', skill: 'peel', br: 1, row: 3, par: 'peeleyes', lvl: 10, pts: 2, v: 1, n: 'Bruise Cut', d: 'Trim a bruise locally instead of removing an entire layer.' },
  { id: 'peelsteadycrank', skill: 'peel', br: 2, row: 0, lvl: 5, pts: 1, v: 1, n: 'Steady Crank', d: 'A steadier grip gives you a wider timing window when cranking.' },
  { id: 'peelqueue', skill: 'peel', br: 2, row: 1, par: 'peelsteadycrank', lvl: 7, pts: 1, v: 1, n: 'Queue Feed', d: 'Set aside a waiting potato to feed the peeler after the current batch finishes.' },
  { id: 'peelshortcycle', skill: 'peel', br: 2, row: 2, par: 'peelqueue', lvl: 9, pts: 2, v: 1, n: 'Short Cycle', d: 'Switch to a shorter cycle instead of running the full crank sequence.' },
  { id: 'peelrescue', skill: 'peel', br: 2, row: 3, par: 'peelshortcycle', lvl: 12, pts: 2, v: 1, n: 'Batch Rescue', d: 'Use a finishing pass to recover a poorly cranked batch.' },
  { id: 'quickknife', skill: 'slice', br: 0, row: 0, lvl: 2, pts: 1, v: 1.15, n: 'Quick Knife', d: 'Slicing by hand goes 15% faster.' },
  { id: 'steadystart', skill: 'slice', br: 0, row: 1, par: 'quickknife', lvl: 4, pts: 1, v: 1.6, n: 'Steady Start', d: 'Let go briefly while cutting by knife without losing your cut.' },
  { id: 'knifecare', skill: 'slice', br: 0, row: 2, par: 'quickknife', lvl: 7, pts: 2, v: 0.5, n: 'Knife Care', d: 'Your hand tools wear out half as fast.' },
  { id: 'boardsweep', skill: 'slice', br: 0, row: 3, par: 'steadystart', lvl: 9, pts: 2, v: 1, n: 'Board Sweep', d: 'When you finish a knife cut, sweep the slices onto the tray and bring your next peeled potato onto the board in one motion.' },
  { id: 'evenslices', skill: 'slice', br: 1, row: 0, lvl: 4, pts: 1, v: 1.05, n: 'Even Slices', d: 'Everything you slice by hand gets 5% better quality.' },
  { id: 'secondpass', skill: 'slice', br: 1, row: 1, par: 'evenslices', lvl: 6, pts: 1, v: 0.075, n: 'Second Pass', d: 'Tap E at the OUT tray to correct an uneven portion once before frying.' },
  { id: 'thincutgrip', skill: 'slice', br: 1, row: 2, par: 'secondpass', research: 'thin', lvl: 8, pts: 2, v: 1.20, n: 'Thin-Cut Grip', d: 'Thin Cut research teaches the cut. This grip lets you make it 20% faster when slicing by hand.' },
  { id: 'cleanbatch', skill: 'slice', br: 1, row: 3, par: 'secondpass', lvl: 10, pts: 2, v: 2, n: 'Clean Batch', d: 'At the OUT tray, trim two pieces from a portion. You get fewer chips, but the rest fry more evenly.' },
  { id: 'steadypull', skill: 'slice', br: 2, row: 0, lvl: 5, pts: 1, v: 0.46, n: 'Steady Pull', d: 'The green timing window is wider on the Lever Slicer.' },
  { id: 'quickreset', skill: 'slice', br: 2, row: 1, par: 'steadypull', lvl: 7, pts: 1, v: 0.24, n: 'Quick Reset', d: 'After a good pull the lever returns sooner, so you can pull again earlier.' },
  { id: 'recoverypull', skill: 'slice', br: 2, row: 2, par: 'quickreset', lvl: 9, pts: 2, v: 1, n: 'Recovery Pull', d: 'The first missed pull each batch is a free retry. It does not lower quality or break your streak.' },
  { id: 'batchrhythm', skill: 'slice', br: 2, row: 3, par: 'recoverypull', lvl: 12, pts: 2, v: 1.08, n: 'Batch Rhythm', d: 'Make three accurate pulls in a row to improve the quality of the next batch.' },
  { id: 'hothands', skill: 'fry', legacy: true, br: 0, lvl: 2, pts: 1, v: 1.1, n: 'Hot hands', d: 'Frying by hand goes 10% faster.' },
  { id: 'oilwhisperer', skill: 'fry', legacy: true, br: 0, par: 'hothands', lvl: 6, pts: 2, v: 0.75, n: 'Oil whisperer', d: 'The oil lasts 25% longer.' },
  { id: 'perfecttiming', skill: 'fry', legacy: true, br: 1, lvl: 4, pts: 1, v: 1.3, n: 'Perfect timing', d: 'A wider green zone for perfect frying by hand.' },
  { id: 'fry_basket_shake', skill: 'fry', br: 0, row: 0, lvl: 2, pts: 1, v: 1, n: 'Basket Shake', d: 'Shake a loaded basket to separate stuck slices before they shed extra crumbs.' },
  { id: 'fry_tilt_drain', skill: 'fry', br: 0, row: 1, par: 'fry_basket_shake', lvl: 4, pts: 1, v: 1, n: 'Tilt Drain', d: 'Choose Tilt Drain at the fryer. Lift in time; the basket tilts automatically above the oil before emptying.' },
  { id: 'fry_split_load', skill: 'fry', br: 0, row: 2, par: 'fry_tilt_drain', lvl: 7, pts: 2, v: 1, n: 'Split Load', d: 'Choose Split Load at the fryer to lower only half of the loaded baskets at once.' },
  { id: 'fry_basket_swap', skill: 'fry', br: 0, row: 3, par: 'fry_split_load', needsFryBaskets: 2, lvl: 10, pts: 2, v: 1, n: 'Basket Swap', d: 'While one batch is draining at OUT, move the next portion straight from your hands into an empty basket. Requires two baskets.' },
  { id: 'fry_bubbles', skill: 'fry', br: 1, row: 0, lvl: 2, pts: 1, v: 1, n: 'Read the Bubbles', d: 'Recognise a change in the bubbling just before the green timing window.' },
  { id: 'fry_check_chip', skill: 'fry', br: 1, row: 1, par: 'fry_bubbles', lvl: 4, pts: 1, v: 1, n: 'Check a Chip', d: 'Briefly lift the basket for a closer look. Keep holding to lower it again.' },
  { id: 'fry_second_dip', skill: 'fry', br: 1, row: 2, par: 'fry_check_chip', lvl: 7, pts: 2, v: 1, n: 'Second Dip', d: 'Return a pale portion from OUT for one brief second dip. Time the lift yourself.' },
  { id: 'fry_pull_rest', skill: 'fry', br: 1, row: 3, par: 'fry_second_dip', lvl: 10, pts: 2, v: 1, n: 'Pull and Rest', d: 'Choose Pull and Rest, lift just before green and let the carryover heat finish the chips on the tray.' },
  { id: 'fry_oil_check', skill: 'fry', br: 2, row: 0, lvl: 3, pts: 1, v: 1, n: 'Oil Check', d: 'Estimate how many portions the oil can handle before a change, and whether it is worth filtering.' },
  { id: 'fry_quick_skim', skill: 'fry', br: 2, row: 1, par: 'fry_oil_check', lvl: 5, pts: 1, v: 1, n: 'Quick Skim', d: 'Skim loose crumbs from the oil between batches so they do not carry over.' },
  { id: 'fry_filter_control', skill: 'fry', br: 2, row: 2, par: 'fry_quick_skim', needsFryFilter: true, lvl: 8, pts: 2, v: 1, n: 'Filter Control', d: 'Watch the oil clarify while filtering and stop when it runs clear. Requires a filter.' },
  { id: 'fry_full_flush', skill: 'fry', br: 2, row: 3, par: 'fry_filter_control', lvl: 11, pts: 2, v: 1, n: 'Full Flush', d: 'Choose Full Flush when changing the oil to clear out residue left at the bottom.' },
  { id: 'quickshake', skill: 'season', legacy: true, br: 0, lvl: 2, pts: 1, v: 1.15, n: 'Quick shake', d: 'Seasoning by hand goes 15% faster.' },
  { id: 'spicesaver', skill: 'season', legacy: true, br: 0, par: 'quickshake', lvl: 6, pts: 2, v: 0.2, n: 'Spice saver', d: '20% less spice per batch.' },
  { id: 'evencoating', skill: 'season', legacy: true, br: 1, lvl: 4, pts: 1, v: 1.05, n: 'Even coating', d: 'Even seasoning: everything you season by hand gets 5% better quality.' },
  { id: 'taste_test', skill: 'season', br: 0, row: 0, lvl: 2, pts: 1, v: 1, n: 'Taste Test', d: 'Taste a seasoned batch before packing. At the lab, identify which ingredient is throwing off the blend.' },
  { id: 'pinch_finish', skill: 'season', br: 0, row: 1, par: 'taste_test', lvl: 4, pts: 1, v: 1, n: 'Pinch Finish', d: 'Correct one missed seasoning point or add a small pinch to a lightly seasoned batch.' },
  { id: 'blend_back', skill: 'season', br: 0, row: 2, par: 'pinch_finish', lvl: 6, pts: 2, v: 1, n: 'Blend Back', d: 'Use a spare unseasoned portion to rescue an over-seasoned batch.' },
  { id: 'even_sweep', skill: 'season', br: 1, row: 0, lvl: 3, pts: 1, v: 1, n: 'Even Sweep', d: 'The timing windows are wider when you distribute seasoning across the tray.' },
  { id: 'feel_the_dial', skill: 'season', br: 1, row: 1, par: 'even_sweep', lvl: 5, pts: 1, v: 1, n: 'Feel the Dial', d: 'Use the carousel dial to jump straight to the next filled compartment.' },
  { id: 'two_pass_sweep', skill: 'season', br: 1, row: 2, par: 'even_sweep', lvl: 8, pts: 2, v: 1, n: 'Two-Pass Sweep', d: 'Cover the same tray in two passes instead of three taps, with the same dose.' },
  { id: 'double_season', skill: 'season', br: 2, row: 0, research: 'f1', lvl: 3, pts: 1, v: 1, n: 'Double Season', d: 'Use two complementary seasonings directly on the same batch instead of using a premixed jar.' },
  { id: 'separate_doses', skill: 'season', br: 2, row: 1, par: 'double_season', lvl: 5, pts: 1, v: 1, n: 'Separate Doses', d: 'Time the dose of each seasoning separately to set the balance.' },
  { id: 'balance_check', skill: 'season', br: 2, row: 2, par: 'separate_doses', extraNode: 'taste_test', lvl: 8, pts: 2, v: 1, n: 'Balance Check', d: 'Get a more precise tasting hint at the lab. Requires Taste Test as well.' },
  { id: 'fastpacker', skill: 'bag', legacy: true, br: 0, lvl: 2, pts: 1, v: 1.15, n: 'Fast packer', d: 'Bags and cartons are packed 15% faster by hand.' },
  { id: 'lessair', skill: 'bag', legacy: true, br: 0, par: 'fastpacker', lvl: 5, pts: 2, v: 10, n: 'Less air', d: 'Less air in the bags: one extra bag for every ten you bag by hand.' },
  { id: 'tightseal', skill: 'bag', legacy: true, br: 1, lvl: 7, pts: 2, v: 1.05, n: 'Tight seal', d: 'Bags you seal by hand keep fresh on the shelf: 5% better quality.' },
  { id: 'steady_pour', skill: 'bag', br: 0, row: 0, lvl: 2, pts: 1, v: 1, n: 'Steady Pour', d: 'Tilt the scoop and release in the green to stop at the right weight.' },
  { id: 'tray_recovery', skill: 'bag', br: 0, row: 1, par: 'steady_pour', lvl: 4, pts: 1, v: 1, n: 'Tray Recovery', d: 'Scoop the chips you actually spilled on the steel tray back into this bag.' },
  { id: 'next_bag', skill: 'bag', br: 0, row: 2, par: 'tray_recovery', lvl: 7, pts: 2, v: 1, research: 'bag_holder', n: 'Next Bag', d: 'Open the next empty pouch in the bag holder while filling; it is ready for the next portion.' },
  { id: 'flat_fold', skill: 'bag', br: 1, row: 0, lvl: 2, pts: 1, v: 1, n: 'Flat Fold', d: 'Straighten a crease in the mouth of the pouch by hand before sealing.' },
  { id: 'seal_check', skill: 'bag', br: 1, row: 1, par: 'flat_fold', lvl: 4, pts: 1, v: 1, n: 'Seal Check', d: 'Feel for weak spots on a closed pouch before taking it off the OUT tray.' },
  { id: 'reseal', skill: 'bag', br: 1, row: 2, par: 'seal_check', lvl: 7, pts: 2, v: 1, n: 'Reseal', d: 'Redo a weak seal once. Transfer the chips to a fresh empty pouch if the seam is too short.' },
  { id: 'grade_check', skill: 'bag', br: 2, row: 0, lvl: 3, pts: 1, v: 1, n: 'Grade Check', d: 'Inspect the open carton to find its weakest bag and see the expected grade before closing it.' },
  { id: 'bag_swap', skill: 'bag', br: 2, row: 1, par: 'grade_check', lvl: 5, pts: 1, v: 1, n: 'Bag Swap', d: 'Exchange one selected bag for a carried bag of exactly the same recipe.' },
  { id: 'order_match', skill: 'bag', br: 2, row: 2, par: 'bag_swap', lvl: 8, pts: 2, v: 1, n: 'Order Match', d: 'Check the recipe, count and projected grade against a chosen wholesale order before taping.' },
  { id: 'haggle', skill: 'sell', legacy: true, br: 0, lvl: 3, pts: 1, v: 1.05, n: 'Haggler', d: 'Every sale pays 5% more.' },
  { id: 'smoothtalker', skill: 'sell', legacy: true, br: 0, par: 'haggle', lvl: 8, pts: 2, v: 0.05, n: 'Smooth talker', d: 'Better terms: sales contracts pay 5% more.' },
  { id: 'regulars', skill: 'sell', legacy: true, br: 1, lvl: 5, pts: 1, v: 1.2, n: 'Regulars', d: 'More customers come back to the counter (20% more walk-ins).' },
  { id: 'targeted_restock', skill: 'sell', br: 0, lvl: 2, pts: 1, v: 1, n: 'Targeted Restock', d: 'Choose one of the recipes you are carrying. Stock Bags puts only that recipe on sale.' },
  { id: 'reserve_stock', skill: 'sell', br: 0, par: 'targeted_restock', lvl: 4, pts: 1, v: 1, n: 'Set Aside', d: 'Tag bags for a future carton on the Bag Shelf. Normal pickups leave them there until you collect them using the reserve action.' },
  { id: 'order_check', skill: 'sell', br: 1, lvl: 3, pts: 1, v: 1, research: 'wholesaleorders', n: 'Order Check', d: 'Inspect an offer for shortages and count only cartons of the right recipe and grade left after existing commitments.' },
  { id: 'counteroffer', skill: 'sell', br: 1, par: 'order_check', lvl: 6, pts: 2, v: 1, n: 'Counteroffer', d: 'Ask once for an extra delivery day in exchange for 10% less per carton. Accept the revised offer separately.' },
  { id: 'quickfix', skill: 'repair', legacy: true, br: 0, lvl: 2, pts: 1, v: 1.25, n: 'Quick fix', d: 'Repairs go 25% faster.' },
  { id: 'earlywarning', skill: 'repair', legacy: true, br: 0, par: 'quickfix', lvl: 5, pts: 2, v: 4, n: 'Early warning', d: 'You hear when a machine is about to break, a little while before it does.' },
  { id: 'tinker', skill: 'repair', legacy: true, br: 1, lvl: 3, pts: 1, v: 0.25, n: 'Tinkerer', d: 'One repair in four mends the old part instead of using a spare.' },
  { id: 'preventive', skill: 'repair', legacy: true, br: 1, par: 'tinker', lvl: 8, pts: 2, v: 0.8, n: 'Preventive care', d: '20% lower risk that a machine breaks down.' },
  ...REPAIR_SKILLS,
  ...FARM_SKILLS,
  { id: 'fastharvest', skill: 'farm', legacy: true, br: 0, lvl: 2, pts: 1, v: 1.2, n: 'Fast harvest', d: 'Harvesting goes 20% faster.' },
  { id: 'seedsaver', skill: 'farm', legacy: true, br: 0, par: 'fastharvest', lvl: 5, pts: 2, v: 1, n: 'Seed saver', d: 'Keep a seed potato from every harvest.' },
  { id: 'greenthumb', skill: 'farm', legacy: true, br: 1, lvl: 3, pts: 1, v: 2, n: 'Green thumb', d: 'Every harvest gives 2 more potatoes.' },
  { id: 'weathersense', skill: 'farm', legacy: true, br: 1, par: 'greenthumb', lvl: 7, pts: 2, v: 3, n: 'Weather sense', d: 'You see the weather three days ahead, at the top of the screen.' },
];
// Skills-vyn: nodernas storlek och avstånd i pixlar (trädet ritas uppifrån och ned och får plats utan zoom).
export const SKILL_VIEW = { w: 140, h: 50, dx: 165, dy: 86 };

// Next 29: Research är företagets kunskap. Ett projekt syns först när en färdighet (hos någon spelare) når lvl,
// då kommer en idé som notis. Det kostar price och tar days speldagar, ett projekt i taget, sedan har hela fabriken det.
// part = receptdel som låses upp, eff = en fördel (v = dess värde).
export const PROTOTYPE_BENCH = { id:'prototype_bench' };
export const RESEARCH = [
  { id:'bulk_production', skill:'premises', lvl:0, tier:4, parent:'industrial_line_design', bulkHallProject:true, price:1200, seconds:30, n:'Bulk Production Lines', d:'Order large batch modules and bulk conveyors in the Factory hall. Build and connect them on the factory floor.' },
  { id:'oven_baked_chips', skill:'fry', lvl:0, tier:0, discovery:'oven_baked_chips', price:0, seconds:15, n:'Oven-Baked Chips', d:'Study the oven-baking discovery and record its factory blueprint. Dedicated production ovens are a separate future upgrade.' },
  { id:'industrial_bulk_design', skill:'premises', lvl:0, tier:5, parent:'bulk_production', bulkTierProject:3, price:2400, seconds:45, n:'Industrial Bulk Design', d:'Unlocks Industrial Tier 2 factory modules with double the New batch size.' },
    { id:RUMOUR.research, secretSurvey:true, skill:'premises', lvl:0, tier:2, price:RUMOUR.researchPrice, seconds:RUMOUR.researchSeconds, n:'Underground Storage', d:'Survey the ground below the field shed and prepare a private storage extension. Keep the entrance out of sight.' },
  { id:PROTOTYPE_BENCH.id, skill:'premises', lvl:0, needsWorkshop:true, price:180, seconds:15, n:'Prototype Bench', d:'Installs a dedicated bench near the office in the Workshop or Factory hall. Use it for Experimental research.' },
  { id:'robotic_handling', skill:'experimental', lvl:0, experimental:true, price:480, seconds:20, n:'Robotic Handling', d:'Unlocks transfer robot arms and Robotics-tier machine upgrades at stations with Industrial equipment.' },
  { id:'robotic_bulk_handling', skill:'experimental', lvl:0, experimental:true, parent:'robotic_handling', bulkTierProject:4, price:4800, seconds:60, n:'Robotic Bulk Handling', d:'Unlocks Robotics Tier 2 factory modules with quadruple the New batch size. Requires Industrial Bulk Design.' },
  { id:'extended_arm_reach', skill:'experimental', lvl:0, experimental:true, parent:'robotic_handling', price:360, seconds:20, n:'Extended Arm Reach', d:'Expands the horizontal reach of every transfer arm from 9 to 12 grid tiles.' },
  { id:'variety_sorting', skill:'experimental', lvl:0, experimental:true, parent:'robotic_handling', price:320, seconds:20, n:'Variety Sorting', d:'Unlocks a sorting sensor upgrade for each transfer arm. A fitted sensor can filter potatoes by variety.' },
  { id:'conveyor_belts', skill:'premises', lvl:0, tier:1, needsWorkshop:true, price:120, seconds:15, n:'Conveyor Belts', d:'Order conveyor tiles for $20 each, then unpack and lay them out in Build Mode.' },
  { id:'washing_tub', skill:'wash', lvl:2, price:5, seconds:15, equipment:true, n:'Washing Tub', d:'Unlocks the hand washing tub in Ordering → Equipment. A first upgrade for washing by hand.' },
  { id: 'rinse_trough', parent:'washing_tub', priorTool:'in', equipment:true, skill: 'wash', lvl: 4, price: 180, seconds: 15, eff: 'rinse_trough', v: 1, n: 'Rinse trough', d: 'Unlocks the larger Rinse trough upgrade in Ordering. A trained player can rinse two brushed potatoes together.' },
  { id: 'watercycle', skill: 'wash', lvl: 5, price: 400, days: 2, eff: 'watercycle', v: 0.1, n: 'Water recycling', d: 'Clean and reuse the washing water: water costs almost nothing.' },
  { id: 'crank_peeler', equipment:true, skill: 'peel', lvl: 4, tier: 4, peelSkills: ['peelquickturn', 'peeltip'], price: 18, seconds: 15, n: 'Crank Peeler', d: 'Unlocks the Crank Peeler in Ordering → Equipment. Process up to three potatoes in one batch.' },
  { id: 'big_crank_peeler', equipment:true, skill: 'peel', lvl: 5, tier: 5, needsPeelingTool: true, price: 60, seconds: 15, n: 'Big Crank Peeler', d: 'Unlocks a larger crank drum for up to six potatoes in Ordering → Equipment.' },
  { id: 'compost', skill: 'peel', lvl: 6, price: 250, days: 2, eff: 'compost', v: 1, n: 'Peel compost', d: 'The peel becomes fertiliser for the field: every harvest gives 1 more potato.' },
  { id: 'thin', skill: 'slice', lvl: 2, price: 40, days: 1, seconds: 15, part: ['cut', 'thin'], n: 'Thin cut', d: 'Thinner slices that sell for more.' },
  { id: 'crinkle', skill: 'slice', lvl: 4, price: 80, days: 1, seconds: 15, part: ['cut', 'crinkle'], n: 'Crinkle cut', d: 'Ridged slices that hold more seasoning.' },
  { id:'lever_slicer', equipment:true, skill:'slice', lvl:0, needsSkills:['quickknife','evenslices'], price:45, seconds:15, n:'Lever Slicer', d:'Makes the two-potato hand tool available to order. Once delivered, it opens the hand-tool Skills branch.' },
  { id:'multi_blade_slicer', priorTool:'skiv', equipment:true, skill:'slice', lvl:7, parent:'lever_slicer', price:120, seconds:15, n:'Multi-blade Slicer', d:'Makes the five-potato hand tool available to order.' },
  { id:'batch_hopper', equipment:true, skill:'slice', lvl:5, needsWorkshop:true, price:120, seconds:15, n:'Batch Hopper', d:'Makes the New slicing machine available to order.' },
  { id:'twin_cutters', equipment:true, skill:'slice', lvl:8, parent:'batch_hopper', needsWorkshop:true, price:340, seconds:20, n:'Twin Cutters', d:'Makes the Industrial slicing machine available to order.' },
  { id: 'fries', skill: 'slice', lvl: 10, hideBelow: true, price: 300, days: 2, eff: 'fries', n: 'Frozen fries', d: 'A new product: a line can cut, pre-fry and freeze fries for restaurants instead of making chips.' },
  { id:'double_fry_basket', skill:'fry', lvl:2, price:8, seconds:15, equipment:true, n:'Double Fry Basket', d:'Unlocks two linked baskets in Ordering → Equipment. Install them to practise multi-basket techniques.' },
  { id:'triple_fry_basket', skill:'fry', lvl:5, parent:'double_fry_basket', priorTool:'fry', price:20, seconds:15, equipment:true, n:'Triple Fry Basket', d:'Unlocks a larger three-basket assembly in Ordering → Equipment.' },
  { id: 'kettle', skill: 'fry', lvl: 4, chipPotatoes: SHED_DEED.milestones[0], price: 150, days: 2, part: ['fry', 'kettle'], n: 'Deep frying', d: 'Longer in the oil (8 s by hand), extra crunchy and more expensive. Choose it at the fryer.' },
  { id:'batch_shaker', skill:'season', lvl:2, price:8, seconds:15, equipment:true, n:'Batch Shaker', d:'Unlocks a hand shaker that seasons three portions at once.' },
  { id:'carousel_shaker', skill:'season', lvl:5, parent:'batch_shaker', priorTool:'krydd', price:20, seconds:15, equipment:true, n:'Carousel Shaker', d:'Unlocks the three-compartment hand tool. Install it to use dial techniques such as Feel the Dial.' },
  { id: 'seasoning_lab', skill: 'season', lvl: 1, tier: 1, price: 18, seconds: 15, n: 'Seasoning Lab', d: 'Unlocks the workbench for testing and saving your own seasoning blends.' },
  { id: 'seasoning_ingredients', skill: 'season', lvl: 2, tier: 2, parent: 'seasoning_lab', price: 24, seconds: 15, n: 'Base Ingredients', d: 'Unlocks sour cream and onion for your first lab blend.' },
  { id: 'f1', skill: 'season', lvl: 3, tier: 3, parent: 'seasoning_ingredients', price: 30, seconds: 15, part: ['flavor', 1], n: 'Sour Cream & Onion', d: 'Unlocks the combination for testing in the Seasoning Lab and for Double Season.' },
  { id: 'f2', skill: 'season', lvl: 2, price: 40, days: 1, part: ['flavor', 2], n: 'Paprika', d: 'A new flavour.' },
  { id: 'f3', skill: 'season', lvl: 3, price: 60, days: 1, part: ['flavor', 3], n: 'Dill', d: 'A new flavour.' },
  { id: 'f4', skill: 'season', lvl: 4, price: 80, days: 1, part: ['flavor', 4], n: 'BBQ', d: 'A new flavour.' },
  { id: 'f5', skill: 'season', lvl: 5, price: 100, days: 1, part: ['flavor', 5], n: 'Salt & vinegar', d: 'A new flavour.' },
  { id: 'f6', skill: 'season', lvl: 6, price: 140, days: 2, part: ['flavor', 6], n: 'Chili lime', d: 'A new flavour.' },
  { id: 'f9', skill: 'season', lvl: 7, price: 120, days: 2, part: ['flavor', 9], n: 'Cheese', d: 'Cheese chips. The cheese index moves more than the others.' },
  { id: 'f7', skill: 'season', lvl: 8, price: 300, days: 3, part: ['flavor', 7], n: 'Truffle', d: 'The most expensive flavour.' },
  { id:'heat_sealer', skill:'bag', lvl:2, price:10, seconds:15, equipment:true, n:'Scale and Heat Sealer', d:'Unlocks a bench tool that weighs and seals two bags per round.' },
  { id:'double_heat_sealer', skill:'bag', lvl:5, parent:'heat_sealer', priorTool:'pase', price:25, seconds:15, equipment:true, n:'Double Heat Sealer', d:'Unlocks the four-bag hand tool with two sealing jaws.' },
  { id:'carton_packer', skill:'bag', lvl:6, price:85, seconds:20, needsWorkshop:true, equipment:true, n:'Carton Packer', d:'Unlocks the automatic carton packer under Ordering → Equipment → Machines. Manual carton packing stays available.' },
  { id: 'bag_holder', skill: 'bag', lvl: 5, price: 180, seconds: 15, n: 'Bag holder', d: 'Fit a second pouch clip to hand bagging benches. With Next Bag, open the next pouch while filling.' },
  { id: 'maxi', skill: 'bag', lvl: 3, price: 120, days: 1, part: ['bag', 'maxi'], n: 'Maxi bags', d: 'Double portions in a bigger bag.' },
  { id: 'wholesaleorders', skill: 'sell', lvl: 0, shopBags: WHOLESALE.shopBags, price: 0, seconds: 15, n: 'Wholesale Orders', d: 'Unlock carton orders from outside buyers under Sales → Orders.' },
  { id:'modern_machine_tools', skill:'premises', lvl:0, tier:2, needsWorkshop:true, equipment:true, price:120, seconds:15, n:'Modern Machine Tools', d:'Unlocks New machines across the workshop. The slicer has its own Batch Hopper project.' },
  { id:'industrial_line_design', skill:'premises', lvl:0, tier:3, parent:'modern_machine_tools', needsWorkshop:true, equipment:true, price:340, seconds:20, n:'Industrial Line Design', d:'Unlocks Industrial machines across the workshop. The slicer has its own Twin Cutters project.' },
  { id: SHED_EXPANSION.research, skill: 'premises', lvl: 0, requiresBasket: true, price: 0, seconds: SHED_EXPANSION.researchSeconds, n: 'Shed extension', d: 'Unlock an in-place extension under Ordering → Equipment → Premises. The extra room fits a hand-fed used slicer.' },
  { id: 'exportcontacts', skill: 'sell', lvl: 6, price: 500, days: 2, eff: 'exportcontacts', v: 1.1, n: 'Export contacts', d: 'People abroad who know your chips: export pays 10% more.' },
  ...REPAIR_RESEARCH,
  { id: 'ownparts', skill: 'repair', lvl: 8, price: 600, days: 3, eff: 'ownparts', v: 0.5, n: 'Own spare parts', d: 'A small workshop of your own: spare parts cost half as much.' },
  ...FARM_RESEARCH,
  { id: FARM_SITE.landResearch, skill: 'farm', lvl: 0, farmSite: 'field', price: 0, seconds: FARM_SITE.researchSeconds, n: 'Grass extension', d: 'Unlock the land purchase under Ordering → Equipment → Farm. Extend the fence to the left of the field without adding growing plots.' },
  { id: FARM_SITE.shedResearch, skill: 'farm', lvl: 0, tier: 1, parent: FARM_SITE.landResearch, farmSite: 'land', price: 0, seconds: FARM_SITE.researchSeconds, n: 'Field shed', d: 'Unlock the small shed under Ordering → Equipment → Farm. Build it on the new grass.' },
  { id: 'vodka', legacyVodka:true, skill: 'farm', lvl: 6, price: 800, days: 3, eff: 'vodka', n: 'Potato vodka', d: 'Distilling: cook, ferment, distil and bottle. Also needs a distilling licence from the office computer.' },
];
// Bonus när en upptäckt görs första gången (Next 23). pts = extra poäng som får användas i vilket Skills-träd som helst, money = pengar,
// price = receptet säljs för så mycket mer (1,1 = +10 %). every = en poäng per så många upptäckta recept.
export const DISCOVERY = {
  bonus: {
    thinsco: { pts: 1 }, crinkpap: { money: 150 }, kettledill: { pts: 1, price: 1.05 }, maxibbq: { money: 300 },
    vinegar: { pts: 1 }, sweetchili: { price: 1.1 }, truffle: { pts: 2, price: 1.1 },
  },
  every: 5, // var femte upptäckt (oavsett vilken) ger en poäng
};
// Delar som alla har från början (Classic Salted).
export const BASE_PARTS = { variety: 'russet', cut: 'regular', fry: 'regular', flavor: 0, bag: 'regular' };

// ---------- förbrukning: krydda och frityrolja (Next 15) ----------
export const CONSUME = {
  shaker: 30, carousel: 60, // portioner per fack i handströarna
  hopper: 30, // portioner krydda i kryddtrummans behållare, en portion per påse
  spicePack: 50, spicePrice: 10, // en säck med 50 portioner, priset gånger smakens värdefaktor
  startSpice: 40, // saltportioner i lagret från start (behållaren är full från start)
  refillHold: 1.5, // sekunder man håller E för att fylla på
  oilWear: 1 / 120, // så mycket slits oljan per friterad omgång (1 = helt slut)
  oilBad: 0.5, oilWorst: 0.4, // över 0,5 sjunker kvaliteten, vid helt slut olja är den 40 %
  oilPrice: 25, filterPrice: 6, // en dunk ny olja eller ett filter
  zoneMin: 0.35, // Otto: gammal olja krymper fritösens gröna fält, helt sliten olja ger 35 % av fältet kvar
  filterCut: 0.35, maxFilters: 2, // ett filter tar bort 35 % av slitaget, högst två gånger per oljebyte
  serviceHold: 2.5, // sekunder för att byta eller filtrera oljan
  startOil: 1, // dunkar i lagret från start
};

// Stationens första köp förbättrar det befintliga handarbetet, utan att ändra interaktionen.
export const STARTER_TOOLS = {
  in: { n: 'Stiff brush and digital scale', price: 4, time: 0.8, d: 'A stiffer brush and a clearer digital scale. Brush and rinse 25% faster; still inspect one potato at a time.' },
  skal: { n: 'Comfort-grip peeler', price: 6, time: 0.8, d: 'A sharper blade and a better grip. Still peel one potato by hand.' },
  skiv: { n: 'Chef’s knife', price: 8, time: 0.8, d: 'A heavier, sharper knife. Still slice one potato by hand.' },
  fry: { n: 'Easy-lift fry basket', price: 6, zone: 1.15, d: 'The same fryer and a single basket with a better grip. A slightly wider green timing window.' },
  krydd: { n: 'Large salt shaker', price: 5, capacity: 24, d: 'One larger shaker: 24 portions instead of 12. Still season one batch by hand.' },
  pase: { n: 'Wide packing scoop', price: 7, time: 0.8, d: 'A wider stainless-steel scoop fills the bag faster. Still weigh and seal one bag by hand.' },
};
export const STARTER_SHAKER_CAPACITY = 12;
// Egna fält för gamla sparfiler; köpta handverktyg behåller sin nivå och behöver inte köpas om.
export const manualStationLevel = (s) => s.data.tool ? 3 + (s.data.tool.lv || 0) : s.data.starterTool ? 2 : 1;
export const starterToolActive = (s) => !s.data.tier && !s.data.tool && s.data.starterTool === true;

// Specialiserade handverktyg har egna projekt men är inte krav för att köpa maskiner.
// batch = varor på bänken samtidigt, time = tid per vara mot handarbete (0,5 = dubbelt så snabbt),
// q = kvalitetsfaktor, wear = slitage per vara (1 = helt slitet). Fritösen: max = antal extra korgar.
export const TOOLS = {
  // up = bättre varianter (Otto 2026-12-13): handverktygen är mellansteget mellan händerna och de dyra maskinerna.
  in: { n: 'Washing tub', price: 8, batch: 3, q: 1.02, wear: 1 / 240, d: 'Submerge one potato to rinse loose dirt 25% faster than the improved station. +2% quality factor before wear.',
    up: [{ n: 'Rinse trough', price: 60, q: 1.05, d: 'Running water: rinse 50% faster than the improved station. +5% quality factor before wear. Batch Rinse allows two at once; inspect separately.' }] },
  skal: { n: 'Crank peeler', price: 12, batch: 3, time: 0.5, q: 1, wear: 1 / 150, d: 'Up to 3 potatoes in the drum. Crank when the line is in the green: about twice as fast as by hand.',
    up: [{ n: 'Big crank peeler', price: 70, batch: 6, time: 0.4, d: 'Up to 6 potatoes in a bigger drum, and a bit faster.' }] },
  skiv: { n: 'Lever slicer', price: 18, batch: 2, time: 0.6, q: 1.05, wear: 1 / 150, d: 'Two potatoes at a time, one pull per press. Even slices, +5 % quality.',
    up: [{ n: 'Multi-blade slicer', price: 90, batch: 5, time: 0.45, q: 1.06, d: 'Slices 5 potatoes at a time with a row of blades.' }] },
  fry: { n: 'Double fry basket', price: 15, batch: 2, q: 1, wear: 1 / 300, d: 'Two baskets that go down together: twice as much in one frying.',
    up: [{ n: 'Triple fry basket', price: 80, batch: 3, d: 'Three baskets on one handle, three times as much per frying.' }] },
  krydd: { n: 'Batch shaker', price: 14, batch: 3, time: 0.5, q: 1.03, wear: 1 / 150, d: 'Season 3 portions at a time with a single spice compartment.',
    up: [{ n: 'Carousel shaker', price: 75, batch: 6, time: 0.4, q: 1.04, d: '6 portions at a time. Three larger spice compartments with a quick switch dial.' }] },
  pase: { n: 'Scale and heat sealer', price: 20, batch: 2, time: 0.6, q: 1, wear: 1 / 150, d: '2 bags per round. Press E on the green to weigh and seal.',
    up: [{ n: 'Double heat sealer', price: 95, batch: 4, time: 0.45, d: '4 bags per round with two sealing jaws.' }] },
};
// Veva i takt: beat = sekunder mellan trycken som ger full fart, tol = tillåten avvikelse (andel),
// slow = farten när man är helt ur takt. Slitet verktyg: wornSpeed och wornQ vid 100 % slitage. fix = andel av priset för att byta delar.
export const CRANK = { sweep: 0.75, zone: 0.3, slow: 0.35, hitQ: 1.04, missQ: 0.88, wornSpeed: 0.5, wornQ: 0.9, fix: 0.35 };
// Taktmätaren (Otto): strecket pendlar fram och tillbaka, sweep = sekunder för en väg över mätaren, zone = gröna fältets bredd (andel).
// Varje tryck mäter hur nära mitten strecket var. Snittet över satsen ger kvaliteten: hitQ vid perfekt, missQ om alla missar.

// Hopp (□ eller mellanslag): fart uppåt i m/s och tyngdkraft i m/s².
export const JUMP = { v: 4.2, g: 14 };

// Kontrollstationen (första bordet, Otto): håll E för att väga och kontrollera en potatis i taget.
// bad = andel dåliga potatisar (ruttna, gröna, skadade), badQ = kvalitetsfaktor för en dålig potatis,
// bonus = kvalitet för en kontrollerad potatis, hold = sekunder per potatis, tray = plats för kontrollerade på bordet.
// Ytor vid varje station (Otto 2026-12-13): IN till vänster (läggs in innan man börjar), OUT till höger (de färdiga).
// cap = så många varor som får plats. OUT rymmer alltid minst en hel sats från handverktyget.
// w, d = ytans mått i meter (modellen växer med nivån).
export const SURFACES = {
  in: [{ n: 'Starter IN tray', cap: 1, price: 0 }, { n: 'Small IN tray', cap: 3, price: 45, w: 0.5, d: 0.4 }, { n: 'IN table', cap: 8, price: 160, w: 0.8, d: 0.55 }, { n: 'Big IN table', cap: 20, price: 480, w: 1.05, d: 0.65 }],
  out: [{ n: 'Starter OUT tray', cap: 3, price: 0 }, { n: 'OUT sheet pan', cap: 6, price: 45, w: 0.5, d: 0.4 }, { n: 'OUT table', cap: 12, price: 160, w: 0.8, d: 0.55 }, { n: 'Big OUT table', cap: 24, price: 480, w: 1.05, d: 0.65 }],
};
// badQ är ett spann så att skadorna blir olika stora.
// Provvärden: nivå 2:s befintliga tid behålls i handverktygen. Bara sköljhastigheten växer med baljan och rännan.
export const WASH_RINSE_RATE = [1, 1, 1.25, 1.5];
export const INSPECT = { bad: 0.1, badQ: [0.74, 0.86], bonus: 1.04, hold: 0.9, tray: 6, bench: 12 }; // bench = okontrollerade potatisar som får plats på bänken

// ---------- Next 22: råvaruindex ----------
// Potatisen och varje krydda har ett eget index runt 100 som ändras från dag till dag. Kurvan räknas fram ur
// speldagen (samma för alla spelare samma dag): en mjuk kurva med slump (två lager brus) gånger säsongen.
// knot = dagar mellan kurvans knutpunkter (längre = lugnare kurva), swing = största svängning (0,2 = ±20 %),
// slow = andel av svängningen som kommer från en långsam våg (knot × 3 dagar), jitter = lite brus varje dag.
// season (potatis) = hur mycket SEASON.potato och dålig skörd slår in (1 = fullt). Kryddor: season = faktor per säsong.
// buy = hur mycket indexet slår igenom på inköpspriset (1 = fullt: index 120 ger 20 % dyrare).
// sellPotato / sellSpice = hur mycket indexen slår igenom på chipsens säljpris (0,5 = index 120 ger 10 % mer).
// Unsalted följer bara potatisen. history = dagar bakåt i graferna under Sales.
export const RAW_INDEX = {
  potato: { start: 100, knot: 4, swing: 0.15, slow: 0.4, jitter: 0.02, season: 1 },
  spice: { start: 100, knot: 5, swing: 0.2, slow: 0.4, jitter: 0.03 }, // standard för alla kryddor
  spices: { // egna värden per krydda (id i FLAVORS), resten tar standarden ovan
    cheese: { swing: 0.32, knot: 3 }, // ost-indexet svänger mest (Otto: först ett ost-index)
    truffle: { swing: 0.3, knot: 6 },
    salt: { swing: 0.08 }, // salt är billigt och stabilt
    dill: { season: { spring: 1, summer: 0.85, autumn: 1, winter: 1.2 } },
    chili: { season: { spring: 1, summer: 0.9, autumn: 1.05, winter: 1.1 } },
  },
  buy: 1,
  sellPotato: 0.5, sellSpice: 0.35,
  min: 40, max: 220,
  history: 14,
};

// ---------- Next 25: världshändelser och Spud News ----------
// Händelser börjar då och då (chance per dag, högst max samtidigt) och flyttar råvaruindex (idx, Next 22) och efterfrågan (dem)
// under len dagar: de byggs upp under första delen (rise), ligger på topp till peak och klingar sedan av.
// idx: 'potato', 'spice' (alla kryddor) eller kryddans id. dem: 'all', 'trend' (en slumpad smak) eller smakens id.
// delay = extra leveranstid i sekunder (potato, spice). seasons = bara under de säsongerna. w = vikt när händelsen lottas.
export const EVENTS = {
  chance: 0.3, max: 2, firstDay: 3,
  cooldown: 8, // samma sorts händelse kommer inte tillbaka förrän efter så här många dagar
  rise: 0.3, peak: 0.6,
  keepDays: 2, // avslutade nyheter ligger kvar på sidan så här länge
  noTrend: ['truffle'],
  // Prenumeration på kontoret: förvarning i dagar. wage = kostnad per dag. exact = man ser hur mycket priserna rör sig.
  sub: [
    { n: 'Free headlines', d: 'You read about things when they happen.', price: 0, wage: 0, warn: 0 },
    { n: 'Spud News Insider', d: 'A paid subscription with tips one day before things happen.', price: 250, wage: 12, warn: 1 },
    { n: 'Market analyst', d: 'A hired analyst who reads the world for you: warnings three days ahead, with how much prices will move.', price: 900, wage: 35, warn: 3, exact: true },
  ],
  list: [
    { id: 'drought', seasons: ['summer'], len: 4, idx: { potato: 1.4 }, n: 'Drought dries out the potato fields', t: 'No rain for weeks. Farmers expect a small harvest and potato prices are climbing.' },
    { id: 'wet', seasons: ['spring', 'summer'], len: 3, idx: { potato: 1.2 }, n: 'Weeks of heavy rain', t: 'Flooded fields and potatoes rotting in the ground. Buy before the price goes up.' },
    { id: 'harvest', seasons: ['autumn'], len: 4, w: 1.5, idx: { potato: 0.75 }, n: 'Record potato harvest', t: 'The barns are full and farmers are selling cheap. A good time to fill your storage.' },
    { id: 'ship', len: 4, idx: { spice: 1.35 }, delay: { spice: 40 }, n: 'Cargo ship stuck in the canal', t: 'A giant container ship is wedged sideways. Seasoning from abroad is late and expensive.' },
    { id: 'strike', len: 2, idx: { spice: 1.2 }, delay: { spice: 30, potato: 30 }, n: 'Dock workers on strike', t: 'Nothing leaves the harbour. Deliveries are slow and seasoning costs more.' },
    { id: 'paprika', len: 3, idx: { paprika: 1.5 }, needs: 'paprika', n: 'Paprika crop fails', t: 'Hail flattened the pepper fields. Paprika seasoning is suddenly hard to find.' },
    { id: 'cheesefest', len: 3, idx: { cheese: 1.15 }, dem: { cheese: 1.7 }, needs: 'cheese', n: 'Cheese festival in town', t: 'Thousands of visitors and everyone wants something cheesy. Cheese chips sell like never before.' },
    { id: 'viral', len: 3, w: 1.5, trend: true, dem: { trend: 1.6 }, n: 'Everyone is talking about {f} chips', t: 'A video of someone tasting {f} chips went viral. Shops want more of them.' },
    { id: 'heat', seasons: ['summer'], len: 3, dem: { all: 1.15, bbq: 1.4 }, n: 'Heatwave: barbecue season is here', t: 'Garden parties everywhere. People buy more chips, and BBQ most of all.' },
    { id: 'chef', len: 3, idx: { truffle: 1.25 }, dem: { truffle: 1.5 }, needs: 'truffle', n: 'Celebrity chef loves truffle chips', t: 'A TV chef called truffle chips "the snack of the year". Fancy shops want more, and truffle costs more.' },
    { id: 'health', len: 3, dem: { all: 0.85, unsalted: 1.4 }, n: 'New study: too much salt is bad for you', t: 'People are cutting down on salty snacks for a while. Unsalted chips do better.' },
  ],
};

// ---------- Next 26: fler produkter av potatisen ----------
// Varje linje gör en produkt (G.lines[].product, standard chips). Stationerna står på samma platser,
// men får nya namn och nya steg. Produkterna har egen marknad (demand = enheter per dag) och egna köpare.
// v = värdefaktor mot en vanlig påse chips, pay = köparnas prisfaktor, t = tidsfaktor per station (0–6),
// stations = namn, verb och info per station som skiljer sig från chipsen, stages = varans namn i varje steg.
export const PRODUCTS = {
  chips: { n: 'Potato chips', unit: 'bag', units: 'bags', d: 'Sliced, fried, seasoned and bagged. Sold to shops.' },
  fries: {
    n: 'Frozen fries', unit: 'bag', units: 'bags', node: 'fries', v: 1.7, pay: 1, demand: 600, buyer: 'Restaurants and wholesalers',
    d: 'Cut into strips, pre-fried, frozen and packed in big bags for restaurants and wholesalers.',
    fryIdeal: 2.4, // förfritering: kortare tid i oljan än chips, de ska bara bli ljust gula
    t: [1, 1, 0.8, 0.7, 1.4, 1.2, 1],
    stations: [null, null,
      { name: 'Strip cutting', verb: 'Cut into strips', info: 'A push cutter presses each potato through a grid of blades, so it falls apart in long, even strips.' },
      { name: 'Pre-frying', verb: 'Pre-fry', info: 'The strips get a short first fry. They come out pale yellow and soft inside, and the restaurant finishes them later.' },
      { name: 'Freezing', verb: 'Freeze', info: 'Cold air blows through the strips so each one freezes on its own and they do not stick together.' },
      { name: 'Bagging', verb: 'Bag the fries', info: 'Frozen fries are weighed into big 2.5 kg bags for restaurant kitchens.' },
      null],
    stages: ['potato', 'peeled potato', 'handful of fry strips', 'basket of pre-fried fries', 'tray of frozen fries', 'bag of fries'],
    plural: ['potatoes', 'peeled potatoes', 'handfuls of fry strips', 'baskets of pre-fried fries', 'trays of frozen fries', 'bags of fries'],
  },
  vodka: {
    n: 'Potato vodka', unit: 'bottle', units: 'bottles', node: 'vodka', license: 2500, v: 5, pay: 1, demand: 120, buyer: 'Bars and liquor shops',
    d: 'Cooked and mashed, fermented in a tank for a couple of days, distilled and bottled. Slow but valuable.',
    ferment: 2, // speldagar i jäskaret (Otto: "under några speldagar")
    tank: 12, // så mycket mos som ryms i jäskaret åt gången
    t: [1, 1, 1.3, 12, 2, 1.5, 1], // maskinen för jäsning är ett kontinuerligt jäskar: 36 s per mos
    stations: [null, null,
      { name: 'Cooking & mashing', verb: 'Cook and mash', info: 'The potatoes are boiled soft and mashed with water and enzymes, which turn the starch into sugar.' },
      { name: 'Fermenting', verb: 'Seal the tank', info: 'Yeast eats the sugar in the mash and makes alcohol. It takes a couple of game days in the tank. Fill the tank, then hold E to seal it.' },
      { name: 'Distilling', verb: 'Distil', info: 'The fermented mash is heated in a still. Alcohol boils before water, so the vapour is caught and cooled into a strong, clear spirit.' },
      { name: 'Bottling', verb: 'Bottle', info: 'The spirit is watered down to 40 %, filtered through charcoal and poured into bottles.' },
      null],
    stages: ['potato', 'peeled potato', 'bucket of mash', 'bucket of fermented mash', 'jar of raw spirit', 'bottle of vodka'],
    plural: ['potatoes', 'peeled potatoes', 'buckets of mash', 'buckets of fermented mash', 'jars of raw spirit', 'bottles of vodka'],
  },
};
