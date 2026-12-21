# Video

**Live: [terry-resume.github.io/Video-Editor](https://terry-resume.github.io/Video-Editor/)**

Plans a video edit. Paste a transcript, choose a length and style, and get cut points, captions, hooks and an export checklist.

Built with React and Vite. All people, games and numbers are fictional.

## The problem

A small studio's devlogs take hours to edit, mostly in deciding what to cut and which moments become short clips. That decision can be made from the transcript before anyone opens an editor.

## Who it's for

Whoever edits the studio's devlogs and trailers, often the community or marketing lead.

## Key product decisions

- **Plan, don't render.** It reads a transcript and returns cut points, chapters, clips, titles and captions. It never touches the video file.
- **Opens on a sample.** A first visit has the sample devlog filled in, so the plan is one click away.
- **Hand off to Social.** A finished plan becomes a post that is ready to schedule.

## What I left out

- Video processing and preview, which need far more than a static site.

## How I'd measure it

- Editing time per video, before and after.
- Share of suggested clips that get posted.

## What it shares

- Starts from items marked as in editing in Social
- A finished clip can be sent to Social as a post ready to schedule

It plans the edit and does not process video files. The planning logic is in `src/plan.js` and has its own tests.

## How the apps share data

This is one of twelve apps for Lantern Row Games, a fictional studio. They are all published under one address, so they share storage in the visitor’s browser. `studio/` answers `fetch('/api/…')` calls from that storage and tells every open tab when something changes. There is no server and no sign-in. Each visitor has their own copy of the data, and “Reset sample data” in the app menu restores the original.

Every repository carries the same `studio/` folder, so a change to it needs copying to the other eleven.

The twelve apps, with the repository each one lives in:

| App | Repository | What it does |
| --- | --- | --- |
| [Projects](https://terry-resume.github.io/PM-Tool/) | `PM-Tool` | Roadmap, Gantt, sprints, burndown and project health |
| [Calendar](https://terry-resume.github.io/Calendar-Scheduler/) | `Calendar-Scheduler` | Meetings, availability and time-zone-aware booking |
| [Documents](https://terry-resume.github.io/Document-Repo/) | `Document-Repo` | Design docs, policies and templates with a naming rule |
| [People](https://terry-resume.github.io/HR-Tool/) | `HR-Tool` | Roster, hiring, onboarding, agreements and compliance |
| [Assistant](https://terry-resume.github.io/Executive-Assistant/) | `Executive-Assistant` | Action items, and follow-ups pulled from meeting notes |
| [Job search](https://terry-resume.github.io/Job-Agent/) | `Job-Agent` | The candidate side of hiring: openings scored against a profile |
| **Video** (this app) | `Video-Editor` | Edit plans, clips and captions from a transcript |
| [Social](https://terry-resume.github.io/Social-Media-Dash/) | `Social-Media-Dash` | Content pipeline, schedule and reach |
| [Finance](https://terry-resume.github.io/burnrate-finance/) | `burnrate-finance` | Burn, runway, budget against actual, and what-if runway |
| [Analytics](https://terry-resume.github.io/prism-analytics/) | `prism-analytics` | Self-serve charts and reports |
| [AI quality](https://terry-resume.github.io/PRD/) | `PRD` | Tests and a ship gate for AI features |
| [Legal](https://terry-resume.github.io/Legal-Agent/) | `Legal-Agent` | A wording checklist for studio agreements |

Open any app and choose **How these apps connect** in the top bar for a three-step tour.

## Run it

```bash
npm install
npm run dev
npm test
npm run build
```

Run on its own, an app works with its own copy of the sample data. Pushing to `main` publishes the site through GitHub Actions.
