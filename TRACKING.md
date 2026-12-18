# Tracking: how plans stay current

One fact lives in one place. Read small things first. Open big things only when you need them.

| What | Where | Who updates it |
|---|---|---|
| The plan, its decisions, and what changed | the plan file (`docs/**/*PLAN*.md`) | the lane that changes it, in the same PR |
| Where each plan stands (one line each) | `docs/BOARD.md`, built on demand, not in git | `node scripts/plan-board.mjs` (or `node ~/.claude/skills/track/plan-board.mjs`) (no AI) |
| Where a session stopped | `/wrap-up` checkpoint (outside the repo) | the session, at its end |
| Rules and Chris's standing choices | memory + `CLAUDE.md` | as now |

## 1. The card (top of every active plan, under the title)

```markdown
<!-- card -->
**Status:** building | planned | blocked | paused | done | parked
**Done:** A0 (#604), A1 (#638)
**Now:** A2 fill from mail — lane `ask-a2`
**Next:** A3 ranking
**Blocked:** none
**Needs Chris:** none
**Switches:** HUB_ASK_FIRM off, HUB_ASK_FILL off
**Updated:** 2026-12-18 · Claude
<!-- /card -->
```

Rules:
- At most 12 lines. Point, do not copy. Use PR numbers and § numbers.
- `Done` keeps only the last 5 items. Older items go to the change log.
- `Needs Chris` is one short question, or `none`. The board collects these into one list.
- Write `(unverified)` after anything you did not check.
- No client names, party names, case content, or secrets. Other people read these files.

## 2. The change log (bottom of the plan)

```markdown
## Change log
<!-- newest first; one line each: date · what changed · why · who · link -->
- 2026-12-16 · A1 fill merged · first step of §8 · Claude · #638
- 2026-12-14 · D1–D6 decided · one firm index · Chris · §0
```

Add one line when:
- Chris decides or changes a decision (also update the decision table in the plan).
- The scope, the order, or a phase changes.
- A phase finishes, or work stops before the phase finishes (say where it stopped).
- An idea is dropped or parked (say why, so nobody suggests it again).

Do not add a line for each commit. The PR list already holds those.

## 3. When to update

- **Lane end** (each PR that moves a plan): update the card and add the change-log lines in the same PR. Then run `/wrap-up`. Do not commit `docs/BOARD.md`: it is git-ignored, so lanes never conflict on it.
- **Chris decides in chat:** the coordinator adds the change-log line, then updates the memory file as now.
- **Sweep:** run `node scripts/plan-board.mjs --print` and read the output. Fix each drift flag, or say why it stays.

## 4. Token rules

- Start with the board (`node scripts/plan-board.mjs --print`: one line per plan). Then read one card. Read the full plan only to change it.
- Never paste plan text into a checkpoint, a memory file, or a PR body. Link to it.
- Add a card to an old plan only when a lane next works on it. Do not fill in all plans at once.
