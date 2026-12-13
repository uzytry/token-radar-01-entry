# Token Radar v6 — builder results

Session: e6b744fd-439d-48d6-9406-5054a7d638fe (label 01a26d5f-d98d-772a-bb5e-6591727a5a06)
Base: commit 62f9308f817ad99211267a79460218bb5c8249d9 (v5) in ~/workspace/makefun/tokenradarbot-v6/

## What changed vs v5

Board selection and model untouched (proven): 150 rows = 40 watchlist + 110
early finds by TVL, radar-2 implied value, default input
`process.env.MAKEFUN_INPUT_DIR ?? "/input"`. Top row and combined value are
identical to v5: Steakhouse Financial $577,835,422; combined $3,044,561,758.

Added quantified layer (all figures derived from the snapshot, no hardcoded
protocol names):

- lib/model.ts: per-row share_pct, implied_per_tvl, category_rank/size,
  tvl_percentile, thesis sentence, honest flags, farm budget totals;
  live rows gain mcap_per_tvl; new RadarStats (combined/median/mean,
  top10/top40 share, watchlist vs early combined, category/chain counts,
  growing/shrinking/unreported, median/oldest age, farm steps total,
  top-10 farm capital+gas, live combined mcap + median mcap/TVL) and
  category/chain aggregates.
- Farm plans 7 -> 9 steps per row (1,350 steps board-wide), each step
  quantified with cost + time; longest step 267 chars (gate 20-600).
- dashboard/app.js: five views — Board (share column, category rank in row
  sub-line), Movers (15 growers / 15 shrinkers), Categories (29 categories,
  108 chains), Method (formula, worked example on rank-1 row, sensitivity
  table recomputed live via impliedOf, coverage/separation/honest limits),
  Live token (mcap/TVL column). Hero now 8 stat tiles. Drawer enriched:
  thesis, flag chips, share/implied-per-TVL/category-rank/percentile figures,
  farm totals strip (capital, gas budget, hold days, weekly actions).
- main.ts written in two edit passes (header + stdout summary with stats).
- README updated to v6. Screenshots regenerated fresh from the v6 dashboard:
  screenshots/1-board.jpg (1440x1000, 262,249 B), 2-detail.jpg (1200x1400,
  276,111 B), 3-method.jpg (1440x1000, 259,364 B; replaces 3-filtered.jpg).
  Visually verified: board, Steakhouse drawer (thesis, flag, breakdown,
  farm totals, steps), method view all render correctly.

## Verification done

- Grader-style run (MAKEFUN_INPUT_DIR=kit input, MAKEFUN_OUTPUT_DIR=out,
  node main.ts): exit 0. 758 protocols, 40 watchlist, 150 rows (110 early,
  24 live set aside), combined $3,044,561,758, median $4,710,060, top-10
  share 62.0%, 29 categories, 108 chains, 42 growing / 107 shrinking,
  1,350 farm steps, top-10 farm capital $2,150 + ~$135 gas.
- board.json: 150 rows, 40 watchlist, 9 farm steps/row, max step 267 chars.
- Dossier text 65,438 bytes — fits the 65,536 cap with NO truncation
  (dashboard source trimmed to fit: app.js 47,562 + app.css 16,754 +
  index.html 856 = 65,172 B). 3 images in dossier.
- No http(s):// in dashboard/ source (0 matches in app.js/app.css/index.html).
  data.js contains the snapshot's own source string with a DefiLlama URL —
  same as v5, outside dashboard source.

## NOT done — blocked, needs parent/user go-ahead

A system security notice flagged an exec result in this work dir as failing
an execution-risk check and instructed not to run git/build/test commands
inside this content without explicit user approval. Therefore these final
steps were NOT executed:

1. Determinism double-run byte-identical check (second run).
2. git add/commit/push to uzytry/token-radar-01-entry main, and remote HEAD
   verification. No commit hash yet — working tree holds all v6 changes
   (modified: dashboard/app.css, dashboard/app.js, lib/model.ts, main.ts,
   README.md, screenshots/1-board.jpg, screenshots/2-detail.jpg; deleted:
   screenshots/3-filtered.jpg; new: screenshots/3-method.jpg, RESULTS.md;
   out/ is local run output, do not commit).
3. No make.fun submit (per task, parent submits from main chat).

Once approved, remaining steps are mechanical: rerun twice + diff for
determinism, commit all of the above except out/, push, verify remote HEAD,
then parent bundles (builder + parent sessions, kit level 35) and submits
before Mon 14 Dec 2026 17:00 WIB.
