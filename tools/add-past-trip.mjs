// Adds a road trip that was already driven: builds it exactly as the Plan tab does (route.js: Photon, OSRM,
// Overpass, Wikipedia), saves it to the sheet as "done", then has the sheet's backend write a guide note for every
// included stop (the "Write all guide notes now" button). USA Tour Guide picks the places up on its next refresh.
//
//   ROADTRIP_SHEET_URL=<Apps Script /exec URL> node tools/add-past-trip.mjs "Overland Park, Kansas" "Dallas, Texas" "Austin, Texas"
//       [--name "Overland Park → Austin"] [--no-notes] [--dry]
//
// The first stop is the start, the last the end, anything between is a city on the way. Use cities, not home
// addresses: the trip's stops are stored in the sheet and its places become public on USA Tour Guide.
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFile } from 'node:child_process';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const flag = (f) => { const i = args.indexOf(f); if (i < 0) return null; const v = args[i + 1]; args.splice(i, 2); return v; };
const name = flag('--name');
const noNotes = args.includes('--no-notes');
const dry = args.includes('--dry');
const stops = args.filter((a) => !a.startsWith('--'));
const URL_ = process.env.ROADTRIP_SHEET_URL;
const KEY = process.env.ROADTRIP_ACCESS_KEY || '';
if (stops.length < 2) { console.error('give at least a start and an end'); process.exit(1); }
if (!URL_ && !dry) { console.error('set ROADTRIP_SHEET_URL'); process.exit(1); }

// route.js is browser code with no DOM use: run it as is, so trips match what the app builds
const ctx = vm.createContext({ fetch, URLSearchParams, AbortController, setTimeout, clearTimeout, console, Math, JSON, Date, Promise });
vm.runInContext(fs.readFileSync(path.join(ROOT, 'route.js'), 'utf8') + '\n;this.R = { geocode, driveRoute, routeFromCoords, placesAlong, addSummaries, curate, packRoute, M_PER_MI };', ctx);
const R = ctx.R;
const INTERESTS = ['History', 'Native American heritage', 'Culture', 'Historical events', 'Interesting facts', 'Local stories', 'Inventions', 'Famous businesses'];
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);

async function api(action, body) {
    for (let tries = 1; ; tries++) {
        try {
            const r = await fetch(URL_, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ action, key: KEY, ...body }), redirect: 'follow' });
            const j = JSON.parse(await r.text());
            if (j.success === false) throw new Error(j.error || 'sheet error');
            return j;
        } catch (e) {
            if (tries >= 4) throw e;
            await new Promise((res) => setTimeout(res, 4000 * tries));
        }
    }
}

async function resolve(q) {
    const hits = await R.geocode(q);
    if (!hits.length) throw new Error(`no place found for "${q}"`);
    const h = hits[0];
    log(`  ${q} -> ${h.label} (${h.lat.toFixed(3)}, ${h.lng.toFixed(3)})`);
    return { label: h.label, lat: h.lat, lng: h.lng };
}

// Ask USA Tour Guide to rebuild its places now instead of at its next 15-minute refresh (needs gh, logged in)
const refreshGuide = () => new Promise((res) => execFile('gh', ['workflow', 'run', 'catalog.yml', '-R', 'suryaraor/usa-tour-guide'],
    (e) => { log(e ? '  (could not start the USA Tour Guide refresh; it runs every 15 minutes anyway)' : '  USA Tour Guide refresh started'); res(); }));

const short = (l) => String(l).split(',')[0].trim();
const newId = () => `t${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

log(`Trip: ${stops.join(' → ')}`);
const pts = [];
for (const s of stops) pts.push(await resolve(s));
const [start, end] = [pts[0], pts[pts.length - 1]];
const via = pts.slice(1, -1);
const r = await R.driveRoute(pts);
const route = R.routeFromCoords(r.coords);
const miles = r.meters / R.M_PER_MI;
log(`  road: ${Math.round(miles)} miles`);
const places = await R.placesAlong(route, (i, n) => { if (i % 10 === 0 || i === n) log(`  scanning the road: ${i} of ${n} stretches`); });
if (places.missedMiles) log(`  WARNING: the map servers skipped about ${Math.round(places.missedMiles)} miles; run again later to fill them in`);
log(`  ${places.length} places; reading Wikipedia...`);
await R.addSummaries(places, (i, n) => { if (i % 50 === 0 || i === n) log(`  wikipedia ${i} of ${n}`); });
R.curate(places);
const inc = places.filter((p) => p.include !== false);
const kinds = {};
inc.forEach((p) => { kinds[p.kind] = (kinds[p.kind] || 0) + 1; });
log(`  ${inc.length} stops included`, JSON.stringify(kinds));
if (dry) process.exit(0);

const t = {
    id: newId(), name: name || `${short(start.label)} → ${short(end.label)}`, start, via, end,
    miles, hours: Math.min(r.seconds / 3600, miles / 62), createdAt: new Date().toISOString(), route: R.packRoute(r.coords)
};
const tripRow = {
    'Trip ID': t.id, 'Name': t.name, 'Start': start.label, 'Via': via.map((v) => v.label).join('; '), 'End': end.label,
    'Interests': INTERESTS.join('; '), 'Miles': Math.round(miles), 'Drive Hours': Math.round(t.hours * 10) / 10, 'Status': 'done',
    'Places': places.length, 'Notes Ready': 0, 'Created At': t.createdAt, 'Return Of': '',
    'Stops JSON': JSON.stringify({ start, via, end }), 'Route': t.route
};
const rows = places.map((p, i) => ({
    'Place ID': p.id, 'Order': i + 1, 'Name': p.name, 'Kind': p.kind, 'Mile': Math.round(p.mile * 10) / 10,
    'Off Route Miles': Math.round(p.off * 10) / 10, 'Lat': +p.lat.toFixed(5), 'Lng': +p.lng.toFixed(5),
    'Population': p.population || '', 'Wikipedia': p.wikipedia || '', 'Summary': p.summary || '', 'Note': '', 'Note Source': '',
    'Include': p.include === false ? 'no' : 'yes', 'Played At': ''
}));
for (let i = 0; i === 0 || i < rows.length; i += 80) await api('saveTrip', { trip: tripRow, places: rows.slice(i, i + 80), replace: i === 0 });
await api('progress', { tripId: t.id, status: 'done' });
log(`  saved to the sheet as "${t.name}" (${t.id}), status done`);
await refreshGuide();
if (noNotes) process.exit(0);

// Guide notes, 8 at a time, 3 calls in flight (as the app does). Notes the sheet already has for a place are reused.
const todo = inc.map((p) => p.id);
const batches = [];
for (let i = 0; i < todo.length; i += 8) batches.push(todo.slice(i, i + 8));
let done = 0, written = 0, failed = 0;
const worker = async () => {
    while (batches.length) {
        const b = batches.shift();
        try {
            const res = await api('narrate', { tripId: t.id, ids: b });
            written += Object.keys(res.notes || {}).length;
        } catch (e) { failed += b.length; log(`  notes failed for ${b.length}: ${e.message}`); }
        done += b.length;
        if (done % 80 < 8) log(`  notes ${done} of ${todo.length}`);
    }
};
await Promise.all([worker(), worker(), worker()]);
log(`  notes: ${written} of ${todo.length} stops have one${failed ? `, ${failed} failed (finish them with the trip card's "Write all guide notes now" button)` : ''}`);
await refreshGuide();
console.log(JSON.stringify({ id: t.id, name: t.name, miles: Math.round(miles), places: places.length, included: inc.length, notes: written }));
