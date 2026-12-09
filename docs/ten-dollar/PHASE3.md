# The $10 pass · Phase 3: retention

Phase 0 scored **Retention 3/5**. The audit found the brief's first ask already built: a **seeded Daily Tide** (one
trip per UTC day, the same wrecks, tiers and sea events for everyone; `src/game/daily.ts`), with a **streak** and a
**shareable emoji result** (Web Share, or the clipboard). This phase keeps that system and fills what was missing around
it, then adds achievements tied to the Discovery Catalog.

## Daily Tide: what changed

- **The share text links back to the game.** The result ended on the streak; a friend who saw it had nowhere to go. It
  now ends with the game's address.
- **The streak is shown honestly.** The harbor button showed the last streak even after a missed day. It now shows the
  live streak (today or yesterday played: alive; otherwise 0).
- **The streak is on the title screen.** Under *Continue Voyage*, once you have played a Daily Tide: "🔥 4-day streak ·
  today's tide is waiting: keep it alive" (or today's best once played).

## Honours: achievements from the Discovery Catalog

A new **Honours** tab in the Salvage Log, 19 honours, every one earned by filling the Catalog:

| Kind | Honours |
|---|---|
| Counts | First Find (1), Magpie (10), Collector (25), Curator (40), The Whole Salvage Log (all 55) |
| Every entry in a category | Treasure Hunter, Archaeologist, Historian, Marine Biologist, Wreck Diver, Cabinet of Curiosities, Keeper of Green |
| Rarity | Legend (a legendary), Every Legend, Epic Haul (every epic) |
| Sets | Set Piece (one set), Full House (every set) |
| Secret (shown as ??? until earned) | The Tidebreaker's Log (Phase 1's three pages), Nobody Planted It (the Last Summit's seedling) |

- Earning one shows a gold medal toast (*Honour earned · Magpie*); the tab shows each with its progress bar.
- The Salvage Log header counts them: "10 of 55 found · 1/7 sets · 4/19 honours".
- **Old saves:** honours are computed from the Catalog, so an existing voyage is credited with what it has already
  found on its first load, quietly (no burst of toasts). New finds after that announce themselves.
- No rewards are attached: honours sit beside the existing Collection Milestones (which pay gold and cosmetics), and
  no honour shares a name with a milestone.

## Checks

- `tests/honours.test.ts` (7): every honour earnable and Catalog-driven, every category covered, unique names (none
  equal to a milestone), count honours climb in order, an old save is credited once and never twice, the live streak,
  the share link.
- Browser (Playwright, 393×852): title streak line; an old save with 9 finds credited 3 honours silently; the 10th find
  announced *Magpie*; Honours tab; the Daily Tide card's share text ends with the link. 0 errors.
- New save field `honours` (defaults to empty through the existing migration; no version bump).
