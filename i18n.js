// Language: Telugu by default for everyone (driver and anyone watching), English as an option in Settings.
// Guide notes in Telugu live in notes-te.json (keyed by Place ID); stops without one get a short Telugu note.

let LANG = (() => { try { return localStorage.getItem('rl_lang') || 'te'; } catch (e) { return 'te'; } })();
let NOTES_TE = {};

const STR = {
    en: {
        tagline: 'Your tour guide for every mile', trips: 'Trips', plan: 'Plan', drive: 'Drive',
        tripsHead: 'Your road trips', tripsSub: 'Tap a trip to see its stops, or start driving.',
        newTrip: 'Plan a new trip', settings: 'Settings', language: 'Language', voiceSpeed: 'Voice speed',
        testVoice: "Test the guide's voice", saveSync: 'Save & sync',
        driveEmpty: 'Pick a trip on the Trips tab and tap Start the trip.',
        gpsIdle: 'GPS starts with Start', guide: 'Your guide', ready: 'Ready when you are',
        readyText: "Tap Start. I'll talk whenever we're near a town, a river or something fun.",
        start: 'Start the trip', cont: 'Continue the trip', stop: 'Stop', demo: 'Demo drive (no GPS)',
        screenHint: 'Keep this screen on and the phone plugged in: phones pause web pages when the screen is off.',
        noSound: 'No sound? Tap to check', upNext: 'Up next', heard: 'Done', heardOne: 'heard', passed: 'passed', rerouting: 'We left the planned road. Finding the road from here...', rerouted: 'New road from here to {c}: {m} miles. Stops updated.', rerouteFail: "Couldn't plan the new road yet; will try again", newStops: 'Added {n} new stops on this road ({k} towns and cities).', share: 'Share the live drive',
        rwHead: 'Road work ahead', rwNote: 'Work zones from the state transportation departments on the road still ahead, in your direction. Lane and road closures are spoken about 6 miles before.',
        wxHead: 'Weather ahead', wxAlertName: 'Weather heads-up', wxNote: 'How the weather is moving across the 3 towns behind and ahead of you, and the forecast for each stretch at the time you get there. Alerts are spoken automatically.', wxOnWay: 'On your way (at the time you get there)', wxSpeak: 'Tell me the weather ahead', wxBriefing: 'Checking the weather around you...', wxBriefName: 'Weather around us', wxNoBrief: "Couldn't get the weather right now. Try again in a minute.",
        updateTowns: 'Update towns', townsLooking: 'Looking for towns on the road ahead…', townsNone: 'No new stops on the road ahead.', townsFail: "Couldn't reach the map servers. Try again in a few minutes.",
        changeDest: 'Change destination', destPh: 'New destination: an address or a city', destNamePh: 'Call it (optional), e.g. Home', destGo: 'Drive there', cancel: 'Cancel', destHint: 'The road ahead is planned again from where the car is now. The address stays on this phone and in your trip sheet; people on the live link see only the name.', destNone: 'Pick a place from the list first.',
        nextStop: 'Next stop', playNow: 'Play now', playAgain: 'Play again', tilePrev: 'Previous', tileHere: "You're here", tileLast: 'Just passed', miBack: '{m} mi back', playNowHint: 'Hear about it now', nowPlayingLabel: 'Now playing', miLeft: '{m} mi to go', viewAll: 'Whole trip', viewNext: 'Next stop',
        mile: 'Mile {m}', toGo: '{m} mi to {c}', noMore: 'No more stops on this trip.', now: 'right about now',
        inMi: 'in {m} mi', onRoad: 'On the road', done: 'Done', planned: 'Planned', lastSeen: 'Last seen at mile {m}',
        stops: '{n} stops', seeStops: 'See the stops', planBack: 'Plan the drive back', del: 'Delete',
        markDone: 'Mark trip as done', reopen: 'Mark as not done', markedDone: '"{t}" is marked as done.', reopened: '"{t}" is open again.', notSaved: "Couldn't reach the sheet; saved on this phone only.",
        hereWeGo: 'Here we go!', madeIt: 'You made it to {c}!',
        hello: "Hi there, I'm Miles, your guide from {a} to {b}. That's about {n} miles, and I've got stories for {k} stops along the way. Driver, you keep your eyes on the road, and I'll do the talking. Let's roll!",
        bye: "And that's a wrap! Welcome to {c}. {n} miles, {k} stories, and hopefully a few smiles. Thanks for riding with me. Stretch those legs, you earned it!",
        test: "Howdy! I'm Miles, your road-trip guide. Buckle up, grab a snack, and let's find some stories.",
        soundTest: 'Testing, testing. If you can hear me, the guide is ready to roll.',
        noTeVoice: '', shareNeedsSheet: 'Connect the Google Sheet in Settings first, so the watcher can follow along.',
        copied: 'Link copied. Send it to anyone who wants to ride along.',
        // watch page
        wTitle: 'Riding along', wListen: 'Tap to listen along', wListening: 'Listening along',
        wWaiting: 'Waiting for the car to start...', wSeen: 'Updated {t}', wAgo: '{n} min ago', wJust: 'just now', wOffline: 'offline', wReconnect: 'reconnecting...',
        wStale: "No update from the car's phone for {n} min. Its screen may be off; the map shows where it should be by now.", wStaleLong: "No update from the car's phone for {n} min. The app there needs to be open with the screen on.",
        wParked: 'The car is not on the road right now.', wFinished: 'They made it! The trip is done.',
        wBadLink: 'This link is missing the trip. Ask the driver to share it again.', wLoading: 'Loading the trip...',
        wOld: 'The guide last spoke about this stop:', wHint: 'Keep this page open to hear the guide at the same time as the car.'
    },
    te: {
        tagline: 'ప్రతి మైలుకీ మీ టూర్ గైడ్', trips: 'ప్రయాణాలు', plan: 'ప్లాన్', drive: 'డ్రైవ్',
        tripsHead: 'మీ రోడ్ ట్రిప్‌లు', tripsSub: 'ఆగే చోట్లు చూడటానికి ట్రిప్‌ను నొక్కండి, లేదా డ్రైవింగ్ మొదలుపెట్టండి.',
        newTrip: 'కొత్త ట్రిప్ ప్లాన్ చేయండి', settings: 'సెట్టింగ్‌లు', language: 'భాష', voiceSpeed: 'మాట వేగం',
        testVoice: 'గైడ్ గొంతు వినండి', saveSync: 'సేవ్ చేసి సింక్ చేయండి',
        driveEmpty: 'ప్రయాణాలు ట్యాబ్‌లో ఒక ట్రిప్ ఎంచుకుని "ప్రయాణం మొదలుపెట్టండి" నొక్కండి.',
        gpsIdle: 'Start నొక్కితే GPS మొదలవుతుంది', guide: 'మీ గైడ్', ready: 'నేను రెడీ!',
        readyText: 'Start నొక్కండి. ఊరు, నది, లేదా ఏదైనా సరదా చోటు దగ్గరకి రాగానే నేను మాట్లాడతాను.',
        start: 'ప్రయాణం మొదలుపెట్టండి', cont: 'ప్రయాణం కొనసాగించండి', stop: 'ఆపండి', demo: 'డెమో డ్రైవ్ (GPS లేకుండా)',
        screenHint: 'స్క్రీన్ ఆన్‌లో ఉంచండి, ఫోన్ ఛార్జింగ్‌లో పెట్టండి: స్క్రీన్ ఆఫ్ అయితే ఫోన్లు వెబ్ పేజీని ఆపేస్తాయి.',
        noSound: 'శబ్దం రావడం లేదా? ఇక్కడ నొక్కండి', upNext: 'తర్వాత వచ్చేవి', heard: 'పూర్తయినవి', heardOne: 'విన్నాం', passed: 'దాటేశాం', rerouting: 'ప్లాన్ చేసిన రోడ్డు వదిలేశాం. ఇక్కడి నుంచి దారి వెతుకుతున్నాం...', rerouted: 'ఇక్కడి నుంచి {c} కి కొత్త దారి: {m} మైళ్లు. స్టాప్‌లు మార్చాం.', rerouteFail: 'కొత్త దారి ఇంకా దొరకలేదు; మళ్ళీ ప్రయత్నిస్తాం', newStops: 'ఈ దారిలో {n} కొత్త స్టాప్‌లు చేర్చాం ({k} ఊళ్లు, నగరాలు).',
        share: 'లైవ్ డ్రైవ్ షేర్ చేయండి',
        rwHead: 'ముందు దారిలో రోడ్డు పనులు', rwNote: 'ముందు దారిలో, మీరు వెళ్లే వైపు, రాష్ట్ర రవాణా శాఖలు చెప్పిన రోడ్డు పనులు. లేన్ లేదా రోడ్డు మూసివేత ఉంటే సుమారు 6 మైళ్ల ముందే గైడ్ చెబుతుంది.',
        wxHead: 'ముందు దారిలో వాతావరణం', wxAlertName: 'వాతావరణ హెచ్చరిక', wxNote: 'మీ వెనక 3, ముందు 3 ఊళ్లలో వాతావరణం ఎలా కదులుతోందో, మీరు ఆ దారికి చేరే సమయానికి అక్కడ ఎలా ఉంటుందో ఇక్కడ చూడొచ్చు. హెచ్చరికలు గైడ్ తనంతట తానే చెబుతుంది.', wxOnWay: 'దారిలో (మీరు చేరే సమయానికి)', wxSpeak: 'ముందు దారి వాతావరణం చెప్పు', wxBriefing: 'మీ చుట్టూ వాతావరణం చూస్తోంది...', wxBriefName: 'మన చుట్టూ వాతావరణం', wxNoBrief: 'ఇప్పుడు వాతావరణం అందలేదు. ఒక నిమిషం తర్వాత మళ్ళీ ప్రయత్నించండి.',
        updateTowns: 'ఊర్లు అప్‌డేట్ చేయండి', townsLooking: 'ముందు దారిలో ఊర్లు వెతుకుతున్నాం…', townsNone: 'ముందు దారిలో కొత్త చోట్లు లేవు.', townsFail: 'మ్యాప్ సర్వర్లు దొరకలేదు. కొన్ని నిమిషాల తర్వాత మళ్ళీ ప్రయత్నించండి.',
        changeDest: 'గమ్యం మార్చండి', destPh: 'కొత్త గమ్యం: చిరునామా లేదా ఊరు', destNamePh: 'దీనికి ఒక పేరు (ఐచ్ఛికం), ఉదా. ఇల్లు', destGo: 'అక్కడికి వెళ్దాం', cancel: 'రద్దు', destHint: 'కారు ఇప్పుడు ఉన్న చోటు నుంచి ముందు దారిని మళ్ళీ ప్లాన్ చేస్తాం. చిరునామా ఈ ఫోన్‌లో, మీ ట్రిప్ షీట్‌లో మాత్రమే ఉంటుంది; లైవ్ లింక్ చూసేవాళ్లకు పేరు మాత్రమే కనిపిస్తుంది.', destNone: 'ముందు జాబితా నుంచి ఒక చోటు ఎంచుకోండి.',
        nextStop: 'తదుపరి ఆగే చోటు', playNow: 'ఇప్పుడే విను', playAgain: 'మళ్ళీ విను', tilePrev: 'ఇంతకు ముందు', tileHere: 'ఇక్కడే ఉన్నాం', tileLast: 'ఇప్పుడే దాటాం', miBack: '{m} మైళ్ల వెనక', playNowHint: 'ఈ ఊరి గురించి ఇప్పుడే వినండి', nowPlayingLabel: 'ఇప్పుడు వింటున్నది', miLeft: 'ఇంకా {m} మైళ్లు', viewAll: 'మొత్తం ప్రయాణం', viewNext: 'తదుపరి చోటు',
        mile: 'మైలు {m}', toGo: '{c}కి ఇంకా {m} మైళ్లు', noMore: 'ఈ ప్రయాణంలో ఇంకా ఆగే చోట్లు లేవు.', now: 'ఇప్పుడే',
        inMi: '{m} మైళ్లలో', onRoad: 'రోడ్డు మీద', done: 'పూర్తయింది', planned: 'ప్లాన్ చేశారు',
        lastSeen: 'చివరిసారి మైలు {m} దగ్గర', stops: '{n} చోట్లు', seeStops: 'ఆగే చోట్లు చూడండి',
        planBack: 'తిరుగు ప్రయాణం ప్లాన్ చేయండి', del: 'తొలగించండి',
        markDone: 'ప్రయాణం పూర్తయినట్లు గుర్తించండి', reopen: 'పూర్తి కాలేదని మార్చండి', markedDone: '"{t}" పూర్తయినట్లు గుర్తించాం.', reopened: '"{t}" మళ్ళీ తెరిచాం.', notSaved: 'షీట్ అందలేదు; ఈ ఫోన్‌లో మాత్రమే సేవ్ అయింది.',
        hereWeGo: 'పదండి, బయల్దేరుదాం!', madeIt: '{c} చేరుకున్నారు!',
        hello: 'నమస్కారం! నేను మైల్స్, {a} నుంచి {b} వరకు మీ గైడ్‌ని. దాదాపు {n} మైళ్ల దారి, దారిలో {k} చోట్ల గురించి కథలు చెప్తాను. డ్రైవర్ గారూ, మీ కళ్లు రోడ్డు మీదే ఉంచండి, మాటలు నేను చూసుకుంటాను. పదండి, బయల్దేరుదాం!',
        bye: 'అయిపోయింది! {c}కి స్వాగతం. {n} మైళ్లు, {k} కథలు, కొన్ని నవ్వులు కూడా. నాతో ప్రయాణించినందుకు ధన్యవాదాలు. కాళ్లు కాస్త చాపుకోండి, మీరు సంపాదించుకున్నారు!',
        test: 'నమస్కారం! నేను మైల్స్, మీ రోడ్ ట్రిప్ గైడ్‌ని. సీట్ బెల్ట్ పెట్టుకోండి, స్నాక్స్ తీసుకోండి, కథలు వెతుకుదాం పదండి.',
        soundTest: 'టెస్టింగ్, టెస్టింగ్. నా మాట మీకు వినిపిస్తే, గైడ్ రెడీ.',
        noTeVoice: 'ఈ ఫోన్‌లో తెలుగు వాయిస్ లేదు, అందుకే గైడ్ ఇంగ్లీషులో మాట్లాడుతుంది. Android: Settings > Text-to-speech > Google > Telugu ఇన్‌స్టాల్ చేయండి.',
        shareNeedsSheet: 'ముందు సెట్టింగ్‌లలో Google Sheet కనెక్ట్ చేయండి, అప్పుడే చూసేవాళ్లు ఫాలో అవ్వగలరు.',
        copied: 'లింక్ కాపీ అయింది. మీతో పాటు ప్రయాణించాలనుకునే వాళ్లకి పంపండి.',
        wTitle: 'మీతో పాటు ప్రయాణం', wListen: 'వినడానికి ఇక్కడ నొక్కండి', wListening: 'వింటున్నారు',
        wWaiting: 'కారు బయల్దేరడం కోసం ఎదురుచూస్తున్నాం...', wSeen: '{t} అప్‌డేట్ అయింది', wAgo: '{n} నిమిషాల క్రితం',
        wJust: 'ఇప్పుడే', wOffline: 'కనెక్షన్ లేదు', wReconnect: 'మళ్ళీ కలుపుతున్నాం...', wParked: 'కారు ఇప్పుడు రోడ్డు మీద లేదు.', wStale: 'కారులోని ఫోన్ నుంచి {n} నిమిషాలుగా అప్‌డేట్ రాలేదు. దాని స్క్రీన్ ఆఫ్ అయి ఉండొచ్చు; ఈపాటికి కారు ఎక్కడ ఉండాలో మ్యాప్ చూపిస్తోంది.', wStaleLong: 'కారులోని ఫోన్ నుంచి {n} నిమిషాలుగా అప్‌డేట్ రాలేదు. అక్కడ యాప్ తెరిచి, స్క్రీన్ ఆన్‌లో ఉంచాలి.', wFinished: 'చేరుకున్నారు! ప్రయాణం పూర్తయింది.',
        wBadLink: 'ఈ లింక్‌లో ట్రిప్ లేదు. డ్రైవర్‌ని మళ్ళీ షేర్ చేయమనండి.', wLoading: 'ట్రిప్ లోడ్ అవుతోంది...',
        wOld: 'గైడ్ చివరిగా మాట్లాడింది ఈ చోటు గురించి:', wHint: 'కారులో ఉన్నవాళ్లతో పాటే గైడ్ మాటలు వినాలంటే ఈ పేజీని తెరిచే ఉంచండి.'
    }
};

const KIND_TE = {
    city: 'నగరం', town: 'పట్టణం', village: 'గ్రామం', river: 'నది దాటుతున్నాం', history: 'చరిత్ర', museum: 'మ్యూజియం',
    attraction: 'ఆకర్షణ', fun: 'సరదా చోటు', view: 'వ్యూ పాయింట్', nature: 'ప్రకృతి'
};

function T(key, vars) {
    const s = (STR[LANG] && STR[LANG][key] !== undefined ? STR[LANG][key] : STR.en[key]) || '';
    return s.replace(/\{(\w+)\}/g, (m, k) => (vars && vars[k] !== undefined ? vars[k] : m));
}

// The English line, used when the phone has no Telugu voice
function englishOf(key, vars) {
    return STR.en[key].replace(/\{(\w+)\}/g, (m, k) => (vars && vars[k] !== undefined ? vars[k] : m));
}

function setLang(l) {
    LANG = l === 'en' ? 'en' : 'te';
    try { localStorage.setItem('rl_lang', LANG); } catch (e) { /* private mode */ }
    document.documentElement.lang = LANG;
    applyI18n();
    if (window.Weather) Weather.render();
    if (typeof Roadwork !== 'undefined') Roadwork.render();
}

// Static text: elements with data-i18n="key" get their text replaced (icons inside are kept)
function applyI18n() {
    document.documentElement.lang = LANG;
    document.querySelectorAll('[data-i18n]').forEach((e) => {
        const text = T(e.dataset.i18n);
        const svg = e.querySelector(':scope > svg');
        e.textContent = '';
        if (svg) e.append(svg, document.createTextNode(` ${text}`));
        else e.textContent = text;
    });
}

function kindName(kind, english) {
    return LANG === 'te' ? (KIND_TE[kind] || KIND_TE.attraction) : english;
}

// Guide notes published with the site: Telugu for every stop, plus English notes that were researched
// further on the road (they replace the sheet's note). Re-read every 5 minutes, so an open page picks up
// newly enriched notes without a reload.
let NOTES_EN = {};
let HIGHLIGHTS = {};
// Pre-recorded notes (tools/render-voice.py): { en: { placeId: hash }, te: {...} } -> audio/<lang>/<id>.mp3
let AUDIO = { en: {}, te: {} };
let AUDIO_BASE = '';   // '../' on the /watch page, so clip URLs point at the app's audio/ folder
// Where the clips themselves are served from: the R2 bucket behind audio.suryarao.in (tools/r2.py), same audio/<lang>/<id>.mp3
// paths. Empty = this site's own audio/ folder. The index.json files that list the clips always stay with the site.
const AUDIO_HOST = 'https://pub-a7bf26961d4347d4b19c5c7558b5675d.r2.dev/';   // temporary r2.dev address until audio.suryarao.in is set up
// a few words per stop for the "Next stop" bar: { id: { en, te } } (HIGHLIGHTS, above)

// Map view switch (button on the map): "next" = zoomed in on the car and the next stop, kept in view as we drive;
// "all" = the whole trip. Dragging the map pauses the automatic zoom until the button is tapped again.
const MapView = {
    mode: (() => { try { return localStorage.getItem('rl_mapview') || 'next'; } catch (e) { return 'next'; } })(),
    free: false,
    fitted: '',
    last: null,

    attach(map) {
        if (!map || map._viewBtn || typeof L === 'undefined') return;
        const Ctl = L.Control.extend({
            options: { position: 'topright' },
            onAdd: () => {
                const b = L.DomUtil.create('button', 'map-view-btn');
                b.type = 'button';
                L.DomEvent.disableClickPropagation(b);
                b.onclick = () => {
                    this.mode = this.mode === 'next' ? 'all' : 'next';
                    try { localStorage.setItem('rl_mapview', this.mode); } catch (e) { /* private mode */ }
                    this.free = false;
                    this.fitted = '';
                    if (this.last) this.apply(...this.last);
                    else this.label(b);
                };
                return b;
            }
        });
        // Language switch beside it: Telugu <-> English, same as the Language setting
        const Lang = L.Control.extend({
            options: { position: 'topright' },
            onAdd: () => {
                const b = L.DomUtil.create('button', 'map-view-btn lang-btn');
                b.type = 'button';
                L.DomEvent.disableClickPropagation(b);
                b.onclick = () => {
                    const sel = document.getElementById('langSelect');
                    const to = LANG === 'te' ? 'en' : 'te';
                    if (sel) { sel.value = to; sel.dispatchEvent(new Event('change')); } else setLang(to);
                    this.fitted = this.mode === 'all' ? 'all' : this.fitted;
                    this.labelLang(b);
                    this.label(map._viewBtn);
                };
                return b;
            }
        });
        map._langBtn = new Lang().addTo(map).getContainer();
        this.labelLang(map._langBtn);
        map._viewBtn = new Ctl().addTo(map).getContainer();
        map.on('dragstart', () => { this.free = true; this.label(map._viewBtn); });
        this.label(map._viewBtn);
    },

    labelLang(b) {
        if (!b) return;
        b.innerHTML = '';
        [['te', 'తెలుగు'], ['en', 'English']].forEach(([k, t]) => b.appendChild(el('span', LANG === k ? 'on' : '', t)));
        b.setAttribute('aria-label', LANG === 'te' ? 'Switch to English' : 'తెలుగుకి మార్చండి');
    },

    // The button says what a tap will show
    label(b) {
        if (!b) return;
        b.innerHTML = '';
        const toAll = this.mode === 'next' && !this.free;
        b.append(icon(toAll ? 'route' : 'navigation'), document.createTextNode(` ${T(toAll ? 'viewAll' : 'viewNext')}`));
        b.setAttribute('aria-pressed', String(this.mode === 'next'));
    },

    apply(map, car, next, routeBounds) {
        if (!map) return;
        this.last = [map, car, next, routeBounds];
        this.attach(map);
        this.label(map._viewBtn);
        this.labelLang(map._langBtn);
        if (this.free) return;
        if (this.mode === 'next' && car && next) {
            map.fitBounds(L.latLngBounds([car, [next.lat, next.lng]]), { padding: [44, 44], maxZoom: 14, animate: this.fitted === 'next' });
            this.fitted = 'next';
        } else if (routeBounds && this.fitted !== 'all') {
            map.fitBounds(routeBounds, { padding: [16, 16] });
            this.fitted = 'all';
        }
    }
};
async function loadTeluguNotes(base) {
    AUDIO_BASE = base || '';
    const get = async (f) => {
        const r = await fetch(`${base || ''}${f}?t=${Math.floor(Date.now() / 60000)}`, { cache: 'no-store' });
        return r.ok ? r.json() : null;
    };
    try { NOTES_TE = (await get('notes-te.json')) || NOTES_TE; } catch (e) { /* offline: the Telugu template still works */ }
    try { NOTES_EN = (await get('notes-en.json')) || NOTES_EN; } catch (e) { /* none yet */ }
    try { HIGHLIGHTS = (await get('highlights.json')) || HIGHLIGHTS; } catch (e) { /* none yet */ }
    for (const l of ['en', 'te']) { try { AUDIO[l] = (await get(`audio/${l}/index.json`)) || AUDIO[l]; } catch (e) { /* no recordings */ } }
    if (!loadTeluguNotes.timer) {
        loadTeluguNotes.timer = setInterval(() => {
            if (document.visibilityState === 'visible') loadTeluguNotes(base);
        }, 5 * 60000);
    }
}

const TE_OPEN = {
    city: ['పెద్ద నగరం వచ్చేసింది! ఇది {n}.', 'అందరికీ నమస్కారం, ఇది {n} నగరం.'],
    town: ['ఇదిగో {n} పట్టణం వస్తోంది.', '{n} కి ఒక హాయ్ చెప్పండి!'],
    village: ['కన్ను మూసి తెరిచేలోపు దాటేస్తాం: ఇది {n}.', 'చిన్న ఊరు, పెద్ద మనసు: {n}.'],
    river: ['బ్రిడ్జ్ టైమ్! మనం {n} దాటుతున్నాం.', 'కింద నీళ్లు, పైన మన కారు: ఇది {n}.'],
    museum: ['దగ్గర్లోనే {n} ఉంది, చరిత్ర ఇష్టపడేవాళ్ల కోసం.'],
    fun: ['దగ్గర్లో ఒక సరదా చోటు: {n}!'],
    view: ['ప్యాసింజర్లూ, చూడండి: {n}.'],
    history: ['రోడ్డు పక్కన కొంచెం చరిత్ర: {n}.'],
    nature: ['ప్రకృతి బ్రేక్: దగ్గర్లో {n} ఉంది.'],
    attraction: ['దారిలో ఒక విశేషం: {n}.']
};
const TE_CLOSE = ['డ్రైవర్ గారూ, కళ్లు రోడ్డు మీదే!', 'ఇంకో మైలు, ఇంకో కథ.', 'స్నాక్స్ ఆప్షనల్, నవ్వులు తప్పనిసరి!', 'పదండి, ముందుకు సాగుదాం.'];

function teluguTemplate(p) {
    const kind = TE_OPEN[p.kind] ? p.kind : 'attraction';
    const h = typeof hashOf === 'function' ? hashOf(String(p.id)) : 0;
    const open = TE_OPEN[kind][h % TE_OPEN[kind].length].replace('{n}', p.name);
    const pop = p.population > 0 ? `ఇక్కడ దాదాపు ${Number(p.population).toLocaleString('en-IN')} మంది ఉంటారు.` : '';
    return [open, pop, TE_CLOSE[h % TE_CLOSE.length]].filter(Boolean).join(' ');
}

// What the guide says for a stop, in the chosen language: { text, lang }
// `audio` is the pre-recorded clip of exactly this note, when there is one
function noteFor(p) {
    // a clip counts only while the note is the one it was recorded from (an edited note waits for a new recording)
    const clip = (l) => {
        const c = AUDIO[l] && AUDIO[l][p.id], note = (l === 'te' ? NOTES_TE : NOTES_EN)[p.id];
        return c && c.h && note && c.n === note.length ? `${AUDIO_HOST || AUDIO_BASE}audio/${l}/${p.id}.mp3?h=${c.h}` : '';
    };
    const en = NOTES_EN[p.id] || p.note || (typeof templateNote === 'function' ? templateNote(p) : p.name);
    if (LANG !== 'te') return { text: en, lang: 'en', en, audio: NOTES_EN[p.id] ? clip('en') : '' };
    return { text: NOTES_TE[p.id] || teluguTemplate(p), lang: 'te', en, audio: NOTES_TE[p.id] ? clip('te') : '' };
}
