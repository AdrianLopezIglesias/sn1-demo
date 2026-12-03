import type {
  range_natural_1_to_100,
  range_natural_1_to_1000,
  range_rational_0_to_1000,
  range_rational_1_to_1000,
} from "../../03_helpers/ranges/v2"


export type market_id_type = string
export type resource_id_type = string
export type actor_id_type = string

export type market_operation_status_type = "pending" | "consumated" | "expired"

export type market_operation_type = {
  market_id: market_id_type,
  resource_id: resource_id_type,
  price: range_rational_1_to_1000,
  offerer_actor_id: actor_id_type,
  status: market_operation_status_type,
  counterpart_actor_id: actor_id_type | null,
  emitted_at: number,
  consumated_at: number | null,
  expired_at: number | null,
}

export type actor_need_type = { resource_id: resource_id_type, need_level: range_natural_1_to_100 }

export type actor_inventory_type = { resource_id: resource_id_type, quantity: range_natural_1_to_1000 }

export type actor_type = {
  id: actor_id_type,
  needs: actor_need_type[],
  inventory: actor_inventory_type[]
}

export type actor_markets_type = market_id_type[]

export type market_allowed_resources_type = resource_id_type[]

export type credit_type = {
  market_id: market_id_type, 
  actor_id: actor_id_type,
  amount: number
}

export type product_weight_type = {
  resource_id: resource_id_type,
  sell_score: range_natural_1_to_100,
  ratio_score: range_natural_1_to_100,
  need_score: range_natural_1_to_100,
  weight: range_natural_1_to_100,
}

export type pending_bid_type = {
  market_id: market_id_type,
  resource_id: resource_id_type,
  price: range_rational_1_to_1000,
  offerer_actor_id: actor_id_type,
  product_weight: range_natural_1_to_100,
  currency_weight: range_rational_0_to_1000,
}

export type bid_group_type = {
  resource_id: resource_id_type,
  price_min: range_rational_1_to_1000,
  price_max: range_rational_1_to_1000,
  weight_min: range_rational_0_to_1000,
  weight_max: range_rational_0_to_1000,
}

export type currency_weight_type = {
  market_id: market_id_type,
  weight: range_rational_0_to_1000,
}

export type credit_exchange_rate_type = {
  from_market_id: market_id_type,
  to_market_id: market_id_type,
  rate: range_rational_1_to_1000
}

export type bid_score_type = {
  market_id: market_id_type,
  resource_id: resource_id_type,
  price: range_rational_1_to_1000,
  offerer_actor_id: actor_id_type,
  product_weight: range_natural_1_to_100,
  currency_weight: range_rational_0_to_1000,
  price_spectrum_score: range_natural_1_to_100,
  currency_spectrum_score: range_natural_1_to_100,
  score: range_natural_1_to_100,
}