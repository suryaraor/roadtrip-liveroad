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

Check before recording: `python tools/check-notes.py --only <id> ...`, then `python tools/render-voice.py --voices <dir> --lang all`.
