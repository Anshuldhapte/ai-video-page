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
| Script | `lib/script.mjs` | Reuses `scripts/<topic>.json` if it exists. For a new topic, an AI model writes 8 scenes and picks footage for each: hook, problem, quest, payoff, call to action |
| Voice | `lib/voice.mjs` | Free Microsoft Edge neural voice, with the exact time of every word |
| Music and sound | `lib/music.mjs` | Original lo-fi track, whooshes and footsteps made in code. The music dips when the voice speaks |
| Footage | `lib/footage.mjs` | Downloads real clips from Pexels, cuts them to the words and gives them one colour grade |
| Captions | `lib/captions.mjs` | Word-by-word captions synced to the voice |

## Footage credit

Clips are from [Pexels](https://www.pexels.com/license/), listed by id in `clips.json`. The people in them are stock models and do not endorse Side Quest.

The script for the sample video was written with Claude Code and saved in `scripts/`.

## Keys

None are needed. With a free `GEMINI_API_KEY` in `.env` (see `.env.example`), an AI model writes each new script. Without one, the pipeline tries a free public model, then falls back to a built-in story template, so the command still makes a video. `.env` is ignored by git.
