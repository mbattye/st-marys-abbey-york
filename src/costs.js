// Indicative cost model. Quantities are hand calculations from this model's dimensions; every rate below is an ASSUMPTION for discussion,
// not a quantity surveyor's estimate. Change a number here and every figure in the interface follows.
import { ZONES } from './plan.js';
export const YEAR = 2026;
// Quantities per zone: [west front, nave, crossing+tower+spire, transepts, choir]
const q = {
  masonry_m3:  [1060, 3130, 2200, 3060, 4430],   // walls, piers, buttresses, pinnacles (vaults excluded)
  vault_m2:    [0, 978, 110, 457, 1100],         // on plan
  window_m2:   [77, 335, 112, 345, 468],
  roof_m2:     [0, 1450, 650, 750, 1630],        // on slope; crossing = the spire
  ground_m2:   [80, 1200, 110, 392, 1350],       // new footprint
  floor_m2:    [20, 981, 110, 461, 1106],
};
// Rates in £ at 2026 prices, [low, central, high]
export const RATES = {
  masonry: { per: 'm³ of finished walling', v: [3800, 5500, 8000] }, vault: { per: 'm² of vault on plan', v: [4000, 5500, 8000] },
  tracery: { per: 'm² of traceried window', v: [6000, 9000, 13000] }, glass: { per: 'm² of leaded and painted glass', v: [4000, 7000, 10000] },
  roof: { per: 'm² of oak and lead roof', v: [2800, 4000, 5500] }, spire: { per: 'm² of spire surface', v: [10000, 16000, 24000] },
  ground: { per: 'm² of dig, record and foundation', v: [4000, 6500, 10000] }, floor: { per: 'm² of tiled floor', v: [600, 900, 1300] }, services: { per: 'm² of heating, light, fire safety, access', v: [1500, 2500, 3500] },
};
const CARVE = [7e6, 6e6, 4e6, 5e6, 9e6], FIT = [.1e6, 1.7e6, .3e6, .9e6, 8.4e6], RUIN = [.7e6, 3e6, .2e6, .3e6, 0]; // allowances: sculpture and mouldings; painting and furnishings; conserving the ruin
export const TEMP = .18, PRELIM = .15, FEES = .12, CONT = .20;
export const TYPES = [
  { id: 'ground', name: 'Archaeology and foundations', note: 'Excavating, recording and bridging a scheduled site. The abbey’s own trenches went down as much as 26 ft.' },
  { id: 'stone', name: 'Walls, piers and buttresses', note: 'About 13,900 m³ of masonry, most of it magnesian limestone.' },
  { id: 'carve', name: 'Tracery, carving and sculpture', note: 'Window tracery, capitals, mouldings, portal and screen figures.' },
  { id: 'vault', name: 'Stone vaults', note: 'Rib vaults over the nave, aisles, transepts and choir.' },
  { id: 'roof', name: 'Oak and lead roofs, spire', note: 'Green-oak frames under cast lead, and the great spire.' },
  { id: 'glass', name: 'Window glass', note: 'About 1,340 m² of grisaille and coloured glass.' },
  { id: 'fit', name: 'Floors, paint and furnishings', note: 'Tile pavement, limewash and colour, stalls, screens and altar.' },
  { id: 'serv', name: 'Building services and access', note: 'The one heading no medieval mason would recognise.' },
  { id: 'ruin', name: 'Conserving the ruin', note: 'Consolidating the standing walls so that new work can meet them.' },
  { id: 'temp', name: 'Scaffolding, cranes and temporary works', note: `${TEMP*100}% of the work above.` },
  { id: 'manage', name: 'Site running, contractor and design fees', note: `${PRELIM*100}% site and contractor, then ${FEES*100}% design and project fees.` },
  { id: 'risk', name: 'Contingency', note: `${CONT*100}% on everything.` },
];
function model(k) { const r = n => RATES[n].v[k], s = [.8, 1, 1.35][k]; return ZONES.map((_, i) => {
  const d = { ground: q.ground_m2[i]*r('ground')*(i === 2 ? 3.8 : 1), stone: q.masonry_m3[i]*r('masonry'), carve: q.window_m2[i]*r('tracery')+CARVE[i]*s, vault: q.vault_m2[i]*r('vault')*(i === 2 ? 2.4 : 1), roof: q.roof_m2[i]*r(i === 2 ? 'spire' : 'roof'), glass: q.window_m2[i]*r('glass'), fit: q.floor_m2[i]*r('floor')+FIT[i]*s, serv: q.floor_m2[i]*r('services'), ruin: RUIN[i]*s };
  const a = Object.values(d).reduce((x, y) => x+y, 0); d.temp = a*TEMP; const b = a+d.temp; d.manage = b*(1+PRELIM)*(1+FEES)-b; d.risk = (b+d.manage)*CONT; return d; }); }
const sum = o => Object.values(o).reduce((x, y) => x+y, 0);
export const GRID = model(1);                                             // [zone][type]
export const byZone = GRID.map(sum), TOTAL = byZone.reduce((x, y) => x+y, 0), byType = TYPES.map(t => GRID.reduce((s, z) => s+z[t.id], 0));
export const LOW = model(0).map(sum).reduce((x, y) => x+y, 0), HIGH = model(2).map(sum).reduce((x, y) => x+y, 0);

// ---- 1270–94. No building account for St Mary's was found, so this is scaled from contemporaries.
export const MED = { central: 16000, low: 12000, high: 20000, years: 24, dayPence: 3, dayNow: 230, daysYear: 250,
  split: [['Quarrying and carting stone', .30], ['Masons: cutting, carving and setting', .38], ['Oak, lead and roofing', .14], ['Lime, scaffolds, tools and smiths', .05], ['Foundations and labouring', .06], ['Glass', .04], ['Fittings and paint', .03]] };
export const medDays = MED.central*240/MED.dayPence, medPeople = medDays/MED.daysYear/MED.years, medLabourNow = medDays*MED.dayNow;
// Modern headings regrouped onto the medieval ones for a like-for-like share chart
export const nowSplit = (() => { const T = id => byType[TYPES.findIndex(t => t.id === id)]/TOTAL; return { stone: T('stone')+T('carve')+T('vault'), roof: T('roof'), glass: T('glass'), ground: T('ground'), fit: T('fit'), temp: T('temp'), modern: T('manage')+T('risk')+T('serv')+T('ruin') }; })();
export const BENCH = [
  ['Notre-Dame de Paris, restoration phase', '€552m', 'budget incl. €125m provisions; a further €150m had gone on making it safe (Cour des comptes)'],
  ['York Minster, South Quire Aisle', '£11m', 'repair of 15 window bays over about 11 years'],
  ['St Edmundsbury Cathedral, new Gothic tower', '£10.3m', '150 ft high, finished in 2005'],
];
export const BENCH_MED = [['Westminster Abbey, 1245–72', '£41,000–45,000', 'Henry III’s spending, as usually quoted'], ['Salisbury Cathedral, 1220–66', '£28,000', 'whole church'], ['Vale Royal Abbey, first three years', 'over £1,500', 'before most of the stone and timber was counted']];
/** Share of each zone built at slider position t, matching the moving front in the 3D view. */
export const zoneDone = t => [[.56,.97],[.33,.90],[.31,.99],[.27,.70],[.02,.66]].map(([a, b]) => { const u = Math.max(0, Math.min(1, (t-a)/(b-a))); return u; });
export const money = v => v >= 1e9 ? '£'+(v/1e9).toFixed(2)+'bn' : v >= 1e7 ? '£'+Math.round(v/1e6)+'m' : v >= 1e6 ? '£'+(v/1e6).toFixed(1)+'m' : '£'+Math.round(v).toLocaleString('en-GB');
