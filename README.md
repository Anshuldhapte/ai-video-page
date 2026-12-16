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

## Daily schedule

`.github/workflows/daily.yml` runs every day at 9:00 AM India time. It takes the next topic from `topics.txt`, makes the video and commits it to `output/`. It can also be started by hand from the Actions tab. Posting to Instagram is done by hand.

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

None are needed. With a free `GEMINI_API_KEY` in `.env` (see `.env.example`), an AI model writes each new script. Without one, the pipeline tries a free public model, then falls back to a built-in story template, so the command still makes a video. `.env` is ignored by git.
