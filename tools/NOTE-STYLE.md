# How a guide note should sound

Notes are heard in a moving car, once, and are not read. Write them for the ear.

1. **Open on something you can see or a hook.** A nickname, a landmark, or a puzzle in the name. Don't open with "Welcome to…" every time.
2. **One thread.** Pick the town's one story (coal, a road, a name, a famous person) and keep the 3-4 facts that serve it. Drop the rest.
2b. **Give the big picture.** Name what shaped the town and its region (coal, railroads, a treaty, migration, industry leaving, a university), and say where it stands today: what people do there now, and whether it is growing or shrinking. The listener should come away knowing why the place is the way it is. Hard history (riots, displacement) belongs in the note when it shaped the town. Tell it plainly and briefly.
3. **Two or three exact years at most.** Round the others ("in the 1830s", "a year later", "decades later").
4. **Short sentences.** Aim for under 20 words, and join them with plain links: "Then", "That's why", "Today", "Here's the twist".
5. **Work in both directions.** The same note plays going east and going west. Don't say "the river we just crossed" or "welcome to Illinois".
6. **End calmly.** One light closing line. Two exclamation marks per note at most.
7. **Only facts already sourced.** Rewriting for flow never adds new claims.
8. **Spell years out in English** ("eighteen fifty") and in words in Telugu, so the recorded voice reads them naturally.

Shape: hook → the town's story → the big picture (what shaped it) → today → a light close.

Length: about 70-150 words for a village or town, up to about 190 for a big city. Telugu notes follow the same rules in simple spoken Telugu.

## Research: more than one source

Wikipedia alone gives an encyclopedia entry. Before writing a stop, gather two or three sources with
`python tools/fetch-text.py <title or URL>` and look for the story a guide would tell:

- **HMdb.org** (historical markers): roadside text, often the local story Wikipedia leaves out.
- **State encyclopedias**, which cover small towns far better than Wikipedia: Kansapedia (kshs.org/kansapedia),
  Colorado Encyclopedia (coloradoencyclopedia.org), Encyclopedia of Arkansas (encyclopediaofarkansas.net),
  Handbook of Texas (tshaonline.org), State Historical Society of Missouri (historicmissouri.org), Encyclopedia of Oklahoma.
- **National Register nomination forms** (npgallery.nps.gov) for why a building matters.
- **The town's or county historical society page**; Atlas Obscura for quirky stories.

Keep the claims you use and where they came from in the trip's `sources.json` ({placeId: [url, ...]}).

## Write like a guide, not an encyclopedia

- **Write a route brief first.** Before the stops, list the trip's three or four threads (for example: the
  Santa Fe Trail, the Dust Bowl, the gold rush). Let stops lean on them and point back ("the same trail we
  met near Council Grove"), so the drive feels like one story.
- **Lead with the story, not an inventory.** Not "In Oakland stands the Moss House, a cottage built in…",
  but the man who built it, and why.
- **Pick one name.** Not four artists or four suburbs in a row; the one that matters, or "dozens of famous artists".
- **Look out the window.** Use what is actually there from the road: a river crossing, a grain elevator, the
  land flattening, mountains appearing. It still has to work in both directions.
- **Don't close every note with "Today it's…".** Close on an image, a small surprise, or the road ahead.
- **Vary the rhythm.** Mix a short sentence in with longer ones.
- **No brochure words:** nestled, vibrant, bustling, hidden gem, boasts, steeped in, testament to, quaint, must-see.
- **Thin villages** get two or three honest sentences, or one note for a stretch of small towns, rather than padding.
- **Telugu is a retelling, not a translation:** the same story, told the way you'd say it aloud in Telugu.

Check before recording: `python tools/check-notes.py --only <id> ... --hints`, then `python tools/render-voice.py --voices <dir> --lang all`.
