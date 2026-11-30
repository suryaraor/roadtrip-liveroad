// Stop tiles: the previous stop, the current one and the next one, under the map (driving app and /watch page).
// One tile is open at a time, showing its story and a Play button; tapping a folded tile opens it.
// On its own the current stop opens while the guide is telling it, and the next stop opens when the guide is quiet.
// The open tile's stop pulses on the map.
// Over each tile, a row of small icons: the highlights its story covers (railroad, Civil War, river...).
// More icons, more to see.

// Highlight topics, matched in the stop's English note (or the sheet's note). Order here doesn't matter:
// a stop's icons are listed in the order its story brings them up, so the first is what the story leads with.
const TOPICS = [
    { id: 'rail', ic: 'train-front', en: 'Railroad', te: 'రైలు మార్గం', re: /\brail(road|way)s?\b|\btrains?\b|\bdepot\b/ },
    { id: 'trail', ic: 'compass', en: 'Pioneer trails', te: 'పాత బాటలు', re: /santa fe|oregon trail|\btrails?\b|\bwagons?\b|pioneers?|lewis and clark|boone'?s lick|frontier|explorers?/ },
    { id: 'road', ic: 'route', en: 'Highway history', te: 'రహదారి చరిత్ర', re: /national road|route sixty-six|crossroads|truck stops?|highway built|cumberland road/ },
    { id: 'river', ic: 'anchor', en: 'River boats', te: 'నది పడవలు', re: /steamboat|keelboat|riverboat|\bbarges?\b|river port|ferr(y|ies)\b|\bboats?\b/ },
    { id: 'water', ic: 'waves', en: 'Rivers & springs', te: 'నదులు, బుగ్గలు', re: /\briver\b|\bcreek\b|\blake\b|\bsprings?\b|reservoir/ },
    { id: 'hills', ic: 'mountain', en: 'Hills, bluffs & caves', te: 'కొండలు, గుహలు', re: /\bbluffs?\b|\bhills\b|\bridge\b|\bvalley\b|\bcaves?\b/ },
    { id: 'nature', ic: 'tree-pine', en: 'Parks & nature', te: 'పార్కులు, ప్రకృతి', re: /state park|\bparks?\b|\bforests?\b|wildlife|\beagles?\b|nature|prairie/ },
    { id: 'native', ic: 'tent', en: 'Native history', te: 'స్థానిక ప్రజల చరిత్ర', re: /native american|\btribes?\b|osage|shawnee|\bmiami\b|\bsauk\b|\bkaw\b|\bkansa\b|delaware|\bmounds?\b|archaeolog|thousands? (of )?years ago|\bancient\b/ },
    { id: 'heritage', ic: 'flag', en: 'Immigrant roots', te: 'వలస వారసత్వం', re: /\bgerman|\birish\b|\bfrench\b|\bswiss\b|italian|immigra|scottish|welsh|\bdutch\b|\bczech|ukrain|from europe/ },
    { id: 'war', ic: 'swords', en: 'Civil War & battles', te: 'యుద్ధ చరిత్ర', re: /civil war|\bbattles?\b|\braid(s|ers|ed)?\b|guerrilla|\bsoldiers\b|\barmy\b|\btruce\b|\bwar of\b/ },
    { id: 'civic', ic: 'landmark', en: 'Capital & courthouse', te: 'పాలనా కేంద్రం', re: /\bcapital\b|capitol|courthouse|county seat|\bgovernors?\b/ },
    { id: 'people', ic: 'star', en: 'Famous people', te: 'ప్రముఖులు', re: /president|\bborn here\b|was born|nobel|\bfamous\b|astronaut|senator|\bhero\b/ },
    { id: 'historic', ic: 'castle', en: 'Historic buildings', te: 'చారిత్రక కట్టడాలు', re: /national register|historic (district|downtown|buildings?|homes?)|\bmansions?\b|\bmuseums?\b|\bfort\b|log cabin|covered bridge|landmark/ },
    { id: 'faith', ic: 'church', en: 'Churches & faith', te: 'చర్చిలు, విశ్వాసం', re: /\bchurch|lutheran|catholic|methodist|baptist|\bparish\b|\bmissions?\b|monaster|\bshakers?\b|quaker/ },
    { id: 'college', ic: 'graduation-cap', en: 'Colleges', te: 'కాలేజీలు', re: /\bcolleges?\b|universit|\bstudents\b|\bacademy\b|seminary/ },
    { id: 'words', ic: 'book-open', en: 'Writers & press', te: 'రచయితలు, పత్రికలు', re: /\bpoem|\bpoets?\b|newspaper|journalism|\bwriters?\b|\bauthors?\b|\bnovel/ },
    { id: 'music', ic: 'music', en: 'Music & arts', te: 'సంగీతం, కళలు', re: /\bmusic|concert|ragtime|\bjazz\b|\bblues\b|rock and roll|theat(er|re)|\bsongs?\b|\bartists?\b|painter/ },
    { id: 'festival', ic: 'ferris-wheel', en: 'Festivals & fairs', te: 'జాతరలు, పండుగలు', re: /festival|\bfairs?\b|parade|rodeo|carnival|homecoming/ },
    { id: 'sports', ic: 'trophy', en: 'Sports', te: 'క్రీడలు', re: /football|basketball|baseball|speedway|\bindy\b|indianapolis five hundred|olympi|champion|\bracing\b/ },
    { id: 'food', ic: 'utensils', en: 'Food', te: 'ఆహారం', re: /ice cream|barbecue|\bbbq\b|candy|bakery|\bpies?\b|popcorn|\bcheese\b|chili/ },
    { id: 'wine', ic: 'grape', en: 'Wine', te: 'వైన్', re: /vineyard|\bwines?\b|winer/ },
    { id: 'farm', ic: 'wheat', en: 'Farm country', te: 'వ్యవసాయం', re: /\bfarm|wheat|\bcorn\b|tobacco|\bgrain\b|\bcattle\b|\bhogs?\b|orchard|livestock/ },
    { id: 'industry', ic: 'factory', en: 'Industry', te: 'పరిశ్రమలు', re: /factor(y|ies)|\bplants?\b|manufactur|\bindustr|\bsteel\b|warehouse|\bmills?\b|silicon/ },
    { id: 'mining', ic: 'pickaxe', en: 'Mining, salt & oil', te: 'గనులు, ఉప్పు, నూనె', re: /\bmines?\b|mining|\bcoal\b|\bsalt\b|limestone|quarr|natural gas|\boil\b/ },
    { id: 'cars', ic: 'car', en: 'Cars', te: 'కార్లు', re: /\bcars?\b|automobile|auto plant|chrysler|general motors/ },
    { id: 'air', ic: 'plane', en: 'Aviation', te: 'విమానాలు', re: /airport|runway|\bplanes?\b|aviation|air force|\bflights?\b/ },
    { id: 'storm', ic: 'tornado', en: 'Storms & floods', te: 'తుఫానులు, వరదలు', re: /tornado|\bflood(s|ed|ing)?\b|blizzard/ },
    { id: 'fire', ic: 'flame', en: 'Great fire', te: 'పెద్ద అగ్ని ప్రమాదం', re: /\bfires?\b|\bburned\b|\bburnt\b/ }
];

const _hlCache = {};
// The highlights a stop's story covers, in the order it brings them up
function highlightsOf(p) {
    const text = String((typeof NOTES_EN !== 'undefined' && NOTES_EN[p.id]) || p.note || p.summary || '').toLowerCase();
    const key = `${text.length}:${text.slice(0, 40)}`;
    const c = _hlCache[p.id];
    if (c && c.key === key) return c.list;
    const list = TOPICS.map((t) => { const m = t.re.exec(text); return m ? { t, at: m.index } : null; })
        .filter(Boolean).sort((a, b) => a.at - b.at).map((x) => x.t);
    _hlCache[p.id] = { key, list };
    return list;
}
// The round icon for a stop: what its story leads with, else the icon for its kind (town, river...)
function topicIcon(p, fallback) {
    const h = highlightsOf(p);
    return h.length ? h[0].ic : fallback;
}

const StopTiles = {
    ctx: null,     // { places(), mile(), playing(), look(kind), map(), onPlay(p), refit() }
    pick: null,    // a tile the user opened: { id, key } (kept until what's playing or what's next changes)
    sig: '',
    focused: null, // the open tile's stop
    pulse: null,
    pulseId: '',

    init(ctx) { this.ctx = ctx; this.sig = ''; },

    // Which stops fill the three tiles. "Current" is the stop the guide is telling, else the last one reached.
    slots() {
        const c = this.ctx;
        const sorted = c.places().slice().sort((a, b) => a.mile - b.mile);
        const mile = c.mile(), playing = c.playing();
        let i = playing ? sorted.findIndex((p) => p.id === playing.id) : -1;
        if (i < 0) sorted.forEach((p, j) => { if (p.mile <= mile + 0.3) i = j; });
        return { prev: i > 0 ? sorted[i - 1] : null, cur: i >= 0 ? sorted[i] : null, next: sorted[i + 1] || null, playing, mile };
    },

    render() {
        const box = document.getElementById('stopTiles');
        if (!box || !this.ctx) return null;
        let s;
        try { s = this.slots(); } catch (e) { return null; } // no trip yet
        const key = `${s.playing ? s.playing.id : ''}|${s.next ? s.next.id : ''}`;
        if (this.pick && this.pick.key !== key) this.pick = null;
        const order = [['prev', s.prev], ['cur', s.cur], ['next', s.next]].filter((x) => x[1]);
        if (!order.length) { box.hidden = true; this.focused = null; return null; }
        box.hidden = false;
        const open = (this.pick && order.find((x) => x[1].id === this.pick.id))
            || order.find((x) => x[0] === (s.playing ? 'cur' : 'next')) || order.find((x) => x[0] === 'cur') || order[0];
        const sig = `${order.map((x) => x[0] + x[1].id).join()}|${open[1].id}|${LANG}|${key}`;
        if (sig !== this.sig) {
            this.sig = sig;
            box.innerHTML = '';
            order.forEach(([slot, p]) => box.appendChild(this.tile(slot, p, p === open[1], s)));
        }
        this.update(box, s);
        this.focused = open[1];
        this.pulseAt(open[1]);
        return open[1];
    },

    label(slot, p, s) {
        if (slot === 'prev') return T('tilePrev');
        if (slot === 'next') return T('nextStop');
        if (s.playing && s.playing.id === p.id) return T('nowPlayingLabel');
        return Math.abs(s.mile - p.mile) <= 1 ? T('tileHere') : T('tileLast');
    },

    milesText(p, mile) {
        const d = p.mile - mile;
        return Math.abs(d) <= 0.3 ? T('now') : d > 0 ? T('miLeft', { m: miles(d) }) : T('miBack', { m: miles(-d) });
    },

    tile(slot, p, isOpen, s) {
        const k = this.ctx.look(p.kind);
        const t = el('div', `stop-tile slot-${slot}${isOpen ? ' open' : ''}`);
        t.style.setProperty('--kind', k.color);
        t.dataset.id = p.id;
        t.dataset.slot = slot;
        const hl = highlightsOf(p);
        if (hl.length) {
            const row = el('div', 'stop-hl');
            row.setAttribute('aria-label', hl.map((h) => (LANG === 'te' ? h.te : h.en)).join(', '));
            hl.forEach((h) => {
                const c = el('span', 'stop-hl-ic');
                c.title = LANG === 'te' ? h.te : h.en;
                c.appendChild(icon(h.ic));
                row.appendChild(c);
            });
            t.appendChild(row);
        }
        const top = el('div', 'stop-top');
        const ic = el('span', 'stop-icon');
        ic.appendChild(icon(topicIcon(p, k.icon)));
        const info = el('div', 'stop-info');
        const lab = el('div', 'stop-label');
        lab.append(el('span', '', this.label(slot, p, s)), el('span', 'stop-miles'));
        const name = el('div', 'stop-name');
        const few = typeof HIGHLIGHTS !== 'undefined' && HIGHLIGHTS[p.id];
        name.append(el('strong', '', p.name), document.createTextNode(' '),
            el('span', 'stop-kind', few ? (LANG === 'te' ? few.te || few.en : few.en) : kindName(p.kind, k.one)));
        info.append(lab, name);
        if (slot === 'next') {
            const tr = el('div', 'stop-track');
            tr.appendChild(el('span', 'stop-fill'));
            info.appendChild(tr);
        }
        top.append(ic, info);
        t.appendChild(top);
        if (isOpen) {
            const n = noteFor(p);
            t.appendChild(el('p', 'stop-text', n.text));
            const playingThis = s.playing && s.playing.id === p.id;
            const b = el('button', 'stop-play');
            b.type = 'button';
            b.append(icon(playingThis ? 'rotate-ccw' : 'play'), el('span', '', T(playingThis ? 'playAgain' : 'playNow')));
            b.onclick = (e) => { e.stopPropagation(); this.ctx.onPlay(p); };
            t.appendChild(b);
        } else {
            t.setAttribute('role', 'button');
            t.tabIndex = 0;
            t.setAttribute('aria-label', `${this.label(slot, p, s)}: ${p.name}`);
            t.onclick = () => this.choose(p);
            t.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); this.choose(p); } };
        }
        return t;
    },

    // Miles and the progress bar change as we drive, without redrawing the tiles (keeps the story's scroll place)
    update(box, s) {
        box.querySelectorAll('.stop-tile').forEach((t) => {
            const p = [s.prev, s.cur, s.next].find((x) => x && x.id === t.dataset.id);
            if (!p) return;
            const m = t.querySelector('.stop-miles');
            if (m) m.textContent = this.milesText(p, s.mile);
            const f = t.querySelector('.stop-fill');
            if (f) {
                const from = s.cur ? s.cur.mile : 0;
                const span = p.mile - from;
                const frac = span > 0 ? Math.min(1, Math.max(0, (s.mile - from) / span)) : 1;
                f.style.width = `${(frac * 100).toFixed(1)}%`;
            }
        });
    },

    choose(p) {
        const s = this.slots();
        this.pick = { id: p.id, key: `${s.playing ? s.playing.id : ''}|${s.next ? s.next.id : ''}` };
        this.render();
        if (this.ctx.refit) this.ctx.refit();
    },

    // A pulsing ring on the map around the open tile's stop
    pulseAt(p) {
        const map = this.ctx.map && this.ctx.map();
        if (!map || typeof L === 'undefined' || !isFinite(p.lat) || !isFinite(p.lng)) return;
        if (this.pulse && !map.hasLayer(this.pulse)) { this.pulse = null; this.pulseId = ''; }
        if (this.pulse && this.pulseId === p.id) return;
        const color = this.ctx.look(p.kind).color;
        const ic = L.divIcon({ className: 'stop-pulse-wrap', html: `<span class="stop-pulse" style="--kind:${color}"></span>`, iconSize: [30, 30], iconAnchor: [15, 15] });
        if (!this.pulse) this.pulse = L.marker([p.lat, p.lng], { icon: ic, interactive: false, keyboard: false }).addTo(map);
        else { this.pulse.setLatLng([p.lat, p.lng]); this.pulse.setIcon(ic); }
        this.pulseId = p.id;
    }
};
