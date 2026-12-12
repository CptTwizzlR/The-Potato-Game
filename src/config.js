// Alla balansvärden samlade på ett ställe. Ändra här, inte i spelkoden.

export const FLAVORS = [
  { n: 'Salt', c: '#2a6fdb' },
  { n: 'Sourcream & lök', c: '#2b9a55' },
  { n: 'Paprika', c: '#d8342c' },
  { n: 'Dill', c: '#7d45c0' },
];

// Produktionsstegen i ordning. n = antal E-tryck för handarbete, base = maskinens grundtid i sekunder.
export const STATIONS = [
  { id: 'in', name: 'Intag', verb: 'Häll potatis på bandet', n: 1, base: 2.4, cost: 30, fault: 'Tvättrännan är igensatt', info: 'Potatisen kommer direkt från gården. Jord och sten spolas bort i en vattenränna innan knölarna släpps ut på bandet.' },
  { id: 'skal', name: 'Skalning', verb: 'Skala', n: 3, base: 2.0, cost: 50, fault: 'Skalrullarna är slitna', info: 'I skaltrumman snurrar potatisen mot sträva rullar som nöter bort skalet på några sekunder.' },
  { id: 'skiv', name: 'Skivning', verb: 'Skiva', n: 3, base: 1.6, cost: 70, fault: 'Knivarna är slöa', info: 'En centrifug slungar potatisen mot fasta knivar. Skivorna blir runt en och en halv millimeter tunna.' },
  { id: 'fry', name: 'Fritering', verb: 'Fritera', n: 0, base: 3.0, cost: 120, fault: 'Oljan behöver bytas', info: 'Skivorna flyter genom het olja i ett par minuter. Vattnet kokar bort och kvar blir ett krispigt chips. För kort tid blir blekt, för lång tid bränt.' },
  { id: 'krydd', name: 'Kryddning', verb: 'Krydda', n: 2, base: 2.0, cost: 60, fault: 'Kryddmagasinet är tomt', info: 'En roterande trumma vänder chipsen medan kryddan pudras över, så att varje skiva får sin del.' },
  { id: 'pase', name: 'Påsning', verb: 'Påsa', n: 3, base: 2.4, cost: 90, fault: 'Folierullen har tagit slut', info: 'En våg portionerar chipsen och maskinen formar, fyller och svetsar påsen. Luften byts mot kvävgas så att chipsen håller sig krispiga.' },
  { id: 'salj', name: 'Försäljning', verb: 'Sälj lådan', n: 1, base: 12, cost: 150, fault: 'Lastbilen har punktering', info: 'Fulla lådor lastas på lastbilen och körs ut till butikerna.' },
];

// Maskinnivåer. Index 0 = handarbete. mul = prisfaktor, brk = chans att gå sönder per behandlad vara, spd = tidsfaktor, q = kvalitetsfaktor.
export const TIERS = [
  { n: 'Handarbete' },
  { n: 'Begagnad', mul: 1, brk: 0.07, spd: 1, q: 0.95, d: 'Billig men går ofta sönder' },
  { n: 'Ny', mul: 4, brk: 0.02, spd: 0.8, q: 0.98, d: 'Går sönder ibland, lite snabbare' },
  { n: 'Industri', mul: 12, brk: 0.004, spd: 0.6, q: 1, d: 'Går nästan aldrig sönder, snabbast' },
];

export const STATION_X = [-24, -16, -8, 0, 8, 16, 26]; // stationernas x-läge längs linjen
export const LINE_Z = [0, -9, 9]; // linjernas z-läge i hallen
export const LINE_COST = [0, 2500, 8000];
export const CRATE_SIZE = 30;
export const BELT_SPEED = 3;
export const BELT_Y = 1;
export const BELT_START = -27;
export const BELT_END = 24.2;
export const MAX_LEVEL = 4;
export const FRY_IDEAL = 3.5; // sekunder för perfekt gyllene chips vid handfritering
export const SAVE_KEY = 'potatogame-v2';
export const OFFICE = { x: -31.5, z: 4.4 };

export const entryOffset = (k) => (STATIONS[k].id === 'fry' ? 2.5 : 1.6);
export const buyCost = (k, t) => STATIONS[k].cost * TIERS[t].mul;
export const upgradeCost = (k, t, l) => Math.round(STATIONS[k].cost * TIERS[t].mul * 0.6 * (l + 1));
export const bagPrice = (q) => Math.round(8 + 14 * q);
