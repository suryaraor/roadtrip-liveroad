// Weather ahead: the forecast for each stretch of road at the hour the car will actually be there,
// plus National Weather Service alerts, and a spoken heads-up before the car drives into rain, ice,
// snow, storms, strong wind, fog or a warning area.
//
// Data (free, no keys, CORS-friendly):
//   Open-Meteo hourly forecast (https://open-meteo.com), many points in one request.
//   NWS active alerts by point (https://api.weather.gov), US only; outside the US only the forecast is used.
//
// Works in the browser (app.js calls Weather.*) and in Node 18+ (tools/weather-ahead.mjs uses WX.*).

(function (root) {
    const MI = 1609.344;

    // ---- words ----
    const WS = {
        en: {
            cond: {
                clear: 'Clear', partly: 'Partly cloudy', cloudy: 'Cloudy', fog: 'Fog', drizzle: 'Drizzle', rain: 'Rain',
                heavy: 'Heavy rain', freezing: 'Freezing rain', snow: 'Snow', storm: 'Thunderstorms'
            },
            what: {
                icy: 'icy roads possible, {t}°', snow: 'snow', freezing: 'freezing rain', storm: 'thunderstorms',
                heavy: 'heavy rain', wind: 'gusts up to {g} mph', fog: 'thick fog', rain: 'rain starting'
            },
            now: 'Now near {p}: {c}, {t}°.',
            here: 'Here',
            change: '{c} near {p} around {h}',
            ends: '{c} ends near {p} around {h}',
            then: ', then ',
            tempFall: 'Temperatures drop from {a}° to {b}° by {p}.',
            tempRise: 'Temperatures climb from {a}° to {b}° by {p}.',
            steady: 'Steady weather ahead: {c}, {a}–{b}°.',
            watchFor: 'Watch for: {list}.',
            speakAhead: 'Weather heads-up. About {m} miles ahead, near {p}, around {h}: {w}. Drive carefully.',
            speakSoon: 'Weather alert. In about {n} minutes, near {p}: {w}. Slow down and keep your distance.',
            speakHere: 'Weather alert. Right here: {w}, until {h}. Drive carefully.',
            speakNow: 'Weather alert. Right here: {w}. Slow down and drive carefully.',
            alertUntil: '{e} until {h}',
            mi: 'mile {m}'
        },
        te: {
            cond: {
                clear: 'నిర్మల ఆకాశం', partly: 'కొంత మబ్బు', cloudy: 'మబ్బులు', fog: 'పొగమంచు', drizzle: 'చిరుజల్లులు', rain: 'వర్షం',
                heavy: 'భారీ వర్షం', freezing: 'గడ్డకట్టే వర్షం', snow: 'మంచు', storm: 'ఉరుములతో వర్షం'
            },
            what: {
                icy: 'రోడ్డు మీద మంచు గడ్డకట్టే ప్రమాదం, {t}°', snow: 'మంచు కురిసే అవకాశం', freezing: 'గడ్డకట్టే వర్షం',
                storm: 'ఉరుములు, మెరుపులతో వర్షం', heavy: 'భారీ వర్షం', wind: 'గంటకు {g} మైళ్ల వరకు బలమైన గాలులు',
                fog: 'దట్టమైన పొగమంచు', rain: 'వర్షం మొదలవుతుంది'
            },
            now: 'ఇప్పుడు {p} దగ్గర: {c}, {t}°.',
            here: 'ఇక్కడ',
            change: '{p} దగ్గర సుమారు {h}కి {c}',
            ends: '{p} దగ్గర సుమారు {h}కి {c} తగ్గుతుంది',
            then: ', తర్వాత ',
            tempFall: '{p} చేరేసరికి ఉష్ణోగ్రత {a}° నుంచి {b}°కి తగ్గుతుంది.',
            tempRise: '{p} చేరేసరికి ఉష్ణోగ్రత {a}° నుంచి {b}°కి పెరుగుతుంది.',
            steady: 'ముందు దారిలో వాతావరణం పెద్దగా మారదు: {c}, {a}–{b}°.',
            watchFor: 'జాగ్రత్త: {list}.',
            speakAhead: 'వాతావరణ హెచ్చరిక. సుమారు {m} మైళ్ల ముందు, {p} దగ్గర, {h} ప్రాంతంలో {w}. జాగ్రత్తగా నడపండి.',
            speakSoon: 'వాతావరణ హెచ్చరిక. సుమారు {n} నిమిషాల్లో, {p} దగ్గర {w}. వేగం తగ్గించి, ముందు కారుకి దూరం ఉంచండి.',
            speakHere: 'వాతావరణ హెచ్చరిక. ఇక్కడ {w}, {h} వరకు. జాగ్రత్తగా నడపండి.',
            speakNow: 'వాతావరణ హెచ్చరిక. ఇక్కడ {w}. వేగం తగ్గించి జాగ్రత్తగా నడపండి.',
            alertUntil: '{h} వరకు {e}',
            mi: '{m}వ మైలు'
        }
    };
    const NWS_TE = {
        'Winter Storm Warning': 'మంచు తుఫాను హెచ్చరిక', 'Winter Storm Watch': 'మంచు తుఫాను ముందస్తు హెచ్చరిక',
        'Winter Weather Advisory': 'మంచు వాతావరణ సూచన', 'Ice Storm Warning': 'ఐస్ తుఫాను హెచ్చరిక',
        'Blizzard Warning': 'బ్లిజర్డ్ మంచు తుఫాను హెచ్చరిక', 'Wind Advisory': 'బలమైన గాలుల సూచన',
        'High Wind Warning': 'అతి బలమైన గాలుల హెచ్చరిక', 'Dense Fog Advisory': 'దట్టమైన పొగమంచు సూచన',
        'Flood Warning': 'వరద హెచ్చరిక', 'Flash Flood Warning': 'ఆకస్మిక వరద హెచ్చరిక', 'Flood Watch': 'వరద ముందస్తు హెచ్చరిక',
        'Severe Thunderstorm Warning': 'తీవ్రమైన ఉరుముల తుఫాను హెచ్చరిక', 'Severe Thunderstorm Watch': 'ఉరుముల తుఫాను ముందస్తు హెచ్చరిక',
        'Tornado Warning': 'టోర్నడో హెచ్చరిక', 'Tornado Watch': 'టోర్నడో ముందస్తు హెచ్చరిక',
        'Special Weather Statement': 'ప్రత్యేక వాతావరణ ప్రకటన', 'Freeze Warning': 'గడ్డకట్టే చలి హెచ్చరిక',
        'Extreme Cold Warning': 'తీవ్రమైన చలి హెచ్చరిక', 'Cold Weather Advisory': 'చలి సూచన'
    };
    const fill = (s, v) => String(s).replace(/\{(\w+)\}/g, (_, k) => (v[k] !== undefined ? v[k] : ''));
    const words = (lang) => WS[lang] || WS.en;

    // To the nearest half hour: "3 PM", "3:30 PM"
    function hourText(ms, lang) {
        const d = new Date(Math.round(ms / 1800e3) * 1800e3);
        if (lang !== 'te') return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: d.getMinutes() ? '2-digit' : undefined });
        const h = d.getHours();
        const part = h >= 4 && h < 12 ? 'ఉదయం' : h < 16 && h >= 12 ? 'మధ్యాహ్నం' : h >= 16 && h < 19 ? 'సాయంత్రం' : 'రాత్రి';
        return `${part} ${h % 12 || 12}${d.getMinutes() ? ':30' : ''} గంటల`;
    }

    // ---- classify one forecast hour ----
    const WET = new Set(['drizzle', 'rain', 'heavy', 'freezing', 'snow', 'storm']);
    function classify(h) {
        const c = h.code;
        if ([56, 57, 66, 67].includes(c)) return 'freezing';
        if ((c >= 71 && c <= 77) || c === 85 || c === 86 || h.snow > 0.02) return 'snow';
        if (c >= 95) return 'storm';
        if (c === 65 || c === 82 || h.precip >= 0.3) return 'heavy';
        if ([61, 63, 80, 81].includes(c) || (h.precip >= 0.04 && h.pop >= 50)) return 'rain';
        if (c >= 51 && c <= 55) return 'drizzle';
        if (c === 45 || c === 48 || (h.vis !== null && h.vis < 800)) return 'fog';
        if (c === 3) return 'cloudy';
        if (c === 1 || c === 2) return 'partly';
        return 'clear';
    }
    const COND_ICON = {
        clear: 'sun', partly: 'cloud-sun', cloudy: 'cloud', fog: 'cloud-fog', drizzle: 'cloud-drizzle', rain: 'cloud-rain',
        heavy: 'cloud-rain', freezing: 'snowflake', snow: 'snowflake', storm: 'cloud-lightning'
    };
    // high = say it as soon as it's seen and again just before; mid = once, about 90 min out; low = once, ~45 min out
    const LEVEL = { icy: 'high', snow: 'high', freezing: 'high', storm: 'high', heavy: 'mid', wind: 'mid', fog: 'mid', rain: 'low' };

    // ---- points along the road at the time we'll be there ----
    // pointAtMile(m) -> [lat, lng]; returns [{ mile, lat, lng, eta }] from here to the end (or `hours` ahead)
    function sample(pointAtMile, mileNow, totalMiles, mph, nowMs, opts) {
        const o = Object.assign({ step: 20, hours: 6, max: 16 }, opts || {});
        const reach = Math.min(totalMiles, mileNow + mph * o.hours);
        const step = Math.max(o.step, (reach - mileNow) / (o.max - 1));
        const out = [];
        for (let m = mileNow; m < reach - step * 0.3; m += step) out.push(m);
        out.push(reach);
        return out.map((m) => {
            const p = pointAtMile(m);
            return { mile: m, lat: p[0], lng: p[1], eta: nowMs + ((m - mileNow) / mph) * 3600e3 };
        });
    }

    async function fetchForecast(points, fetchFn) {
        const f = fetchFn || fetch;
        const r4 = (x) => x.toFixed(4);
        const url = 'https://api.open-meteo.com/v1/forecast?' + [
            `latitude=${points.map((p) => r4(p.lat)).join(',')}`, `longitude=${points.map((p) => r4(p.lng)).join(',')}`,
            'hourly=temperature_2m,precipitation_probability,precipitation,snowfall,weather_code,wind_gusts_10m,visibility',
            'temperature_unit=fahrenheit', 'wind_speed_unit=mph', 'precipitation_unit=inch', 'timeformat=unixtime',
            'timezone=GMT', 'past_hours=1', 'forecast_days=2'
        ].join('&');
        const res = await f(url);
        if (!res.ok) throw new Error(`Open-Meteo ${res.status}`);
        let data = await res.json();
        if (!Array.isArray(data)) data = [data];
        points.forEach((p, i) => {
            const hr = data[i] && data[i].hourly;
            if (!hr) return;
            // the hour that contains the arrival time
            let k = 0, best = Infinity;
            hr.time.forEach((t, j) => { const d = Math.abs(t * 1000 + 1800e3 - p.eta); if (d < best) { best = d; k = j; } });
            const v = (a) => (a && a[k] !== undefined && a[k] !== null ? a[k] : null);
            p.wx = {
                temp: v(hr.temperature_2m), pop: v(hr.precipitation_probability) || 0, precip: v(hr.precipitation) || 0,
                snow: v(hr.snowfall) || 0, code: v(hr.weather_code) || 0, gust: v(hr.wind_gusts_10m) || 0, vis: v(hr.visibility)
            };
            p.cond = classify(p.wx);
        });
        return points;
    }

    // NWS alerts for each point; an alert counts when the car is there while it's in force
    async function fetchAlerts(points, fetchFn, every) {
        const f = fetchFn || fetch;
        const pick = points.filter((p, i) => i === 0 || i === points.length - 1 || i % (every || 2) === 0);
        const seen = {};
        await Promise.all(pick.map(async (p) => {
            try {
                const res = await f(`https://api.weather.gov/alerts/active?point=${p.lat.toFixed(4)},${p.lng.toFixed(4)}`,
                    { headers: { Accept: 'application/geo+json' } });
                if (!res.ok) return;
                const j = await res.json();
                (j.features || []).forEach((ft) => {
                    const a = ft.properties || {};
                    if (a.status && a.status !== 'Actual') return;
                    const from = Date.parse(a.onset || a.effective || 0) || 0;
                    const to = Date.parse(a.ends || a.expires || 0) || Infinity;
                    if (p.eta < from - 1800e3 || p.eta > to) return;
                    const key = a.id || ft.id;
                    if (seen[key] && seen[key].mile <= p.mile) return;
                    seen[key] = {
                        id: key, event: a.event || 'Weather alert', severity: a.severity || '', headline: a.headline || '',
                        area: a.areaDesc || '', from, to, mile: p.mile, eta: Math.max(p.eta, from), lat: p.lat, lng: p.lng,
                        instruction: a.instruction || '', description: a.description || '',
                        short: (a.parameters && a.parameters.NWSheadline && a.parameters.NWSheadline[0]) || ''
                    };
                });
            } catch (e) { /* outside the US or offline */ }
        }));
        // one entry per event name (the same advisory is often issued by two offices)
        const byEvent = {};
        Object.values(seen).sort((a, b) => a.mile - b.mile).forEach((a) => { if (!byEvent[a.event]) byEvent[a.event] = a; else byEvent[a.event].to = Math.max(byEvent[a.event].to, a.to); });
        return Object.values(byEvent);
    }

    // ---- hazards and summary ----
    function hazards(points, alerts) {
        const out = [];
        const add = (type, p, extra) => {
            if (out.some((h) => h.type === type && Math.abs(h.mile - p.mile) < 40)) return;
            out.push(Object.assign({ type, level: LEVEL[type] || 'mid', mile: p.mile, eta: p.eta, lat: p.lat, lng: p.lng,
                key: `${type}:${Math.round(p.mile / 40)}` }, extra));
        };
        const wx = points.filter((p) => p.wx);
        const wetNow = wx.length && WET.has(wx[0].cond);
        wx.forEach((p, i) => {
            const w = p.wx;
            if (w.temp !== null && w.temp <= 34 && (WET.has(p.cond) || w.precip > 0.01)) add('icy', p, { temp: Math.round(w.temp) });
            if (['snow', 'freezing', 'storm', 'heavy', 'fog'].includes(p.cond)) add(p.cond, p, {});
            if (w.gust >= 40) add('wind', p, { gust: Math.round(w.gust) });
            if (!wetNow && i > 0 && WET.has(p.cond) && !out.some((h) => h.type === 'rain')) add('rain', p, {});
        });
        alerts.forEach((a) => {
            out.push({
                // warnings are spoken early and again just before; statements (often about later tonight) only show on screen
                type: 'nws', level: /warning/i.test(a.event) || a.severity === 'Extreme' || a.severity === 'Severe' ? 'high'
                    : /statement/i.test(a.event) ? 'low' : 'mid',
                mile: a.mile, eta: a.eta, to: a.to, event: a.event, headline: a.headline, key: `nws:${a.id}`, alert: a
            });
        });
        return out.sort((a, b) => a.mile - b.mile);
    }

    // brief = for speech ahead of an alert area: just its name, the "until" comes when we're in it
    function hazardWords(h, lang, brief) {
        const W = words(lang);
        if (h.type === 'nws') {
            const e = lang === 'te' ? (NWS_TE[h.event] || h.event) : h.event;
            return h.to && h.to !== Infinity && !brief ? fill(W.alertUntil, { e, h: hourText(h.to, lang) }) : e;
        }
        return fill(W.what[h.type] || h.type, { t: h.temp, g: h.gust });
    }

    // nameAt(mile) -> a nearby town name (or '')
    function summarize(points, hz, lang, nameAt) {
        const W = words(lang);
        const wx = points.filter((p) => p.wx);
        if (!wx.length) return '';
        const name = (p) => (nameAt && nameAt(p.mile)) || fill(W.mi, { m: Math.round(p.mile) });
        const first = wx[0];
        const parts = [fill(W.now, { p: name(first), c: W.cond[first.cond], t: Math.round(first.wx.temp) })];
        // where the weather really changes: dry kinds count as one, drizzle and rain as one, and a change
        // that lasts a single stretch before going back isn't news
        const GROUP = { clear: 'dry', partly: 'dry', cloudy: 'dry', drizzle: 'wet', rain: 'wet', heavy: 'wet' };
        const group = (c) => GROUP[c] || c;
        const gs = wx.map((p) => group(p.cond));
        for (let i = 1; i < gs.length - 1; i++) if (gs[i - 1] === gs[i + 1] && gs[i] !== gs[i - 1]) gs[i] = gs[i - 1];
        const changes = [];
        // the label for a wet stretch is its worst hour
        const RANK = { drizzle: 1, rain: 2, heavy: 3, fog: 1, storm: 4, snow: 4, freezing: 5 };
        wx.forEach((p, i) => {
            if (i === 0 || gs[i] === gs[i - 1]) return;
            let label = p.cond;
            for (let j = i; j < wx.length && gs[j] === gs[i]; j++) if ((RANK[wx[j].cond] || 0) > (RANK[label] || 0)) label = wx[j].cond;
            // what it was before (the worst hour of that stretch), so a dry spell reads "rain ends near X"
            let prev = wx[i - 1].cond;
            for (let j = i - 1; j >= 0 && gs[j] === gs[i - 1]; j--) if ((RANK[wx[j].cond] || 0) > (RANK[prev] || 0)) prev = wx[j].cond;
            changes.push(Object.assign({}, p, { cond: gs[i] === 'dry' ? wx[i].cond : label, prev: gs[i - 1] === 'dry' ? '' : gs[i - 1] === 'wet' || prev === 'heavy' ? 'rain' : prev, dry: gs[i] === 'dry' }));
        });
        if (changes.length) {
            const say = (p) => (p.dry && p.prev ? fill(W.ends, { c: W.cond[p.prev], p: name(p), h: hourText(p.eta, lang) })
                : fill(W.change, { c: W.cond[p.cond], p: name(p), h: hourText(p.eta, lang) }));
            const txt = changes.slice(0, 4).map(say).join(W.then);
            parts.push(txt.charAt(0).toUpperCase() + txt.slice(1) + '.');
        }
        const temps = wx.map((p) => p.wx.temp).filter((t) => t !== null);
        const lo = wx.reduce((a, b) => (b.wx.temp < a.wx.temp ? b : a));
        const hi = wx.reduce((a, b) => (b.wx.temp > a.wx.temp ? b : a));
        const t0 = Math.round(first.wx.temp);
        if (t0 - lo.wx.temp >= 6) parts.push(fill(W.tempFall, { a: t0, b: Math.round(lo.wx.temp), p: name(lo) }));
        else if (hi.wx.temp - t0 >= 6) parts.push(fill(W.tempRise, { a: t0, b: Math.round(hi.wx.temp), p: name(hi) }));
        if (!changes.length && !hz.length) {
            parts.push(fill(W.steady, { c: W.cond[first.cond], a: Math.round(Math.min(...temps)), b: Math.round(Math.max(...temps)) }));
        }
        if (hz.length) parts.push(fill(W.watchFor, { list: hz.slice(0, 4).map((h) => `${hazardWords(h, lang)} (${name(h)})`).join('; ') }));
        return parts.join(' ');
    }

    // What to say now: each hazard at most twice (a heads-up, then "soon" for the serious ones)
    function announcements(hz, nowMs, mileNow, said, lang, nameAt) {
        const W = words(lang);
        const out = [];
        const name = (h) => (nameAt && nameAt(h.mile)) || fill(W.mi, { m: Math.round(h.mile) });
        hz.forEach((h) => {
            const mins = (h.eta - nowMs) / 60e3;
            const ahead = h.mile - mileNow;
            const st = said[h.key] || {};
            const w = hazardWords(h, lang, true);
            if (h.type === 'nws' && h.level === 'low') return;
            if (ahead < 3 && mins < 10) {
                if (!st.here && (h.level !== 'low')) {
                    out.push({ key: h.key, type: h.type, mile: h.mile, stage: 'here', level: h.level,
                        text: h.type === 'nws' ? fill(W.speakHere, { w: lang === 'te' ? (NWS_TE[h.event] || h.event) : h.event, h: hourText(h.to, lang) }) : fill(W.speakNow, { w }) });
                }
                return;
            }
            const firstWin = h.level === 'high' ? 240 : h.level === 'mid' ? 90 : 45;
            if (!st.ahead && mins <= firstWin) {
                out.push({ key: h.key, type: h.type, mile: h.mile, stage: 'ahead', level: h.level, text: fill(W.speakAhead, { m: Math.round(ahead), p: name(h), h: hourText(h.eta, lang), w }) });
            } else if (h.level === 'high' && st.ahead && !st.soon && mins <= 20) {
                out.push({ key: h.key, type: h.type, mile: h.mile, stage: 'soon', level: h.level, text: fill(W.speakSoon, { n: Math.max(5, Math.round(mins / 5) * 5), p: name(h), w }) });
            }
        });
        return out;
    }

    // ======== The corridor: how the weather is moving and changing around the car ========
    // Three towns behind, the car, three towns ahead, each from 2 hours ago to 4+ hours ahead. Rain, snow,
    // freezing air or strong gusts that start (or stop) town by town is a band on the move: its speed and
    // direction come from a straight-line fit of "when it starts" against "where on the road", and that
    // tells us when the car drives into it (or out of it).
    const CW = {
        en: {
            ev: { wet: 'Rain', dry: 'Clearing skies', snow: 'Snow', freeze: 'Freezing air (32°F)', wind: 'Strong gusts (40+ mph)' },
            same: "going the same way you're driving", toward: 'coming toward you',
            front: '{e} on the move, {d}, at about {s} mph: {trail}.',
            trail: '{p} ~{h}',
            meetIn: 'You drive into it in about {n} min, near {p}.',
            meetOut: 'You drive out of it in about {n} min, near {p}.',
            catches: 'It catches up with you in about {n} min, near {p}.',
            wide: '{e}: almost everywhere at once, around {h}.',
            heavier: ' → heavier by {h}',
            behind: 'Behind you: {l}.', ahead: 'Ahead: {l}.', here: 'Here: {c}, {t}°{x}.',
            was: ' (2 h ago: {c})', becomes: ' → {c} by {h}',
            colder: 'Ahead gets about {n}° colder over the next 3 hours.', warmer: 'Ahead warms up about {n}° over the next 3 hours.',
            you: 'You', ago: '2 h ago', now: 'Now', inH: '+{n} h',
            speakMeet: 'Weather on the move. {e}, {d} at about {s} miles an hour. We drive into it in about {n} minutes, near {p}.',
            speakCatch: 'Weather on the move. {e}, coming up behind us at about {s} miles an hour. It reaches us in about {n} minutes.'
        },
        te: {
            ev: { wet: 'వర్షం', dry: 'వర్షం తెరిపి', snow: 'మంచు', freeze: 'గడ్డకట్టే చలి (32°F)', wind: 'బలమైన గాలులు' },
            same: 'మీరు వెళ్తున్న దిశలోనే కదలిక', toward: 'మీ వైపుకు కదలిక',
            front: '{e}: {d}, గంటకు సుమారు {s} మైళ్ల వేగం. {trail}.',
            trail: '{p} ~{h}కి',
            meetIn: 'సుమారు {n} నిమిషాల్లో {p} దగ్గర మీరు దానిలోకి చేరుతారు.',
            meetOut: 'సుమారు {n} నిమిషాల్లో {p} దగ్గర దాని నుంచి బయటపడతారు.',
            catches: 'సుమారు {n} నిమిషాల్లో {p} దగ్గర అది మిమ్మల్ని అందుకుంటుంది.',
            wide: '{e}: దాదాపు అన్ని చోట్లా ఒకేసారి, సుమారు {h}కి.',
            heavier: ' → {h}కి మరింత భారీగా',
            behind: 'వెనక: {l}.', ahead: 'ముందు: {l}.', here: 'ఇక్కడ: {c}, {t}°{x}.',
            was: ' (2 గంటల క్రితం {c})', becomes: ' → {h}కి {c}',
            colder: 'రాబోయే 3 గంటల్లో ముందు దారిలో సుమారు {n}° చలి పెరుగుతుంది.', warmer: 'రాబోయే 3 గంటల్లో ముందు దారిలో సుమారు {n}° వేడి పెరుగుతుంది.',
            you: 'మీరు', ago: '2 గం. క్రితం', now: 'ఇప్పుడు', inH: '+{n} గం.',
            speakMeet: 'వాతావరణం కదులుతోంది. {e}: {d}, గంటకు సుమారు {s} మైళ్ల వేగం. సుమారు {n} నిమిషాల్లో {p} దగ్గర మనం దానిలోకి చేరుతాం.',
            speakCatch: 'వాతావరణం కదులుతోంది. {e}: వెనక నుంచి, గంటకు సుమారు {s} మైళ్ల వేగం. సుమారు {n} నిమిషాల్లో మనల్ని చేరుతుంది.'
        }
    };
    const cwords = (lang) => CW[lang] || CW.en;

    // Up to three named places on each side, nearest first, at least `gap` miles apart, within `reach` miles.
    // Places marked `minor` (villages, county names) only fill gaps the towns leave.
    function corridorPick(places, mileNow, here, opts) {
        const o = Object.assign({ n: 3, gap: 10, reach: 90 }, opts || {});
        const pickSide = (list) => {
            const out = [];
            [list.filter((p) => !p.minor), list.filter((p) => p.minor)].forEach((pass) => pass.forEach((p) => {
                const d = Math.abs(p.mile - mileNow);
                if (out.length < o.n && d >= 4 && d <= o.reach && out.every((q) => Math.abs(q.mile - p.mile) >= o.gap)) out.push(p);
            }));
            return out.sort((a, b) => Math.abs(a.mile - mileNow) - Math.abs(b.mile - mileNow));
        };
        const sorted = places.slice().sort((a, b) => a.mile - b.mile);
        const behind = pickSide(sorted.filter((p) => p.mile < mileNow).reverse()).reverse();
        const ahead = pickSide(sorted.filter((p) => p.mile > mileNow));
        return [...behind.map((p) => Object.assign({ side: 'behind' }, p)), { name: '', mile: mileNow, lat: here[0], lng: here[1], side: 'here' },
            ...ahead.map((p) => Object.assign({ side: 'ahead' }, p))];
    }

    // Hourly weather at each corridor point from 3 hours ago to 9 hours ahead
    async function fetchSeries(points, fetchFn) {
        const f = fetchFn || fetch;
        const url = 'https://api.open-meteo.com/v1/forecast?' + [
            `latitude=${points.map((p) => p.lat.toFixed(4)).join(',')}`, `longitude=${points.map((p) => p.lng.toFixed(4)).join(',')}`,
            'hourly=temperature_2m,precipitation_probability,precipitation,snowfall,weather_code,wind_gusts_10m,visibility',
            'temperature_unit=fahrenheit', 'wind_speed_unit=mph', 'precipitation_unit=inch', 'timeformat=unixtime',
            'timezone=GMT', 'past_hours=3', 'forecast_hours=10'
        ].join('&');
        const res = await f(url);
        if (!res.ok) throw new Error(`Open-Meteo ${res.status}`);
        let data = await res.json();
        if (!Array.isArray(data)) data = [data];
        points.forEach((p, i) => {
            const hr = data[i] && data[i].hourly;
            p.series = !hr ? [] : hr.time.map((t, k) => {
                const v = (a) => (a && a[k] !== undefined && a[k] !== null ? a[k] : null);
                const h = { t: t * 1000, temp: v(hr.temperature_2m), pop: v(hr.precipitation_probability) || 0, precip: v(hr.precipitation) || 0,
                    snow: v(hr.snowfall) || 0, code: v(hr.weather_code) || 0, gust: v(hr.wind_gusts_10m) || 0, vis: v(hr.visibility) };
                h.cond = classify(h);
                return h;
            });
        });
        return points;
    }
    const at = (p, ms) => (p.series || []).find((h) => ms >= h.t && ms < h.t + 3600e3) || null;

    const EVENTS = {
        wet: (h) => WET.has(h.cond), dry: (h) => !WET.has(h.cond),
        snow: (h) => h.cond === 'snow' || h.cond === 'freezing', freeze: (h) => h.temp !== null && h.temp <= 32, wind: (h) => h.gust >= 40
    };
    // When the state switches on at this place (held for 2 hours, so a passing shower doesn't count)
    function switchOn(series, on) {
        for (let i = 1; i < series.length; i++) {
            if (on(series[i]) && !on(series[i - 1]) && (i === series.length - 1 || on(series[i + 1]))) return series[i].t;
        }
        return null;
    }

    // Fronts: things that switch on town after town. Returns [{ ev, speed, dir, trail, meet }] or { ev, wide }
    function fronts(cor, mileNow, mph, nowMs) {
        const out = [];
        const here = cor.find((p) => p.side === 'here');
        Object.keys(EVENTS).forEach((ev) => {
            const on = EVENTS[ev];
            const pts = cor.map((p) => ({ p, t: switchOn(p.series || [], on) })).filter((x) => x.t !== null);
            if (pts.length < 3) return;
            const X = pts.map((x) => x.p.mile);
            if (Math.max(...X) - Math.min(...X) < 20) return;
            // least squares: hours from now = a + b * mile
            const n = pts.length, Y = pts.map((x) => (x.t - nowMs) / 3600e3);
            const mx = X.reduce((s, v) => s + v, 0) / n, my = Y.reduce((s, v) => s + v, 0) / n;
            const sxx = X.reduce((s, v) => s + (v - mx) ** 2, 0), sxy = X.reduce((s, v, i) => s + (v - mx) * (Y[i] - my), 0);
            const syy = Y.reduce((s, v) => s + (v - my) ** 2, 0);
            const b = sxy / sxx, a = my - b * mx;
            const r2 = syy ? (sxy * sxy) / (sxx * syy) : 1;
            const trail = pts.slice().sort((p, q) => p.t - q.t).map((x) => ({ name: x.p.name, mile: x.p.mile, t: x.t, here: x.p.side === 'here' }));
            if (syy / n < 0.3 || Math.abs(b) < 1 / 150) {
                // something that happens everywhere at once is only news if it's still to come
                // (and clearing skies only if the car is in the rain now)
                const hn = here && at(here, nowMs);
                if (trail[0].t > nowMs - 30 * 60e3 && (ev !== 'dry' || (hn && WET.has(hn.cond)))) out.push({ ev, wide: true, t: trail[0].t, trail });
                return;
            }
            // a band that has already passed every town is history
            if (trail[trail.length - 1].t < nowMs - 30 * 60e3) return;
            if (r2 < 0.5) return;
            const speed = 1 / Math.abs(b);
            if (speed < 4) return;
            // b > 0: it reaches bigger mile numbers later, so it travels the way the car does
            const dir = b > 0 ? 'same' : 'toward';
            // when car and band are at the same mile: mileNow + mph*T = (T - a) / b
            let meet = null;
            const T = (a + b * mileNow) / (1 - b * mph);
            const h = here && at(here, nowMs);
            const inNow = h && on(h);
            // only trust the meeting point near the towns it was measured on
            const lo = Math.min(...X) - 40, hi = Math.max(...X) + 40, mm = mileNow + mph * T;
            if (!inNow && T > 0.05 && T < 6 && mm >= lo && mm <= hi) meet = { t: nowMs + T * 3600e3, mile: mileNow + mph * T, catches: dir === 'same' && speed > mph };
            out.push({ ev, speed: Math.max(5, Math.round(speed / 5) * 5), dir, trail, meet, r2 });
        });
        // "the clearing" only matters when it isn't just the rain front's tail on the same towns
        return out;
    }

    // The corridor in words: behind, here, ahead, then whatever is on the move
    function transform(cor, fr, nowMs, lang, nameAt) {
        const W = words(lang), C = cwords(lang);
        const nm = (p) => p.name || (nameAt && nameAt(p.mile)) || fill(W.mi, { m: Math.round(p.mile) });
        const GROUP = { clear: 'dry', partly: 'dry', cloudy: 'dry', drizzle: 'wet', rain: 'wet', heavy: 'wet' };
        const g = (c) => GROUP[c] || c;
        const lc = (c) => (lang === 'te' ? W.cond[c] : W.cond[c].toLowerCase());
        const change = (p, past, future) => {
            const h0 = at(p, nowMs - 2 * 3600e3), h1 = at(p, nowMs);
            let s = '';
            if (past && h0 && g(h0.cond) !== g(h1.cond)) s += fill(C.was, { c: lc(h0.cond) });
            if (future) {
                // a change counts when it holds for two hours (a dry hour inside a rain band isn't news)
                for (let k = 1; k <= 4; k++) {
                    const hk = at(p, nowMs + k * 3600e3), hn = at(p, nowMs + (k + 1) * 3600e3);
                    if (hk && g(hk.cond) !== g(h1.cond) && (!hn || g(hn.cond) === g(hk.cond))) {
                        // name a wet stretch by its worst hour
                        let c = hk.cond;
                        if (hn && g(hn.cond) === 'wet' && ['drizzle', 'rain', 'heavy'].indexOf(hn.cond) > ['drizzle', 'rain', 'heavy'].indexOf(c)) c = hn.cond;
                        s += fill(C.becomes, { c: lc(c), h: hourText(hk.t, lang) });
                        return s;
                    }
                }
                // same kind of weather, but rain getting heavier (or turning stormy) in the next 3 hours
                const RK = { drizzle: 1, rain: 2, heavy: 3, storm: 4 };
                if (RK[h1.cond]) {
                    for (let k = 1; k <= 3; k++) {
                        const hk = at(p, nowMs + k * 3600e3);
                        if (hk && (RK[hk.cond] || 0) >= RK[h1.cond] + 1) { s += hk.cond === 'storm' ? fill(C.becomes, { c: lc('storm'), h: hourText(hk.t, lang) }) : fill(C.heavier, { h: hourText(hk.t, lang) }); break; }
                    }
                }
            }
            return s;
        };
        const place = (p, past, future) => { const h1 = at(p, nowMs); return h1 ? `${nm(p)} ${lc(h1.cond)}${change(p, past, future)}` : ''; };
        const parts = [];
        const behind = cor.filter((p) => p.side === 'behind'), ahead = cor.filter((p) => p.side === 'ahead'), here = cor.find((p) => p.side === 'here');
        if (behind.length) parts.push(fill(C.behind, { l: behind.slice().reverse().map((p) => place(p, true, false)).filter(Boolean).join(' · ') }));
        const hn = here && at(here, nowMs);
        if (hn) parts.push(fill(C.here, { c: lc(hn.cond), t: Math.round(hn.temp), x: change(here, true, true) }));
        if (ahead.length) parts.push(fill(C.ahead, { l: ahead.map((p) => place(p, false, true)).filter(Boolean).join(' · ') }));
        fr.forEach((f) => {
            const e = C.ev[f.ev];
            if (f.wide) { parts.push(fill(C.wide, { e, h: hourText(f.t, lang) })); return; }
            const trail = f.trail.map((x) => fill(C.trail, { p: x.here ? C.you : (x.name || fill(W.mi, { m: Math.round(x.mile) })), h: hourText(x.t, lang) })).join(' → ');
            let s = fill(C.front, { e, d: C[f.dir], s: f.speed, trail });
            if (f.meet) {
                const n = Math.max(5, Math.round((f.meet.t - nowMs) / 60e3 / 5) * 5);
                const p = (nameAt && nameAt(f.meet.mile)) || fill(W.mi, { m: Math.round(f.meet.mile) });
                s += ' ' + fill(f.meet.catches ? C.catches : f.ev === 'dry' ? C.meetOut : C.meetIn, { n, p });
            }
            parts.push(s);
        });
        // temperature trend ahead over the next 3 hours
        const dT = ahead.map((p) => { const a0 = at(p, nowMs), a3 = at(p, nowMs + 3 * 3600e3); return a0 && a3 && a0.temp !== null && a3.temp !== null ? a3.temp - a0.temp : null; }).filter((v) => v !== null);
        if (dT.length) {
            const avg = dT.reduce((s, v) => s + v, 0) / dT.length;
            if (avg <= -4) parts.push(fill(C.colder, { n: Math.round(-avg) }));
            else if (avg >= 4) parts.push(fill(C.warmer, { n: Math.round(avg) }));
        }
        return parts.join(' ');
    }

    // Spoken heads-up for a band the car is about to meet (within 75 min), once per band
    function frontAnnouncements(fr, nowMs, said, lang, nameAt) {
        const C = cwords(lang), W = words(lang);
        const out = [];
        fr.forEach((f) => {
            if (!f.meet || f.wide || f.ev === 'dry') return;
            const mins = (f.meet.t - nowMs) / 60e3;
            const key = `front:${f.ev}:${Math.round(f.meet.mile / 30)}`;
            if (said[key] || mins > 75 || mins < 3) return;
            const n = Math.max(5, Math.round(mins / 5) * 5);
            const p = (nameAt && nameAt(f.meet.mile)) || fill(W.mi, { m: Math.round(f.meet.mile) });
            out.push({ key, type: `front-${f.ev}`, mile: f.meet.mile, stage: 'ahead', level: 'mid', text: fill(f.meet.catches ? C.speakCatch : C.speakMeet, { e: C.ev[f.ev], d: C[f.dir], s: f.speed, n, p }) });
        });
        return out;
    }

    root.WX = { corridorPick, fetchSeries, fronts, transform, frontAnnouncements, at, CW, sample, fetchForecast, fetchAlerts, hazards, summarize, announcements, hazardWords, hourText, classify, COND_ICON, WS, MI };
})(typeof window !== 'undefined' ? window : globalThis);

// ---------- In the app ----------
// Weather.start(ctx) while driving or looking at a trip. ctx gives: trip(), mile(), pointAtMile(m), nameAt(m),
// running(), speak(item) and render hooks. Refreshes every 10 minutes and whenever the car has moved 15 miles.
if (typeof window !== 'undefined') {
    window.Weather = {
        ctx: null, timer: null, busy: false, last: null, lastAt: 0, lastMile: -99, said: {}, tripId: '', track: [], queue: [],

        start(ctx) {
            this.ctx = ctx;
            const t = ctx.trip();
            if (!t) return;
            if (this.tripId !== t.id) {
                this.tripId = t.id;
                this.last = null;
                this.track = [];
                try { this.said = JSON.parse(localStorage.getItem(`rl_wx_said_${t.id}`) || '{}'); } catch (e) { this.said = {}; }
            }
            clearInterval(this.timer);
            this.timer = setInterval(() => this.tick(), 60e3);
            this.render();
            this.refresh(true);
        },
        stop() { clearInterval(this.timer); this.timer = null; },

        // Speed from the last 20 minutes of driving; the trip's planned average when parked or just started
        mph() {
            const t = this.ctx.trip();
            const plan = t && t.hours > 0 ? Math.min(70, Math.max(45, t.miles / t.hours)) : 60;
            const tr = this.track;
            if (tr.length < 2) return plan;
            const a = tr[0], b = tr[tr.length - 1];
            const hrs = (b.t - a.t) / 3600e3;
            if (hrs < 0.08) return plan;
            const v = (b.m - a.m) / hrs;
            return v > 25 ? Math.min(75, Math.max(35, v)) : plan;
        },
        onMove(mile) {
            const now = Date.now();
            this.track.push({ t: now, m: mile });
            this.track = this.track.filter((x) => now - x.t < 20 * 60e3);
            if (Math.abs(mile - this.lastMile) > 15 && !this.busy) this.refresh(false);
            else this.check();
        },
        tick() {
            if (Date.now() - this.lastAt > 10 * 60e3) this.refresh(false);
            else this.check();
        },

        async refresh(force) {
            const c = this.ctx;
            const t = c && c.trip();
            if (!t || this.busy || !t.miles) return;
            if (!force && typeof navigator !== 'undefined' && navigator.onLine === false) return;
            this.busy = true;
            this.render();
            const mile = c.mile();
            try {
                const pts = WX.sample(c.pointAtMile, mile, t.miles, this.mph(), Date.now(), { hours: 7 });
                await WX.fetchForecast(pts);
                const alerts = await WX.fetchAlerts(pts);
                // the corridor: 3 towns behind, the car, 3 towns ahead, from 2 hours ago to 4+ hours ahead
                const cd = c.corridor();
                const cor = WX.corridorPick(cd.places, mile, cd.here);
                await WX.fetchSeries(cor);
                this.last = { pts, alerts, hz: WX.hazards(pts, alerts), cor, fr: WX.fronts(cor, mile, this.mph(), Date.now()), at: Date.now(), mile };
                this.lastAt = Date.now();
                this.lastMile = mile;
                this.error = '';
            } catch (e) {
                this.error = String(e.message || e);
                this.lastAt = Date.now() - 8 * 60e3; // try again in ~2 minutes
            }
            this.busy = false;
            this.render();
            this.check();
        },

        // ETAs move as the car does: re-time the hazards from the latest fix, then speak what's due
        check() {
            const c = this.ctx;
            if (!this.last || !c || !c.running()) return;
            const mile = c.mile(), mph = this.mph(), now = Date.now();
            // an alert area we're already inside keeps counting until it ends (or the next refresh drops it)
            const hz = this.last.hz
                .filter((h) => h.mile > mile - 3 || (h.type === 'nws' && h.to > now))
                .map((h) => {
                    const drive = now + (Math.max(0, h.mile - mile) / mph) * 3600e3;
                    return Object.assign({}, h, { mile: h.type === 'nws' && h.mile < mile ? mile : h.mile, eta: h.alert ? Math.max(drive, h.alert.from) : drive });
                });
            // moving bands: re-time the meeting from where the car is now
            if (this.last.cor) this.last.fr = WX.fronts(this.last.cor, mile, mph, now);
            const items = WX.announcements(hz, now, mile, this.said, LANG, c.nameAt)
                .concat(this.last.fr ? WX.frontAnnouncements(this.last.fr, now, this.said, LANG, c.nameAt) : []);
            let spoke = 0;
            items.forEach((it) => {
                // the same kind of weather, said for a nearby spot in the last 45 minutes, isn't said again
                // (forecasts shift a few miles between refreshes)
                const dup = Object.values(this.said).some((x) => x.type === it.type && x.stage === it.stage && Math.abs(x.mile - it.mile) < 40 && now - x.at < 45 * 60e3);
                this.said[it.key] = Object.assign(this.said[it.key] || {}, { [it.stage]: now });
                this.said[`${it.key}#${it.stage}`] = { type: it.type, stage: it.stage, mile: it.mile, at: now };
                if (dup) return;
                // English copy for phones without a Telugu voice
                if (LANG === 'te') {
                    const en = String(it.key).startsWith('front:') ? WX.frontAnnouncements(this.last.fr, now, {}, 'en', c.nameAt)
                        : WX.announcements(hz.filter((h) => h.key === it.key), now, mile, {}, 'en', c.nameAt);
                    it.en = (en.find((x) => x.key === it.key && x.stage === it.stage) || {}).text;
                } else it.en = it.text;
                this.queue.push(it);
                spoke++;
            });
            if (items.length) {
                try { localStorage.setItem(`rl_wx_said_${this.tripId}`, JSON.stringify(this.said)); } catch (e) { /* private mode */ }
                this.render();
                if (spoke && navigator.vibrate) navigator.vibrate([200, 100, 200]);
                if (spoke) c.speak();
            }
        },
        // Towns across, hours down: 2 hours ago, now, +2 h, +4 h. The car's column is highlighted.
        renderGrid(cor, now) {
            const g = document.getElementById('wxCorridor');
            if (!g) return;
            g.innerHTML = '';
            if (!cor.length) return;
            const C = WX.CW[LANG] || WX.CW.en, W = WX.WS[LANG] || WX.WS.en;
            const BAD = ['drizzle', 'rain', 'heavy', 'freezing', 'snow', 'storm'];
            g.style.setProperty('--cols', cor.length);
            const cell = (cls, text) => { const d = document.createElement('div'); d.className = cls; if (text !== undefined) d.textContent = text; g.appendChild(d); return d; };
            cell('wx-g-corner');
            const m0 = this.last ? this.last.mile : 0;
            cor.forEach((p) => {
                const h = cell(`wx-g-head ${p.side}`, p.side === 'here' ? C.you : String(p.name).split(',')[0]);
                if (p.side !== 'here') h.title = `${p.name} · ${Math.round(Math.abs(p.mile - m0))} mi`;
            });
            [-2, 0, 2, 4].forEach((k) => {
                cell('wx-g-label', k < 0 ? C.ago : k === 0 ? C.now : C.inH.replace('{n}', k));
                cor.forEach((p) => {
                    const h = WX.at(p, now + k * 3600e3);
                    const risky = h && (h.gust >= 40 || (h.temp !== null && h.temp <= 34 && BAD.includes(h.cond)));
                    const d = cell(`wx-g-cell ${p.side}${k === 0 ? ' now' : ''}${h ? ` ${h.cond}` : ''}${risky ? ' bad' : ''}`);
                    if (!h) { d.textContent = '–'; return; }
                    d.appendChild(icon(WX.COND_ICON[h.cond] || 'cloud'));
                    const t = document.createElement('span');
                    t.textContent = h.temp === null ? '–' : `${Math.round(h.temp)}°`;
                    d.appendChild(t);
                    d.title = `${W.cond[h.cond]}, ${Math.round(h.temp)}°, ${h.pop}%${h.gust >= 30 ? `, ${Math.round(h.gust)} mph` : ''}`;
                });
            });
        },

        // app.js asks for the next spoken alert before the next story
        take() { return this.queue.shift() || null; },

        render() {
            const box = document.getElementById('wxCard');
            if (!box) return;
            const c = this.ctx;
            const t = c && c.trip();
            box.hidden = !t;
            if (!t) return;
            const L = this.last;
            const W = WX.WS[LANG] || WX.WS.en;
            const $ = (id) => document.getElementById(id);
            $('wxUpdated').textContent = this.busy ? (LANG === 'te' ? 'తాజా వాతావరణం తెస్తోంది...' : 'Checking the weather...')
                : L ? `${LANG === 'te' ? 'అప్‌డేట్' : 'Updated'} ${new Date(L.at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}` : '';
            $('wxRefresh').disabled = this.busy;
            if (!L) { $('wxSummary').textContent = this.error ? `${LANG === 'te' ? 'వాతావరణం అందలేదు' : "Couldn't get the weather"}: ${this.error}` : ''; return; }
            const now = Date.now();
            $('wxTransform').textContent = L.cor ? WX.transform(L.cor, L.fr || [], now, LANG, c.nameAt) : '';
            this.renderGrid(L.cor || [], now);
            $('wxSummary').textContent = WX.summarize(L.pts, L.hz, LANG, c.nameAt);
            const al = $('wxAlerts');
            al.innerHTML = '';
            L.hz.filter((h) => h.level !== 'low').forEach((h) => {
                const row = document.createElement('div');
                row.className = `wx-alert ${h.level}`;
                row.appendChild(icon(h.type === 'wind' ? 'wind' : h.type === 'fog' ? 'cloud-fog' : 'triangle-alert'));
                const tx = document.createElement('span');
                const where = c.nameAt(h.mile) || `${W.mi.replace('{m}', Math.round(h.mile))}`;
                tx.textContent = `${WX.hazardWords(h, LANG)} · ${where} · ${WX.hourText(h.eta, LANG)}`;
                if (h.alert) row.title = h.alert.short || h.alert.headline;
                row.appendChild(tx);
                al.appendChild(row);
            });
            const tl = $('wxTimeline');
            tl.innerHTML = '';
            L.pts.filter((p) => p.wx).forEach((p, i) => {
                const cell = document.createElement('div');
                cell.className = `wx-cell ${p.cond}${L.hz.some((h) => h.level === 'high' && Math.abs(h.mile - p.mile) < 1) ? ' bad' : ''}`;
                const tm = document.createElement('span');
                tm.className = 'wx-time';
                const r = new Date(Math.round(p.eta / 1800e3) * 1800e3);
                tm.textContent = i === 0 ? (LANG === 'te' ? 'ఇప్పుడు' : 'Now') : r.toLocaleTimeString([], { hour: 'numeric', minute: r.getMinutes() ? '2-digit' : undefined });
                const ic = icon(WX.COND_ICON[p.cond] || 'cloud');
                const tp = document.createElement('strong');
                tp.textContent = p.wx.temp === null ? '–' : `${Math.round(p.wx.temp)}°`;
                const nm = document.createElement('span');
                nm.className = 'wx-place';
                nm.textContent = c.nameAt(p.mile) || W.mi.replace('{m}', Math.round(p.mile));
                const ex = document.createElement('span');
                ex.className = 'wx-extra';
                ex.textContent = p.wx.pop >= 30 ? `${p.wx.pop}%` : p.wx.gust >= 30 ? `${Math.round(p.wx.gust)} mph` : W.cond[p.cond];
                cell.title = `${W.cond[p.cond]}, ${Math.round(p.wx.temp)}°, ${p.wx.pop}% · ${Math.round(p.mile)} mi`;
                cell.append(tm, ic, tp, ex, nm);
                tl.appendChild(cell);
            });
        }
    };
}
