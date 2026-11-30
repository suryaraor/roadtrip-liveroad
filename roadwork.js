// Road work ahead: state DOT work zones on the road still to drive, shown on the Drive page (also before the trip
// starts, for planning), drawn on the map, and spoken a few miles before a lane or road closure.
//
// Data: the states' WZDx work-zone feeds (the federal Work Zone Data Exchange format), read by the sheet's backend
// (action=roadwork), which trims them to the box around the road ahead. Missouri, Kansas and Indiana need no key;
// Illinois needs IDOT_CWZ_KEY in the script properties. Without the backend (or before it's redeployed), Indiana's
// feed is read straight from the browser, since it allows that.
//
// Needs route.js (nearestOnRoute, haversine, M_PER_MI) and icons.js (icon).

const Roadwork = (function () {
    const MI = 1609.344;
    const WORDS = {
        en: {
            head: 'Road work ahead', checking: 'Checking road work...', updated: 'Updated {t}',
            none: 'No work zones reported on the road ahead.', count: '{n} work zones on the road ahead, {k} with lane or road closures.',
            failed: "Couldn't get road work: {e}", inMi: 'in {m} mi', here: 'here now', mi: 'mile {m}',
            until: 'until {d}', starts: 'starts {d}', long: 'for {n} mi', noKey: 'Not covered: {s} (needs a key in the sheet).',
            states: 'From the state DOTs: {s}.', update: 'Update the sheet backend for Missouri and Kansas road work (see README).',
            imp: {
                'all-lanes-closed': 'Road closed', 'some-lanes-closed': 'Lane closures', 'alternating-one-way': 'One lane, alternating',
                'all-lanes-open': 'Lanes open, work nearby', 'unknown': 'Work zone'
            },
            minor: { ramp: 'Ramp work', rest: 'Rest area closed', side: 'Side road work' },
            say: 'Road work ahead. In about {m} miles, near {p}: {w}{len}. Expect slow traffic and watch for workers.',
            sayHere: 'Road work here: {w}{len}. Slow down and watch for workers.',
            sayClosed: 'Road closed ahead. In about {m} miles, near {p}, the road is closed{len}. Watch for the detour signs.',
            lenSay: ' for about {n} miles', name: 'Road work'
        },
        te: {
            head: 'ముందు దారిలో రోడ్డు పనులు', checking: 'రోడ్డు పనులు చూస్తోంది...', updated: 'అప్‌డేట్ {t}',
            none: 'ముందు దారిలో రోడ్డు పనులు ఏవీ లేవు.', count: 'ముందు దారిలో {n} చోట్ల రోడ్డు పనులు, వాటిలో {k} చోట్ల లేన్ లేదా రోడ్డు మూసివేత.',
            failed: 'రోడ్డు పనుల సమాచారం అందలేదు: {e}', inMi: '{m} మైళ్లలో', here: 'ఇప్పుడు ఇక్కడే', mi: '{m}వ మైలు',
            until: '{d} వరకు', starts: '{d} నుంచి', long: '{n} మైళ్లు', noKey: 'ఈ రాష్ట్రాల సమాచారం లేదు: {s} (షీట్‌లో కీ కావాలి).',
            states: 'రాష్ట్ర రవాణా శాఖల నుంచి: {s}.', update: 'మిస్సోరీ, కాన్సస్ రోడ్డు పనుల కోసం షీట్ బ్యాకెండ్‌ని అప్‌డేట్ చేయండి (README చూడండి).',
            imp: {
                'all-lanes-closed': 'రోడ్డు మూసివేత', 'some-lanes-closed': 'కొన్ని లేన్లు మూసివేత', 'alternating-one-way': 'ఒకే లేన్, మార్చి మార్చి',
                'all-lanes-open': 'లేన్లు తెరిచే ఉన్నాయి, పక్కన పనులు', 'unknown': 'రోడ్డు పనులు'
            },
            minor: { ramp: 'ర్యాంప్ దగ్గర పనులు', rest: 'రెస్ట్ ఏరియా మూసివేత', side: 'పక్క రోడ్డులో పనులు' },
            say: 'ముందు రోడ్డు పనులు. సుమారు {m} మైళ్లలో, {p} దగ్గర: {w}{len}. ట్రాఫిక్ నెమ్మదిగా ఉండొచ్చు, పనివాళ్లను గమనించండి.',
            sayHere: 'ఇక్కడ రోడ్డు పనులు: {w}{len}. వేగం తగ్గించి, పనివాళ్లను గమనించండి.',
            sayClosed: 'ముందు రోడ్డు మూసివేత. సుమారు {m} మైళ్లలో, {p} దగ్గర రోడ్డు మూసి ఉంది{len}. డైవర్షన్ బోర్డులను గమనించండి.',
            lenSay: ', సుమారు {n} మైళ్ల వరకు', name: 'రోడ్డు పనులు'
        }
    };
    const W = (lang) => WORDS[lang] || WORDS.en;
    const fill = (s, v) => String(s).replace(/\{(\w+)\}/g, (_, k) => (v[k] !== undefined ? v[k] : ''));
    const SPEAK_AHEAD = 6; // miles

    // Same trimming as the backend, for feeds read straight from the browser
    function compact(ft, state, b) {
        const g = ft.geometry || {};
        let c = g.coordinates || [];
        if (g.type === 'Point') c = [c];
        else if (g.type === 'MultiLineString' || g.type === 'Polygon') c = [].concat(...c);
        let pts = c.filter((x) => x && x.length >= 2 && isFinite(x[0]) && isFinite(x[1])).map((x) => [x[1], x[0]]);
        if (!pts.length || !pts.some((q) => q[0] >= b[0] && q[0] <= b[2] && q[1] >= b[1] && q[1] <= b[3])) return null;
        if (pts.length > 12) { const step = (pts.length - 1) / 11; pts = Array.from({ length: 12 }, (_, i) => pts[Math.round(i * step)]); }
        const p = ft.properties || {};
        const cd = p.core_details || p;
        if (p.end_date && Date.parse(p.end_date) < Date.now()) return null;
        return { s: state, id: `${state}:${ft.id || p.road_event_id || pts[0].join(',')}`, road: (cd.road_names || []).join(' / '),
            dir: cd.direction || '', type: cd.event_type || '', desc: String(cd.description || '').slice(0, 200),
            imp: p.vehicle_impact || '', from: p.start_date || '', to: p.end_date || '', pts };
    }
    const DIRECT = [{ state: 'IN', url: 'https://in.carsprogram.org/carsapi_v1/api/wzdx', box: [37.77, -88.1, 41.77, -84.78] }];

    // Ramps, rest areas, and side roads (an outer road or a street beside the highway): listed, never spoken
    function minorKind(it) {
        const d = `${it.desc} ${it.road}`;
        if (/rest area/i.test(d)) return 'rest';
        if (/ramp/i.test(d) || /\bTO\b/.test(it.road) || /^RP /.test(it.road)) return 'ramp';
        const names = it.road ? it.road.split(' / ').map((n) => n.trim()) : [];
        const highway = (n) => /^(I|IS|IH|US)\s?-?\s?\d+[A-Z]?$/i.test(n) || /^(Interstate|U\.?S\.?)\s/i.test(n);
        if (names.length && !names.some(highway)) return 'side';
        return '';
    }
    function level(it) {
        if (it.minor) return 'low';
        if (it.imp === 'all-lanes-closed' || (/road closed|closed in both directions/i.test(it.desc) && !/lane/i.test(it.desc))) return 'high';
        if (['some-lanes-closed', 'alternating-one-way'].includes(it.imp) || /lane closed|lanes closed|lane closure|one lane|lane restriction/i.test(it.desc)) return 'mid';
        return 'low';
    }
    // The road's heading over ~2 km from segment i: does it agree with the zone's "eastbound" etc.?
    function dirOk(route, i, dir) {
        const d = String(dir || '').toLowerCase();
        if (!/^(east|west|north|south)bound$/.test(d)) return true;
        const c = route.coords, cum = route.cum;
        let j = i + 1;
        while (j < c.length - 1 && cum[j] - cum[i] < 2000) j++;
        let k = i;
        while (k > 0 && cum[j] - cum[k] < 2000) k--;
        const dy = c[j][0] - c[k][0], dx = (c[j][1] - c[k][1]) * Math.cos((c[k][0] * Math.PI) / 180);
        const len = Math.hypot(dx, dy) || 1;
        const v = { eastbound: dx, westbound: -dx, northbound: dy, southbound: -dy }[d] / len;
        return v > 0.25; // the other side of the highway, or a road crossing over or under ours
    }
    // Where a zone lies on our road (mile from..to), or null if it isn't on it (a crossing road, the other direction)
    function place(route, it) {
        const first = nearestOnRoute(route, it.pts[0]);
        if (first.off > 2500) return null;
        const hits = it.pts.map((p, n) => (n ? nearestOnRoute(route, p, first.i - 4000, first.i + 4000) : first));
        let len = 0;
        for (let n = 1; n < it.pts.length; n++) len += haversine(it.pts[n - 1], it.pts[n]);
        const tol = len < 300 ? 120 : 250;
        const on = hits.filter((h) => h.off <= tol);
        if (on.length < Math.max(1, Math.ceil(hits.length * 0.75))) return null;
        if (!dirOk(route, on[0].i, it.dir)) return null;
        const a = Math.min(...on.map((h) => h.along)), z = Math.max(...on.map((h) => h.along));
        return { fromMile: a / MI, toMile: z / MI };
    }
    // The route between two miles, for the map
    function slice(route, m0, m1) {
        const c = route.coords, cum = route.cum, a = m0 * MI, z = Math.max(m1 * MI, a + 250);
        const out = [];
        for (let i = 0; i < c.length; i++) if (cum[i] >= a && cum[i] <= z) out.push(c[i]);
        if (out.length < 2) out.unshift(pointAt(route, a)), out.push(pointAt(route, z));
        return out;
    }
    const day = (ms, lang) => new Date(ms).toLocaleDateString(lang === 'te' ? 'te-IN' : 'en-US', { month: 'short', day: 'numeric', year: new Date(ms).getFullYear() !== new Date().getFullYear() ? 'numeric' : undefined });
    const when = (ms, lang) => {
        const d = new Date(ms);
        const soon = ms - Date.now() < 20 * 3600e3;
        return soon ? d.toLocaleTimeString(lang === 'te' ? 'te-IN' : 'en-US', { hour: 'numeric', minute: '2-digit' }) : day(ms, lang);
    };
    // "40 / LEWIS AND CLARK TRAIL / 70 / US 40 / IS 70" -> "I-70 / US-40"
    function roadLabel(road) {
        const names = String(road || '').split(' / ').map((n) => n.trim()).filter(Boolean);
        const hw = [];
        names.forEach((n) => {
            const m = n.match(/^(I|IS|IH|US)\s?-?\s?(\d+[A-Z]?)$/i);
            if (m) { const k = `${/^us$/i.test(m[1]) ? 'US' : 'I'}-${m[2]}`; if (!hw.includes(k)) hw.push(k); }
        });
        hw.sort((a, z) => (a[0] === 'I' ? 0 : 1) - (z[0] === 'I' ? 0 : 1));
        return hw.length ? hw.join(' / ') : tidy(names[0] || '');
    }
    const tidy = (s) => (/[a-z]/.test(s) ? s : s.toLowerCase().replace(/(^|[\s,/])\w/g, (m) => m.toUpperCase()));

    return {
        ctx: null, list: [], at: 0, busy: false, error: '', said: {}, queue: [], tripId: '', states: null, noKey: [], direct: false,

        start(ctx) {
            this.ctx = ctx;
            const t = ctx.trip();
            if (!t) return;
            if (this.tripId !== t.id) {
                this.tripId = t.id;
                this.list = [];
                this.at = 0;
                try { this.said = JSON.parse(localStorage.getItem(`rl_rw_said_${t.id}`) || '{}'); } catch (e) { this.said = {}; }
            }
            clearInterval(this.timer);
            this.timer = setInterval(() => (Date.now() - this.at > 20 * 60e3 ? this.refresh() : this.check()), 60e3);
            this.render();
            this.refresh();
        },

        // The box around the road still ahead
        bbox(route, mile) {
            const c = route.coords, cum = route.cum, from = Math.max(0, mile - 1) * MI;
            let b = [90, 180, -90, -180];
            for (let i = 0; i < c.length; i++) {
                if (cum[i] < from) continue;
                b = [Math.min(b[0], c[i][0]), Math.min(b[1], c[i][1]), Math.max(b[2], c[i][0]), Math.max(b[3], c[i][1])];
            }
            return b[0] > b[2] ? null : [b[0] - 0.03, b[1] - 0.03, b[2] + 0.03, b[3] + 0.03].map((x) => Math.round(x * 100) / 100);
        },

        async fetchItems(b) {
            const c = this.ctx;
            if (c.remote()) {
                try {
                    const r = await c.api({ action: 'roadwork', bbox: b.join(',') });
                    this.direct = false;
                    this.states = r.states || {};
                    this.noKey = r.noKey || [];
                    return r.items || [];
                } catch (e) {
                    if (!/unknown action/i.test(String(e.message))) throw e;
                }
            }
            // no backend, or one deployed before this feature: the feeds a browser may read
            this.direct = true;
            const feeds = DIRECT.filter((f) => f.box[0] <= b[2] && f.box[2] >= b[0] && f.box[1] <= b[3] && f.box[3] >= b[1]);
            this.states = {};
            const items = [];
            for (const f of feeds) {
                try {
                    const d = await (await fetch(f.url)).json();
                    const got = (d.features || []).map((ft) => compact(ft, f.state, b)).filter(Boolean);
                    this.states[f.state] = got.length;
                    items.push(...got);
                } catch (e) { this.states[f.state] = 'error'; }
            }
            return items;
        },

        async refresh() {
            const c = this.ctx;
            const t = c && c.trip(), route = c && c.route();
            if (!t || !route || this.busy) return;
            const b = this.bbox(route, c.mile());
            if (!b) return;
            this.busy = true;
            this.render();
            try {
                const items = await this.fetchItems(b);
                const now = Date.now(), seen = new Set();
                this.list = items.map((it) => {
                    const at = place(route, it);
                    if (!at || seen.has(it.id)) return null;
                    seen.add(it.id);
                    const x = Object.assign({}, it, at, { fromMs: Date.parse(it.from) || 0, toMs: Date.parse(it.to) || 0 });
                    x.minor = minorKind(x);
                    x.level = level(x);
                    return x;
                }).filter((x) => x && x.fromMs < now + 24 * 3600e3).sort((a, z) => a.fromMile - z.fromMile);
                this.at = Date.now();
                this.error = '';
            } catch (e) {
                this.error = String(e.message || e);
                this.at = Date.now() - 17 * 60e3; // try again in ~3 minutes
            }
            this.busy = false;
            this.render();
            this.check();
        },

        ahead() {
            const m = this.ctx.mile();
            return this.list.filter((x) => x.toMile >= m - 0.3);
        },

        words(x, lang) {
            const w = W(lang);
            return x.minor ? w.minor[x.minor] : (w.imp[x.imp] || w.imp.unknown);
        },

        // Spoken once per zone, about SPEAK_AHEAD miles before it (or on starting inside one)
        check() {
            const c = this.ctx;
            if (!c || !c.running()) return;
            const m = c.mile();
            let added = 0;
            this.ahead().forEach((x) => {
                if (x.level === 'low' || this.said[x.id] || x.fromMs > Date.now() + 15 * 60e3) return;
                const dist = x.fromMile - m;
                if (dist > SPEAK_AHEAD) return;
                // back-to-back zones (gaps under a mile) are one stretch, said once
                let end = x.toMile;
                this.list.forEach((y) => {
                    if (y !== x && y.level !== 'low' && y.fromMile >= x.fromMile && y.fromMile <= end + 1) { end = Math.max(end, y.toMile); this.said[y.id] = Date.now(); }
                });
                const len = end - Math.max(x.fromMile, m);
                const v = (lang) => {
                    const w = W(lang);
                    const kind = lang === 'en' ? this.words(x, lang).toLowerCase() : this.words(x, lang);
                    const what = x.desc && lang === 'en' ? `${kind}, ${tidy(x.desc).toLowerCase()}` : kind;
                    const vars = { m: Math.max(1, Math.round(dist)), p: c.nameAt(x.fromMile) || fill(w.mi, { m: Math.round(x.fromMile) }), w: what,
                        len: len >= 1 ? fill(w.lenSay, { n: Math.round(len) }) : '' };
                    return fill(dist <= 0.5 ? w.sayHere : x.level === 'high' ? w.sayClosed : w.say, vars);
                };
                this.said[x.id] = Date.now();
                this.queue.push({ text: v(LANG), en: v('en'), mile: x.fromMile });
                added++;
            });
            if (added) {
                try { localStorage.setItem(`rl_rw_said_${this.tripId}`, JSON.stringify(this.said)); } catch (e) { /* private mode */ }
                if (navigator.vibrate) navigator.vibrate([150, 80, 150]);
                c.speak();
            }
        },
        onMove() { this.check(); },
        take() { return this.queue.shift() || null; },
        name() { return W(LANG).name; },

        drawMap() {
            const c = this.ctx, m = c && c.map(), route = c && c.route();
            if (!m || !route) return;
            if (!m._rw) m._rw = L.layerGroup().addTo(m);
            m._rw.clearLayers();
            this.ahead().forEach((x) => {
                const color = x.level === 'high' ? '#b3261e' : x.level === 'mid' ? '#e07a1f' : '#c9a227';
                L.polyline(slice(route, x.fromMile, x.toMile), { color, weight: x.level === 'low' ? 6 : 9, opacity: 0.9, lineCap: 'butt' })
                    .bindTooltip(`${this.words(x, LANG)} · ${roadLabel(x.road)}`).addTo(m._rw);
            });
        },

        render() {
            const box = document.getElementById('rwCard');
            if (!box) return;
            const c = this.ctx, t = c && c.trip();
            box.hidden = !t;
            if (!t) return;
            const w = W(LANG), $ = (id) => document.getElementById(id);
            $('rwUpdated').textContent = this.busy ? w.checking : this.at ? fill(w.updated, { t: new Date(this.at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) }) : '';
            $('rwRefresh').disabled = this.busy;
            const list = $('rwList');
            list.innerHTML = '';
            if (this.error) { $('rwSummary').textContent = fill(w.failed, { e: this.error }); return; }
            if (!this.at) { $('rwSummary').textContent = ''; return; }
            const ahead = this.ahead(), m = c.mile();
            $('rwSummary').textContent = ahead.length ? fill(w.count, { n: ahead.length, k: ahead.filter((x) => x.level !== 'low').length }) : w.none;
            ahead.slice(0, 25).forEach((x) => {
                const row = document.createElement('div');
                row.className = `rw-row ${x.level}`;
                row.appendChild(icon(x.level === 'high' ? 'triangle-alert' : 'construction'));
                const body = document.createElement('div');
                body.className = 'rw-body';
                const top = document.createElement('div');
                top.className = 'rw-top';
                const what = document.createElement('strong');
                what.textContent = this.words(x, LANG);
                const dist = document.createElement('span');
                dist.className = 'rw-dist';
                const d = x.fromMile - m;
                dist.textContent = d <= 0.3 ? w.here : fill(w.inMi, { m: miles(d) });
                top.append(what, dist);
                const where = document.createElement('div');
                where.className = 'rw-where';
                const near = c.nameAt(x.fromMile);
                const len = x.toMile - x.fromMile;
                where.textContent = [fill(w.mi, { m: Math.round(x.fromMile) }) + (len >= 0.5 ? `–${Math.round(x.toMile)}` : ''), near, roadLabel(x.road), x.dir].filter(Boolean).join(' · ');
                const desc = document.createElement('div');
                desc.className = 'rw-desc';
                const time = x.fromMs > Date.now() ? fill(w.starts, { d: when(x.fromMs, LANG) }) : x.toMs ? fill(w.until, { d: when(x.toMs, LANG) }) : '';
                desc.textContent = [x.desc ? tidy(x.desc) : '', len >= 1 ? fill(w.long, { n: Math.round(len) }) : '', time].filter(Boolean).join(' · ');
                body.append(top, where, desc);
                row.appendChild(body);
                list.appendChild(row);
            });
            const src = Object.keys(this.states || {}).filter((s) => typeof this.states[s] === 'number');
            $('rwSource').textContent = [src.length ? fill(w.states, { s: src.join(', ') }) : '', this.noKey.length ? fill(w.noKey, { s: this.noKey.join(', ') }) : '',
                this.direct && c.remote() ? w.update : ''].filter(Boolean).join(' ');
            this.drawMap();
        }
    };
})();
