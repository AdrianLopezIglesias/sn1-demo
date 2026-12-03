import { is } from "../../03_helpers/sn1/is"
import { not } from "../../03_helpers/sn1/not"
import {
  range_natural_1_to_100,
  range_natural_1_to_1000,
  range_rational_0_to_1000,
  range_rational_1_to_1000,
} from "../../03_helpers/ranges/v2"
import {
  collect_pending_bids,
  fold_bid_groups,
  is_bridge_resource,
  markets_that_sell_count,
  product_weight_of,
  rank_descending,
  score_pending_bids,
} from "./helpers"
import type {
  actor_id_type,
  actor_need_type,
  bid_score_type,
  credit_exchange_rate_type,
  currency_weight_type,
  market_id_type,
  market_operation_type,
  product_weight_type,
  resource_id_type,
} from "./types"


function score_band(score_float: number): range_natural_1_to_100 {
  let band = 100 * score_float
  const band_is_below_one = is(band, "lower_than", 1)
  if (band_is_below_one) {
    band = 1
  }
  return range_natural_1_to_100(band)
}


export const resource_price_consolidation = {
  read(
    resource_id: resource_id_type,
    market_id: market_id_type,
    market_operation_history: market_operation_type[],
    sensitivity: range_natural_1_to_100 = range_natural_1_to_100(10),
    operation_memory_length: range_natural_1_to_100 = range_natural_1_to_100(50)
  ): range_natural_1_to_100 {
    const prices: number[] = []
    let operation_index = 0
    while (is(operation_index, "lower_than", market_operation_history.length)) {
      const operation = market_operation_history[operation_index]
      operation_index = operation_index + 1
      const market_is_different = is(operation.market_id, "different_than", market_id)
      if (market_is_different) {
        continue
      }
      const resource_is_different = is(operation.resource_id, "different_than", resource_id)
      if (resource_is_different) {
        continue
      }
      prices.push(operation.price.value)
    }
    const price_count = prices.length
    const no_prices = is(price_count, "equal_to", 0)
    if (no_prices) {
      return range_natural_1_to_100(1)
    }
    const memory_length = operation_memory_length.value
    let window_start = price_count - memory_length
    const window_starts_before_history = is(window_start, "lower_than", 0)
    if (window_starts_before_history) {
      window_start = 0
    }
    const last = prices[price_count - 1]
    let price_sum = 0
    let min_price = prices[window_start]
    let max_price = prices[window_start]
    let window_index = window_start
    while (is(window_index, "lower_than", price_count)) {
      const price = prices[window_index]
      price_sum = price_sum + price
      const price_is_below_min = is(price, "lower_than", min_price)
      if (price_is_below_min) {
        min_price = price
      }
      const price_is_above_max = is(price, "larger_than", max_price)
      if (price_is_above_max) {
        max_price = price
      }
      window_index = window_index + 1
    }
    const window_count = price_count - window_start
    const average = price_sum / window_count
    let length_score = 100 * window_count / memory_length
    if (is(length_score, "lower_than", 1)) {
      length_score = 1
    }
    if (is(length_score, "larger_than", 100)) {
      length_score = 100
    }
    let last_versus_average_score = 1
    const average_is_not_zero = is(average, "different_than", 0)
    if (average_is_not_zero) {
      let average_gap = last - average
      const gap_is_negative = is(average_gap, "lower_than", 0)
      if (gap_is_negative) {
        average_gap = 0 - average_gap
      }
      last_versus_average_score = 100 * (1 - average_gap / average)
      if (is(last_versus_average_score, "lower_than", 1)) {
        last_versus_average_score = 1
      }
      if (is(last_versus_average_score, "larger_than", 100)) {
        last_versus_average_score = 100
      }
    }
    let last_versus_min_score = 100
    let last_versus_max_score = 100
    const price_range = max_price - min_price
    const range_exists = is(price_range, "larger_than", 0)
    if (range_exists) {
      last_versus_min_score = 100 * (1 - (last - min_price) / price_range)
      last_versus_max_score = 100 * (1 - (max_price - last) / price_range)
      if (is(last_versus_min_score, "lower_than", 1)) {
        last_versus_min_score = 1
      }
      if (is(last_versus_min_score, "larger_than", 100)) {
        last_versus_min_score = 100
      }
      if (is(last_versus_max_score, "lower_than", 1)) {
        last_versus_max_score = 1
      }
      if (is(last_versus_max_score, "larger_than", 100)) {
        last_versus_max_score = 100
      }
    }
    const score_sum = length_score + last_versus_average_score + last_versus_min_score + last_versus_max_score
    let consolidation = score_sum / 4
    if (is(consolidation, "lower_than", 1)) {
      consolidation = 1
    }
    if (is(consolidation, "larger_than", 100)) {
      consolidation = 100
    }
    return range_natural_1_to_100(consolidation)
  }
}


export const actor_credit = {
  read(
    evaluated_actor_id: actor_id_type,
    market_id: market_id_type,
    market_operation_history: market_operation_type[]
  ): number {
    let credit_quantity = 0
    let operation_index = 0
    while (is(operation_index, "lower_than", market_operation_history.length)) {
      const operation = market_operation_history[operation_index]
      operation_index = operation_index + 1
      const market_is_different = is(operation.market_id, "different_than", market_id)
      if (market_is_different) {
        continue
      }
      const operation_is_not_consumated = is(operation.status, "different_than", "consumated")
      if (operation_is_not_consumated) {
        continue
      }
      const actor_is_offerer = is(operation.offerer_actor_id, "equal_to", evaluated_actor_id)
      if (actor_is_offerer) {
        credit_quantity = credit_quantity + operation.price.value
      }
      const actor_is_counterpart = is(operation.counterpart_actor_id, "equal_to", evaluated_actor_id)
      if (actor_is_counterpart) {
        credit_quantity = credit_quantity - operation.price.value
      }
    }
    return credit_quantity
  }
}

export const actor_perceived_wealth = {
  read(
    evaluated_actor_id: actor_id_type,
    market_id: market_id_type,
    market_operation_history: market_operation_type[],
    operation_memory_length: range_natural_1_to_1000
  ): number {
    let credit_quantity = 0
    const credit_samples: number[] = []
    let operation_index = 0
    while (is(operation_index, "lower_than", market_operation_history.length)) {
      const operation = market_operation_history[operation_index]
      operation_index = operation_index + 1
      const market_is_different = is(operation.market_id, "different_than", market_id)
      if (market_is_different) {
        continue
      }
      const operation_is_not_consumated = is(operation.status, "different_than", "consumated")
      if (operation_is_not_consumated) {
        continue
      }
      let actor_was_in_the_fill = false
      const actor_is_offerer = is(operation.offerer_actor_id, "equal_to", evaluated_actor_id)
      if (actor_is_offerer) {
        credit_quantity = credit_quantity + operation.price.value
        actor_was_in_the_fill = true
      }
      const actor_is_counterpart = is(operation.counterpart_actor_id, "equal_to", evaluated_actor_id)
      if (actor_is_counterpart) {
        credit_quantity = credit_quantity - operation.price.value
        actor_was_in_the_fill = true
      }
      if (actor_was_in_the_fill) {
        credit_samples.push(credit_quantity)
      }
    }
    const sample_count = credit_samples.length
    const no_samples = is(sample_count, "equal_to", 0)
    if (no_samples) {
      return 0
    }
    const memory_length = operation_memory_length.value
    let start_index = sample_count - memory_length
    const window_starts_before_history = is(start_index, "lower_than", 0)
    if (window_starts_before_history) {
      start_index = 0
    }
    let sample_sum = 0
    let sample_index = start_index
    while (is(sample_index, "lower_than", sample_count)) {
      sample_sum = sample_sum + credit_samples[sample_index]
      sample_index = sample_index + 1
    }
    const window_count = sample_count - start_index
    return sample_sum / window_count
  }
}


export const credit_exchange_rates = {
  read(
    market_operation_history: market_operation_type[],
    operation_memory_length: range_natural_1_to_1000,
    market_ids: market_id_type[]
  ): credit_exchange_rate_type[] {
    const filled_operations: market_operation_type[] = []
    let operation_index = 0
    while (is(operation_index, "lower_than", market_operation_history.length)) {
      const operation = market_operation_history[operation_index]
      operation_index = operation_index + 1
      const operation_is_not_consumated = is(operation.status, "different_than", "consumated")
      if (operation_is_not_consumated) {
        continue
      }
      let market_is_interesting = false
      let market_index = 0
      while (is(market_index, "lower_than", market_ids.length)) {
        const listed_market_id = market_ids[market_index]
        const market_matches = is(operation.market_id, "equal_to", listed_market_id)
        if (market_matches) {
          market_is_interesting = true
        }
        market_index = market_index + 1
      }
      if (market_is_interesting) {
        filled_operations.push(operation)
      }
    }
    const filled_count = filled_operations.length
    const no_fills = is(filled_count, "equal_to", 0)
    if (no_fills) {
      return []
    }
    const memory_length = operation_memory_length.value
    let window_start = filled_count - memory_length
    const window_starts_before_history = is(window_start, "lower_than", 0)
    if (window_starts_before_history) {
      window_start = 0
    }
    const stalls: { resource_id: resource_id_type, market_id: market_id_type, price: number }[] = []
    let window_index = window_start
    while (is(window_index, "lower_than", filled_count)) {
      const operation = filled_operations[window_index]
      window_index = window_index + 1
      let stall_index = 0
      let stall_found = false
      while (is(stall_index, "lower_than", stalls.length)) {
        const stall = stalls[stall_index]
        const resource_matches = is(stall.resource_id, "equal_to", operation.resource_id)
        const market_matches = is(stall.market_id, "equal_to", operation.market_id)
        const stall_matches = resource_matches && market_matches
        if (stall_matches) {
          stall.price = operation.price.value
          stall_found = true
        }
        stall_index = stall_index + 1
      }
      if (stall_found) {
        continue
      }
      stalls.push({
        resource_id: operation.resource_id,
        market_id: operation.market_id,
        price: operation.price.value,
      })
    }
    const rates: credit_exchange_rate_type[] = []
    let from_index = 0
    while (is(from_index, "lower_than", market_ids.length)) {
      const from_market_id = market_ids[from_index]
      from_index = from_index + 1
      let to_index = 0
      while (is(to_index, "lower_than", market_ids.length)) {
        const to_market_id = market_ids[to_index]
        to_index = to_index + 1
        const same_market = is(from_market_id, "equal_to", to_market_id)
        if (same_market) {
          continue
        }
        let ratio_sum = 0
        let ratio_count = 0
        let from_stall_index = 0
        while (is(from_stall_index, "lower_than", stalls.length)) {
          const from_stall = stalls[from_stall_index]
          from_stall_index = from_stall_index + 1
          const stall_is_from_market = is(from_stall.market_id, "equal_to", from_market_id)
          if (is(stall_is_from_market, "equal_to", false)) {
            continue
          }
          const from_price_is_zero = is(from_stall.price, "equal_to", 0)
          if (from_price_is_zero) {
            continue
          }
          let to_stall_index = 0
          while (is(to_stall_index, "lower_than", stalls.length)) {
            const to_stall = stalls[to_stall_index]
            to_stall_index = to_stall_index + 1
            const stall_is_to_market = is(to_stall.market_id, "equal_to", to_market_id)
            if (is(stall_is_to_market, "equal_to", false)) {
              continue
            }
            const resource_is_different = is(to_stall.resource_id, "different_than", from_stall.resource_id)
            if (resource_is_different) {
              continue
            }
            ratio_sum = ratio_sum + to_stall.price / from_stall.price
            ratio_count = ratio_count + 1
          }
        }
        const no_overlap = is(ratio_count, "equal_to", 0)
        if (no_overlap) {
          continue
        }
        rates.push({
          from_market_id,
          to_market_id,
          rate: range_rational_1_to_1000(ratio_sum / ratio_count),
        })
      }
    }
    return rates
  }
}


export const credit_exchange_rate = {
  read(
    rates: credit_exchange_rate_type[],
    from_market_id: market_id_type,
    to_market_id: market_id_type,
  ): range_rational_1_to_1000 | null {
    let rate_index = 0
    while (is(rate_index, "lower_than", rates.length)) {
      const rate_row = rates[rate_index]
      rate_index = rate_index + 1
      const from_matches = is(rate_row.from_market_id, "equal_to", from_market_id)
      const to_matches = is(rate_row.to_market_id, "equal_to", to_market_id)
      const rate_matches = from_matches && to_matches
      if (rate_matches) {
        return rate_row.rate
      }
    }
    return null
  }
}


export const product_weight = {
  read(
    history: market_operation_type[],
    needs: actor_need_type[],
  ): product_weight_type[] {
    const resource_ids: resource_id_type[] = []
    const sell_counts: number[] = []
    const expired_counts: number[] = []
    const need_sums: number[] = []
    let operation_index = 0
    while (is(operation_index, "lower_than", history.length)) {
      const operation = history[operation_index]
      operation_index = operation_index + 1
      const resource_index = resource_ids.indexOf(operation.resource_id)
      const resource_is_unknown = is(resource_index, "equal_to", -1)
      if (resource_is_unknown) {
        resource_ids.push(operation.resource_id)
        sell_counts.push(0)
        expired_counts.push(0)
        need_sums.push(0)
      }
    }
    operation_index = 0
    while (is(operation_index, "lower_than", history.length)) {
      const operation = history[operation_index]
      operation_index = operation_index + 1
      const resource_index = resource_ids.indexOf(operation.resource_id)
      const operation_is_consumated = is(operation.status, "equal_to", "consumated")
      if (operation_is_consumated) {
        sell_counts[resource_index] = sell_counts[resource_index] + 1
      }
      const operation_is_expired = is(operation.status, "equal_to", "expired")
      if (operation_is_expired) {
        expired_counts[resource_index] = expired_counts[resource_index] + 1
      }
    }
    let need_index = 0
    while (is(need_index, "lower_than", needs.length)) {
      const need = needs[need_index]
      need_index = need_index + 1
      const resource_index = resource_ids.indexOf(need.resource_id)
      const resource_is_unknown = is(resource_index, "equal_to", -1)
      if (resource_is_unknown) {
        resource_ids.push(need.resource_id)
        sell_counts.push(0)
        expired_counts.push(0)
        need_sums.push(need.need_level.value)
        continue
      }
      need_sums[resource_index] = need_sums[resource_index] + need.need_level.value
    }
    let max_sell_count = 0
    let max_need_sum = 0
    let extreme_index = 0
    while (is(extreme_index, "lower_than", resource_ids.length)) {
      const sell_count = sell_counts[extreme_index]
      const sell_count_is_larger = is(sell_count, "larger_than", max_sell_count)
      if (sell_count_is_larger) {
        max_sell_count = sell_count
      }
      const need_sum = need_sums[extreme_index]
      const need_sum_is_larger = is(need_sum, "larger_than", max_need_sum)
      if (need_sum_is_larger) {
        max_need_sum = need_sum
      }
      extreme_index = extreme_index + 1
    }
    const results: product_weight_type[] = []
    let result_index = 0
    while (is(result_index, "lower_than", resource_ids.length)) {
      let sell_score_float = 0
      const sells_exist = is(max_sell_count, "larger_than", 0)
      if (sells_exist) {
        sell_score_float = sell_counts[result_index] / max_sell_count
      }
      let need_score_float = 0
      const needs_exist = is(max_need_sum, "larger_than", 0)
      if (needs_exist) {
        need_score_float = need_sums[result_index] / max_need_sum
      }
      let ratio_score_float = 0
      const ended_count = sell_counts[result_index] + expired_counts[result_index]
      const offers_ended = is(ended_count, "larger_than", 0)
      if (offers_ended) {
        ratio_score_float = sell_counts[result_index] / ended_count
      }
      const weight_float = sell_score_float * need_score_float * ratio_score_float
      results.push({
        resource_id: resource_ids[result_index],
        sell_score: score_band(sell_score_float),
        ratio_score: score_band(ratio_score_float),
        need_score: score_band(need_score_float),
        weight: score_band(weight_float),
      })
      result_index = result_index + 1
    }
    return results
  }
}


export const currency_weight = {
  read(
    market_ids: market_id_type[],
    history: market_operation_type[],
    product_weights: product_weight_type[],
    gateway_bonus: number = 1,
  ): currency_weight_type[] {
    const market_resources: resource_id_type[][] = []
    let market_index = 0
    while (is(market_index, "lower_than", market_ids.length)) {
      market_resources.push([])
      market_index = market_index + 1
    }
    let operation_index = 0
    while (is(operation_index, "lower_than", history.length)) {
      const operation = history[operation_index]
      operation_index = operation_index + 1
      const market_index = market_ids.indexOf(operation.market_id)
      const market_is_unlisted = is(market_index, "equal_to", -1)
      if (market_is_unlisted) {
        continue
      }
      const market_resource_list = market_resources[market_index]
      const resource_index = market_resource_list.indexOf(operation.resource_id)
      const resource_is_listed = is(resource_index, "different_than", -1)
      if (resource_is_listed) {
        continue
      }
      market_resource_list.push(operation.resource_id)
    }
    const weights: currency_weight_type[] = []
    market_index = 0
    while (is(market_index, "lower_than", market_ids.length)) {
      const market_resource_list = market_resources[market_index]
      let weight = 0
      let resource_index = 0
      while (is(resource_index, "lower_than", market_resource_list.length)) {
        const resource_id = market_resource_list[resource_index]
        resource_index = resource_index + 1
        const weight_row = product_weight_of(product_weights, resource_id)
        const weight_row_is_missing = weight_row === null
        if (weight_row_is_missing) {
          continue
        }
        const product_weight = weight_row.value
        const market_count = markets_that_sell_count(market_resources, resource_id)
        let rarity = 0
        const count_exists = is(market_count, "larger_than", 0)
        if (count_exists) {
          rarity = 1 / market_count
        }
        let bridge_multiplier = 1
        const resource_is_a_bridge = is_bridge_resource(market_resources, resource_id)
        if (resource_is_a_bridge) {
          bridge_multiplier = 1 + gateway_bonus
        }
        weight = weight + product_weight * rarity * bridge_multiplier
      }
      weights.push({
        market_id: market_ids[market_index],
        weight: range_rational_0_to_1000(weight),
      })
      market_index = market_index + 1
    }
    return weights
  }
}


export const bid_goodness = {
  read(
    operations: market_operation_type[],
    product_weights: product_weight_type[],
    currency_weights: currency_weight_type[],
  ): bid_score_type[] {
    const pending_bids = collect_pending_bids(operations, product_weights, currency_weights)
    const groups = fold_bid_groups(pending_bids)
    const pending_scores = score_pending_bids(pending_bids, groups)
    return rank_descending(pending_scores)
  }
}