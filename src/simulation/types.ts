export interface GameSettings {
  price_max: number;
  price_min: number;
  mk_limit: number;
  ci_limit: number;
  rd_limit: number;
  loan_limit: number;

  prod_rate_initial: number;
  prod_rate_balanced: number;
  prod_rate_pow: number;
  prod_cost_factor_rate_over: number;
  prod_cost_factor_rate_under: number;
  prod_cost_factor_size: number;
  prod_cost_factor_const: number;

  unit_fee: number;
  depreciation_rate: number;

  initial_loan: number;
  initial_capital: number;

  interest_rate_cash: number;
  interest_rate_loan: number;
  inventory_fee: number;
  tax_rate: number;

  mk_overload: number;
  mk_compression: number;

  demand: number;
  demand_price: number;
  demand_mk: number;
  demand_rd: number;

  demand_ref_price: number;
  demand_ref_mk: number;
  demand_ref_rd: number;
  demand_pow_price: number;
  demand_pow_mk: number;
  demand_pow_rd: number;

  share_price: number;
  share_mk: number;
  share_rd: number;
  share_pow_price: number;
  share_pow_mk: number;
  share_pow_rd: number;

  price_overload: number;

  mpi_retern_factor: number;
  mpi_factor_a: number;
  mpi_factor_b: number;
  mpi_factor_c: number;
  mpi_factor_d: number;
  mpi_factor_e: number;
  mpi_factor_f: number;
}

export interface GameDecisions {
  price: number[];
  prod_rate: number[];
  mk: number[];
  ci: number[];
  rd: number[];
}

export interface GameData {
  prod: number[];
  prod_over: number[];
  prod_cost_unit: number[];
  prod_cost_marginal: number[];
  prod_cost: number[];

  goods: number[];
  goods_predicted: number[];
  goods_cost: number[];
  goods_cost_predicted: number[];
  goods_max_sales: number[];

  depreciation: number[];
  capital: number[];
  size: number[];
  spending: number[];
  balance_early: number[];
  loan_early: number[];
  interest: number[];

  history_mk: number[];
  history_rd: number[];

  average_price_given: number;
  average_price_planned: number;
  average_price_mixed: number;
  demand_effect_mk: number;
  demand_effect_rd: number;
  orders_demand: number;

  share_effect_price: number[];
  share_effect_mk: number[];
  share_effect_rd: number[];
  share: number[];
  share_compressed: number[];

  orders: number[];
  sold: number[];
  inventory: number[];
  unfilled: number[];

  goods_cost_sold: number[];
  goods_cost_inventory: number[];

  sales: number[];
  inventory_charge: number[];
  cost_before_tax: number[];
  profit_before_tax: number[];
  tax_charge: number[];
  profit: number[];

  balance: number[];
  loan: number[];
  cash: number[];
  retern: number[];

  average_price: number;

  mpi_a: number[];
  mpi_b: number[];
  mpi_c: number[];
  mpi_d: number[];
  mpi_e: number[];
  mpi_f: number[];
  mpi: number[];
}

export interface GameState {
  player_count: number;
  total_tick: number;
  now_tick: number;
  now_period: number;
  delta: number;
  settings: GameSettings;
  decisions: GameDecisions;
  data: GameData;
}

export interface RtGameState extends GameState {
  events: Record<number, Partial<GameSettings>>;
  submissions: Record<number, Record<number, [number, number, number, number, number]>>;
  stop?: boolean;
  delay?: number;
  [key: string]: unknown;
}

export type SettingsOverride = Partial<Record<keyof GameSettings, number>>;
