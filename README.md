# Roadtrip LiveRoad

A road-trip tour guide that rides along on your phone. You plan a trip once. While you drive, a friendly guide named Miles reads a short, fun story out loud each time you pass a town, a river or a roadside sight.

Static web app (HTML/CSS/JS) with a Google Sheet as the backend through a Google Apps Script web app. It's the same pattern as `ku-accomodation` and `isha-kc-volunteers`: JSONP reads, tabs created on first load, writes serialized with a script lock. Writes here are JSON POSTs because a trip is too big for a URL.

## What it does

- **Plan** any number of trips:
  - **Stops:** a start, an end, and any big cities you'll drive through. You can reorder or remove them, and search suggests places as you type.
  - **Interests:** history, Native American heritage, culture, historical events, interesting facts, local stories, inventions, famous businesses, food, nature and more. The guide leads with stories that match.
  - **Route and stops:** the app finds the driving route and every city, town, village, river crossing, museum, historic site and attraction near it. You review them on a map and untick anything to skip.
  - **Drive back:** "Also plan the drive back" saves the reverse trip too, with the same stops and notes. Any saved trip also has a **Plan the drive back** button.
- **Drive**:
  - **Start:** tap Start the trip and allow location. The screen stays on.
  - **Narration:** as you near each stop, the guide reads its note aloud. Stops ahead get a short lead so the story lands as you pass. When several are close together, villages give way to bigger stories.
  - **Controls:** replay, skip and mute. Up next shows distances, and "Already heard" keeps a list you can replay.
  - **Mid-route starts:** stops already behind you are skipped quietly. The trip is marked done near the end (or tap **Mark trip as done** on the Drive tab or the trip card; **Mark as not done** undoes it), and progress (last mile, played stops) is saved to the sheet.
  - **Demo drive:** plays the trip without GPS, so you can try it at home.
- **Weather ahead** (Drive tab, `weather.js`):
  - **How the weather is changing around you (the main idea):** the panel looks at the 3 towns behind the car, the car's own spot and the 3 towns ahead, from 2 hours ago to 4 hours ahead.
    - **Grid:** towns across, hours down, with your column highlighted, so you can see rain or cold moving along the road.
    - **In words:** what each town had 2 hours ago, what it has now, and what it turns into. For example: "Ahead: Vandalia cloudy → heavy rain by 12 PM", "here: drizzle → heavier by 1 PM", "ahead gets 6° colder over the next 3 hours".
    - **Moving weather:** when rain, snow, freezing air or strong gusts start town after town, the app works out the direction and speed. For example: "Strong gusts, coming toward you at about 20 mph: Vandalia ~5 PM → Greenville ~5 PM". It then says when you'll drive into it or out of it, and the guide speaks that about an hour ahead.
  - **Tell me the weather ahead:** a big button on the weather card, and a cloud button next to Replay, Skip and Mute.
    - **What it does:** takes a fresh GPS fix, finds the towns behind and ahead of that spot and fetches fresh weather. The guide then speaks a short briefing, interrupting any story, which plays right after.
    - **Who writes it:** when the sheet's backend has `ANTHROPIC_API_KEY`, Claude writes it from the weather facts only (`wxbrief` action), like a friend checking the radar. Otherwise the app uses its own conversational wording. It follows the language setting.
    - **Privacy:** the weather service gets your spot rounded to about half a mile, and Claude gets only town names.
  - **Timed forecast:** shows the forecast for each stretch of road at the hour you'll reach it, not the weather in each city right now. It checks points every 20–30 miles out to about 7 hours ahead. Arrival times come from your speed over the last 20 minutes, or the trip's average speed when you're parked.
  - **Summary:** says how the weather changes along the way. For example: "Rain ends near St. Louis around 3:30 PM. Temperatures drop from 47° to 38° by Boonville." It also lists the hazards: icy roads (34°F or colder with rain or snow), snow, freezing rain, thunderstorms, heavy rain, gusts of 40 mph or more, thick fog, and National Weather Service warnings and advisories.
  - **Automatic spoken alerts:** the guide says each alert before its next story and the phone vibrates.
    - Warnings, ice, snow and storms: first when they're up to 4 hours ahead, again about 20 minutes before you reach them, and once more when you're in them.
    - Heavy rain, wind, fog and advisories: about 90 minutes ahead.
    - Rain starting: about 45 minutes ahead.
    - Special Weather Statements: shown on screen only.
    - Each alert is said once per stage, even after a reload.
  - **Refresh:** every 10 minutes, after every 15 miles, or with the refresh button. Before you start, it shows what to expect if you leave now.
  - **Language:** Telugu or English, following the language setting.
  - **Sources:** [Open-Meteo](https://open-meteo.com) hourly forecast and [api.weather.gov](https://www.weather.gov/documentation/services-web-api) alerts. No keys needed. Alerts cover the US only.
  - **From the command line:** `node tools/weather-ahead.mjs --from "Indianapolis, IN" --to "Kansas City, MO" [--leave 2026-11-29T14:00] [--lang te] [--json]` prints the same summary, a mile-by-mile table and the hazards.
- **Road work ahead** (Drive tab, `roadwork.js`): work zones from the state transportation departments on the road still to drive, in your direction of travel.
  - **Planning:** the panel works before you start. Open a trip on the Drive tab to see every work zone on the way: the mile range, the nearest town, the highway, what's happening (lane closures, road closed, bridge work, a ramp) and how long it lasts. Zones starting in the next 24 hours show their start time.
  - **On the map:** each zone is a colored stretch of road. Red means road closed, orange means lane closures, and yellow means work nearby with lanes open.
  - **Spoken heads-up:** about 6 miles before a lane or road closure, the guide says where it is and how long it runs, before the next story, and the phone vibrates. Back-to-back zones are said once as one stretch. Ramps, rest areas, shoulder work and side roads are shown but not spoken.
  - **Refresh:** every 20 minutes, or with the refresh button.
  - **Sources:** the states' feeds in the federal [WZDx](https://datahub.transportation.gov) format. Missouri (MoDOT), Kansas (KDOT) and Indiana (INDOT) need no key. Illinois (IDOT) needs a free key from [wzad-idot.illinois.gov](https://wzad-idot.illinois.gov/cwz/api-key/), saved as the `IDOT_CWZ_KEY` script property.
  - **Backend:** the sheet's backend reads the feeds (`roadwork` action), because MoDOT's feed can't be read directly by a browser. Until the backend is redeployed with this version, the app reads Indiana's feed directly and says that the other states need the backend update. Run `testRoadwork()` in the Apps Script editor to check the feeds.
- **Recorded voice:** each guide note in `notes-en.json` and `notes-te.json` is pre-recorded with [Piper](https://github.com/rhasspy/piper), an open-source neural voice that runs offline. The voices are `en_US-lessac-high` for English and `te_IN-maya-medium` for Telugu, saved as `audio/<lang>/<place id>.mp3` (mono MP3, 32 kbps).
  - **Where the recordings live:** a Cloudflare R2 bucket, `roadtrip-audio`, served at https://audio.suryarao.in/ (`AUDIO_HOST` in `i18n.js`). USA Tour Guide plays them from there too. The MP3 files aren't in git, because there could be thousands of them; `audio/<lang>/index.json` (which clips exist) and `audio/r2-uploaded.json` (what's in the bucket) are.
  - **Playback:** the app plays the recording when there is one, and uses the phone's voice for anything else. It downloads the next 5 stops ahead of time, the speed slider still applies, and Telugu plays even on phones with no Telugu voice.
  - **Re-recording:** `pip install piper-tts`, download the `.onnx` voices from [rhasspy/piper-voices](https://huggingface.co/rhasspy/piper-voices), then run `python tools/render-voice.py --voices <folder>`, then `python tools/r2.py sync` to upload the new clips (needs `npm install -g wrangler` and `wrangler login`). Commit the index.json files and `audio/r2-uploaded.json`. It only re-records notes that changed, and the sync only uploads clips that changed. An edited note uses the phone's voice until it's re-recorded.
- **Works offline on the road**: trips are cached on the phone, and the voice is the phone's own speech engine. Map tiles and new notes need a connection.

## Guide notes

- **With Claude (best):** add `ANTHROPIC_API_KEY` to the Apps Script properties. The backend writes notes 8 at a time with `claude-opus-5-5` (low effort, structured JSON output, server-side refusal fallback). It saves them to the `Note` column, reuses them for every trip that passes the same place, and writes upcoming ones while you drive. Run `testGuide()` in the editor once to check the key.
- **Without a key:** the page builds a note from the Wikipedia summary with a friendly opener and closer.
- **By hand:** type any note into the sheet. A note that's already there is never overwritten.

## Sheet tabs (created on first load)

- `Trips`: one row per trip.
  - Columns: Name, Start, Via, End, Interests (`;`-separated), Miles, Drive Hours, Status (planned / active / done), Places, Notes Ready, Started/Finished At, Last Mile, Last Seen At, Return Of (the outbound trip for a drive back), Stops JSON, Route (encoded polyline), Deleted.
  - Type `yes` in Deleted to hide a trip.
- `Places`: one row per stop per trip, in road order.
  - Columns: Place ID (OpenStreetMap id), Name, Kind (city / town / village / river / history / museum / attraction / fun / view / nature), Mile, Off Route Miles, Lat, Lng, Population, Wikipedia, Summary, Note, Note Source, Include, Played At, Plays.
  - Set Include to `no` to skip a stop.

## Setup

1. **Create the sheet.** Make an empty Google Sheet.
2. **Add the backend.** Extensions > Apps Script, delete the default code, paste `apps-script.js`, save.
3. **Optional script properties.** Project Settings > Script properties:
   - `ANTHROPIC_API_KEY` for Claude-written notes.
   - `ACCESS_KEY` for a passphrase the page must send.
4. **Deploy.** Deploy > New deployment > Web app > Execute as: Me > Who has access: Anyone. Copy the `/exec` URL.
5. **Connect the page.** Paste the URL in Settings at the bottom of the Trips tab, once on each phone or computer (it's saved in that browser). Don't commit it to `common.js` in a public repo: anyone with the URL could read and edit your trips. If you must, set `ACCESS_KEY` too.
6. **Host it.** GitHub Pages (Settings > Pages > main branch). Location needs HTTPS, which Pages gives you.

After changing `apps-script.js`, use Deploy > Manage deployments > Edit > New version.

Prefill the plan form with a link: `?from=Kansas City, MO&via=St. Louis, MO&via=Indianapolis, IN&to=Columbus, OH&name=Thanksgiving drive`.

To try it locally: `python -m http.server 8765`, then open http://localhost:8765.

## Data sources (free, no keys)

- [Photon](https://photon.komoot.io) for place search.
- [OSRM](https://project-osrm.org) for the driving route.
- [Overpass API](https://overpass-api.de) for towns and sights from OpenStreetMap.
- Wikipedia and Wikidata for summaries.
- OpenStreetMap tiles through [Leaflet](https://leafletjs.com).
- State DOT work-zone feeds (WZDx) for road work. Illinois needs a free key.

The public Overpass servers can be slow at busy times. The app tries several, two queries at a time, and skips a stretch that keeps failing, then tells you so you can rebuild later.

## Notes

- **Screen and battery:** phones pause web pages when the screen turns off. Keep the app open with the screen on and the phone plugged in. The app asks the browser to keep the screen awake.
- **Safety:** the guide never asks the driver to look at anything. Passengers do the looking.
- **Privacy:** anyone with the link can read and edit trips unless you set `ACCESS_KEY`. Your live location stays on the phone. Only the last mile reached and which stops were played go to the sheet.
- **Look and feel:**
  - **Layout:** the same as the other projects: cream card on sand, Trirong headings and Inter body text, collapsible cards and chips.
  - **Colors:** highway-sign green with sunset orange.
  - **Icons:** [Lucide](https://lucide.dev) (ISC licence), in `icons.js`.
