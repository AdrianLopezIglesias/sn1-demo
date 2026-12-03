# sn1 — a little economy that runs itself

sn1 is a simulation of a small colony that lives on its own.
Workers carry no money, and there is no central price list.
Each worker has her own needs, skills and genes.
She gathers, crafts, trades and raises children.
Prices, trust and middlemen grow out of those choices.

It is written in TypeScript and drawn on a plain HTML canvas. It has no game framework.

**[▶ Play the demo](https://adrianlopeziglesias.github.io/sn1-demo/)**

<!-- Video: record a short clip with OBS and replace this comment, for example:
https://github.com/user-attachments/assets/<video-id>
-->

---

## What you are watching

The map is a board of 396 rooms joined by passages.
24 founder workers start in their home base (5 of them already know how to knead dough).
Sources spread over the map slowly refill with raw goods, like sun, water, fruit, herbs, wood and stone.

Every worker has 16 needs, such as sun, hunger, thirst, rest, light, comfort and joy.
Each need has to be met on its own schedule, for example "every 4 hours, eat 1 sun".
When she misses one, she loses health.

To stay alive, she does what she thinks is worth the most at that moment:

- walk to a source and pick goods up,
- craft something from what is in her bag,
- trade with a teammate who has what she lacks,
- explore rooms she hasn't seen yet,
- pick up a recipe scroll and learn a new skill,
- find a partner and have a child.

Nobody tells her what to do.
The colony's shape (who makes what, who carries what, what things are worth) comes out of these choices.

---

## The main pieces

### Goods and recipes

There are 73 goods, from raw ones (sun, water, fruit, clay) up to crafted ones (coffee, cake, remedy, quilt, lantern).
There are 28 recipes.
A recipe turns ingredients into a good: `water + heat → hot_water`, `hot_water + coffee → coffee_beverage`.
A worker can only use a recipe if she has the skill.
She gets skills from her parents or from recipe scrolls on the map.
At most 6 scrolls lie on the map at once, and a new one appears every 12 game hours.

Data: `src/07_data/resources/`, `src/07_data/skills/`

### Needs and desire

Each need has a *too little* line and an *enough* line.
Between them, how urgent the need feels follows a curve:

```
urgency = importance × gap ^ sensitivity      (gap goes from 1 at "too little" to 0 at "enough")
```

Importance and the two lines are genes, so two workers can feel the same hunger very differently.
A trait called *banking* sets how far above "too little" she wants to stock: the hoarders and the ones who live day to day.

Data: `src/07_data/upkeeps/`, `src/07_data/identities/self_desire_knobs.ts`

### Trading without money

Workers swap goods one at a time. There is no currency.

1. Each worker keeps a **wishlist**: every good she holds less than enough of, most urgent first.
2. Teammates in the same room (or close by) **hear** each other's wishes and their asking prices.
3. A listener **offers** a unit when the asker's ask is high enough compared to what the unit is worth to her (at least 1.2× her own price).
4. The asker **accepts** one offer. The two walk to a meeting point and hand the goods over, up to 30 units in one meeting.

Workers swap goods one at a time, without coins.

Data: `src/07_data/identities/share.ts`, `src/07_data/identities/gathering.ts`
Code: `src/03_helpers/rts2/rts2_share.ts`

### Prices that are heard, not set

No price is written down anywhere central.
Each worker remembers the last ask she heard from each teammate, for 8 game hours.
What she believes a good is worth is the average of the **top 3 asks from workers who actually use it**.
That belief is mixed half and half with her own inner price.

So when the people who need a good most start asking a lot for it, its price goes up for everyone who hears them.

Code: `src/03_helpers/rts2/rts2_heard_price.ts`

### Middlemen and little businesses

A worker can pick up a good she doesn't use, just to pass it on.
She asks for it at half the heard price and gives it away at 70%, so she never gets stuck in a loop with another middleman.
A worker who can make a good that others ask for opens a **little business**: she keeps up to 3 made, and she wants the ingredients for them.

Code: `src/03_helpers/rts2/rts2_unit_needs.ts` (`business_needs`)

### Trust and credit

Each worker keeps books with every partner: what she gave him and what she got from him, measured in worth.
She keeps giving as long as her balance with him doesn't go below *minus her trust*.
Trust is credit that grows with how much the two have traded:

| Traded so far (both ways) | Credit |
|---|---|
| under 10 | 4 |
| 10+ | 8 |
| 100+ | 16 |
| 1000+ | 32 |

A stranger has to give before he can take. Old partners can lend each other a lot.
*Generosity* and *naiveness* are genes that move this line for each worker.

Data: `src/07_data/identities/share.ts` (the bottom line section)

### Skills and mastery

Each try at a recipe may succeed or fail.
A new skill starts at 3% success and half speed.
Every try adds a mastery point, up to a ceiling set by her aptitudes (planning, discipline, working memory, …).
Her success can reach 65% to 98%, and her speed 1× to 2×.

Data: `src/07_data/skills/mastery.ts`

### Families and genes

Workers come in two sexes. Each one makes her own seed (pollen or ovule), and both are needed for a child.
A worker can have children from cycle 250. After a birth, the mother rests for 150 cycles.
A child takes each gene from one parent. Half the time, the gene mutates by up to 25% of its range.
Over generations, the colony's taste, generosity and stockpiling drift.

Data: `src/07_data/identities/mate.ts`, `src/07_data/identities/genetics.ts`

### Seasons

- **Winter**: about 90 days a year. Workers walk 15% slower, and heat, fun and herb sources stop refilling.
- **Drought**: 2 days at random, every 7 to 90 days. Water sources stop refilling.

Data: `src/07_data/seasons/season_catalog.ts`

---

## Under the hood

sn1 runs on a small engine built for it:

- **Tick engine**: systems run every N ticks, by priority. The simulation and the drawing are separate passes, so the sim can run many ticks between two frames when it is sped up. (`src/02_engine/tick_engine.ts`)
- **Entity–component store**: plain data components, queries that are cached. (`src/02_engine/entity_manager.ts`)
- **Systems**: one file each, for example consume, craft, share, season, sight. (`src/09_systems/`)
- **Goal evaluators**: each worker's brain is a list of evaluators. Each one proposes a goal with a score, and the highest score wins. (`src/09_systems/goal_system.ts`, `src/09_systems/evaluators/`)
- **Commands and events**: changes go through queues and handlers. (`src/05_commands/`, `src/06_events/`)
- **Seeded RNG**: the same seed gives the same colony. (`src/02_engine/rng.ts`)
- **Canvas drawing**: the board, fog of war, sources, the clock, season cards, and side panels for workers, bases, goods and trades. (`src/10_draw/`)

The source folders are numbered in the order they depend on each other:

```
src/
  01_types/     component and data shapes
  02_engine/    tick engine, entity manager, rng
  03_helpers/   pure logic (rts2/ holds the economy)
  04_builders/  attach components to entities
  05_commands/  command handlers
  06_events/    event handlers
  07_data/      every tuning number, with comments on why
  08_spwaners/  initial entities
  09_systems/   systems and AI
  10_draw/      draw systems
  11_market/    a stand-alone market engine with tests
  12_assets/    sprites and asset loading
  16_scenes/    scene setup
```

Most tuning numbers in `src/07_data/` have a comment that explains what changes when you move them.

---

## Running it locally

```bash
npm install
npm run dev        # dev server with hot reload
npm run build      # static build in dist/
npm run test:sim   # headless simulation tests
```

While `npm run dev` is running, you can save a simulation to `saves/<scene>/<name>/vNNN.json`. Each save is a new version. This only works on the dev server, not in the hosted demo.

---

## Credits

- Goods icons: [Bootstrap Icons](https://icons.getbootstrap.com/) (MIT)
