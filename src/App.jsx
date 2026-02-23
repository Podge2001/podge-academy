import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { RadarChart, Radar, PolarGrid, PolarAngleAxis, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Cell } from "recharts";

// ═══════════════════════════════════════════════════════════════════
// RULES OF ENGAGEMENT (Adaptive Engine Core)
// ═══════════════════════════════════════════════════════════════════
// NEVER give answers directly. Only Socratic hints, guiding questions,
// analogies, or partial reveals.
// ADAPT difficulty in real time:
//   3 correct in a row → increase complexity
//   2 wrong in a row → simplify, drill fundamentals
// Rotate 5 question types: PRECISION, SCENARIO, ERROR_SPOTTING,
//   CONFLUENCE_RANK, STRESS_TEST
// After every answer: Rate certainty 1-5, track calibration gap
// Maintain Knowledge Graph per concept
// ═══════════════════════════════════════════════════════════════════

// ── KNOWLEDGE BASE ─────────────────────────────────────────────────
const MODULES = [
  "Market Structure",
  "Liquidity",
  "Order Blocks",
  "FVGs & Gaps",
  "Setups & Entries",
  "Risk Management",
  "Psychology",
  "Confluence",
];

const QUESTION_TYPES = ["PRECISION", "SCENARIO", "ERROR_SPOTTING", "CONFLUENCE_RANK", "STRESS_TEST"];

const ALL_QUESTIONS = [
  // ── MODULE 1: MARKET STRUCTURE ──────────────────────────────────
  {
    id: "ms_01", module: "Market Structure", difficulty: 1, type: "PRECISION",
    concept: "MSS",
    prompt: "PRECISION DRILL — Define 'Market Structure Shift (MSS)' in 10 words or less.",
    options: [
      "A confirmed reversal via breaking a prior swing high/low with displacement",
      "Any candle that closes beyond the previous candle's high",
      "A change of character that occurs inside a dealing range",
      "When price breaks equilibrium on the 4H chart"
    ],
    correct: 0,
    hint: "Think: what TWO elements must be present — a structural break AND what else? What separates MSS from a weak BOS?",
    explanation: "MSS = breaking a prior swing high (bearish→bullish) or swing low (bullish→bearish) WITH displacement. The displacement is the key separator — impulsive, institutional momentum, not a weak close."
  },
  {
    id: "ms_02", module: "Market Structure", difficulty: 1, type: "PRECISION",
    concept: "BOS",
    prompt: "PRECISION DRILL — What is the key difference between a BOS and an MSS?",
    options: [
      "BOS confirms trend continuation; MSS confirms trend reversal",
      "BOS requires a wick close; MSS requires a body close",
      "BOS happens on lower timeframes; MSS only on higher timeframes",
      "They are interchangeable terms in ICT methodology"
    ],
    correct: 0,
    hint: "Consider: if the trend is already bullish and price breaks above the last swing high — is that a reversal or a continuation?",
    explanation: "BOS (Break of Structure) = continuation in the direction of prevailing trend. MSS = definitive reversal. BOS keeps the story going. MSS rewrites the story."
  },
  {
    id: "ms_03", module: "Market Structure", difficulty: 2, type: "SCENARIO",
    concept: "CHoCH",
    prompt: "SCENARIO — Price is in a bearish dealing range forming Lower Highs and Lower Lows. Inside this range, price creates a Higher Low before breaking the most recent Lower High. No external structure is broken yet. What is this called?",
    options: [
      "Change of Character (CHoCH) — early internal reversal signal",
      "Market Structure Shift (MSS) — confirmed reversal",
      "Break of Structure (BOS) — trend continuation",
      "Inversion Fair Value Gap forming"
    ],
    correct: 0,
    hint: "Key question: has external structure been violated? Where exactly does this pattern occur — inside or outside the dealing range?",
    explanation: "CHoCH occurs INSIDE the dealing range — it's the early warning before a BOS confirms. The Higher Low inside a bearish sequence tells you momentum is shifting, but you need the BOS to confirm the reversal."
  },
  {
    id: "ms_04", module: "Market Structure", difficulty: 2, type: "SCENARIO",
    concept: "CISD",
    prompt: "SCENARIO — During a bullish sequence, a bearish candle opens. Shortly after, a bullish candle CLOSES above the opening price of that initial bearish candle. What concept is demonstrated?",
    options: [
      "Change in State of Delivery (CISD) — momentum shift confirmation",
      "Fair Value Gap formation",
      "Breaker Block activation",
      "Turtle Soup completion"
    ],
    correct: 0,
    hint: "Focus on what's crossing what. The bullish candle closed ABOVE the opening of the opposing candle. What does 'crossing the opening' of an opposing sequence signal?",
    explanation: "CISD (Change in State of Delivery) — Bullish: a candle closes above the OPENING of the bearish sequence. This signals delivery has shifted from bearish to bullish. It's an early momentum entry trigger."
  },
  {
    id: "ms_05", module: "Market Structure", difficulty: 1, type: "PRECISION",
    concept: "Premium/Discount",
    prompt: "PRECISION DRILL — Price is in a Dealing Range. Swing High = 1.2000, Swing Low = 1.1800. Equilibrium = 1.1900. Price is at 1.1950. What zone is active?",
    options: [
      "Premium Zone — above EQ, smart money distributes here",
      "Discount Zone — below EQ, smart money accumulates here",
      "Equilibrium — neutral territory",
      "External Range Liquidity — outside the dealing range"
    ],
    correct: 0,
    hint: "EQ is 1.1900. Price is at 1.1950. Is that above or below the midpoint? What does the upper 50% represent to smart money?",
    explanation: "1.1950 is above EQ (1.1900) → Premium Zone. Smart money SELLS in premium, BUYS in discount. If you're bullish, you buy in discount and target premium. Never buy in premium!"
  },
  {
    id: "ms_06", module: "Market Structure", difficulty: 3, type: "ERROR_SPOTTING",
    concept: "Dealing Range",
    prompt: "ERROR SPOTTING — A trader says: 'I identified a Dealing Range, then saw price break above the Swing High with a strong body close. I immediately marked a new Dealing Range above. However, my trade setup failed because the breakout reversed. Find the fatal flaw.'",
    options: [
      "They marked the new DR without confirming displacement — a body close alone doesn't confirm BOS without institutional momentum",
      "They should have waited for price to return to the old DR before re-marking",
      "Dealing Ranges can only be marked on the Daily timeframe",
      "The new DR was valid — the issue was stop loss placement"
    ],
    correct: 0,
    hint: "What's the ONE additional element required beyond 'breaking the swing high'? Think about what separates institutional moves from retail liquidity sweeps...",
    explanation: "FATAL FLAW: No displacement confirmation. A BOS requires a break of structure WITH displacement (large-bodied, impulsive candles). Without displacement, the break could be a liquidity raid/stop hunt before a reversal — exactly what happened here."
  },

  // ── MODULE 2: LIQUIDITY ─────────────────────────────────────────
  {
    id: "liq_01", module: "Liquidity", difficulty: 1, type: "PRECISION",
    concept: "BSL/SSL",
    prompt: "PRECISION DRILL — Where does Buy-Side Liquidity (BSL) physically live on a chart?",
    options: [
      "Above recent swing highs — stop losses from short sellers cluster here",
      "Below recent swing lows — stop losses from long holders cluster here",
      "At the equilibrium of a dealing range",
      "Inside Fair Value Gaps on the 15M chart"
    ],
    correct: 0,
    hint: "Think about WHO places orders above swing highs. Short sellers place their STOPS above highs. What type of orders cluster there waiting to be hit?",
    explanation: "BSL sits ABOVE swing highs. Short sellers put stop-losses there. Institutions engineer price to sweep those stops (buy orders), which provides liquidity for institutional SELLING. BSL = target for BEARISH moves. SSL = target for BULLISH moves."
  },
  {
    id: "liq_02", module: "Liquidity", difficulty: 2, type: "SCENARIO",
    concept: "Liquidity Sweep",
    prompt: "SCENARIO — On the 1H chart, price has formed two equal highs at 1.2000. Price spikes to 1.2005 with a long upper wick, then immediately closes back below 1.2000 with a strong bearish body. What happened and what comes next?",
    options: [
      "BSL swept — the equal highs acted as a liquidity magnet. Expect bearish delivery toward SSL",
      "A Breakaway Gap formed — expect bullish continuation above 1.2005",
      "This is a BOS — mark a new Dealing Range above 1.2000",
      "Equilibrium rejection — price returns to the midpoint of the range"
    ],
    correct: 0,
    hint: "Equal highs are a neon sign of BSL. The spike grabbed those orders. Price immediately rejected. What does that tell you about WHO was selling into that spike?",
    explanation: "Classic liquidity sweep! Equal highs = obvious BSL pool. Institutions ran price above to collect stop-losses (buy orders), then used that liquidity to SELL. The immediate rejection confirms distribution. Now look for SSL targets below."
  },
  {
    id: "liq_03", module: "Liquidity", difficulty: 2, type: "PRECISION",
    concept: "IRL/ERL",
    prompt: "PRECISION DRILL — You're in a bullish Dealing Range. Equal lows exist BETWEEN the swing high and swing low. These equal lows are classified as:",
    options: [
      "Internal Range Liquidity (IRL) — intraday pullback target",
      "External Range Liquidity (ERL) — major trend target",
      "Buy-Side Liquidity (BSL) — above the current range",
      "Liquidity Void — an area with no prior trading"
    ],
    correct: 0,
    hint: "The clue is in the name — where are these equal lows? Are they INSIDE or OUTSIDE the dealing range boundaries?",
    explanation: "Equal lows BETWEEN the swing H/L = Internal Range Liquidity (IRL). These are SHORT-TERM targets for pullbacks. ERL exists OUTSIDE (beyond) the dealing range. IRL for intraday, ERL for swing targets."
  },
  {
    id: "liq_04", module: "Liquidity", difficulty: 3, type: "STRESS_TEST",
    concept: "Inducement",
    prompt: "⚡ STRESS TEST — You are down 1.5R today. It's 10:05 AM EST. Price just broke above a minor swing high on the 5M chart, appearing bullish. Your daily bias is BEARISH. You feel FOMO. What is the CORRECT institutional interpretation of this minor upside break?",
    options: [
      "This is likely Inducement — a manufactured move to trap retail longs before the true bearish delivery",
      "Update your bias to bullish — price is breaking structure upward",
      "Enter long immediately — the Silver Bullet window is active",
      "This confirms the Classic Buy Day profile — go long"
    ],
    correct: 0,
    hint: "You're down 1.5R and feeling FOMO — what psychological trap are you in? And why would a MINOR break against HTF bias be suspicious rather than confirmatory?",
    explanation: "INDUCEMENT — a minor structural break AGAINST HTF bias is designed to trap retail traders into bad positions. Combined with your emotional state (down 1.5R, FOMO), this is exactly when institutions bait you. HTF bias ALWAYS dominates. Stand aside."
  },
  {
    id: "liq_05", module: "Liquidity", difficulty: 2, type: "PRECISION",
    concept: "DOL",
    prompt: "PRECISION DRILL — What does 'Draw on Liquidity (DOL)' mean in your trade plan?",
    options: [
      "The specific price target where liquidity pools exist — the market's objective",
      "The distance between your entry and stop loss",
      "A measure of daily trading volume",
      "The 50% midpoint of a Fair Value Gap"
    ],
    correct: 0,
    hint: "Think directional. Where is price GOING? What specific level is acting as a magnet pulling price toward it?",
    explanation: "DOL = where price is DRAWN toward — the liquidity target. Before entering ANY trade, you must identify the DOL (BSL above or SSL below). This is the 'Why' behind every institutional move. No DOL = no trade."
  },

  // ── MODULE 3: ORDER BLOCKS ───────────────────────────────────────
  {
    id: "ob_01", module: "Order Blocks", difficulty: 1, type: "PRECISION",
    concept: "Order Block",
    prompt: "PRECISION DRILL — How do you identify a Bullish Order Block?",
    options: [
      "The last BEARISH candle immediately before a strong bullish displacement move",
      "The first bullish candle in an upward sequence",
      "Any bearish candle with a body larger than the previous candle",
      "A candle that closes above the previous session's high"
    ],
    correct: 0,
    hint: "Think about WHAT existed right before institutions drove price violently upward. What was the LAST opposing candle before the launch?",
    explanation: "Bullish OB = last BEARISH candle before the bullish displacement. This is where institutions placed their buy orders. When price returns to this zone, those orders are still active — creating a high-probability bounce entry."
  },
  {
    id: "ob_02", module: "Order Blocks", difficulty: 2, type: "SCENARIO",
    concept: "Breaker Block",
    prompt: "SCENARIO — Price was in an uptrend. A Bearish Order Block formed. Price retested the OB, broke through it to new lows (invalidating the OB), then rallied back up to the same zone. How is this zone now classified?",
    options: [
      "Bearish Breaker Block — the failed OB now acts as resistance",
      "Bullish Order Block — the zone reactivated as support",
      "Fair Value Gap — price created an imbalance on the break",
      "Mitigation Block — institutional position was closed here"
    ],
    correct: 0,
    hint: "The original OB FAILED — price broke through it. When a zone fails and price comes back, what does that zone do? Does it flip polarity?",
    explanation: "BREAKER BLOCK: when price breaks THROUGH an OB and returns, the failed OB flips polarity. Bullish OB broken → becomes resistance (Bearish Breaker). Bearish OB broken → becomes support (Bullish Breaker). The logic: the original orders failed, trapped traders now look to exit at breakeven."
  },
  {
    id: "ob_03", module: "Order Blocks", difficulty: 2, type: "PRECISION",
    concept: "Mitigation Block",
    prompt: "PRECISION DRILL — A Mitigation Block differs from a Breaker Block because:",
    options: [
      "A Mitigation Block forms from a FAILED swing that never broke structure; it's where losing traders exit",
      "A Mitigation Block requires price to fully close through the original OB",
      "Mitigation Blocks are stronger resistance levels than Breakers",
      "Mitigation Blocks only form during news events"
    ],
    correct: 0,
    hint: "Consider the ORIGIN of a Mitigation Block. What 'failed'? Was it a structural break or a price swing that stalled without making a new extreme?",
    explanation: "Mitigation Block = failed price swing. Price tried to make a new high/low, FAILED, then broke the opposite direction. Where that failed swing's low/high sits = the Mitigation Block. These are WEAKER than Breakers — can be traded through. Use as targets, not strong entries."
  },
  {
    id: "ob_04", module: "Order Blocks", difficulty: 3, type: "ERROR_SPOTTING",
    concept: "OB Entry",
    prompt: "ERROR SPOTTING — A trader enters a long at a Bullish Order Block on the 1H chart. They place their stop ABOVE the OB (thinking the high is resistance). Their target is 2R. The trade hits stop loss immediately. Identify THREE fatal flaws.",
    options: [
      "Stop above OB (should be BELOW), no HTF bias check, no LTF confirmation before entry",
      "Wrong timeframe, wrong position size, wrong target",
      "Entered at the wrong Fibonacci level, missing FVG, news event active",
      "OB was mitigated already, used wrong candle, inside consolidation"
    ],
    correct: 0,
    hint: "Think about: (1) Where does the stop go relative to an OB? (2) What higher context should exist? (3) What LTF confirmation should precede the entry?",
    explanation: "FLAW 1: Stop goes BELOW the OB (below the low of the bearish candle forming the OB), not above it. FLAW 2: No HTF bias — is this OB in line with higher timeframe direction? FLAW 3: No LTF (M5/M1) MSS or FVG confirmation before entry. Never enter blindly into an OB."
  },

  // ── MODULE 4: FVGs & GAPS ────────────────────────────────────────
  {
    id: "fvg_01", module: "FVGs & Gaps", difficulty: 1, type: "PRECISION",
    concept: "FVG",
    prompt: "PRECISION DRILL — An FVG forms across 3 candles. Candle 1 High = 1.1900, Candle 2 is large bullish, Candle 3 Low = 1.1950. What is the FVG zone?",
    options: [
      "1.1900 to 1.1950 — between Candle 1's high and Candle 3's low",
      "The body of Candle 2 — from open to close",
      "Above Candle 3's high — the next liquidity target",
      "The wick of Candle 2 — where price reacted"
    ],
    correct: 0,
    hint: "FVG = the GAP between two specific wicks. Candle 1's HIGH and Candle 3's LOW. The middle candle's wicks don't matter. What's the space BETWEEN them?",
    explanation: "Bullish FVG: the gap between Candle 1's HIGH (1.1900) and Candle 3's LOW (1.1950). That 50-pip zone was skipped during the impulsive move. Price will often return to this imbalance zone. CE (Consequent Encroachment) = midpoint at 1.1925."
  },
  {
    id: "fvg_02", module: "FVGs & Gaps", difficulty: 2, type: "SCENARIO",
    concept: "IFVG",
    prompt: "SCENARIO — A Bullish FVG forms during a rally. Price returns to the FVG but instead of bouncing, it closes THROUGH the entire FVG with strong bearish bodies. Price then pulls back and respects the FVG from BELOW as resistance. What concept has formed?",
    options: [
      "Inverse Fair Value Gap (IFVG) — the failed FVG flipped polarity, now acts as resistance",
      "Balanced Price Range (BPR) — opposing FVGs have overlapped",
      "Breakaway Gap — the FVG was a catalyst for continuation",
      "Failed Order Block — the OB inside the FVG was swept"
    ],
    correct: 0,
    hint: "The FVG was breached and then respected from the OPPOSITE side. What does a zone become when it fails its original function and holds from the other direction?",
    explanation: "IFVG (Inverse FVG): the failed bullish FVG flipped to become bearish resistance. Price traded through, then the FVG acted as a ceiling. This signals strong bearish momentum — the very zone that should have held as support is now suppressing price."
  },
  {
    id: "fvg_03", module: "FVGs & Gaps", difficulty: 2, type: "PRECISION",
    concept: "BPR",
    prompt: "PRECISION DRILL — A Balanced Price Range (BPR) forms when:",
    options: [
      "A Bullish FVG and Bearish FVG overlap in the same price zone — a high-reaction area",
      "Price returns to exactly 50% of a Fair Value Gap",
      "Two consecutive FVGs form in the same direction",
      "Price perfectly fills an FVG with no wick overshoot"
    ],
    correct: 0,
    hint: "The word 'Balanced' is the key. What would create perfect price BALANCE — two opposing forces meeting in the same zone?",
    explanation: "BPR = the overlap of a Bullish FVG and Bearish FVG. Where they intersect creates a hyper-concentrated reaction zone. Both buying AND selling pressure coexist here. Very high-probability reaction level."
  },
  {
    id: "fvg_04", module: "FVGs & Gaps", difficulty: 3, type: "SCENARIO",
    concept: "Breakaway Gap",
    prompt: "SCENARIO — In a bullish trend, FVG #1 forms and price returns to fill it partially before continuing higher. FVG #2 forms higher in the SAME swing. Price moves further up without touching FVG #2. What is FVG #2 classified as, and why does it matter?",
    options: [
      "Breakaway Gap — because FVG #1 was already respected, FVG #2 signals extreme momentum and stays open",
      "Unmitigated FVG — it will definitely be filled on the next pullback",
      "Inverse FVG — it has flipped polarity due to the partial fill of FVG #1",
      "Balanced Price Range — it overlaps with the bullish FVG below"
    ],
    correct: 0,
    hint: "The critical condition: FVG #1 was already respected (mitigated). What does an FVG that forms AFTER another has been respected signal about the strength of the move?",
    explanation: "BREAKAWAY GAP: after FVG #1 is respected, any subsequent FVG in the same swing that remains untouched = Breakaway Gap. It signals EXTREME institutional momentum. The market was moving so fast it skipped trading at those levels entirely. These gaps often remain open for extended periods."
  },

  // ── MODULE 5: SETUPS & ENTRIES ───────────────────────────────────
  {
    id: "se_01", module: "Setups & Entries", difficulty: 1, type: "PRECISION",
    concept: "Silver Bullet",
    prompt: "PRECISION DRILL — The Silver Bullet strategy has THREE valid time windows. Name the New York AM window (EST).",
    options: [
      "9:50 AM to 11:10 AM EST",
      "9:30 AM to 10:30 AM EST",
      "8:30 AM to 9:30 AM EST",
      "10:00 AM to 12:00 PM EST"
    ],
    correct: 0,
    hint: "The NY AM Silver Bullet doesn't start at the open. It starts AFTER the initial volatility. Think: nearly 10 AM to just past 11 AM. What are the EXACT boundaries?",
    explanation: "NY AM Silver Bullet = 9:50 AM to 11:10 AM EST. The three windows: London Open (3:00-5:00 AM), NY AM (9:50-11:10 AM), NY PM (1:00-3:00 PM). ONE MINUTE outside these windows = setup invalidated. Time is the edge."
  },
  {
    id: "se_02", module: "Setups & Entries", difficulty: 2, type: "SCENARIO",
    concept: "Turtle Soup",
    prompt: "SCENARIO — On the 1H chart, there's a swing low that's 25 bars old. Price breaks below it with a wick, then candle closes back ABOVE the prior swing low. A 5M BOS forms upward. Daily bias is bullish. Is this a valid Turtle Soup setup?",
    options: [
      "YES — all criteria met: HTF swing (25 bars ✓), clear raid ✓, rejection + MSS ✓, bullish bias ✓",
      "NO — the swing must be at least 50 bars old for a valid Turtle Soup",
      "NO — Turtle Soup requires a body close below the swing low, not just a wick",
      "MAYBE — need to check if an FVG formed during the displacement upward"
    ],
    correct: 0,
    hint: "Run through the Turtle Soup checklist: (1) HTF swing age ≥20 bars? (2) Clear raid/sweep? (3) Immediate rejection? (4) MSS/FVG confirmation? (5) Aligned with daily bias?",
    explanation: "VALID TURTLE SOUP. All boxes checked: 25 bars old (≥20 ✓), wick sweep below swing low ✓, immediate rejection with body close above ✓, 5M BOS (MSS) confirmed ✓, bullish daily bias ✓. Enter on the FVG formed during the displacement upward."
  },
  {
    id: "se_03", module: "Setups & Entries", difficulty: 2, type: "PRECISION",
    concept: "OTE",
    prompt: "PRECISION DRILL — In the OTE (Optimal Trade Entry) model, what is the 'institutional sweet spot' Fibonacci level?",
    options: [
      "70.5% — the ideal institutional entry zone within the 62-79% retracement band",
      "50% — the equilibrium and mean reversion level",
      "38.2% — the shallow pullback entry",
      "100% — full retracement to origin"
    ],
    correct: 0,
    hint: "The OTE range is 50-79%. But there's ONE specific level ICT considers the premium institutional entry. It's between 61.8% and 79%. What's the exact number?",
    explanation: "70.5% is the ICT 'golden entry' within the OTE band (50-79%). The full OTE zone: 50%, 61.8%, 70.5%, 79%. Never enter mid-range. Wait for price to reach the OTE zone, then confirm with PD array confluence."
  },
  {
    id: "se_04", module: "Setups & Entries", difficulty: 3, type: "PRECISION",
    concept: "Unicorn",
    prompt: "PRECISION DRILL — The ICT Unicorn setup requires ALL 5 elements. Which combination is correct?",
    options: [
      "Killzone + HTF liquidity sweep + LTF sweep + Breaker Block + FVG with displacement",
      "Silver Bullet timing + OTE + SMT divergence + Order Block + BOS",
      "AMD cycle + OTE + Turtle Soup + CISD + Liquidity void",
      "Killzone + IFVG + BPR + Displacement + SMT divergence"
    ],
    correct: 0,
    hint: "The Unicorn is RARE because all 5 must align. Think: timing → HTF liquidity → LTF liquidity → structural confirmation → zone. Which set matches exactly?",
    explanation: "UNICORN = Killzone + HTF liquidity sweep + LTF equal highs/lows swept + CISD/MSS + Breaker Block overlapping FVG. All 5 required. Miss one element = not a Unicorn. Expect only a few quality Unicorns per week."
  },
  {
    id: "se_05", module: "Setups & Entries", difficulty: 2, type: "SCENARIO",
    concept: "AMD",
    prompt: "SCENARIO — Asian range: 1.1800-1.1850. London opens and spikes DOWN to 1.1780 (sweeping sell-side below the Asian range). Price immediately reverses. Daily bias is bullish. What phase just occurred and what should you expect next?",
    options: [
      "MANIPULATION phase (M) complete — expect DISTRIBUTION phase: strong bullish move targeting above 1.1850",
      "ACCUMULATION phase (A) complete — London formed the range",
      "DISTRIBUTION phase (D) — the bearish spike was the true move",
      "Reaccumulation — price will return to 1.1815 before continuing"
    ],
    correct: 0,
    hint: "AMD: Asian range = A (Accumulation). London raid of a range extreme = M (Manipulation/Judas Swing). What always follows the Manipulation phase in a bullish AMD cycle?",
    explanation: "MANIPULATION (M) is complete — London's Judas Swing swept SSL below the Asian range, trapping shorts. With bullish bias, DISTRIBUTION (D) follows in the New York session: strong bullish expansion targeting BSL above 1.1850. Enter on the MSS + FVG after the sweep."
  },
  {
    id: "se_06", module: "Setups & Entries", difficulty: 3, type: "ERROR_SPOTTING",
    concept: "SMT Divergence",
    prompt: "ERROR SPOTTING — A trader notices S&P 500 makes a new Higher High while NASDAQ 100 makes a Lower High at the same time. The trader BUYS S&P 500 because 'it's stronger.' Identify the flaw in this reasoning.",
    options: [
      "SMT Divergence is BEARISH — the weaker asset (NAS) signals the entire complex is topping. SELL, don't buy",
      "The trader should buy NASDAQ instead since it's oversold relative to S&P",
      "SMT Divergence is bullish — the stronger asset leads the weaker one higher",
      "This pattern is irrelevant — correlated assets diverge frequently without signal"
    ],
    correct: 0,
    hint: "When two correlated indices DIVERGE at highs — one making HH, other making LH — what is the INSTITUTIONAL message? Who is stronger, and what does the weaker asset's failure to confirm tell you?",
    explanation: "BEARISH SMT DIVERGENCE: S&P makes HH but NAS makes LH = the bull move is failing to get broad confirmation. Institutions are DISTRIBUTING. The correct trade is SHORT, not long. The weaker asset (NAS) will drag the stronger one down. Never buy SMT divergence at highs."
  },
  {
    id: "se_07", module: "Setups & Entries", difficulty: 2, type: "CONFLUENCE_RANK",
    concept: "Confluence",
    prompt: "CONFLUENCE RANK — Rank these 4 entry confirmations from HIGHEST to LOWEST probability for a long trade:",
    options: [
      "HTF Bullish OB + FVG overlap + Killzone + Turtle Soup sweep → IFVG + BOS with no HTF context",
      "Single FVG in isolation → OTE only → Killzone + BOS + FVG → HTF OB + LTF MSS + SMT divergence",
      "HTF OB + LTF MSS + SMT divergence → Killzone + BOS + FVG → OTE only → Single FVG in isolation",
      "All have equal probability when executed correctly"
    ],
    correct: 2,
    hint: "Apply the Confluence Hierarchy from Module 8. More stacked factors = higher probability. Which option correctly orders from MOST factors + HTF alignment to FEWEST?",
    explanation: "Correct ranking (highest→lowest): (1) HTF OB + LTF MSS + SMT divergence [3+ factors, HTF backed] → (2) Killzone + BOS + FVG [3 factors, time-confirmed] → (3) OTE only [1 tool] → (4) Single FVG in isolation [60% probability, weakest]. Always stack confluence."
  },

  // ── MODULE 6: RISK MANAGEMENT ────────────────────────────────────
  {
    id: "rm_01", module: "Risk Management", difficulty: 1, type: "PRECISION",
    concept: "1% Rule",
    prompt: "PRECISION DRILL — Your account is $50,000. Using the 1% Rule, what is your maximum risk per trade?",
    options: [
      "$500 per trade",
      "$1,000 per trade",
      "$250 per trade",
      "$5,000 per trade"
    ],
    correct: 0,
    hint: "1% of $50,000. Simple math, but the discipline behind it is profound. What's the purpose of this rule beyond just the math?",
    explanation: "$50,000 × 1% = $500 per trade. But WHY 1%? It ensures you can survive 10 consecutive losses (-10R) and still have 90% of your account. It removes emotional decision-making. It aligns with prop firm requirements. Risk management ISN'T about individual trades — it's about staying in the game."
  },
  {
    id: "rm_02", module: "Risk Management", difficulty: 2, type: "SCENARIO",
    concept: "Drawdown Management",
    prompt: "SCENARIO — You've hit 75% of your maximum daily risk at 10:30 AM. You spot a near-perfect A+ setup during the Silver Bullet window. According to the 50/75/90 Drawdown Rule, what is the CORRECT action?",
    options: [
      "Reduce position size by 50%, only take A+ setups — which this qualifies as",
      "Stop trading for the day immediately — 75% threshold means no more trades",
      "Take full size — A+ setups override drawdown rules",
      "Wait until tomorrow and take the same setup if it presents again"
    ],
    correct: 0,
    hint: "The 50/75/90 rule: at 75%, what does the protocol say? It's not STOP — it's REDUCE. What's the specific guidance at 75%?",
    explanation: "50/75/90 Rule: 75% hit → reduce size 50%, A+ setups ONLY. Since this IS an A+ Silver Bullet setup, you CAN trade — but at half size. The rule isn't binary 'stop/go'; it's a tiered risk reducer. At 90%: stop trading immediately regardless of setup quality."
  },
  {
    id: "rm_03", module: "Risk Management", difficulty: 2, type: "PRECISION",
    concept: "Prop Firm Scaling",
    prompt: "PRECISION DRILL — In the Prop Firm Scaling model (3 phases), what defines Phase 2 'Parallel Track'?",
    options: [
      "Withdraw prop profits monthly AND allocate a portion into a personal live account simultaneously",
      "Pass the prop evaluation with a perfect record before touching personal capital",
      "Switch entirely from prop to personal trading once payout targets are hit",
      "Trade multiple prop accounts to maximize monthly income"
    ],
    correct: 0,
    hint: "Phase 1 = Master Prop. Phase 3 = Full Transition. Phase 2 is the BRIDGE. What does 'parallel' suggest about what you're running simultaneously?",
    explanation: "Phase 2 = PARALLEL TRACK: run BOTH streams simultaneously. Withdraw prop profits monthly → allocate portion to personal live account. Trade same strategy but smaller size on personal account. This builds psychological adaptation to personal capital risk while compounding independently."
  },
  {
    id: "rm_04", module: "Risk Management", difficulty: 3, type: "STRESS_TEST",
    concept: "Recovery Protocol",
    prompt: "⚡ STRESS TEST — You're 8% in drawdown on your funded account. You see a setup that looks like a perfect Unicorn. Your emotional conviction is HIGH. The correct protocol is:",
    options: [
      "Risk 0.25%, kill zones only, maximum 1 trade/day, take 24-hour break after ANY loss",
      "Risk 0.5%, any setup qualifies, 2 trades max per session",
      "Risk 1% since it's a Unicorn — high-quality setups justify full size even in drawdown",
      "Take the trade at full size to recover faster — sitting out compounds the loss psychologically"
    ],
    correct: 0,
    hint: "At 8% drawdown, which recovery tier applies? There are two tiers (5% and 8%). Each has strict protocols. What does the 8% tier mandate specifically?",
    explanation: "8% Drawdown Protocol: Risk 0.25% ONLY. Kill zones ONLY. Max 1 trade/day. 24-hour break after ANY loss. The 'high conviction' feeling is often your ego speaking, not your edge. During deep drawdown, your primary job is CAPITAL PRESERVATION, not recovery."
  },
  {
    id: "rm_05", module: "Risk Management", difficulty: 1, type: "PRECISION",
    concept: "R:R",
    prompt: "PRECISION DRILL — The minimum Risk-to-Reward ratio for a valid trade setup is:",
    options: [
      "1:2 minimum — risk $1 to make at least $2",
      "1:1 — any positive expectancy is acceptable",
      "1:3 — never take less than 3R on any trade",
      "1:1.5 — the ICT standard for scalp trades"
    ],
    correct: 0,
    hint: "Think about what's in every setup checklist across all modules. What's the bare minimum stated? And why does this number matter for long-term profitability?",
    explanation: "Minimum 1:2 R:R on all setups. At 1:2, you only need a 34% win rate to break even. Combined with quality confluence setups targeting 60-70%+ accuracy, a 1:2 R:R compounds aggressively. Never take 1:1 — it requires 51% accuracy just to break even before spreads/commissions."
  },

  // ── MODULE 7: PSYCHOLOGY ─────────────────────────────────────────
  {
    id: "psy_01", module: "Psychology", difficulty: 1, type: "PRECISION",
    concept: "Three Chains",
    prompt: "PRECISION DRILL — The 'Three Chains' that destroy trading profitability according to Module 6 are:",
    options: [
      "Ego, Fear, and Greed",
      "Overtrading, Overleveraging, and Underpreparing",
      "FOMO, Revenge Trading, and Hesitation",
      "Loss Aversion, Confirmation Bias, and Overconfidence"
    ],
    correct: 0,
    hint: "These aren't strategies or techniques — they're PSYCHOLOGICAL states. Think about the core emotional drivers. What three fundamental human emotions undermine traders?",
    explanation: "EGO, FEAR, GREED — the three chains. Ego → right/wrong thinking, revenge trading. Fear → hesitation, FOMO, early exits. Greed → overtrading, overleveraging, ignoring stops. All trading mistakes trace back to one of these three. Master them = master trading."
  },
  {
    id: "psy_02", module: "Psychology", difficulty: 2, type: "SCENARIO",
    concept: "Ego",
    prompt: "SCENARIO — A trader has a bullish bias on EURUSD. Price drops 30 pips against them but the setup is technically still valid. They add to the position to 'average in.' The trade continues against them and they blow 5% of their account. Which chain is dominant?",
    options: [
      "EGO — viewing the market through 'right vs. wrong' lens, averaging into a losing position to prove correctness",
      "FEAR — afraid to take the initial loss so they doubled down",
      "GREED — wanting more profit from the setup",
      "All three equally — this is a complex psychological failure"
    ],
    correct: 0,
    hint: "What emotional need is being served by averaging in? They're not accepting being 'wrong.' They're fighting the market to prove their analysis was correct. Which chain does that represent?",
    explanation: "EGO: Averaging into a losing trade to avoid admitting the setup was wrong. 'The market is wrong, not me' thinking. The solution: view the market as neutral. Losses = tuition paid, not personal failures. A stopped trade isn't failure — averaging in and blowing up IS."
  },
  {
    id: "psy_03", module: "Psychology", difficulty: 2, type: "PRECISION",
    concept: "Golden Scenario",
    prompt: "PRECISION DRILL — The 'Golden Scenario' is defined as:",
    options: [
      "Moving stop-loss to breakeven once price moves favorably — creating a risk-free trade",
      "A setup with 5+ confluence factors and 90%+ probability",
      "The Classic Buy Day template with full AMD confirmation",
      "A 1:3+ R:R trade taken during the Silver Bullet window"
    ],
    correct: 0,
    hint: "Think about what 'golden' means psychologically. What one action makes a trade 'risk-free'? It's not about the setup quality — it's about trade MANAGEMENT.",
    explanation: "GOLDEN SCENARIO = moving stop to breakeven. Once price moves in your favor, slide the stop to your entry price. Now you CANNOT lose. You can only WIN or BREAK EVEN. This single action eliminates all three psychological chains during trade management."
  },
  {
    id: "psy_04", module: "Psychology", difficulty: 3, type: "STRESS_TEST",
    concept: "Discipline",
    prompt: "⚡ STRESS TEST — You've taken 2 trades today, both losses. Your daily limit allows for a 3rd trade. You're down 1.8R. You spot what appears to be an A+ setup. Your internal state is: frustrated, wanting to recover. What is the CORRECT institutional decision?",
    options: [
      "Do Nothing — 80% of account violations are emotional decisions. Frustrated state = compromised edge",
      "Take the trade — A+ setups override emotional state considerations",
      "Take the trade at 50% size as the Cooling Off Protocol allows 3 losses before stopping",
      "Switch to demo for this trade to 'test' the setup before going live"
    ],
    correct: 0,
    hint: "The Cooling Off Protocol: 2 losses = what? And separately: you're frustrated and want to recover. What psychological state is THAT? Does your edge work at full power when this state is active?",
    explanation: "DO NOTHING. Cooling Off Protocol: 2 losses = no more trading until NEXT DAY. Additionally, your psychological state (frustrated, recovery-seeking) = compromised cognition. The 80/20 rule: 80% of account violations = emotional decisions. No setup, no matter how perfect, is worth trading from a compromised state."
  },

  // ── MODULE 8: CONFLUENCE ──────────────────────────────────────────
  {
    id: "conf_01", module: "Confluence", difficulty: 1, type: "PRECISION",
    concept: "Confluence Scoring",
    prompt: "PRECISION DRILL — Using the Confluence Scoring System, a setup has: Clear liquidity level (+2) + Kill zone timing (+1) + HTF bias (+1) + FVG/OB confluence (+1). What is the total score and what position size does it warrant?",
    options: [
      "5 points = Reduced size — meets minimum threshold but not full confidence",
      "5 points = Standard size — above the skip threshold",
      "5 points = Maximum size — any positive score allows full risk",
      "5 points = Skip trade — need 7+ for any position"
    ],
    correct: 0,
    hint: "Add it up: 2+1+1+1 = 5. Now check the thresholds: Below 5 = skip. 5-6 = ? 7-8 = ? 9-11 = ?",
    explanation: "5 points = REDUCED SIZE. Thresholds: <5 = skip trade. 5-6 = reduced size. 7-8 = standard size. 9-11 = maximum size. With 5 points, you CAN trade but should size down. Missing: strong sweep momentum (+2) would have pushed to 7 for standard size."
  },
  {
    id: "conf_02", module: "Confluence", difficulty: 2, type: "CONFLUENCE_RANK",
    concept: "Confluence Hierarchy",
    prompt: "CONFLUENCE RANK — Rank these 4 setups from HIGHEST to LOWEST probability according to the Module 8 hierarchy:",
    options: [
      "Single OB (70%) → CISD+IFVG+SMT (75%) → OTE+FVG+Killzone (80%) → HTF+Killzone+Turtle+FVG+OB (90%+)",
      "HTF+Killzone+Turtle+FVG+OB (90%+) → OTE+FVG+Killzone (80%) → CISD+IFVG+SMT (75%) → Single OB (70%)",
      "CISD+IFVG+SMT (75%) → HTF+Killzone+Turtle+FVG+OB (90%+) → Single OB (70%) → OTE+FVG+Killzone (80%)",
      "All setups have the same probability when backtested properly"
    ],
    correct: 1,
    hint: "The Module 8 Confluence Hierarchy lists Rank 1 through Rank 6. More stacked factors = higher rank = higher probability. Match each setup to its rank.",
    explanation: "CORRECT ORDER (highest→lowest): Rank 1 (90%+): HTF Bias + Killzone + Turtle Soup + FVG + OB. Rank 3 (80%): OTE + FVG + Killzone. Rank 4 (75%): CISD + IFVG + SMT. Rank 5 (70%): Single OB + ADR + Structure. Always trade the highest-probability setup available."
  },
  {
    id: "conf_03", module: "Confluence", difficulty: 2, type: "SCENARIO",
    concept: "Price Cycle",
    prompt: "SCENARIO — Price has been consolidating sideways for 3 sessions. Retail traders are 'bored.' Then a false breakout below key support triggers shorts, immediately reverses, and launches strongly higher for 2 days with displacement. Which phase JUST completed, and what comes next?",
    options: [
      "MANIPULATION complete (stop hunt/Judas swing) → DISTRIBUTION begins (true directional expansion)",
      "ACCUMULATION complete → MANIPULATION begins (the reversal up was the manipulation)",
      "DISTRIBUTION complete → RETRACEMENT/REACCUMULATION begins",
      "REACCUMULATION complete → new ACCUMULATION phase begins"
    ],
    correct: 0,
    hint: "The false breakout below = trap phase. The immediate reversal + strong 2-day move = what phase? Match the behavior to the AMD cycle phase names.",
    explanation: "MANIPULATION just completed (the false bearish breakout sweeping retail shorts). The strong 2-day displacement upward = start of DISTRIBUTION. Accumulation was the 3-session sideways consolidation. The cycle: Accumulation (consolidation) → Manipulation (false break) → Distribution (true move) → Retracement → repeat."
  },
  {
    id: "conf_04", module: "Confluence", difficulty: 3, type: "ERROR_SPOTTING",
    concept: "Daily Profiles",
    prompt: "ERROR SPOTTING — A trader identifies a potential Classic Buy Day. London session sweeps below the Asian low (Manipulation phase). Instead of waiting for NY expansion, they SHORT during London because 'price is clearly going down.' Find the fatal error.",
    options: [
      "Trading against the Daily Profile — London's downside sweep IS the Manipulation. Shorting here means selling exactly where institutions are BUYING",
      "The stop loss placement was wrong for a short position",
      "The Classic Buy Day profile doesn't include a London sweep",
      "The trader should have waited for the London Close, not NY"
    ],
    correct: 0,
    hint: "In a Classic Buy Day, what is London's ROLE? Is the downside sweep the TRUE directional move, or is it the setup for the true move? Who is on the other side of your short?",
    explanation: "FATAL ERROR: In Classic Buy Day, London's downside raid IS THE JUDAS SWING (Manipulation phase). By shorting here, the trader is SELLING into institutional buying. Institutions swept SSL to collect long orders — they're now long. The trader just sold to the institution and will be squeezed higher in NY. Always identify the profile FIRST."
  },
  {
    id: "conf_05", module: "Confluence", difficulty: 2, type: "SCENARIO",
    concept: "News Management",
    prompt: "SCENARIO — It's 8:20 AM EST. Non-Farm Payrolls releases in 10 minutes. You have an open trade showing +1.8R profit. According to News Management Rules, what should you do?",
    options: [
      "Close or significantly reduce the position before NFP — Red Folder news = EXTREME impact, slippage risk",
      "Move stop to breakeven and let it run — already at +1.8R so worst case is breakeven",
      "Take full profit immediately regardless of the setup quality",
      "NFP only affects USD pairs — check if your instrument is correlated before deciding"
    ],
    correct: 0,
    hint: "NFP is a Red Folder event. What's the Rule for Red Folder news? And specifically regarding positions already open going into extreme news — what does slippage risk mean for a +1.8R position?",
    explanation: "CLOSE OR REDUCE before NFP. Red Folder = EXTREME volatility. Slippage during NFP can turn a +1.8R into a -2R loss in seconds. The rule: Never trade INTO red-folder news. An open position is being TRADED into it by holding. Lock in profits before the data bomb drops."
  },

  // ── ADDITIONAL QUESTIONS ─────────────────────────────────────────
  {
    id: "ms_07", module: "Market Structure", difficulty: 3, type: "SCENARIO",
    concept: "Top Down Analysis",
    prompt: "SCENARIO — Weekly: Bullish trend, price at H4 OB. Daily: BOS upward, pullback to 4H FVG. 1H: CHoCH forming. 15M: Small bearish FVG. M5: Strong bearish momentum. Your M5 analysis says SHORT. What does top-down analysis tell you?",
    options: [
      "STAND ASIDE or go LONG — M5 bearish signal is a LTF pullback against bullish HTF bias. HTF dominates",
      "SHORT — M5 gives the most precise signal for execution",
      "WAIT — the CHoCH on 1H could mean a larger reversal is developing",
      "SHORT with tight stop — use M5 momentum for a scalp against HTF"
    ],
    correct: 0,
    hint: "Weekly bullish → Daily bullish BOS → pulling back to 4H FVG. The M5 bearish move — in the context of ALL higher timeframes pointing up — what IS this M5 move likely to be?",
    explanation: "HTF DOMINATES. The M5 bearish move is a PULLBACK within a bullish HTF narrative. Price is retracing to the Daily FVG and 4H OB — exactly where smart money BUYS. The M5 short signal is the Judas swing misleading retail. Top-down rule: if LTF opposes HTF, stand aside or trade WITH HTF."
  },
  {
    id: "liq_06", module: "Liquidity", difficulty: 3, type: "SCENARIO",
    concept: "Stop Hunt",
    prompt: "SCENARIO — Price forms a perfect double bottom at 1.1700. Multiple retail traders go long with stops just below 1.1700. Price briefly dips to 1.1695, triggering all stops, then rockets +150 pips higher. A retail trader thinks this was 'bad luck.' What ACTUALLY happened?",
    options: [
      "Engineered stop hunt — institutions needed the sell-side liquidity (retail long stops) to FILL their buy orders at scale",
      "Random price volatility — the 5-pip spike was noise before the real move",
      "A Turtle Soup setup activated by accident",
      "Breakaway Gap formed, pulling price temporarily below the double bottom"
    ],
    correct: 0,
    hint: "Why would price need to go 5 pips BELOW an obvious level before making a 150-pip move? Who needed what from those stop-loss orders?",
    explanation: "ENGINEERED STOP HUNT: Institutions couldn't buy 150 pips worth of position at scale without sellers. Where do sellers exist? At retail STOP LOSSES below 1.1700. By driving price to 1.1695, they triggered all those stops (sell orders) and bought every single one. That was their entry fill. The 150-pip rally was their distribution."
  },
  {
    id: "fvg_05", module: "FVGs & Gaps", difficulty: 2, type: "PRECISION",
    concept: "CE",
    prompt: "PRECISION DRILL — Consequent Encroachment (CE) refers to:",
    options: [
      "The 50% midpoint of an FVG — the optimal precision entry level within the gap",
      "When price fully fills and closes through an entire FVG",
      "The moment an FVG becomes an IFVG after being breached",
      "The wick of the first candle that defines the FVG boundary"
    ],
    correct: 0,
    hint: "The word 'consequent' implies a result. 'Encroachment' means entering a territory. The 50% level 'encroaches' on something. What does the 50% midpoint of a gap represent?",
    explanation: "CE = 50% midpoint of the FVG (or any gap/inefficiency). This is the precision entry level. Instead of entering at the top edge of a bullish FVG, wait for CE (50%) for a tighter stop and better R:R. If price respects CE and doesn't fully fill, strong continuation is likely."
  },
  {
    id: "se_08", module: "Setups & Entries", difficulty: 2, type: "SCENARIO",
    concept: "Silver Bullet",
    prompt: "SCENARIO — It's 11:15 AM EST. You spot a perfect Silver Bullet setup: liquidity sweep, displacement, BOS, fresh FVG — all aligned with daily bullish bias. You enter the trade. Why is this a MISTAKE despite perfect technical conditions?",
    options: [
      "TIME invalidates the setup — 11:15 AM is OUTSIDE the NY AM Silver Bullet window (9:50-11:10 AM)",
      "Silver Bullet setups require the session to open with a gap first",
      "The setup is valid — time windows are guidelines, not hard rules",
      "The trade is valid if the FVG formed within the window, even if entry is after"
    ],
    correct: 0,
    hint: "The NY AM Silver Bullet ends at 11:10 AM. It's 11:15 AM. The setup looks perfect technically. But what is the GOLDEN RULE of Silver Bullet?",
    explanation: "TIME IS THE EDGE. Golden Rule: the setup ONLY EXISTS inside the time windows. 11:15 AM = 5 minutes after the NY AM window closes. That FVG may have formed inside the window, but the setup's validity EXPIRED at 11:10 AM. One minute outside = invalidated. This is non-negotiable."
  },
  {
    id: "rm_06", module: "Risk Management", difficulty: 1, type: "PRECISION",
    concept: "Position Sizing",
    prompt: "PRECISION DRILL — Account: $10,000. Risk: 1% = $100. Stop loss: 20 pips. Pip value (EURUSD standard lot): $10/pip. What is the correct position size?",
    options: [
      "0.5 standard lots — ($100 ÷ 20 pips) ÷ $10/pip = 0.5",
      "1 standard lot — risking exactly $200 per 20 pips",
      "2 mini lots — $100 ÷ $1/pip/mini lot = 100 mini pips",
      "0.1 standard lots — conservative sizing for new accounts"
    ],
    correct: 0,
    hint: "Formula: Position Size = (Account × Risk%) ÷ (Stop Loss pips × Pip Value). Plug in: Risk amount = $100. Stop = 20 pips × $10 = $200 per lot. So how many lots = $100 risk?",
    explanation: "Position Size = $100 ÷ (20 × $10) = $100 ÷ $200 = 0.5 lots. At 0.5 lots, each pip = $5. 20 pips × $5 = $100 risk. Always calculate BEFORE entry. Never guess size. This is the difference between professional and retail."
  },
  {
    id: "conf_06", module: "Confluence", difficulty: 2, type: "SCENARIO",
    concept: "Daily Profiles",
    prompt: "SCENARIO — It's 10:30 AM EST. London swept Asian lows, reversed, pushed above the Asian high, then came back down to the Asian range midpoint. Price has been chopping since. It's the second consecutive session like this. Which Daily Profile is likely active?",
    options: [
      "London Swing to Z Day — narrow range, exhausted trend, no NY expansion expected",
      "Classic Buy Day — London completed the Manipulation phase, NY will distribute",
      "Seek and Destroy — both sides of the range swept, zig-zag continuation expected",
      "Range to NYOLC Rally — a news catalyst will drive breakout"
    ],
    correct: 0,
    hint: "Both the Asian low AND high were swept, but price returned to the midpoint with choppy action. Two consecutive sessions like this. What profile describes 'no sustained follow-through' and 'Z-shaped' price delivery?",
    explanation: "LONDON SWING TO Z DAY: after explosive directional days, the market pauses. London mimics Classic Buy/Sell but returns to range center. No NY expansion. Second consecutive session confirms trend fatigue. Action: avoid aggressive directional trades, wait for confirmed breakout, or focus on range scalps."
  },
];

// ── ADAPTIVE ENGINE ─────────────────────────────────────────────────
const INITIAL_KNOWLEDGE_GRAPH = () => MODULES.reduce((acc, m) => ({
  ...acc,
  [m]: { correct: 0, wrong: 0, streak: 0, mastery: 0, lastSeen: null }
}), {});

const computeMastery = (node) => {
  const total = node.correct + node.wrong;
  if (total === 0) return 0;
  const accuracy = node.correct / total;
  const calibrated = Math.min(1, total / 10); // ramp up weight with experience
  return Math.round(accuracy * calibrated * 100);
};

const getWeakestModule = (kg) => {
  return MODULES.reduce((weakest, m) => {
    const score = computeMastery(kg[m]);
    return score < computeMastery(kg[weakest]) ? m : weakest;
  }, MODULES[0]);
};

const getMasteryLevel = (avgMastery) => {
  if (avgMastery >= 75) return { label: "INSTITUTIONAL", color: "#a855f7", tier: 4 };
  if (avgMastery >= 50) return { label: "ADVANCED", color: "#00d4ff", tier: 3 };
  if (avgMastery >= 25) return { label: "DEVELOPING", color: "#f59e0b", tier: 2 };
  return { label: "BEGINNER", color: "#64748b", tier: 1 };
};

// ── STYLES ──────────────────────────────────────────────────────────
const STYLES = `
  @import url('https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@300;400;500;700&family=Rajdhani:wght@400;500;600;700&display=swap');
  
  :root {
    --bg: #070a0e;
    --bg2: #0d1117;
    --bg3: #111820;
    --border: #1a2840;
    --cyan: #00d4ff;
    --purple: #a855f7;
    --green: #10b981;
    --red: #ef4444;
    --amber: #f59e0b;
    --text: #c8d8e8;
    --muted: #4a6080;
    --font-mono: 'JetBrains Mono', monospace;
    --font-head: 'Rajdhani', sans-serif;
  }
  
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { background: var(--bg); color: var(--text); font-family: var(--font-mono); }
  
  .scanline {
    position: fixed; top: 0; left: 0; width: 100%; height: 100%;
    background: repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(0,212,255,0.01) 2px, rgba(0,212,255,0.01) 4px);
    pointer-events: none; z-index: 1000;
  }
  
  .grid-bg {
    position: fixed; top: 0; left: 0; width: 100%; height: 100%;
    background-image: 
      linear-gradient(rgba(0,212,255,0.03) 1px, transparent 1px),
      linear-gradient(90deg, rgba(0,212,255,0.03) 1px, transparent 1px);
    background-size: 40px 40px;
    pointer-events: none;
  }
  
  .glow-cyan { box-shadow: 0 0 20px rgba(0,212,255,0.15); }
  .glow-purple { box-shadow: 0 0 20px rgba(168,85,247,0.2); }
  
  @keyframes pulse-cyan {
    0%, 100% { opacity: 1; }
    50% { opacity: 0.6; }
  }
  @keyframes slide-in {
    from { opacity: 0; transform: translateY(16px); }
    to { opacity: 1; transform: translateY(0); }
  }
  @keyframes fade-in {
    from { opacity: 0; }
    to { opacity: 1; }
  }
  @keyframes ticker {
    0% { transform: translateX(100%); }
    100% { transform: translateX(-100%); }
  }
  @keyframes shake {
    0%, 100% { transform: translateX(0); }
    20% { transform: translateX(-6px); }
    40% { transform: translateX(6px); }
    60% { transform: translateX(-4px); }
    80% { transform: translateX(4px); }
  }
  
  .animate-slide-in { animation: slide-in 0.3s ease forwards; }
  .animate-fade-in { animation: fade-in 0.4s ease forwards; }
  .animate-shake { animation: shake 0.4s ease; }
  .animate-pulse-cyan { animation: pulse-cyan 2s infinite; }
  
  .cyber-btn {
    background: transparent;
    border: 1px solid var(--cyan);
    color: var(--cyan);
    font-family: var(--font-mono);
    font-size: 12px;
    font-weight: 500;
    letter-spacing: 0.1em;
    padding: 10px 20px;
    cursor: pointer;
    transition: all 0.2s;
    text-transform: uppercase;
    clip-path: polygon(8px 0%, 100% 0%, calc(100% - 8px) 100%, 0% 100%);
  }
  .cyber-btn:hover {
    background: rgba(0,212,255,0.1);
    box-shadow: 0 0 15px rgba(0,212,255,0.3);
  }
  .cyber-btn:disabled { opacity: 0.3; cursor: not-allowed; }
  
  .cyber-btn-purple {
    border-color: var(--purple); color: var(--purple);
    clip-path: polygon(8px 0%, 100% 0%, calc(100% - 8px) 100%, 0% 100%);
  }
  .cyber-btn-purple:hover { background: rgba(168,85,247,0.1); box-shadow: 0 0 15px rgba(168,85,247,0.3); }
  
  .option-btn {
    width: 100%; text-align: left; padding: 14px 18px;
    background: rgba(13,17,23,0.8); border: 1px solid var(--border);
    color: var(--text); font-family: var(--font-mono); font-size: 13px;
    cursor: pointer; transition: all 0.2s; border-radius: 2px;
    display: flex; align-items: flex-start; gap: 12px;
  }
  .option-btn:hover:not(:disabled) {
    border-color: var(--cyan); background: rgba(0,212,255,0.05);
    transform: translateX(3px);
  }
  .option-btn.correct { border-color: var(--green) !important; background: rgba(16,185,129,0.08) !important; }
  .option-btn.wrong { border-color: var(--red) !important; background: rgba(239,68,68,0.08) !important; }
  .option-btn:disabled { cursor: default; }
  
  .scrollbar-thin::-webkit-scrollbar { width: 4px; }
  .scrollbar-thin::-webkit-scrollbar-track { background: var(--bg2); }
  .scrollbar-thin::-webkit-scrollbar-thumb { background: var(--border); border-radius: 2px; }
  
  .mastery-bar { height: 3px; background: var(--border); border-radius: 1px; overflow: hidden; }
  .mastery-fill { height: 100%; border-radius: 1px; transition: width 0.8s ease; }
  
  .card {
    background: var(--bg2);
    border: 1px solid var(--border);
    border-radius: 3px;
  }
  
  .type-badge {
    font-family: var(--font-mono);
    font-size: 10px; font-weight: 700;
    padding: 3px 8px; letter-spacing: 0.12em;
    border-radius: 2px;
  }
  
  .stress-timer-ring {
    position: relative;
    display: inline-flex;
    align-items: center;
    justify-content: center;
  }
  
  input[type=range] { accent-color: var(--cyan); }
`;

// ── COMPONENTS ──────────────────────────────────────────────────────

const TypeBadge = ({ type }) => {
  const map = {
    PRECISION: { bg: "rgba(0,212,255,0.15)", color: "#00d4ff" },
    SCENARIO: { bg: "rgba(168,85,247,0.15)", color: "#a855f7" },
    ERROR_SPOTTING: { bg: "rgba(239,68,68,0.15)", color: "#ef4444" },
    CONFLUENCE_RANK: { bg: "rgba(245,158,11,0.15)", color: "#f59e0b" },
    STRESS_TEST: { bg: "rgba(16,185,129,0.15)", color: "#10b981" },
  };
  const s = map[type] || map.PRECISION;
  return (
    <span className="type-badge" style={{ background: s.bg, color: s.color }}>
      {type === "STRESS_TEST" ? "⚡ " : ""}{type.replace("_", " ")}
    </span>
  );
};

const MasteryBar = ({ value, color }) => (
  <div className="mastery-bar">
    <div className="mastery-fill" style={{ width: `${value}%`, background: color }} />
  </div>
);

const StressTimer = ({ seconds, maxSeconds }) => {
  const pct = seconds / maxSeconds;
  const r = 22;
  const circ = 2 * Math.PI * r;
  const dashoffset = circ * (1 - pct);
  const color = pct > 0.5 ? "#00d4ff" : pct > 0.25 ? "#f59e0b" : "#ef4444";
  return (
    <div className="stress-timer-ring">
      <svg width="60" height="60" style={{ transform: "rotate(-90deg)" }}>
        <circle cx="30" cy="30" r={r} fill="none" stroke="#1a2840" strokeWidth="3" />
        <circle cx="30" cy="30" r={r} fill="none" stroke={color} strokeWidth="3"
          strokeDasharray={circ} strokeDashoffset={dashoffset}
          style={{ transition: "stroke-dashoffset 1s linear, stroke 0.5s" }}
        />
      </svg>
      <span style={{ position: "absolute", fontSize: "14px", fontWeight: "700", color }}>{seconds}</span>
    </div>
  );
};

// ── LANDING PAGE ─────────────────────────────────────────────────────
const LandingPage = ({ onEnter, masteryLevel, totalSessions }) => {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setTick(x => x + 1), 80);
    return () => clearInterval(t);
  }, []);
  const ml = getMasteryLevel(masteryLevel);

  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "20px", position: "relative" }}>
      <div style={{ textAlign: "center", maxWidth: 640, animation: "fade-in 1s ease" }}>
        {/* Logo */}
        <div style={{ marginBottom: 32 }}>
          <div style={{ fontFamily: "var(--font-head)", fontSize: 11, letterSpacing: "0.4em", color: "var(--muted)", marginBottom: 8 }}>
            INSTITUTIONAL OPERATOR ACADEMY
          </div>
          <div style={{ position: "relative", display: "inline-block" }}>
            <div style={{ fontFamily: "var(--font-head)", fontSize: "clamp(28px,6vw,52px)", fontWeight: 700, letterSpacing: "0.05em", lineHeight: 1 }}>
              <span style={{ color: "var(--cyan)" }}>PODGE</span>
              <span style={{ color: "var(--muted)", margin: "0 12px" }}>×</span>
              <span style={{ color: "var(--text)" }}>TERRA</span>
            </div>
            <div style={{ fontFamily: "var(--font-head)", fontSize: "clamp(14px,3vw,22px)", color: "var(--purple)", letterSpacing: "0.3em", marginTop: 4 }}>
              TRADING
            </div>
          </div>
          <div style={{ marginTop: 16, height: 1, background: "linear-gradient(90deg, transparent, var(--cyan), transparent)" }} />
        </div>

        {/* Status */}
        <div className="card" style={{ padding: 20, marginBottom: 32, textAlign: "left" }}>
          <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 16 }}>
            <div>
              <div style={{ fontSize: 10, color: "var(--muted)", letterSpacing: "0.1em", marginBottom: 4 }}>MASTERY LEVEL</div>
              <div style={{ fontFamily: "var(--font-head)", fontSize: 18, fontWeight: 700, color: ml.color }}>{ml.label}</div>
            </div>
            <div>
              <div style={{ fontSize: 10, color: "var(--muted)", letterSpacing: "0.1em", marginBottom: 4 }}>SESSIONS COMPLETED</div>
              <div style={{ fontFamily: "var(--font-head)", fontSize: 18, fontWeight: 700, color: "var(--text)" }}>{totalSessions}</div>
            </div>
            <div>
              <div style={{ fontSize: 10, color: "var(--muted)", letterSpacing: "0.1em", marginBottom: 4 }}>OVERALL MASTERY</div>
              <div style={{ fontFamily: "var(--font-head)", fontSize: 18, fontWeight: 700, color: "var(--cyan)" }}>{masteryLevel}%</div>
            </div>
          </div>
          <div style={{ marginTop: 12 }}>
            <MasteryBar value={masteryLevel} color={ml.color} />
          </div>
        </div>

        {/* Manifesto */}
        <div style={{ marginBottom: 32, padding: "0 20px" }}>
          <p style={{ fontSize: 12, lineHeight: 1.8, color: "var(--muted)", letterSpacing: "0.02em" }}>
            Markets are not chaotic — they are engineered. Price action does not move randomly; it is delivered toward liquidity. This academy will rewire your thinking from retail speculation to institutional precision.
          </p>
        </div>

        {/* Enter button */}
        <button className="cyber-btn" onClick={onEnter}
          style={{ fontSize: 14, padding: "16px 48px", letterSpacing: "0.2em" }}>
          ENTER THE ACADEMY
        </button>

        <div style={{ marginTop: 20, display: "flex", gap: 24, justifyContent: "center", flexWrap: "wrap" }}>
          {["119-PAGE MANUAL", "8 MODULES", "ADAPTIVE ENGINE", "KNOWLEDGE GRAPH"].map(t => (
            <span key={t} style={{ fontSize: 10, color: "var(--muted)", letterSpacing: "0.1em" }}>● {t}</span>
          ))}
        </div>
      </div>
    </div>
  );
};

// ── SIDEBAR ──────────────────────────────────────────────────────────
const Sidebar = ({ knowledgeGraph, streak, todaysFocus, sessionAccuracy, sessionQ, totalQ }) => {
  const moduleScores = MODULES.map(m => ({
    module: m, mastery: computeMastery(knowledgeGraph[m])
  }));
  const avgMastery = Math.round(moduleScores.reduce((a, b) => a + b.mastery, 0) / MODULES.length);
  const ml = getMasteryLevel(avgMastery);

  const radarData = moduleScores.map(({ module, mastery }) => ({
    subject: module.split(" ")[0],
    value: mastery || 2
  }));

  return (
    <div style={{ width: 240, minWidth: 240, background: "var(--bg2)", borderRight: "1px solid var(--border)", padding: "16px 12px", height: "100%", overflowY: "auto", display: "flex", flexDirection: "column", gap: 20 }}
      className="scrollbar-thin">

      {/* Header */}
      <div>
        <div style={{ fontFamily: "var(--font-head)", fontSize: 11, letterSpacing: "0.3em", color: "var(--muted)" }}>P × T ACADEMY</div>
        <div style={{ fontFamily: "var(--font-head)", fontSize: 16, fontWeight: 700, color: ml.color, marginTop: 2 }}>{ml.label}</div>
        <MasteryBar value={avgMastery} color={ml.color} />
        <div style={{ fontSize: 10, color: "var(--muted)", marginTop: 4 }}>{avgMastery}% OVERALL</div>
      </div>

      {/* Streak */}
      <div className="card" style={{ padding: 12 }}>
        <div style={{ fontSize: 10, color: "var(--muted)", letterSpacing: "0.1em", marginBottom: 6 }}>SESSION STATS</div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
          {[
            { label: "STREAK", value: streak, color: streak > 0 ? "var(--amber)" : "var(--muted)" },
            { label: "ACCURACY", value: totalQ > 0 ? `${Math.round((sessionAccuracy / totalQ) * 100)}%` : "—", color: "var(--cyan)" },
          ].map(s => (
            <div key={s.label} style={{ textAlign: "center" }}>
              <div style={{ fontFamily: "var(--font-head)", fontSize: 22, fontWeight: 700, color: s.color }}>{s.value}</div>
              <div style={{ fontSize: 9, color: "var(--muted)", letterSpacing: "0.1em" }}>{s.label}</div>
            </div>
          ))}
        </div>
        {streak >= 3 && (
          <div style={{ marginTop: 8, textAlign: "center", fontSize: 10, color: "var(--amber)", animation: "pulse-cyan 2s infinite" }}>
            🔥 DIFFICULTY INCREASING
          </div>
        )}
      </div>

      {/* Today's Focus */}
      <div>
        <div style={{ fontSize: 10, color: "var(--muted)", letterSpacing: "0.1em", marginBottom: 6 }}>TODAY'S FOCUS</div>
        <div style={{ background: "rgba(168,85,247,0.08)", border: "1px solid rgba(168,85,247,0.3)", borderRadius: 2, padding: "8px 10px" }}>
          <div style={{ fontSize: 11, color: "var(--purple)", fontWeight: 500 }}>{todaysFocus}</div>
        </div>
      </div>

      {/* Radar Chart */}
      <div>
        <div style={{ fontSize: 10, color: "var(--muted)", letterSpacing: "0.1em", marginBottom: 6 }}>KNOWLEDGE GRAPH</div>
        <ResponsiveContainer width="100%" height={160}>
          <RadarChart data={radarData} cx="50%" cy="50%">
            <PolarGrid stroke="#1a2840" />
            <PolarAngleAxis dataKey="subject" tick={{ fill: "#4a6080", fontSize: 9, fontFamily: "JetBrains Mono" }} />
            <Radar name="mastery" dataKey="value" stroke="#00d4ff" fill="#00d4ff" fillOpacity={0.15} />
          </RadarChart>
        </ResponsiveContainer>
      </div>

      {/* Module List */}
      <div>
        <div style={{ fontSize: 10, color: "var(--muted)", letterSpacing: "0.1em", marginBottom: 8 }}>MODULE PROGRESS</div>
        {moduleScores.map(({ module, mastery }) => {
          const col = mastery >= 75 ? "var(--purple)" : mastery >= 50 ? "var(--cyan)" : mastery >= 25 ? "var(--amber)" : "var(--muted)";
          return (
            <div key={module} style={{ marginBottom: 8 }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 10, marginBottom: 3 }}>
                <span style={{ color: module === todaysFocus ? "var(--purple)" : "var(--muted)" }}>
                  {module === todaysFocus ? "▶ " : ""}{module.length > 16 ? module.slice(0, 16) + "…" : module}
                </span>
                <span style={{ color: col }}>{mastery}%</span>
              </div>
              <MasteryBar value={mastery} color={col} />
            </div>
          );
        })}
      </div>
    </div>
  );
};

// ── SESSION REPORT ────────────────────────────────────────────────────
const SessionReport = ({ results, knowledgeGraph, onRestart }) => {
  const correct = results.filter(r => r.correct).length;
  const total = results.length;
  const accuracy = total > 0 ? Math.round((correct / total) * 100) : 0;

  // Calibration analysis
  const calibrationData = results.map((r, i) => ({
    q: i + 1,
    certainty: r.certainty,
    actual: r.correct ? 5 : 1
  }));
  const avgCertainty = results.reduce((a, b) => a + (b.certainty || 3), 0) / (results.length || 1);
  const calibrationGap = Math.abs(avgCertainty - (accuracy / 20));

  const moduleData = MODULES.map(m => ({
    module: m.split(" ")[0],
    mastery: computeMastery(knowledgeGraph[m]),
    fill: computeMastery(knowledgeGraph[m]) >= 50 ? "#00d4ff" : "#f59e0b"
  }));

  const weakModules = MODULES.filter(m => computeMastery(knowledgeGraph[m]) < 40).slice(0, 3);
  const grade = accuracy >= 85 ? "INSTITUTIONAL" : accuracy >= 70 ? "ADVANCED" : accuracy >= 50 ? "DEVELOPING" : "BEGINNER";
  const gradeColor = accuracy >= 85 ? "var(--purple)" : accuracy >= 70 ? "var(--cyan)" : accuracy >= 50 ? "var(--amber)" : "var(--muted)";

  return (
    <div style={{ padding: "32px 24px", maxWidth: 760, margin: "0 auto", animation: "fade-in 0.5s ease" }}>
      <div style={{ textAlign: "center", marginBottom: 32 }}>
        <div style={{ fontFamily: "var(--font-head)", fontSize: 11, letterSpacing: "0.4em", color: "var(--muted)", marginBottom: 8 }}>SESSION COMPLETE</div>
        <div style={{ fontFamily: "var(--font-head)", fontSize: "clamp(28px,5vw,44px)", fontWeight: 700, color: gradeColor }}>{grade}</div>
        <div style={{ height: 1, background: `linear-gradient(90deg, transparent, ${gradeColor}, transparent)`, margin: "12px 0" }} />
      </div>

      {/* Score Grid */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: 12, marginBottom: 24 }}>
        {[
          { label: "ACCURACY", value: `${accuracy}%`, color: gradeColor },
          { label: "CORRECT", value: `${correct}/${total}`, color: "var(--green)" },
          { label: "AVG CERTAINTY", value: `${avgCertainty.toFixed(1)}/5`, color: "var(--cyan)" },
          { label: "CALIBRATION GAP", value: calibrationGap.toFixed(1), color: calibrationGap < 1 ? "var(--green)" : "var(--amber)" },
        ].map(s => (
          <div key={s.label} className="card" style={{ padding: 16, textAlign: "center" }}>
            <div style={{ fontFamily: "var(--font-head)", fontSize: 28, fontWeight: 700, color: s.color }}>{s.value}</div>
            <div style={{ fontSize: 9, color: "var(--muted)", letterSpacing: "0.1em", marginTop: 4 }}>{s.label}</div>
          </div>
        ))}
      </div>

      {/* Module Performance Chart */}
      <div className="card" style={{ padding: 16, marginBottom: 24 }}>
        <div style={{ fontSize: 10, color: "var(--muted)", letterSpacing: "0.1em", marginBottom: 12 }}>MODULE MASTERY</div>
        <ResponsiveContainer width="100%" height={160}>
          <BarChart data={moduleData} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
            <XAxis dataKey="module" tick={{ fill: "#4a6080", fontSize: 9, fontFamily: "JetBrains Mono" }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fill: "#4a6080", fontSize: 9, fontFamily: "JetBrains Mono" }} axisLine={false} tickLine={false} domain={[0, 100]} />
            <Tooltip contentStyle={{ background: "#0d1117", border: "1px solid #1a2840", fontSize: 11, fontFamily: "JetBrains Mono" }} />
            <Bar dataKey="mastery" radius={[2, 2, 0, 0]}>
              {moduleData.map((entry, i) => <Cell key={i} fill={entry.fill} />)}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Review: Wrong answers */}
      {results.filter(r => !r.correct).length > 0 && (
        <div className="card" style={{ padding: 16, marginBottom: 24 }}>
          <div style={{ fontSize: 10, color: "var(--muted)", letterSpacing: "0.1em", marginBottom: 12 }}>MISTAKES TO REVIEW</div>
          {results.filter(r => !r.correct).map((r, i) => (
            <div key={i} style={{ borderBottom: "1px solid var(--border)", paddingBottom: 10, marginBottom: 10 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                <TypeBadge type={r.type} />
                <span style={{ fontSize: 10, color: "var(--muted)" }}>{r.module} · {r.concept}</span>
              </div>
              <div style={{ fontSize: 12, color: "var(--text)", marginBottom: 4 }}>{r.prompt.slice(0, 80)}…</div>
              <div style={{ fontSize: 11, color: "var(--green)" }}>✓ {r.explanation.slice(0, 100)}…</div>
            </div>
          ))}
        </div>
      )}

      {/* Recommended Drills */}
      {weakModules.length > 0 && (
        <div className="card" style={{ padding: 16, marginBottom: 24, borderColor: "rgba(168,85,247,0.3)" }}>
          <div style={{ fontSize: 10, color: "var(--purple)", letterSpacing: "0.1em", marginBottom: 12 }}>RECOMMENDED NEXT DRILLS</div>
          {weakModules.map(m => (
            <div key={m} style={{ display: "flex", alignItems: "center", gap: 8, padding: "6px 0", borderBottom: "1px solid var(--border)" }}>
              <span style={{ color: "var(--purple)" }}>▸</span>
              <span style={{ fontSize: 12 }}>{m}</span>
              <span style={{ marginLeft: "auto", fontSize: 10, color: "var(--muted)" }}>{computeMastery(knowledgeGraph[m])}% mastery</span>
            </div>
          ))}
        </div>
      )}

      <div style={{ textAlign: "center" }}>
        <button className="cyber-btn" onClick={onRestart} style={{ fontSize: 13, padding: "14px 40px" }}>
          START NEW SESSION
        </button>
      </div>
    </div>
  );
};

// ── MAIN APP ──────────────────────────────────────────────────────────
export default function App() {
  const [screen, setScreen] = useState("landing"); // landing | intro | quiz | report
  const [knowledgeGraph, setKnowledgeGraph] = useState(INITIAL_KNOWLEDGE_GRAPH());
  const [totalSessions, setTotalSessions] = useState(0);

  // Quiz state
  const [questionQueue, setQuestionQueue] = useState([]);
  const [currentQIndex, setCurrentQIndex] = useState(0);
  const [currentDifficulty, setCurrentDifficulty] = useState(1);
  const [consecutiveCorrect, setConsecutiveCorrect] = useState(0);
  const [consecutiveWrong, setConsecutiveWrong] = useState(0);
  const [streak, setStreak] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState(null);
  const [showFeedback, setShowFeedback] = useState(false);
  const [certainty, setCertainty] = useState(3);
  const [certaintySubmitted, setCertaintySubmitted] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [hintUsed, setHintUsed] = useState(false);
  const [results, setResults] = useState([]);
  const [sessionAccuracy, setSessionAccuracy] = useState(0);
  const [timerSeconds, setTimerSeconds] = useState(30);
  const [timerActive, setTimerActive] = useState(false);
  const [timerExpired, setTimerExpired] = useState(false);
  const [shake, setShake] = useState(false);
  const timerRef = useRef(null);
  const todaysFocus = useMemo(() => getWeakestModule(knowledgeGraph), [knowledgeGraph]);
  const avgMastery = useMemo(() => {
    const scores = MODULES.map(m => computeMastery(knowledgeGraph[m]));
    return Math.round(scores.reduce((a, b) => a + b, 0) / MODULES.length);
  }, [knowledgeGraph]);

  // Load from storage
  useEffect(() => {
    const load = async () => {
      try {
        const kg = await window.storage.get("knowledge_graph");
        if (kg) setKnowledgeGraph(JSON.parse(kg.value));
        const ts = await window.storage.get("total_sessions");
        if (ts) setTotalSessions(Number(ts.value));
      } catch {}
    };
    load();
  }, []);

  // Save to storage
  const saveToStorage = useCallback(async (kg, ts) => {
    try {
      await window.storage.set("knowledge_graph", JSON.stringify(kg));
      await window.storage.set("total_sessions", String(ts));
    } catch {}
  }, []);

  // Build question queue
  const buildQueue = useCallback(() => {
    const shuffled = [...ALL_QUESTIONS].sort(() => Math.random() - 0.5);
    const weighted = shuffled.sort((a, b) => {
      const scoreA = computeMastery(knowledgeGraph[a.module]);
      const scoreB = computeMastery(knowledgeGraph[b.module]);
      return scoreA - scoreB;
    });
    return weighted.slice(0, 12).map(q => {
      const indices = [0, 1, 2, 3].sort(() => Math.random() - 0.5);
      const newOptions = indices.map(i => q.options[i]);
      const newCorrect = indices.indexOf(q.correct);
      return { ...q, options: newOptions, correct: newCorrect };
    });
  }, [knowledgeGraph]);

  const startSession = () => {
    const q = buildQueue();
    setQuestionQueue(q);
    setCurrentQIndex(0);
    setCurrentDifficulty(1);
    setConsecutiveCorrect(0);
    setConsecutiveWrong(0);
    setStreak(0);
    setResults([]);
    setSessionAccuracy(0);
    setSelectedAnswer(null);
    setShowFeedback(false);
    setCertainty(3);
    setCertaintySubmitted(false);
    setShowHint(false);
    setHintUsed(false);
    setTimerExpired(false);
    setScreen("quiz");
  };

  const currentQ = questionQueue[currentQIndex];

  // Timer for STRESS_TEST
  useEffect(() => {
    if (currentQ?.type === "STRESS_TEST" && !showFeedback && screen === "quiz") {
      setTimerSeconds(30);
      setTimerActive(true);
      setTimerExpired(false);
    } else {
      setTimerActive(false);
      if (timerRef.current) clearInterval(timerRef.current);
    }
  }, [currentQIndex, currentQ?.type, showFeedback, screen]);

  useEffect(() => {
    if (!timerActive) { clearInterval(timerRef.current); return; }
    timerRef.current = setInterval(() => {
      setTimerSeconds(s => {
        if (s <= 1) {
          clearInterval(timerRef.current);
          setTimerActive(false);
          setTimerExpired(true);
          setShowFeedback(true);
          setSelectedAnswer(-1); // timed out
          setShake(true);
          setTimeout(() => setShake(false), 500);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(timerRef.current);
  }, [timerActive]);

  const handleAnswer = (idx) => {
    if (showFeedback || timerExpired) return;
    setTimerActive(false);
    setSelectedAnswer(idx);
    setShowFeedback(true);
    if (idx !== currentQ.correct) {
      setShake(true);
      setTimeout(() => setShake(false), 500);
    }
  };

  const handleCertaintySubmit = () => {
    if (!currentQ) return;
    const isCorrect = selectedAnswer === currentQ.correct;
    const newKG = { ...knowledgeGraph };
    const node = { ...newKG[currentQ.module] };

    if (isCorrect) {
      node.correct++;
      node.streak = (node.streak || 0) + 1;
      const newCC = consecutiveCorrect + 1;
      const newCW = 0;
      setConsecutiveCorrect(newCC);
      setConsecutiveWrong(newCW);
      setStreak(s => hintUsed ? Math.max(0, s) : s + 1);
      if (newCC >= 3) {
        setCurrentDifficulty(d => Math.min(3, d + 1));
        setConsecutiveCorrect(0);
      }
      setSessionAccuracy(a => a + 1);
    } else {
      node.wrong++;
      node.streak = 0;
      const newCW = consecutiveWrong + 1;
      const newCC = 0;
      setConsecutiveWrong(newCW);
      setConsecutiveCorrect(newCC);
      setStreak(0);
      if (newCW >= 2) {
        setCurrentDifficulty(d => Math.max(1, d - 1));
        setConsecutiveWrong(0);
      }
    }

    node.mastery = computeMastery(node);
    newKG[currentQ.module] = node;
    setKnowledgeGraph(newKG);

    setResults(r => [...r, {
      ...currentQ,
      correct: isCorrect,
      certainty,
      timedOut: timerExpired,
      hintUsed,
    }]);

    setCertaintySubmitted(true);
  };

  const handleNext = () => {
    const nextIdx = currentQIndex + 1;
    if (nextIdx >= questionQueue.length) {
      const newSessions = totalSessions + 1;
      setTotalSessions(newSessions);
      saveToStorage(knowledgeGraph, newSessions);
      setScreen("report");
    } else {
      setCurrentQIndex(nextIdx);
      setSelectedAnswer(null);
      setShowFeedback(false);
      setCertainty(3);
      setCertaintySubmitted(false);
      setShowHint(false);
      setHintUsed(false);
      setTimerExpired(false);
    }
  };

  const handleHint = () => {
    setShowHint(true);
    setHintUsed(true);
    setStreak(s => Math.max(0, s - 1));
  };

  // ── SCREENS ──────────────────────────────────────────────────────
  if (screen === "landing") {
    return (
      <>
        <style>{STYLES}</style>
        <div className="grid-bg" /><div className="scanline" />
        <LandingPage onEnter={() => setScreen("intro")} masteryLevel={avgMastery} totalSessions={totalSessions} />
      </>
    );
  }

  if (screen === "intro") {
    const ml = getMasteryLevel(avgMastery);
    return (
      <>
        <style>{STYLES}</style>
        <div className="grid-bg" /><div className="scanline" />
        <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
          <div style={{ maxWidth: 520, animation: "slide-in 0.4s ease" }}>
            <div style={{ fontFamily: "var(--font-mono)", padding: 28, background: "var(--bg2)", border: "1px solid var(--border)", borderRadius: 3, borderLeft: "3px solid var(--cyan)" }}>
              <div style={{ color: "var(--cyan)", fontWeight: 700, marginBottom: 12, letterSpacing: "0.1em" }}>
                PODGE × TERRA TRADING
              </div>
              <div style={{ color: "var(--muted)", marginBottom: 8, fontSize: 13 }}>
                Current mastery level: <span style={{ color: ml.color, fontWeight: 700 }}>{ml.label}</span>
              </div>
              <div style={{ color: "var(--muted)", marginBottom: 20, fontSize: 13 }}>
                Today's focus: <span style={{ color: "var(--purple)", fontWeight: 700 }}>{todaysFocus}</span>
              </div>
              <div style={{ color: "var(--text)", fontSize: 13, lineHeight: 1.7, marginBottom: 24 }}>
                The academy will adapt in real time to your performance.<br />
                Answer with precision. Rate your certainty honestly.<br />
                There is no shame in being wrong — only in not learning.
              </div>
              <div style={{ fontSize: 11, color: "var(--muted)", borderTop: "1px solid var(--border)", paddingTop: 12, marginBottom: 20 }}>
                Questions this session: <span style={{ color: "var(--cyan)" }}>12</span> · 
                Types: <span style={{ color: "var(--cyan)" }}> PRECISION / SCENARIO / ERROR / RANK / STRESS</span>
              </div>
              <div style={{ display: "flex", gap: 12 }}>
                <button className="cyber-btn" onClick={startSession} style={{ flex: 1 }}>READY — BEGIN</button>
                <button className="cyber-btn cyber-btn-purple" onClick={() => setScreen("landing")} style={{ flex: "0 0 auto" }}>BACK</button>
              </div>
            </div>
          </div>
        </div>
      </>
    );
  }

  if (screen === "report") {
    return (
      <>
        <style>{STYLES}</style>
        <div className="grid-bg" /><div className="scanline" />
        <div style={{ minHeight: "100vh", overflowY: "auto" }} className="scrollbar-thin">
          <SessionReport results={results} knowledgeGraph={knowledgeGraph} onRestart={() => setScreen("intro")} />
        </div>
      </>
    );
  }

  // QUIZ screen
  if (!currentQ) return null;
  const isCorrect = selectedAnswer === currentQ.correct;
  const progress = ((currentQIndex + 1) / questionQueue.length) * 100;

  return (
    <>
      <style>{STYLES}</style>
      <div className="grid-bg" /><div className="scanline" />
      <div style={{ display: "flex", height: "100vh", overflow: "hidden" }}>
        {/* Sidebar */}
        <div style={{ display: "none" }} className="sidebar-hide">
          {/* Hidden on very small screens via media query workaround */}
        </div>
        <div style={{ flexShrink: 0 }}>
          <Sidebar
            knowledgeGraph={knowledgeGraph}
            streak={streak}
            todaysFocus={todaysFocus}
            sessionAccuracy={sessionAccuracy}
            totalQ={currentQIndex}
          />
        </div>

        {/* Main Quiz Area */}
        <div style={{ flex: 1, overflowY: "auto", padding: "24px 20px", display: "flex", flexDirection: "column" }} className="scrollbar-thin">

          {/* Progress bar */}
          <div style={{ marginBottom: 20 }}>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 10, color: "var(--muted)", marginBottom: 6, letterSpacing: "0.1em" }}>
              <span>QUESTION {currentQIndex + 1} OF {questionQueue.length}</span>
              <span>DIFFICULTY: <span style={{ color: currentDifficulty === 3 ? "var(--red)" : currentDifficulty === 2 ? "var(--amber)" : "var(--green)" }}>
                {currentDifficulty === 3 ? "ADVANCED" : currentDifficulty === 2 ? "INTERMEDIATE" : "FOUNDATIONAL"}
              </span></span>
            </div>
            <div className="mastery-bar" style={{ height: 4 }}>
              <div className="mastery-fill" style={{ width: `${progress}%`, background: "var(--cyan)" }} />
            </div>
          </div>

          {/* Question Card */}
          <div
            key={currentQIndex}
            className={`card animate-slide-in ${shake ? "animate-shake" : ""}`}
            style={{ padding: "24px", marginBottom: 16, flex: "none", borderColor: showFeedback ? (isCorrect ? "var(--green)" : "var(--red)") : "var(--border)", transition: "border-color 0.3s" }}
          >
            {/* Header row */}
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16, flexWrap: "wrap", gap: 8 }}>
              <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                <TypeBadge type={currentQ.type} />
                <span style={{ fontSize: 10, color: "var(--muted)" }}>{currentQ.module}</span>
                <span style={{ fontSize: 10, color: "var(--muted)" }}>·</span>
                <span style={{ fontSize: 10, color: "var(--purple)" }}>{currentQ.concept}</span>
              </div>
              {currentQ.type === "STRESS_TEST" && !showFeedback && (
                <StressTimer seconds={timerSeconds} maxSeconds={30} />
              )}
              {timerExpired && (
                <span style={{ fontSize: 11, color: "var(--red)", animation: "pulse-cyan 1s infinite" }}>⏰ TIME EXPIRED</span>
              )}
            </div>

            {/* Prompt */}
            <div style={{ fontSize: "clamp(13px,1.6vw,15px)", lineHeight: 1.7, color: "var(--text)", marginBottom: 20, fontFamily: "var(--font-mono)" }}>
              {currentQ.prompt}
            </div>

            {/* Options */}
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {currentQ.options.map((opt, idx) => {
                let cls = "option-btn";
                if ((showFeedback || timerExpired) && certaintySubmitted) {
                  if (idx === currentQ.correct) cls += " correct";
                  else if (idx === selectedAnswer && selectedAnswer !== currentQ.correct) cls += " wrong";
                }
                return (
                  <button key={idx} className={cls}
                    onClick={() => handleAnswer(idx)}
                    disabled={showFeedback || timerExpired}
                  >
                    <span style={{ color: (showFeedback && certaintySubmitted) && idx === currentQ.correct ? "var(--green)" : (showFeedback && certaintySubmitted) && idx === selectedAnswer ? "var(--red)" : "var(--muted)", fontWeight: 700, flexShrink: 0 }}>
                      {(showFeedback && certaintySubmitted) ? (idx === currentQ.correct ? "✓" : idx === selectedAnswer ? "✗" : String.fromCharCode(65 + idx)) : String.fromCharCode(65 + idx)}
                    </span>
                    <span>{opt}</span>
                  </button>
                );
              })}
            </div>

            {/* Hint */}
            {!showFeedback && !timerExpired && (
              <div style={{ marginTop: 16 }}>
                {!showHint ? (
                  <button className="cyber-btn cyber-btn-purple" onClick={handleHint} style={{ fontSize: 10 }}>
                    💡 HINT (−1 STREAK)
                  </button>
                ) : (
                  <div style={{ padding: "12px 14px", background: "rgba(168,85,247,0.06)", border: "1px solid rgba(168,85,247,0.3)", borderRadius: 2, fontSize: 12, color: "var(--muted)", lineHeight: 1.7 }}>
                    <span style={{ color: "var(--purple)", fontWeight: 700 }}>SOCRATIC HINT: </span>
                    {currentQ.hint}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Feedback Panel */}
          {(showFeedback || timerExpired) && (
            <div className="card animate-slide-in" style={{ padding: 20, marginBottom: 16, borderColor: certaintySubmitted ? (isCorrect ? "rgba(16,185,129,0.4)" : "rgba(239,68,68,0.3)") : "var(--border)" }}>
              {/* Result — only shown after certainty submitted */}
              {certaintySubmitted && (
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 14 }}>
                <span style={{ fontSize: 20 }}>{timerExpired && selectedAnswer === -1 ? "⏰" : isCorrect ? "✓" : "✗"}</span>
                <span style={{ fontFamily: "var(--font-head)", fontSize: 18, fontWeight: 700, color: timerExpired && selectedAnswer === -1 ? "var(--amber)" : isCorrect ? "var(--green)" : "var(--red)" }}>
                  {timerExpired && selectedAnswer === -1 ? "TIME EXPIRED" : isCorrect ? "CORRECT" : "INCORRECT"}
                </span>
              </div>
              )}

              {/* Explanation — only shown after certainty submitted */}
              {certaintySubmitted && (
              <div style={{ fontSize: 12, lineHeight: 1.8, color: "var(--text)", marginBottom: 16, paddingLeft: 12, borderLeft: "2px solid var(--cyan)" }}>
                {currentQ.explanation}
              </div>
              )}

              {/* Certainty Rating */}
              {!certaintySubmitted && (
                <div style={{ background: "rgba(0,212,255,0.04)", border: "1px solid rgba(0,212,255,0.2)", borderRadius: 2, padding: "14px 16px", marginBottom: 14 }}>
                  <div style={{ fontSize: 11, color: "var(--cyan)", letterSpacing: "0.1em", marginBottom: 10 }}>RATE YOUR CERTAINTY (1–5)</div>
                  <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                    <input type="range" min={1} max={5} value={certainty} onChange={e => setCertainty(Number(e.target.value))} style={{ flex: 1 }} />
                    <span style={{ fontFamily: "var(--font-head)", fontSize: 22, fontWeight: 700, color: "var(--cyan)", minWidth: 24 }}>{certainty}</span>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: 9, color: "var(--muted)", marginTop: 4 }}>
                    <span>GUESSING</span><span>SURE</span><span>CERTAIN</span>
                  </div>
                  <button className="cyber-btn" onClick={handleCertaintySubmit} style={{ marginTop: 10, fontSize: 11, padding: "8px 20px" }}>
                    CONFIRM
                  </button>
                </div>
              )}

              {/* Next button */}
              {certaintySubmitted && (
                <button className="cyber-btn" onClick={handleNext} style={{ fontSize: 13, padding: "12px 32px" }}>
                  {currentQIndex + 1 >= questionQueue.length ? "VIEW REPORT →" : "NEXT QUESTION →"}
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
