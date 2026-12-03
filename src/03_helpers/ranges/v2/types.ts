export type rounding_rule_type = "keep" | `floor:${number}` | `ceil:${number}`

export type edge_rule_type = "throw" | "clamp" | "overflow" | "none"

export type numeric_range_rules_type = {
  rounding: rounding_rule_type,
  below: edge_rule_type,
  above: edge_rule_type,
}

export type numeric_range_config_type = {
  rules: numeric_range_rules_type,
  min: number,
  max: number,
}

export type numeric_range_type = {
  rules: numeric_range_rules_type,
  min: number,
  max: number,
  value: number,
}