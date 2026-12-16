# Side Quest: AI video page

One topic in, one finished vertical video out, for [@find.sidequest](https://www.instagram.com/find.sidequest/).

**Niche:** one tiny real-life side quest per video, for people in their 20s who like loud socks and hate boring days.

## Run it

Needs Node 22+ and internet. ffmpeg installs with the project.

```
npm install
npm run make -- "wear your loudest socks"
```

The video is saved to `output/wear-your-loudest-socks.mp4` (1080x1920, 30 fps).

## How it works

| Step | File | What it does |
| --- | --- | --- |
| Script | `lib/script.mjs` | Reuses `scripts/<topic>.json` if it exists. For a new topic, an AI model writes 7 scenes: hook, problem, quest, payoff, call to action |
| Voice | `lib/voice.mjs` | Free Microsoft Edge voice, Indian English |
| Music | `lib/music.mjs` | An original beat made in code, quiet under the voice |
| Visuals | `lib/visuals.mjs` | Draws every frame: headline, animated sock, quest progress bar |
| Captions | `lib/visuals.mjs` | Big word-by-word captions, timed from each line's voice length |

The script for the sample video was written with Claude Code and saved in `scripts/`.

## Keys

None are needed for the sample. For new topics, put a free `GEMINI_API_KEY` in `.env` (see `.env.example`). Without one, the script step tries a free public model, which may be unavailable. `.env` is ignored by git.
