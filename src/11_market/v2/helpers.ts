import { is } from "../../03_helpers/sn1/is"
import { not } from "../../03_helpers/sn1/not"
import type { numeric_range_definition } from "../../03_helpers/ranges/v2/definition"
import {
  range_natural_1_to_100,
  range_rational_0_to_1000,
} from "../../03_helpers/ranges/v2"
import type {
  bid_group_type,
  bid_score_type,
  currency_weight_type,
  market_id_type,
  market_operation_type,
  pending_bid_type,
  product_weight_type,
  resource_id_type,
} from "./types"

export function product_weight_of(
  product_weights: product_weight_type[],
  resource_id: resource_id_type,
): range_natural_1_to_100 | null {
  let value_index = 0
  while (is(value_index, "lower_than", product_weights.length)) {
    const row = product_weights[value_index]
    value_index = value_index + 1
    const resource_matches = is(row.resource_id, "equal_to", resource_id)
    if (resource_matches) {
      return row.weight
    }
  }
  return null
}

export function currency_weight_of(
  currency_weights: currency_weight_type[],
  market_id: market_id_type,
): range_rational_0_to_1000 | null {
  let weight_index = 0
  while (is(weight_index, "lower_than", currency_weights.length)) {
    const row = currency_weights[weight_index]
    weight_index = weight_index + 1
    const market_matches = is(row.market_id, "equal_to", market_id)
    if (market_matches) {
      return row.weight
    }
  }
  return null
}

export function rank_descending(scores: bid_score_type[]): bid_score_type[] {
  const ranked: bid_score_type[] = []
  let score_index = 0
  while (is(score_index, "lower_than", scores.length)) {
    const candidate = scores[score_index]
    score_index = score_index + 1
    let insert_index = 0
    while (is(insert_index, "lower_than", ranked.length)) {
      const ranked_score = ranked[insert_index].score
      const candidate_scores_higher = is(candidate.score.value, "larger_than", ranked_score.value)
      if (candidate_scores_higher) {
        break
      }
      insert_index = insert_index + 1
    }
    ranked.splice(insert_index, 0, candidate)
  }
  return ranked
}

export function markets_that_sell_count(
  market_resources: resource_id_type[][],
  resource_id: resource_id_type,
): number {
  let count = 0
  let market_index = 0
  while (is(market_index, "lower_than", market_resources.length)) {
    const market_resource_list = market_resources[market_index]
    const resource_index = market_resource_list.indexOf(resource_id)
    const resource_is_sold = is(resource_index, "different_than", -1)
    if (resource_is_sold) {
      count = count + 1
    }
    market_index = market_index + 1
  }
  return count
}

export function markets_that_sell(
  market_resources: resource_id_type[][],
  resource_id: resource_id_type,
): number[] {
  const market_indexes: number[] = []
  let market_index = 0
  while (is(market_index, "lower_than", market_resources.length)) {
    const market_resource_list = market_resources[market_index]
    const resource_index = market_resource_list.indexOf(resource_id)
    const resource_is_sold = is(resource_index, "different_than", -1)
    if (resource_is_sold) {
      market_indexes.push(market_index)
    }
    market_index = market_index + 1
  }
  return market_indexes
}

export function market_has_other_shared_product(
  market_resources: resource_id_type[][],
  market_index: number,
  resource_id: resource_id_type,
): boolean {
  const market_resource_list = market_resources[market_index]
  let resource_index = 0
  while (is(resource_index, "lower_than", market_resource_list.length)) {
    const other_resource_id = market_resource_list[resource_index]
    resource_index = resource_index + 1
    const is_the_same_resource = is(other_resource_id, "equal_to", resource_id)
    if (is_the_same_resource) {
      continue
    }
    const other_market_count = markets_that_sell_count(market_resources, other_resource_id)
    const other_is_shared = is(other_market_count, "larger_than", 1)
    if (other_is_shared) {
      return true
    }
  }
  return false
}

export function is_bridge_resource(
  market_resources: resource_id_type[][],
  resource_id: resource_id_type,
): boolean {
  const selling_markets = markets_that_sell(market_resources, resource_id)
  let market_index = 0
  while (is(market_index, "lower_than", selling_markets.length)) {
    const selling_market = selling_markets[market_index]
    market_index = market_index + 1
    const has_other_shared = market_has_other_shared_product(market_resources, selling_market, resource_id)
    if (not(has_other_shared)) {
      return true
    }
  }
  return false
}

export function spectrum_score(
  value: numeric_range_definition<number, number>,
  min: numeric_range_definition<number, number>,
  max: numeric_range_definition<number, number>,
): range_natural_1_to_100 {
  const span = max.value - min.value
  if (is(span, "not_larger_than", 0)) {
    return range_natural_1_to_100(100)
  }
  const position = (value.value - min.value) / span
  return range_natural_1_to_100(99 * (1 - position) + 1)
}

export function collect_pending_bids(
  operations: market_operation_type[],
  product_weights: product_weight_type[],
  currency_weights: currency_weight_type[],
): pending_bid_type[] {
  const pending_bids: pending_bid_type[] = []
  let operation_index = 0
  while (is(operation_index, "lower_than", operations.length)) {
    const operation = operations[operation_index]
    operation_index = operation_index + 1
    if (is(operation.status, "different_than", "pending")) {
      continue
    }
    let product_weight: range_natural_1_to_100 = range_natural_1_to_100(1)
    const weight_row = product_weight_of(product_weights, operation.resource_id)
    if (weight_row !== null) {
      product_weight = weight_row
    }
    let currency_weight: range_rational_0_to_1000 = range_rational_0_to_1000(0)
    const currency_weight_row = currency_weight_of(currency_weights, operation.market_id)
    if (currency_weight_row !== null) {
      currency_weight = currency_weight_row
    }
    pending_bids.push({
      market_id: operation.market_id,
      resource_id: operation.resource_id,
      price: operation.price,
      offerer_actor_id: operation.offerer_actor_id,
      product_weight,
      currency_weight,
    })
  }
  return pending_bids
}

export function bid_group_of(
  groups: bid_group_type[],
  resource_id: resource_id_type,
): bid_group_type | null {
  let group_index = 0
  while (is(group_index, "lower_than", groups.length)) {
    const group = groups[group_index]
    group_index = group_index + 1
    const resource_matches = is(group.resource_id, "equal_to", resource_id)
    if (resource_matches) {
      return group
    }
  }
  return null
}

export function fold_bid_groups(pending_bids: pending_bid_type[]): bid_group_type[] {
  const groups: bid_group_type[] = []
  let bid_index = 0
  while (is(bid_index, "lower_than", pending_bids.length)) {
    const bid = pending_bids[bid_index]
    bid_index = bid_index + 1
    const existing_group = bid_group_of(groups, bid.resource_id)
    const group_is_missing = existing_group === null
    if (group_is_missing) {
      groups.push({
        resource_id: bid.resource_id,
        price_min: bid.price,
        price_max: bid.price,
        weight_min: bid.currency_weight,
        weight_max: bid.currency_weight,
      })
      continue
    }
    const price_is_below_min = is(bid.price.value, "lower_than", existing_group.price_min.value)
    if (price_is_below_min) {
      existing_group.price_min = bid.price
    }
    const price_is_above_max = is(bid.price.value, "larger_than", existing_group.price_max.value)
    if (price_is_above_max) {
      existing_group.price_max = bid.price
    }
    const weight_is_below_min = is(bid.currency_weight.value, "lower_than", existing_group.weight_min.value)
    if (weight_is_below_min) {
      existing_group.weight_min = bid.currency_weight
    }
    const weight_is_above_max = is(bid.currency_weight.value, "larger_than", existing_group.weight_max.value)
    if (weight_is_above_max) {
      existing_group.weight_max = bid.currency_weight
    }
  }
  return groups
}

export function score_pending_bids(
  pending_bids: pending_bid_type[],
  groups: bid_group_type[],
): bid_score_type[] {
  const pending_scores: bid_score_type[] = []
  let bid_index = 0
  while (is(bid_index, "lower_than", pending_bids.length)) {
    const bid = pending_bids[bid_index]
    bid_index = bid_index + 1
    const group = bid_group_of(groups, bid.resource_id)
    const group_is_missing = group === null
    if (group_is_missing) {
      continue
    }
    const price_spectrum_score = spectrum_score(bid.price, group.price_min, group.price_max)
    const currency_spectrum_score = spectrum_score(bid.currency_weight, group.weight_min, group.weight_max)
    const score = range_natural_1_to_100(price_spectrum_score.value * currency_spectrum_score.value * bid.product_weight.value / 10000)
    pending_scores.push({
      market_id: bid.market_id,
      resource_id: bid.resource_id,
      price: bid.price,
      offerer_actor_id: bid.offerer_actor_id,
      product_weight: bid.product_weight,
      currency_weight: bid.currency_weight,
      price_spectrum_score,
      currency_spectrum_score,
      score,
    })
  }
  return pending_scores
}