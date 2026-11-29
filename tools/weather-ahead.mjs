#!/usr/bin/env node
// Weather ahead for a drive, from the command line, using the same logic as the app (weather.js).
//
//   node tools/weather-ahead.mjs --from "39.77,-86.16" --to "Kansas City, MO"
//   node tools/weather-ahead.mjs --from "Indianapolis, IN" --to "Kansas City, MO" --leave "2026-11-29T14:00" --mph 65 --lang te
//   add --json for machine-readable output
//
// --from / --to: "lat,lng" or a place name (Photon geocoder). --leave: departure time (default now).
// Route from OSRM; forecast from Open-Meteo; alerts from api.weather.gov. No keys needed.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import vm from 'node:vm';

const here = path.dirname(fileURLToPath(import.meta.url));
vm.runInThisContext(readFileSync(path.join(here, '..', 'weather.js'), 'utf8'), { filename: 'weather.js' });
const WX = globalThis.WX;

const args = {};
for (let i = 2; i < process.argv.length; i++) {
    const a = process.argv[i];
    if (a.startsWith('--')) { const k = a.slice(2); const v = process.argv[i + 1]; if (!v || v.startsWith('--')) args[k] = true; else { args[k] = v; i++; } }
}
if (!args.from || !args.to) {
    console.error('usage: node tools/weather-ahead.mjs --from "<lat,lng | place>" --to "<lat,lng | place>" [--leave ISO] [--mph N] [--lang en|te] [--json]');
    process.exit(2);
}
const UA = { 'User-Agent': 'roadtrip-liveroad weather check (github.com/suryaraor)' };
const get = (url, opt) => fetch(url, { ...(opt || {}), headers: { ...UA, ...((opt && opt.headers) || {}) } });

async function where(s) {
    const m = String(s).match(/^\s*(-?\d+(\.\d+)?)\s*,\s*(-?\d+(\.\d+)?)\s*$/);
    if (m) return [Number(m[1]), Number(m[3])];
    try {
        const r = await (await get(`https://photon.komoot.io/api/?q=${encodeURIComponent(s)}&limit=1`, { signal: AbortSignal.timeout(8000) })).json();
        const f = r.features && r.features[0];
        if (f) return [f.geometry.coordinates[1], f.geometry.coordinates[0]];
    } catch (e) { /* Photon is busy: fall back to Open-Meteo's geocoder */ }
    const [name, region] = String(s).split(',').map((x) => x.trim());
    const r = await (await get(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(name)}&count=10`)).json();
    const hits = r.results || [];
    const want = (region || '').toLowerCase();
    const h = hits.find((x) => want && [x.admin1, x.admin1_code, x.country_code].some((v) => String(v || '').toLowerCase() === want || String(v || '').toLowerCase().startsWith(want)))
        || hits.find((x) => /US/.test(x.country_code)) || hits[0];
    if (!h) throw new Error(`Can't find "${s}"`);
    return [h.latitude, h.longitude];
}

// --start: where the trip began, so the towns behind the car are on the route too
const a = await where(args.from), b = await where(args.to);
const s0 = args.start ? await where(args.start) : a;
const osrm = await (await get(`https://router.project-osrm.org/route/v1/driving/${s0[1]},${s0[0]};${b[1]},${b[0]}?overview=full&geometries=geojson`)).json();
if (!osrm.routes || !osrm.routes[0]) throw new Error('No route found');
const coords = osrm.routes[0].geometry.coordinates.map(([lng, lat]) => [lat, lng]);
const R = 6371008.8, rad = (d) => (d * Math.PI) / 180;
const hav = (p, q) => 2 * R * Math.asin(Math.sqrt(Math.sin(rad(q[0] - p[0]) / 2) ** 2 + Math.cos(rad(p[0])) * Math.cos(rad(q[0])) * Math.sin(rad(q[1] - p[1]) / 2) ** 2));
const cum = [0];
for (let i = 1; i < coords.length; i++) cum.push(cum[i - 1] + hav(coords[i - 1], coords[i]));
const total = cum[cum.length - 1] / WX.MI;
const pointAtMile = (mi) => {
    const m = mi * WX.MI;
    let i = cum.findIndex((c) => c >= m);
    if (i <= 0) return coords[Math.max(0, i)];
    const f = (m - cum[i - 1]) / (cum[i] - cum[i - 1] || 1);
    return [coords[i - 1][0] + f * (coords[i][0] - coords[i - 1][0]), coords[i - 1][1] + f * (coords[i][1] - coords[i - 1][1])];
};

// the car's mile on the route: the nearest route point to --from
let mileNow = 0;
{
    let best = Infinity;
    coords.forEach((c, i) => { const d = hav(c, a); if (d < best) { best = d; mileNow = cum[i] / WX.MI; } });
}

// OSRM's times are cautious on interstates; the app uses the same 60-70 mph range
const mph = Number(args.mph) || Math.min(70, Math.max(60, total / (osrm.routes[0].duration / 3600)));
const leave = args.leave ? Date.parse(args.leave) : Date.now();
const lang = args.lang === 'te' ? 'te' : 'en';
const pts = WX.sample(pointAtMile, mileNow, total, mph, leave, { hours: Number(args.hours) || 12, max: 18 });
await WX.fetchForecast(pts, get);
const alerts = await WX.fetchAlerts(pts, get, 1);
const hz = WX.hazards(pts, alerts);

// Town names (BigDataCloud's free client reverse geocoder, one at a time)
const names = {};
async function nameOf(p) {
    try {
        const r = await (await get(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${p.lat.toFixed(4)}&longitude=${p.lng.toFixed(4)}&localityLanguage=en`)).json();
        const st = (r.principalSubdivisionCode || '').split('-')[1] || r.principalSubdivision || '';
        // a rural "Township of X" means nothing to a driver: say the county instead
        const county = ((r.localityInfo && r.localityInfo.administrative) || []).find((x) => / County$/.test(x.name || ''));
        const loc = /^Township of /.test(r.locality || '') ? '' : r.locality;
        const city = /^Township of /.test(r.city || '') ? '' : r.city;
        const town = city || loc || (county && county.name) || '';
        return town ? `${town}${st ? `, ${st}` : ''}` : '';
    } catch (e) { return ''; }
}
for (const p of pts) names[Math.round(p.mile)] = await nameOf(p);

// The corridor: candidate spots every 12 miles within 60 miles each side, named, then 3 towns per side
const cand = [];
for (let m = mileNow - 60; m <= mileNow + 60; m += 8) {
    if (m < 0 || m > total || Math.abs(m - mileNow) < 6) continue;
    const ll = pointAtMile(m);
    const nm = await nameOf({ lat: ll[0], lng: ll[1] });
    if (nm && !cand.some((c) => c.name === nm)) cand.push({ name: nm, mile: m, lat: ll[0], lng: ll[1], minor: /County/.test(nm) });
}
// towns first; a county name only fills a gap
const cor = WX.corridorPick(cand, mileNow, pointAtMile(mileNow), { gap: 12, reach: 65 });
await WX.fetchSeries(cor, get);
const now = Date.now();
const fr = WX.fronts(cor, mileNow, mph, now);
const nameAt = (mi) => {
    let best = null;
    Object.keys(names).forEach((k) => { const d = Math.abs(k - mi); if (names[k] && (!best || d < best.d)) best = { d, n: names[k] }; });
    return best ? best.n : '';
};

if (args.json) {
    console.log(JSON.stringify({ from: a, to: b, mile: mileNow, miles: total, mph, leave: new Date(leave).toISOString(),
        corridor: { text: WX.transform(cor, fr, now, lang, nameAt), places: cor.map((p) => ({ name: p.name || 'here', side: p.side, mile: Math.round(p.mile),
            hours: (p.series || []).map((h) => ({ t: new Date(h.t).toISOString(), cond: h.cond, temp: h.temp, pop: h.pop, gust: h.gust })) })),
            fronts: fr.map((f) => ({ ev: f.ev, wide: !!f.wide, speed: f.speed, dir: f.dir, trail: f.trail.map((x) => ({ place: x.here ? 'you' : x.name, t: new Date(x.t).toISOString() })), meet: f.meet ? { t: new Date(f.meet.t).toISOString(), mile: Math.round(f.meet.mile), place: nameAt(f.meet.mile) } : null })) },
        summary: WX.summarize(pts, hz, lang, nameAt),
        points: pts.map((p) => ({ mile: Math.round(p.mile), place: nameAt(p.mile), eta: new Date(p.eta).toISOString(), cond: p.cond, ...p.wx })),
        hazards: hz.map((h) => ({ type: h.type, level: h.level, mile: Math.round(h.mile), place: nameAt(h.mile), eta: new Date(h.eta).toISOString(), what: WX.hazardWords(h, lang), headline: h.headline || '', detail: (h.alert && h.alert.short) || '' })) }, null, 2));
} else {
    const t = (ms) => new Date(ms).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
    console.log(`Mile ${Math.round(mileNow)} of ${Math.round(total)} at ~${Math.round(mph)} mph, ${new Date(leave).toLocaleString('en-US', { weekday: 'short', hour: 'numeric', minute: '2-digit' })}\n`);
    console.log('HOW THE WEATHER IS CHANGING AROUND YOU');
    console.log(WX.transform(cor, fr, now, lang, nameAt) + '\n');
    const C = WX.CW[lang];
    const cols = cor.map((p) => (p.side === 'here' ? `* ${C.you} *` : p.name.split(',')[0]).slice(0, 13));
    console.log('          ' + cols.map((c) => c.padEnd(14)).join(''));
    [-2, 0, 2, 4].forEach((k) => {
        const lab = k < 0 ? C.ago : k === 0 ? C.now : C.inH.replace('{n}', k);
        console.log(lab.padEnd(10) + cor.map((p) => { const h = WX.at(p, now + k * 3600e3); return (h ? `${WX.WS[lang].cond[h.cond].slice(0, 8)} ${Math.round(h.temp)}°` : '-').padEnd(14); }).join(''));
    });
    console.log('\nON YOUR WAY (forecast at the time you get there)');
    console.log(WX.summarize(pts, hz, lang, nameAt) + '\n');
    console.log('Mile  Arrive    Place                          Weather            Temp  Rain%  Gust');
    pts.forEach((p) => {
        if (!p.wx) return;
        console.log(`${String(Math.round(p.mile)).padStart(4)}  ${t(p.eta).padEnd(8)}  ${nameAt(p.mile).slice(0, 30).padEnd(30)} ${WX.WS[lang].cond[p.cond].padEnd(18)} ${String(Math.round(p.wx.temp)).padStart(4)}°  ${String(p.wx.pop).padStart(4)}  ${String(Math.round(p.wx.gust)).padStart(4)}`);
    });
    if (hz.length) {
        console.log('\nHazards:');
        hz.forEach((h) => console.log(`  [${h.level}] mile ${Math.round(h.mile)} ${nameAt(h.mile)} ~${t(h.eta)}: ${WX.hazardWords(h, lang)}${h.headline ? `\n         ${h.headline}` : ''}`));
    } else console.log('\nNo hazards on the way.');
}
