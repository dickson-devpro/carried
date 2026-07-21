@AGENTS.md

# Carried

## What this app is

Carried is an **anonymous peer-comfort app**. Strangers post things they're
carrying (a burden) or a moment of gratitude, under a made-up persistent name
(e.g. "Kind Compass") — never their real identity. Other strangers respond
with a short reaction (🫂 Hug, ❤️ Heart, 🤗 Care) or a kind reply.

Key concept: **"Today's Edition"**. Instead of an infinite scroll, people get
one curated, randomly-ordered daily batch of posts (capped at `EDITION_SIZE`
in `src/constants/posts.ts`) to read and respond to, plus an always-open
"Quiet Room" for giving comfort beyond the daily edition. Burden posts fade
away after 30 days — nothing is meant to be permanent or searchable later.

The full interactive spec (web prototype) lives at `docs/carried-final.jsx`.
Wireframes are at `docs/carried-wireframes.pdf`. Treat `carried-final.jsx` as
the source of truth for flows and copy when building the real Expo screens —
we are porting its behavior to React Native, not copying its DOM/CSS code
directly (it's `div`/`style` web code; the real app uses React Native
components and StyleSheet/theme.ts).

## Design tokens (extracted from docs/carried-final.jsx)

**Fonts** (need to be loaded via `expo-font` — not built into RN):
- `Quicksand` (600/700 weight) — headings, wordmark, big numbers
- `Nunito Sans` (400/600/700/800 weight) — body text, buttons, UI labels
- `Lora` (serif, italic for quotes) — the actual burden/gratitude post text, to feel more like a letter

**Color palette**
| Purpose | Color |
|---|---|
| App background | `#FAFAF7` (warm off-white, not pure white) |
| Primary text | `#26262E` |
| Secondary/muted text | `#9A9AA6`, `#8B8B97`, `#6B6B76` |
| Primary accent (buttons, links, "burden" mood) | `#6D93E4` → `#5A81D6` gradient |
| Gratitude / warm accent ("honey") | `#EFB75A` → `#E5A33C` gradient, border `#F3E2BC` |
| Sun/streak accent | `#EFA063` |
| Positive/comfort-given green | `#5F9E70`, `#6FAE7E` |
| Crisis-flow accent | `#EFA063` / border `#F2B27E` |
| Card border (default) | `#EFEFE9` |

Each user also gets a random pastel "aura" gradient (2 hex colors) as their
avatar — e.g. cool sky blues for a calmer burden, warm honey tones for
gratitude. There's no fixed avatar art, just gradients.

**Shape & spacing**
- Cards: `26px` border radius, `18px` padding, soft shadow `0 2px 14px rgba(38,38,46,0.045)`
- Pills/buttons/chips: fully round, `999px` radius
- Textareas/comments: `20px` radius
- Mobile-first max width: `430px` (this maps to phone screens, not desktop — good, since we're building for Expo Go on a phone)

## Rules for building this app

1. **Never collect real user identity.** No real names, no email/phone tied
   to posts, no precise location, nothing that could re-identify someone from
   their burden. Anonymous pseudonym + local device identity only.
2. **Explain every change in beginner terms.** The user is building their
   first app — when you make a change, say what file changed and *why*,
   avoiding unexplained jargon.
3. **Work in small steps the user can test on their phone.** Prefer one
   small, runnable change at a time (e.g. "one screen," "one component")
   over large multi-file changes, so it can be checked in Expo Go between
   steps rather than only at the end.

## Expo version note

See `AGENTS.md` — this project uses **Expo SDK 54** (deliberately three
versions behind the newest SDK 57, because the App Store's Expo Go build was
stuck on SDK 54 as of 2026-07-16 — see `AGENTS.md` for how that was verified
and the re-upgrade condition). Always check
https://docs.expo.dev/versions/v54.0.0/ before writing Expo API code, since
training knowledge may be stale, and expect some APIs (native tabs, theming)
to differ from what's described for later SDKs.
