[this folder]
the market is its own engine.
it does not walk, it does not path, it does not read entity_manager.
it quotes 1 and it resolves 1.
the caller loops.

[names]
shops are base, spawner, transformer, worker.
a player is not a shop. a player is a scoring agent.

doors are closed, free, credit.
credit kinds are fixed and supply_and_demand.
the rate lives on the credit blob.

live `components.spawner` mints units.
market spawner is a resource source, sun or water.
those two words must not be smashed into one component.

[verbs]
init_operations_ledger(): empty ledger
add_operation_line(ledger, line): ledger_write
query_operation_lines(ledger, criteria): lines
scoring_agent(world, agent_id, store_id) -> agent_score
quoting_operation(world, intent) -> quote
resolve_operation(world, intent) -> resolution

intent has no quantity.
quantity is always 1.
agent_score.credit is the credit that agent has in that store.

[doors]
closed: shutters down. nothing moves.
free: if the shelf has 1 and the other bag has room, it moves. no score.
credit: a buy must beat current_price with score. a sell does not check score. it earns.

a row picks one door.
quote and resolve never mix doors on the same 1.

[credit]
only a credit door has a credit blob.
closed and free store credit none.

two kinds.

fixed:
    a list of side, resource, price.
    sell water at 1, buy hot_water at 1.
    the number does not move with the shelf.
    it is a rate.

supply_and_demand:
    a list of ledger filters.
    each filter has a source and a quantity.
    source is station, team, or map.
    quantity is a weight we have not named yet.
    the rest of the filter language is not designed.
    do not invent the curve in the teller.

[one sided gate]
the station gates.
the worker does not.

sell:
the station row must match.
the station must have room.
the operator must hold 1.
credit is not checked.
if the row writes, the snapped price is earned.

buy:
the station row must match.
the station must hold 1.
the operator must have room.
if the door is credit, score must beat current_price.
if the row writes, the snapped price is spent.

[good will credit]
good_will_credit lives on the scoring agent.
a player has one.
a base has one.
a transformer has one.
that is how two bases can open with different credit, and how a transformer can run a different simulation than the kitchen.

a spawner has 0.
a worker has 0.
the world has none.

scoring_agent(world, agent_id, store_id) returns agent_score.
agent_score.credit is that agent's current credit in that store.

the store's door and credit kind decide how the number is made.
free: credit is 0. no fold.
closed: credit is 0. no fold.
credit fixed: opening is the store's good_will_credit, then plus sell rates, minus buy rates, for this agent's lines at this store.
credit supply_and_demand: opening is the store's good_will_credit, then plus sell snaps, minus buy snaps, for this agent's lines at this store.

a free door writes nothing to this fold.

[quote is live]
quote is the price of the next 1, right now.
there is no operation_price for N.
there is no freeze.
there is no projection.

a walk uses quote to choose a station.
at the door, quote again.
then resolve 1.
then quote again.

on a supply_and_demand door, the last sell changed the shelf, so the next price can move.
on a fixed door, the next price is the same rate.

the worker, right now, always accepts the live price.
later the job evaluator can refuse a quote.
that refusal does not live in this engine.

[sell ten sun]
operator is the worker.
station is the base.
resource is sun.
side is sell.
the base row is credit, supply_and_demand.

quote at base1.
base1 says current_price 0.76, allowed.
worker walks.

at the door:

    quote again.
    if not allowed:
        stop
    current_price is now 0.68.
    resolve 1.
    sun moves.
    line snaps 0.68.
    score earns 0.68.

    quote again.
    current_price is now 0.66.
    resolve 1.

    quote again.
    0.65, 0.64, 0.63.
    keep going until operator_stock is 0, or the station door shuts, or the station has no space.

the caller owns that loop.
the engine never sees 10.

[buy with credit]
same loop, side is buy.
each quote asks scoring_agent.
if agent_score.credit is lower than current_price, deny_reason is credit_too_low, stop.
good will on the scoring agent is how the first buys can happen before any sell.

[match]
who you are, what you want, which row matches.
first match wins.
same_team and other_team before any.
an unowned spawner only matches any.
empty list, or no row, is closed.

[shops we will stamp later]
player:
    not a shop.
    holds team good will.
    any, all, closed, credit none.

base:
    same_team, all, credit, supply_and_demand, write yes
    other_team, all, closed, credit none

transformer:
    any, water and hot_water, credit, fixed, write yes
    prices:
        sell water 1
        buy hot_water 1

sun spawner:
    any, sun, free, credit none, write no

worker:
    any, all, closed, credit none

[transformer]
not drop anything, pull anything.
the prices list names the goods.
dumping sun here does not buy hot_water.

sell water is credit, one sided, so it does not need score.
it writes a line at 1.
that 1 is earned on this transformer's fold.

buy hot_water is credit.
score must beat 1.
it spends 1.

the unit gets that credit by dropping water here.
good will on this transformer is the opening, so a station can gift the first pulls if we want that simulation.

cook is still the crafter.
the market does not boil.

[sun spawner]
buy sun, free, no credit blob, no line.
if stored, it moves.
no score.

[current_price]
the station gives this number for this 1 of this resource.
fixed reads the matching row in prices.
supply_and_demand reads shelves and lines through the filters, later.
free quotes 0.
closed quotes nothing, the door already said no.

[not here]
catalog stamps.
the supply_and_demand curve.
the rest of the ledger filter fields.
scout.
sim switch.
job evaluator distance versus pay.
other_team buy.
a resolve of N.
a frozen quote.
