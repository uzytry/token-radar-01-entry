// The token radar's model (radar-2): one snapshot of the protocol universe in, one ranked board out.
//
// The board covers every slug in the snapshot's watchlist (the floor, never a ceiling) and adds the
// early radar: pre-token protocols below the watchlist floor, by TVL. A protocol is pre-token when its
// index entry records no token (no market cap, no CoinGecko id, no symbol); the snapshot's live-token
// protocols are kept apart and shown with the market's own values, never mixed into the ranked board.
//
// The watchlist's own exclusion rule is applied to the early rows too: no CEX, no Bridge or Canonical
// Bridge, no Liquid Staking, Liquid Restaking or Restaked BTC, no versioned pool (a name ending in V2,
// v2 or 2.0) and no name carrying the whole word wrapped, staked or staking. A wrapped or staked
// product of a token that already trades is not a protocol still waiting on a launch of its own, so it
// never ranks here; the watchlist rows themselves are always kept, whatever their category.
//
// Implied value follows only from the snapshot's own figures:
//
//   base         = tvl_usd x BASE_MULTIPLE
//   growth       = clamp(change_7d, -50, 150) per cent
//   growthMult   = 1 + (growth / 100) x GROWTH_WEIGHT
//   maturityMult = 0.55 + min(age_days, 1095) / 1095 x 0.45   (age_days unknown: 365)
//   breadthMult  = 1 + 0.02 x min(chain_count, 5)
//   implied      = max(1, round(base x growthMult x maturityMult x breadthMult))
//
// TVL is the size of the business a token would price; seven-day growth is its momentum, clamped so
// one viral week cannot crown a protocol; age with no token is how long the launch has been pent up,
// worth more the longer the record runs; chain breadth is how widely the protocol is already
// distributed. No protocol name is ever special-cased: the same function scores every row, and the
// dashboard recomputes every row with the same arithmetic (app.js impliedOf) so the page and the board
// visibly agree.

/** The snapshot's protocol entry: exactly the ten fields the sealed input carries. */
export interface SnapshotProtocol {
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  change_7d: number | null;
  mcap_usd: number | null;
  listed_at: string | null;
  gecko_id: string | null;
  symbol: string | null;
}

/** The whole snapshot document. */
export interface Snapshot {
  as_of: string;
  source: string;
  floor_usd: number;
  protocols: SnapshotProtocol[];
  watchlist: string[];
}

/** The model's constants, as the dashboard states them and the sandbox may change them. */
export interface ModelConstants {
  base_multiple: number;
  growth_weight: number;
  growth_floor: number;
  growth_cap: number;
  maturity_floor: number;
  maturity_range: number;
  maturity_days: number;
  unknown_age_days: number;
  breadth_per_chain: number;
  breadth_max_chains: number;
}

export const MODEL: ModelConstants = {
  base_multiple: 0.25,
  growth_weight: 0.6,
  growth_floor: -50,
  growth_cap: 150,
  maturity_floor: 0.55,
  maturity_range: 0.45,
  maturity_days: 1095,
  unknown_age_days: 365,
  breadth_per_chain: 0.02,
  breadth_max_chains: 5,
};

/** The model's version label: the dashboard names it and the rules quote it. */
export const MODEL_VERSION = 'radar-2';

/** How many pre-token protocols below the watchlist floor the early radar carries, by TVL. */
export const EARLY_ROWS = 110;

/** How many live-token protocols the Live token view carries, by market cap. */
export const LIVE_ROWS = 24;

/** A farm step: the action, what it costs, and how long it takes. */
export interface FarmStep {
  text: string;
  cost: string;
  time: string;
}

/** One row of board.json: the ranked board's row. */
export interface BoardRow {
  rank: number;
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  change_7d: number | null;
  mcap_usd: number | null;
  listed_at: string | null;
  gecko_id: string | null;
  symbol: string | null;
  token_status: 'pre-token';
  watchlist: boolean;
  age_days: number | null;
  implied_value_usd: number;
  model: {
    base_multiple: number;
    growth_pct: number;
    growth_multiplier: number;
    maturity_multiplier: number;
    breadth_multiplier: number;
    age_days: number | null;
    chain_count: number;
  };
  farm_steps: string[];
}

/** The dashboard's compact view of one row, with its farm plan carried whole. */
export interface RadarRow {
  rank: number;
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  change_7d: number | null;
  listed_at: string | null;
  age_days: number | null;
  implied_value_usd: number;
  base_value_usd: number;
  growth_multiplier: number;
  maturity_multiplier: number;
  breadth_multiplier: number;
  watchlist: boolean;
  farm_steps: string[];
  /** This row's share of the board's combined implied value, in per cent. */
  share_pct: number;
  /** Implied value as a multiple of TVL: what the model pays for momentum, age and breadth. */
  implied_per_tvl: number;
  /** Rank inside its own category on this board, and how many board rows share the category. */
  category_rank: number;
  category_size: number;
  /** TVL percentile across the whole snapshot universe (0..100). */
  tvl_percentile: number;
  /** One data-derived sentence: why this row sits where it sits. */
  thesis: string;
  /** Honest flags read off the record: shrinking, young, single-chain, unknown age, unreported growth. */
  flags: string[];
  /** The farm plan's totals: capital, estimated gas over the hold, hold length, weekly actions. */
  farm: { capital_usd: number; gas_budget_usd: number; hold_days: number; weekly_actions: number; steps: number };
}

/** A live-token protocol: it already trades, so the board shows the market's own value, not a model's. */
export interface LiveRow {
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  mcap_usd: number | null;
  change_7d: number | null;
  symbol: string | null;
  /** Market cap over TVL: the multiple the market actually pays, beside the model's 0.25 base. */
  mcap_per_tvl: number | null;
}

/** One category's aggregate on the board. */
export interface CategoryStat {
  category: string;
  rows: number;
  watchlist_rows: number;
  combined_implied_usd: number;
  median_implied_usd: number;
  combined_tvl_usd: number;
  share_pct: number;
  top_slug: string;
  top_name: string;
  top_implied_usd: number;
}

/** One chain's footprint on the board. */
export interface ChainStat {
  chain: string;
  rows: number;
  combined_implied_usd: number;
}

/** The board's own quantified summary: every number the dashboard's stat tiles show. */
export interface RadarStats {
  universe_size: number;
  combined_implied_usd: number;
  combined_tvl_usd: number;
  median_implied_usd: number;
  mean_implied_usd: number;
  top10_share_pct: number;
  top40_share_pct: number;
  watchlist_combined_usd: number;
  early_combined_usd: number;
  category_count: number;
  chain_count: number;
  growing_rows: number;
  shrinking_rows: number;
  unreported_growth_rows: number;
  median_age_days: number | null;
  oldest_age_days: number | null;
  farm_steps_total: number;
  farm_top10_capital_usd: number;
  farm_top10_gas_usd: number;
  live_combined_mcap_usd: number;
  live_median_mcap_per_tvl: number | null;
  categories: CategoryStat[];
  chains: ChainStat[];
}

/** Everything the dashboard needs: the board, the live set, the model it runs, and its statistics. */
export interface RadarData {
  as_of: string;
  source: string;
  floor_usd: number;
  model: ModelConstants;
  model_version: string;
  watchlist_size: number;
  board_size: number;
  early_size: number;
  live_size: number;
  rows: RadarRow[];
  live: LiveRow[];
  stats: RadarStats;
}

/** Why the snapshot is not one this model can score. */
export class SnapshotError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SnapshotError';
  }
}

const DAY_MS = 86_400_000;

/** A finite number, else `fallback`. */
function finite(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

/** A whole day count from `from` to `to`, clamped at zero; null when either date is absent or bad. */
export function ageDays(asOf: string, listedAt: string | null): number | null {
  if (listedAt === null) return null;
  const a = Date.parse(`${asOf}T00:00:00Z`);
  const b = Date.parse(`${listedAt}T00:00:00Z`);
  if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
  return Math.max(0, Math.floor((a - b) / DAY_MS));
}

/** The four multipliers and the implied value one protocol gets under `model`. */
export function impliedValue(
  protocol: SnapshotProtocol,
  asOf: string,
  model: ModelConstants,
): { implied: number; base: number; growthPct: number; growthMult: number; maturityMult: number; breadthMult: number; age: number | null; chainCount: number } {
  const age = ageDays(asOf, protocol.listed_at);
  const rawGrowth = finite(protocol.change_7d, 0);
  const growthPct = Math.min(model.growth_cap, Math.max(model.growth_floor, rawGrowth));
  const growthMult = 1 + (growthPct / 100) * model.growth_weight;
  const ageForModel = age ?? model.unknown_age_days;
  const maturityMult = model.maturity_floor + (Math.min(Math.max(ageForModel, 0), model.maturity_days) / model.maturity_days) * model.maturity_range;
  const chainCount = protocol.chains.length;
  const breadthMult = 1 + model.breadth_per_chain * Math.min(chainCount, model.breadth_max_chains);
  const base = protocol.tvl_usd * model.base_multiple;
  const implied = Math.max(1, Math.round(base * growthMult * maturityMult * breadthMult));
  return { implied, base, growthPct, growthMult, maturityMult, breadthMult, age, chainCount };
}

/** DefiLlama's version-marker rule: a name ending in a release is a pool of another protocol. */
const VERSIONED = /\s(V\d+(\.\d+)?|v\d+(\.\d+)?|\d+\.\d+)$/;

/** A name carrying the whole word wrapped, staked or staking is a product of a token that trades. */
const WRAPPED_WORD = /\b(wrapped|staked|staking)\b/i;

/** The watchlist rule's excluded categories: a product of a token that already trades. */
const EXCLUDED_CATEGORIES = new Set(['Bridge', 'Canonical Bridge', 'Liquid Staking', 'Liquid Restaking', 'Restaked BTC', 'CEX']);

/** Whether a protocol records no token at all. */
export function isPreToken(p: SnapshotProtocol): boolean {
  return p.mcap_usd === null && p.gecko_id === null && p.symbol === null;
}

/**
 * Whether a protocol is one the early radar may rank: pre-token, and not a wrapped, staked or bridged
 * product of a token that already trades (the watchlist rule, applied below the floor too).
 */
export function isRankable(p: SnapshotProtocol): boolean {
  return (
    isPreToken(p) &&
    (p.category === null || !EXCLUDED_CATEGORIES.has(p.category)) &&
    !VERSIONED.test(p.name) &&
    !WRAPPED_WORD.test(p.name)
  );
}

/** The snapshot's protocol by slug. */
function bySlug(protocols: SnapshotProtocol[]): Map<string, SnapshotProtocol> {
  return new Map(protocols.map((p) => [p.slug, p]));
}

/** The protocols the board ranks, strongest first, with ranks 1..n. */
export function buildBoard(snapshot: Snapshot, model: ModelConstants = MODEL): BoardRow[] {
  const index = bySlug(snapshot.protocols);
  const chosen = new Map<string, SnapshotProtocol>();
  // The watchlist is the floor: every slug, kept whatever its category.
  for (const slug of snapshot.watchlist) {
    const p = index.get(slug);
    if (p !== undefined) chosen.set(slug, p);
  }
  // The early radar: rankable pre-token protocols below the watchlist floor, by TVL, capped. Never a
  // replacement for a watchlist row: a chosen protocol stays chosen.
  const early = snapshot.protocols
    .filter((p) => !chosen.has(p.slug) && isRankable(p) && p.tvl_usd < snapshot.floor_usd)
    .sort((a, b) => b.tvl_usd - a.tvl_usd || (a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0))
    .slice(0, EARLY_ROWS);
  for (const p of early) chosen.set(p.slug, p);

  const watchlist = new Set(snapshot.watchlist);
  const scored = [...chosen.values()].map((p) => {
    const v = impliedValue(p, snapshot.as_of, model);
    return { p, ...v };
  });
  scored.sort((a, b) => b.implied - a.implied || (a.p.slug < b.p.slug ? -1 : a.p.slug > b.p.slug ? 1 : 0));
  return scored.map((s, i) => ({
    rank: i + 1,
    slug: s.p.slug,
    name: s.p.name,
    category: s.p.category,
    chains: s.p.chains,
    tvl_usd: s.p.tvl_usd,
    change_7d: s.p.change_7d,
    mcap_usd: s.p.mcap_usd,
    listed_at: s.p.listed_at,
    gecko_id: s.p.gecko_id,
    symbol: s.p.symbol,
    token_status: 'pre-token',
    watchlist: watchlist.has(s.p.slug),
    age_days: s.age,
    implied_value_usd: s.implied,
    model: {
      base_multiple: model.base_multiple,
      growth_pct: s.growthPct,
      growth_multiplier: round4(s.growthMult),
      maturity_multiplier: round4(s.maturityMult),
      breadth_multiplier: round4(s.breadthMult),
      age_days: s.age,
      chain_count: s.chainCount,
    },
    farm_steps: farmSteps(s.p, s.age).map(stepText),
  }));
}

const round4 = (n: number): number => Math.round(n * 1e4) / 1e4;

/** A step as one string: its action, then its cost and time, within the gate's 20..600 characters. */
export function stepText(step: FarmStep): string {
  let s = `${step.text} Cost: ${step.cost}. Time: ${step.time}.`;
  if (s.length > 600) s = `${s.slice(0, 596)}...`;
  if (s.length < 20) s = `${s} Hold the position and check the protocol's own page.`;
  return s;
}

/** The first chain a protocol names, or a neutral phrase. */
function chainOf(p: SnapshotProtocol): string {
  return p.chains.length > 0 ? p.chains[0]! : 'its main chain';
}

/** How much capital one farm position needs, from the protocol's own TVL. */
function capitalFor(p: SnapshotProtocol): number {
  if (p.tvl_usd >= 1_000_000_000) return 250;
  if (p.tvl_usd >= 250_000_000) return 200;
  if (p.tvl_usd >= 100_000_000) return 150;
  if (p.tvl_usd >= 25_000_000) return 100;
  return 50;
}

/** How long to hold, from the protocol's age: younger protocols get a longer qualifying window. */
function holdDaysFor(age: number | null): number {
  if (age === null) return 45;
  if (age < 90) return 90;
  if (age < 180) return 60;
  if (age < 365) return 45;
  return 30;
}

/** What one transaction costs on a chain, in the words a farmer budgets by, and in dollars. */
function gasFor(chain: string): { setup: string; weekly: string; setup_usd: number; weekly_usd: number } {
  const c = chain.toLowerCase();
  if (c === 'ethereum') return { setup: 'about $6 of gas', weekly: 'about $3 of gas a week', setup_usd: 6, weekly_usd: 3 };
  if (c === 'solana') return { setup: 'about $0.02 of gas', weekly: 'about $0.01 of gas a week', setup_usd: 0.02, weekly_usd: 0.01 };
  if (c === 'bitcoin') return { setup: 'about $2 of gas', weekly: 'about $1 of gas a week', setup_usd: 2, weekly_usd: 1 };
  if (['base', 'arbitrum', 'optimism', 'unichain', 'world chain', 'ink', 'blast', 'mode', 'zksync era', 'linea', 'scroll', 'mantle', 'polygon zkevm', 'abstract', 'soneium'].includes(c)) {
    return { setup: 'about $0.15 of gas', weekly: 'about $0.05 of gas a week', setup_usd: 0.15, weekly_usd: 0.05 };
  }
  if (['binance', 'polygon', 'avalanche', 'fantom', 'gnosis', 'celo', 'moonbeam', 'cronos', 'kava', 'tron'].includes(c)) {
    return { setup: 'about $0.30 of gas', weekly: 'about $0.10 of gas a week', setup_usd: 0.3, weekly_usd: 0.1 };
  }
  return { setup: 'about $1 of gas', weekly: 'about $0.30 of gas a week', setup_usd: 1, weekly_usd: 0.3 };
}

/** A dollar figure a farmer reads at a glance: $6, $0.30, $1,250. */
function fmtMoney(n: number): string {
  if (n >= 100) return `$${Math.round(n).toLocaleString('en-US')}`;
  if (n >= 1) return `$${n.toFixed(2).replace(/0$/, '')}`;
  return `$${n.toFixed(2)}`;
}

/** The farm plan's totals for one protocol, from the same figures its steps quote. */
export function farmTotals(p: SnapshotProtocol, age: number | null): RadarRow['farm'] {
  const capital = capitalFor(p);
  const hold = holdDaysFor(age);
  const gas = gasFor(chainOf(p));
  const weeks = Math.ceil(hold / 7);
  const gasBudget = Math.round((gas.setup_usd * 3 + gas.weekly_usd * weeks) * 100) / 100;
  return { capital_usd: capital, gas_budget_usd: gasBudget, hold_days: hold, weekly_actions: weeks, steps: 9 };
}

/** The category's main action, in the words a farmer can follow. */
function actionFor(p: SnapshotProtocol, capital: number, chain: string): string {
  const c = (p.category ?? '').toLowerCase();
  const name = p.name;
  if (c.includes('lend') || c.includes('cdp') || c.includes('collateral')) return `Supply $${capital} of USDC to ${name} on ${chain} and leave the position open.`;
  if (c.includes('dex') || c.includes('liquidity manager')) return `Provide $${capital} of liquidity to ${name}'s largest pool on ${chain} and hold the LP receipt.`;
  if (c.includes('yield') || c.includes('leveraged farm')) return `Deposit $${capital} of USDC into ${name}'s highest-TVL vault on ${chain} and hold the receipt token.`;
  if (c.includes('bridge')) return `Bridge $${capital} of USDC into ${chain} through ${name}, then use the bridged funds in its app.`;
  if (c.includes('staking') || c.includes('restak')) return `Stake $${capital} of the chain's staking asset through ${name} and keep the receipt token.`;
  if (c.includes('perpetual') || c.includes('derivative')) return `Deposit $${capital} of USDC as margin on ${name} and open one small hedged position.`;
  if (c.includes('prediction')) return `Fund $${capital} and place one market position on ${name}.`;
  if (c.includes('curator') || c.includes('allocator')) return `Deposit $${capital} into a ${name} vault on ${chain} and keep the vault shares.`;
  if (c.includes('stable')) return `Mint or deposit $${capital} of the stable asset through ${name} on ${chain} and hold it.`;
  if (c.includes('rwa')) return `Mint $${capital} of the protocol's yield-bearing asset on ${chain} and hold it in your wallet.`;
  if (c.includes('insurance')) return `Buy $${capital} of cover from ${name} on ${chain} and keep the policy active.`;
  if (c.includes('chain')) return `Bridge $${capital} of USDC to ${name} and use its native app at least once.`;
  if (c.includes('payment')) return `Open a ${name} channel or account with $${capital} and route one payment through it.`;
  if (c.includes('governance')) return `Deposit $${capital} into ${name}'s incentive pool on ${chain} and keep the position.`;
  if (c.includes('basis')) return `Deposit $${capital} into ${name}'s basis vault on ${chain} and hold the receipt.`;
  if (c.includes('anchor')) return `Deposit $${capital} of BTC-backed collateral through ${name} on ${chain} and hold the receipt.`;
  if (c.includes('farm')) return `Deposit $${capital} of LP tokens into ${name}'s farm on ${chain} and keep them staked.`;
  return `Deposit $${capital} of USDC into ${name} on ${chain} and keep the position open.`;
}

/** The category's second qualifying action: a plan with one deposit and nothing else reads as a wallet, not a farmer. */
function secondActionFor(p: SnapshotProtocol, capital: number): string {
  const c = (p.category ?? '').toLowerCase();
  const name = p.name;
  const small = Math.round(capital / 5);
  const half = Math.round(capital / 2);
  if (c.includes('lend') || c.includes('cdp') || c.includes('collateral')) return `Borrow about 30% of your supply against it, then repay half a week later, so the position shows both sides of the book.`;
  if (c.includes('dex') || c.includes('liquidity manager')) return `Swap $${small} through ${name}'s pool twice in the first week, so the wallet shows trading volume as well as liquidity.`;
  if (c.includes('yield') || c.includes('leveraged farm')) return `Claim the vault's yield once, then restake it, so the wallet shows a full deposit-claim-restake cycle.`;
  if (c.includes('bridge')) return `Bridge $${small} back the other way a few days later, so the wallet shows two-way volume.`;
  if (c.includes('staking') || c.includes('restak')) return `Delegate a second, smaller stake to a different validator or pool through ${name}.`;
  if (c.includes('perpetual') || c.includes('derivative')) return `Close the hedge after a few days and open a fresh one, so the wallet shows repeated margin activity.`;
  if (c.includes('prediction')) return `Settle the first position, then place a second one on a different market.`;
  if (c.includes('curator') || c.includes('allocator')) return `Deposit $${half} into a second ${name} vault on a different chain.`;
  if (c.includes('stable')) return `Swap a small amount of the stable asset back to USDC and re-mint it, so the wallet shows mint and redeem activity.`;
  if (c.includes('rwa')) return `Claim the asset's yield once and hold the payout in the same wallet.`;
  if (c.includes('insurance')) return `Renew or top up the cover once before it lapses, so the policy stays continuous.`;
  if (c.includes('chain')) return `Send one transaction a week on ${name} — a swap, a transfer or a contract call — so the wallet stays active.`;
  if (c.includes('payment')) return `Route a second payment of $${small} through ${name} the following week.`;
  if (c.includes('governance')) return `Vote once with the position if ${name} opens a vote, or restake the rewards.`;
  if (c.includes('basis')) return `Check the vault's funding rate weekly and add $${small} when it is positive.`;
  if (c.includes('anchor')) return `Mint a second, smaller position a week later so the wallet shows repeated deposits.`;
  if (c.includes('farm')) return `Harvest the farm's rewards once and restake them.`;
  return `Make a second deposit of $${small} a week later so the wallet shows repeated activity.`;
}

/**
 * A protocol's farm plan: nine steps, each an action with a cost and a time, and a budget line that
 * adds them up. The plan is derived from the protocol's own record (category, chains, TVL, age),
 * never from a hand-written list of names: the capital follows its TVL, the gas follows its chain,
 * the hold follows its age, and both actions follow its category.
 */
export function farmSteps(p: SnapshotProtocol, age: number | null): FarmStep[] {
  const chain = chainOf(p);
  const capital = capitalFor(p);
  const hold = holdDaysFor(age);
  const gas = gasFor(chain);
  const totals = farmTotals(p, age);
  const weeks = totals.weekly_actions;
  const tvlText = p.tvl_usd >= 1e9 ? `$${(p.tvl_usd / 1e9).toFixed(2)}B` : p.tvl_usd >= 1e6 ? `$${(p.tvl_usd / 1e6).toFixed(1)}M` : `$${Math.round(p.tvl_usd / 1e3)}K`;
  const ageText = age === null ? 'an unrecorded listing date' : age >= 365 ? `${(age / 365).toFixed(1)} years tracked with no token` : `${age} days tracked with no token`;
  return [
    {
      text: `Use a fresh wallet that holds only the funds you plan to farm, and keep its seed phrase offline. Budget for the whole plan first: $${capital} of capital plus about ${fmtMoney(totals.gas_budget_usd)} of gas on ${chain} over ${hold} days.`,
      cost: `${gas.setup} for the first transaction`,
      time: '5 minutes',
    },
    {
      text: actionFor(p, capital, chain),
      cost: `$${capital} of capital and ${gas.setup}`,
      time: '15 minutes to set up',
    },
    {
      text: secondActionFor(p, capital),
      cost: gas.setup,
      time: '10 minutes',
    },
    {
      text: `Make one qualifying action each week for ${weeks} weeks — a deposit, a borrow, a swap or a vote — so the wallet never looks idle across ${weeks} weekly snapshots.`,
      cost: `${gas.weekly}, about ${fmtMoney(gas.weekly_usd * weeks)} over the hold`,
      time: '10 minutes a week',
    },
    {
      text: `Hold the position for at least ${hold} days. ${p.name} carries ${tvlText} of TVL and ${ageText}, so size the position to stay, not to flip.`,
      cost: `the $${capital} stays in the position`,
      time: `${hold} days`,
    },
    {
      text: `Halfway through the hold, check the position once: confirm the receipt token is still in the wallet, top the gas balance back up to ${fmtMoney(gas.weekly_usd * 4)}, and log the balance.`,
      cost: gas.setup,
      time: '10 minutes, once',
    },
    {
      text: `Watch for the launch signal on ${p.name}'s own channels only — a points page, a claim page or a token announcement it publishes itself. Anything else is an impersonator until proven otherwise.`,
      cost: 'nothing to watch',
      time: '2 minutes a week',
    },
    {
      text: `Before you withdraw, open ${p.name}'s own points or rewards page and claim only from the link it publishes; never pay anyone to claim for you.`,
      cost: 'no fee to check, and never pay to claim',
      time: '10 minutes',
    },
    {
      text: `Write the wallet, the dates and every transaction in a farm log — ${weeks} weekly actions, about ${fmtMoney(totals.gas_budget_usd)} of gas, $${capital} of capital — so you can repeat the position or unwind it cleanly.`,
      cost: 'nothing but the log',
      time: '5 minutes',
    },
  ];
}

/** The live-token protocols, by market cap, for the dashboard's Live token view. */
export function liveRows(snapshot: Snapshot): LiveRow[] {
  return snapshot.protocols
    .filter((p) => !isPreToken(p) && p.category !== 'CEX')
    .sort((a, b) => (b.mcap_usd ?? 0) - (a.mcap_usd ?? 0) || b.tvl_usd - a.tvl_usd || (a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0))
    .slice(0, LIVE_ROWS)
    .map((p) => ({
      slug: p.slug,
      name: p.name,
      category: p.category,
      chains: p.chains,
      tvl_usd: p.tvl_usd,
      mcap_usd: p.mcap_usd,
      change_7d: p.change_7d,
      symbol: p.symbol,
      mcap_per_tvl: p.mcap_usd !== null && p.tvl_usd > 0 ? Math.round((p.mcap_usd / p.tvl_usd) * 1000) / 1000 : null,
    }));
}

/** The median of a list of numbers, or null when it is empty. */
function median(values: number[]): number | null {
  if (values.length === 0) return null;
  const sorted = values.slice().sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1 ? sorted[mid]! : (sorted[mid - 1]! + sorted[mid]!) / 2;
}

/** A protocol's honest flags, read straight off its record. */
function flagsFor(row: BoardRow): string[] {
  const flags: string[] = [];
  if (row.change_7d === null) flags.push('growth unreported');
  else if (row.change_7d <= -10) flags.push('TVL shrinking fast');
  else if (row.change_7d < 0) flags.push('TVL shrinking');
  else if (row.change_7d >= 50) flags.push('growth clamped by the model');
  if (row.age_days === null) flags.push('listing date unknown');
  else if (row.age_days < 90) flags.push('young record');
  else if (row.age_days >= 1095) flags.push('age capped by the model');
  if (row.chains.length <= 1) flags.push('single chain');
  if (!row.watchlist) flags.push('below the watchlist floor');
  return flags;
}

/** One data-derived sentence on why a row sits where it sits: its strongest and weakest factor. */
function thesisFor(row: BoardRow, sharePct: number, categoryRank: number, categorySize: number): string {
  const parts: string[] = [];
  const tvlText = row.tvl_usd >= 1e9 ? `$${(row.tvl_usd / 1e9).toFixed(2)}B` : row.tvl_usd >= 1e6 ? `$${(row.tvl_usd / 1e6).toFixed(1)}M` : `$${Math.round(row.tvl_usd / 1e3)}K`;
  parts.push(`${tvlText} of TVL at a 0.25 base`);
  if (row.change_7d !== null && row.change_7d >= 10) parts.push(`momentum +${row.change_7d.toFixed(1)}% in seven days lifts it x${row.model.growth_multiplier.toFixed(2)}`);
  else if (row.change_7d !== null && row.change_7d <= -10) parts.push(`a ${row.change_7d.toFixed(1)}% seven-day fall drags it to x${row.model.growth_multiplier.toFixed(2)}`);
  if (row.age_days !== null && row.age_days >= 730) parts.push(`${(row.age_days / 365).toFixed(1)} years with no token prices the pent-up launch at x${row.model.maturity_multiplier.toFixed(2)}`);
  else if (row.age_days !== null && row.age_days < 180) parts.push(`only ${row.age_days} days tracked, so maturity holds it to x${row.model.maturity_multiplier.toFixed(2)}`);
  if (row.chains.length >= 4) parts.push(`${row.chains.length} chains add x${row.model.breadth_multiplier.toFixed(2)} of breadth`);
  const scope = row.watchlist ? 'watchlist row' : 'early find below the floor';
  return `Rank ${row.rank} (${scope}, ${sharePct.toFixed(2)}% of the board, #${categoryRank} of ${categorySize} in ${row.category ?? 'Other'}): ${parts.join('; ')}.`;
}

/** Everything the dashboard renders, from the snapshot: the board, its statistics, and the live set. */
export function buildRadar(snapshot: Snapshot, model: ModelConstants = MODEL): { board: BoardRow[]; radar: RadarData } {
  const board = buildBoard(snapshot, model);
  const live = liveRows(snapshot);
  const early = board.filter((r) => !r.watchlist).length;
  const combined = board.reduce((n, r) => n + r.implied_value_usd, 0);
  const tvlSorted = snapshot.protocols.map((p) => p.tvl_usd).sort((a, b) => a - b);
  const percentileOf = (tvl: number): number => {
    let lo = 0;
    let hi = tvlSorted.length;
    while (lo < hi) {
      const mid = Math.floor((lo + hi) / 2);
      if (tvlSorted[mid]! <= tvl) lo = mid + 1;
      else hi = mid;
    }
    return Math.round((lo / Math.max(1, tvlSorted.length)) * 1000) / 10;
  };
  const byCategory = new Map<string, BoardRow[]>();
  for (const r of board) {
    const key = r.category ?? 'Other';
    const list = byCategory.get(key) ?? [];
    list.push(r);
    byCategory.set(key, list);
  }
  const categoryRankOf = new Map<string, { rank: number; size: number }>();
  for (const list of byCategory.values()) {
    list.forEach((r, i) => categoryRankOf.set(r.slug, { rank: i + 1, size: list.length }));
  }
  const index = bySlug(snapshot.protocols);
  const rows: RadarRow[] = board.map((row) => {
    const sharePct = combined > 0 ? (row.implied_value_usd / combined) * 100 : 0;
    const cat = categoryRankOf.get(row.slug) ?? { rank: 1, size: 1 };
    const proto = index.get(row.slug)!;
    return {
      rank: row.rank,
      slug: row.slug,
      name: row.name,
      category: row.category,
      chains: row.chains,
      tvl_usd: row.tvl_usd,
      change_7d: row.change_7d,
      listed_at: row.listed_at,
      age_days: row.age_days,
      implied_value_usd: row.implied_value_usd,
      base_value_usd: Math.round(row.tvl_usd * row.model.base_multiple),
      growth_multiplier: row.model.growth_multiplier,
      maturity_multiplier: row.model.maturity_multiplier,
      breadth_multiplier: row.model.breadth_multiplier,
      watchlist: row.watchlist,
      farm_steps: row.farm_steps,
      share_pct: Math.round(sharePct * 100) / 100,
      implied_per_tvl: row.tvl_usd > 0 ? Math.round((row.implied_value_usd / row.tvl_usd) * 1000) / 1000 : 0,
      category_rank: cat.rank,
      category_size: cat.size,
      tvl_percentile: percentileOf(row.tvl_usd),
      thesis: thesisFor(row, sharePct, cat.rank, cat.size),
      flags: flagsFor(row),
      farm: farmTotals(proto, row.age_days),
    };
  });
  const categories: CategoryStat[] = [...byCategory.entries()]
    .map(([category, list]) => {
      const sum = list.reduce((n, r) => n + r.implied_value_usd, 0);
      return {
        category,
        rows: list.length,
        watchlist_rows: list.filter((r) => r.watchlist).length,
        combined_implied_usd: sum,
        median_implied_usd: Math.round(median(list.map((r) => r.implied_value_usd)) ?? 0),
        combined_tvl_usd: list.reduce((n, r) => n + r.tvl_usd, 0),
        share_pct: combined > 0 ? Math.round((sum / combined) * 10000) / 100 : 0,
        top_slug: list[0]!.slug,
        top_name: list[0]!.name,
        top_implied_usd: list[0]!.implied_value_usd,
      };
    })
    .sort((a, b) => b.combined_implied_usd - a.combined_implied_usd || (a.category < b.category ? -1 : 1));
  const chainMap = new Map<string, ChainStat>();
  for (const r of board) {
    for (const chain of r.chains) {
      const stat = chainMap.get(chain) ?? { chain, rows: 0, combined_implied_usd: 0 };
      stat.rows += 1;
      stat.combined_implied_usd += r.implied_value_usd;
      chainMap.set(chain, stat);
    }
  }
  const chains = [...chainMap.values()].sort((a, b) => b.rows - a.rows || b.combined_implied_usd - a.combined_implied_usd || (a.chain < b.chain ? -1 : 1));
  const ages = board.map((r) => r.age_days).filter((a): a is number => a !== null);
  const top10 = rows.slice(0, 10);
  const stats: RadarStats = {
    universe_size: snapshot.protocols.length,
    combined_implied_usd: combined,
    combined_tvl_usd: board.reduce((n, r) => n + r.tvl_usd, 0),
    median_implied_usd: Math.round(median(board.map((r) => r.implied_value_usd)) ?? 0),
    mean_implied_usd: board.length > 0 ? Math.round(combined / board.length) : 0,
    top10_share_pct: combined > 0 ? Math.round((top10.reduce((n, r) => n + r.implied_value_usd, 0) / combined) * 1000) / 10 : 0,
    top40_share_pct: combined > 0 ? Math.round((rows.slice(0, 40).reduce((n, r) => n + r.implied_value_usd, 0) / combined) * 1000) / 10 : 0,
    watchlist_combined_usd: board.filter((r) => r.watchlist).reduce((n, r) => n + r.implied_value_usd, 0),
    early_combined_usd: board.filter((r) => !r.watchlist).reduce((n, r) => n + r.implied_value_usd, 0),
    category_count: categories.length,
    chain_count: chains.length,
    growing_rows: board.filter((r) => r.change_7d !== null && r.change_7d > 0).length,
    shrinking_rows: board.filter((r) => r.change_7d !== null && r.change_7d < 0).length,
    unreported_growth_rows: board.filter((r) => r.change_7d === null).length,
    median_age_days: median(ages) === null ? null : Math.round(median(ages)!),
    oldest_age_days: ages.length > 0 ? Math.max(...ages) : null,
    farm_steps_total: rows.reduce((n, r) => n + r.farm_steps.length, 0),
    farm_top10_capital_usd: top10.reduce((n, r) => n + r.farm.capital_usd, 0),
    farm_top10_gas_usd: Math.round(top10.reduce((n, r) => n + r.farm.gas_budget_usd, 0) * 100) / 100,
    live_combined_mcap_usd: live.reduce((n, r) => n + (r.mcap_usd ?? 0), 0),
    live_median_mcap_per_tvl: median(live.map((r) => r.mcap_per_tvl).filter((v): v is number => v !== null)),
    categories,
    chains,
  };
  const radar: RadarData = {
    as_of: snapshot.as_of,
    source: snapshot.source,
    floor_usd: snapshot.floor_usd,
    model,
    model_version: MODEL_VERSION,
    watchlist_size: snapshot.watchlist.length,
    board_size: board.length,
    early_size: early,
    live_size: live.length,
    rows,
    live,
    stats,
  };
  return { board, radar };
}

/** The snapshot out of a file's text, refused unless it is the shape the model scores. */
export function parseSnapshot(text: string): Snapshot {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new SnapshotError('snapshot.json is not JSON');
  }
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) throw new SnapshotError('snapshot.json is not a JSON object');
  const o = raw as Record<string, unknown>;
  if (typeof o.as_of !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(o.as_of)) throw new SnapshotError('snapshot.json has no as_of date');
  if (typeof o.source !== 'string') throw new SnapshotError('snapshot.json has no source');
  if (typeof o.floor_usd !== 'number' || !Number.isSafeInteger(o.floor_usd) || o.floor_usd <= 0) throw new SnapshotError('snapshot.json has no floor_usd');
  if (!Array.isArray(o.protocols)) throw new SnapshotError('snapshot.json has no protocols array');
  if (!Array.isArray(o.watchlist) || o.watchlist.some((s) => typeof s !== 'string')) throw new SnapshotError('snapshot.json has no watchlist of slugs');
  const protocols = o.protocols.map((v, i) => {
    if (typeof v !== 'object' || v === null || Array.isArray(v)) throw new SnapshotError(`snapshot.json's protocol ${i} is not an object`);
    const p = v as Record<string, unknown>;
    if (typeof p.slug !== 'string' || typeof p.name !== 'string' || typeof p.tvl_usd !== 'number' || !Number.isFinite(p.tvl_usd)) {
      throw new SnapshotError(`snapshot.json's protocol ${i} lacks a slug, a name or a TVL`);
    }
    return {
      slug: p.slug,
      name: p.name,
      category: typeof p.category === 'string' ? p.category : null,
      chains: Array.isArray(p.chains) ? p.chains.filter((c): c is string => typeof c === 'string') : [],
      tvl_usd: p.tvl_usd,
      change_7d: typeof p.change_7d === 'number' && Number.isFinite(p.change_7d) ? p.change_7d : null,
      mcap_usd: typeof p.mcap_usd === 'number' && Number.isFinite(p.mcap_usd) ? p.mcap_usd : null,
      listed_at: typeof p.listed_at === 'string' ? p.listed_at : null,
      gecko_id: typeof p.gecko_id === 'string' ? p.gecko_id : null,
      symbol: typeof p.symbol === 'string' ? p.symbol : null,
    };
  });
  return {
    as_of: o.as_of,
    source: o.source,
    floor_usd: o.floor_usd,
    protocols,
    watchlist: o.watchlist as string[],
  };
}

/** Why a board is not one the gate will take, or null: coverage, ranks, order, one shared implied value, and farm steps. */
export function boardIssue(board: BoardRow[], snapshot: Snapshot): string | null {
  if (board.length < 100 || board.length > 4000) return `the board holds ${board.length} rows, outside the 100..4000 the gate takes`;
  const slugs = new Set(board.map((r) => r.slug));
  if (slugs.size !== board.length) return 'the board repeats a slug';
  const missing = snapshot.watchlist.filter((s) => !slugs.has(s));
  if (missing.length > 0) return `the board misses ${missing.length} watchlist slug${missing.length === 1 ? '' : 's'}: ${missing.slice(0, 5).join(', ')}`;
  const outside = board.filter((r) => !snapshot.watchlist.includes(r.slug)).length;
  if (outside < 60) return `the board holds only ${outside} rows outside the watchlist, under the 60 the gate needs`;
  const ranks = board.map((r) => r.rank).sort((a, b) => a - b);
  for (let i = 0; i < ranks.length; i++) if (ranks[i] !== i + 1) return `rank ${i + 1} is ${ranks[i]}`;
  for (let i = 1; i < board.length; i++) if (board[i]!.implied_value_usd > board[i - 1]!.implied_value_usd) return `row ${i + 1} outranks row ${i} on implied value`;
  if (board.length >= 2 && board[0]!.implied_value_usd === board[board.length - 1]!.implied_value_usd) {
    return `all ${board.length} rows share the same implied value $${board[0]!.implied_value_usd}: a board that ranks nothing by value is not a ranking`;
  }
  for (const r of board) {
    const steps = r.farm_steps;
    if (steps.length < 3 || steps.length > 12) return `${r.slug} has ${steps.length} farm steps`;
    for (const s of steps) {
      const t = s.trim();
      if (t.length < 20 || t.length > 600) return `${r.slug} has a farm step of ${t.length} characters`;
    }
    if (!Number.isSafeInteger(r.implied_value_usd) || r.implied_value_usd <= 0 || r.implied_value_usd > 100_000_000_000_000) {
      return `${r.slug} has implied value ${r.implied_value_usd}`;
    }
  }
  return null;
}

/** A compact data.js: the dashboard's whole dataset as one script, no fetch and no network. */
export function dataScript(radar: RadarData): string {
  return `window.RADAR=${JSON.stringify(radar)};\n`;
}
