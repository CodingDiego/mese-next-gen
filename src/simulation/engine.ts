import type { GameState, GameSettings, GameData, GameDecisions } from './types';

function makePlayerArrays(count: number): GameData {
  const arr = () => new Array<number>(count).fill(0);
  return {
    prod: arr(), prod_over: arr(), prod_cost_unit: arr(), prod_cost_marginal: arr(), prod_cost: arr(),
    goods: arr(), goods_predicted: arr(), goods_cost: arr(), goods_cost_predicted: arr(), goods_max_sales: arr(),
    depreciation: arr(), capital: arr(), size: arr(), spending: arr(),
    balance_early: arr(), loan_early: arr(), interest: arr(),
    history_mk: arr(), history_rd: arr(),
    average_price_given: NaN, average_price_planned: NaN, average_price_mixed: NaN,
    demand_effect_mk: NaN, demand_effect_rd: NaN, orders_demand: NaN,
    share_effect_price: arr(), share_effect_mk: arr(), share_effect_rd: arr(),
    share: arr(), share_compressed: arr(),
    orders: arr(), sold: arr(), inventory: arr(), unfilled: arr(),
    goods_cost_sold: arr(), goods_cost_inventory: arr(),
    sales: arr(), inventory_charge: arr(), cost_before_tax: arr(),
    profit_before_tax: arr(), tax_charge: arr(), profit: arr(),
    balance: arr(), loan: arr(), cash: arr(), retern: arr(),
    average_price: NaN,
    mpi_a: arr(), mpi_b: arr(), mpi_c: arr(), mpi_d: arr(), mpi_e: arr(), mpi_f: arr(), mpi: arr(),
  };
}

export function initGame(count: number, ticks: number, delta: number): GameState {
  const n = count;
  const settings: GameSettings = {
    price_max: 99,
    price_min: 12,
    mk_limit: 15000 * n,
    ci_limit: 15000 * n,
    rd_limit: 15000 * n,
    loan_limit: 30000 * n,

    prod_rate_initial: 0.8,
    prod_rate_balanced: 0.8,
    prod_rate_pow: 2,
    prod_cost_factor_rate_over: 63,
    prod_cost_factor_rate_under: 63,
    prod_cost_factor_size: 15,
    prod_cost_factor_const: 3,

    unit_fee: 40,
    depreciation_rate: 0.05,

    initial_loan: 7280 * n,
    initial_capital: 21000 * n,

    interest_rate_cash: 0.025,
    interest_rate_loan: 0.05,
    inventory_fee: 1,
    tax_rate: 0.25,

    mk_overload: 2100 * n,
    mk_compression: 0.25,

    demand: 70 * n,
    demand_price: 1,
    demand_mk: 5,
    demand_rd: 1,

    demand_ref_price: 30,
    demand_ref_mk: 1050 * n,
    demand_ref_rd: 420 * n,
    demand_pow_price: 1,
    demand_pow_mk: 0.5,
    demand_pow_rd: 1,

    share_price: 0.4,
    share_mk: 0.3,
    share_rd: 0.3,
    share_pow_price: 3,
    share_pow_mk: 1.5,
    share_pow_rd: 1,

    price_overload: 40,

    mpi_retern_factor: 1617 * n,
    mpi_factor_a: 50,
    mpi_factor_b: 10,
    mpi_factor_c: 10,
    mpi_factor_d: 10,
    mpi_factor_e: 10,
    mpi_factor_f: 10,
  };

  const decisions: GameDecisions = {
    price: [], prod_rate: [], mk: [], ci: [], rd: [],
  };

  const data = makePlayerArrays(n);

  for (let i = 0; i < n; i++) {
    decisions.price[i] = settings.demand_ref_price;
    decisions.prod_rate[i] = settings.prod_rate_initial;
    decisions.mk[i] = settings.demand_ref_mk / n;
    decisions.ci[i] = (settings.initial_capital / n) * settings.depreciation_rate;
    decisions.rd[i] = settings.demand_ref_rd / n;

    data.capital[i] = settings.initial_capital / n;
    data.size[i] = data.capital[i] / settings.unit_fee;
    data.history_mk[i] = decisions.mk[i];
    data.history_rd[i] = decisions.rd[i];

    data.inventory[i] = 0;
    data.goods_cost_inventory[i] = 0;

    data.loan[i] = settings.initial_loan / n;
    data.cash[i] = 0;
    data.retern[i] = settings.mpi_retern_factor;
  }

  data.average_price = settings.demand_ref_price;

  return {
    player_count: n,
    total_tick: ticks,
    now_tick: 0,
    now_period: 1,
    delta,
    settings,
    decisions,
    data,
  };
}

/** Run one simulation tick. Returns true if the game is still running. */
export function execStep(game: GameState): boolean {
  const { settings, decisions, data } = game;
  const n = game.player_count;

  const clamp = (a: number, lo: number, hi: number) => Math.min(Math.max(a, lo), hi);
  const div = (a: number, b: number, fallback: number) => (b === 0 ? fallback : a / b);

  const sum = (arr: number[]) => {
    let s = 0;
    for (let i = 0; i < n; i++) s += arr[i];
    return s;
  };

  if (game.now_tick >= game.total_tick) return false;

  game.now_tick += 1;
  game.now_period += game.delta;

  for (let i = 0; i < n; i++) {
    decisions.price[i] = clamp(decisions.price[i], settings.price_min, settings.price_max);
    decisions.prod_rate[i] = clamp(decisions.prod_rate[i], 0, 1);
    decisions.mk[i] = clamp(decisions.mk[i], 0, settings.mk_limit / n);
    decisions.ci[i] = clamp(decisions.ci[i], 0, settings.ci_limit / n);
    decisions.rd[i] = clamp(decisions.rd[i], 0, settings.rd_limit / n);

    if (data.loan[i] > settings.loan_limit / n) {
      decisions.prod_rate[i] = 0;
      decisions.mk[i] = 0;
      decisions.ci[i] = 0;
      decisions.rd[i] = 0;
    }

    data.prod[i] = decisions.prod_rate[i] * data.size[i];
    data.prod_over[i] = decisions.prod_rate[i] - settings.prod_rate_balanced;

    const prodCostFactorRate =
      data.prod_over[i] > 0 ? settings.prod_cost_factor_rate_over : settings.prod_cost_factor_rate_under;

    data.prod_cost_unit[i] =
      prodCostFactorRate * Math.pow(data.prod_over[i], settings.prod_rate_pow) +
      (settings.prod_cost_factor_size * settings.initial_capital) / data.capital[i] / n +
      settings.prod_cost_factor_const;

    data.prod_cost_marginal[i] =
      prodCostFactorRate *
        settings.prod_rate_pow *
        decisions.prod_rate[i] *
        Math.pow(data.prod_over[i], settings.prod_rate_pow - 1) +
      data.prod_cost_unit[i];

    data.prod_cost[i] = data.prod_cost_unit[i] * data.prod[i];

    data.goods[i] = data.inventory[i] + data.prod[i] * game.delta;
    data.goods_predicted[i] = data.inventory[i] + data.prod[i];
    data.goods_cost[i] = data.goods_cost_inventory[i] + data.prod_cost[i] * game.delta;
    data.goods_cost_predicted[i] = data.goods_cost_inventory[i] + data.prod_cost[i];
    data.goods_max_sales[i] = decisions.price[i] * data.goods_predicted[i];

    data.depreciation[i] = settings.depreciation_rate * data.capital[i];
    data.capital[i] += (decisions.ci[i] - data.depreciation[i]) * game.delta;
    data.size[i] = data.capital[i] / settings.unit_fee;

    data.spending[i] =
      data.prod_cost[i] + decisions.ci[i] - data.depreciation[i] + decisions.mk[i] + decisions.rd[i];
    data.balance_early[i] = data.cash[i] - data.loan[i] - data.spending[i] * game.delta;
    data.loan_early[i] = Math.max(-data.balance_early[i], 0);
    data.interest[i] =
      (data.balance_early[i] >= 0 ? settings.interest_rate_cash : settings.interest_rate_loan) *
      data.balance_early[i];

    data.history_mk[i] += decisions.mk[i] * game.delta;
    data.history_rd[i] += decisions.rd[i] * game.delta;
  }

  const sumMk = sum(decisions.mk);
  const sumMkCompressed = Math.min(
    settings.mk_compression * (sumMk - settings.mk_overload) + settings.mk_overload,
    sumMk,
  );
  const sumHistoryMk = sum(data.history_mk);
  const sumHistoryRd = sum(data.history_rd);

  data.average_price_given = sum(decisions.price) / n;
  data.average_price_planned = div(sum(data.goods_max_sales), sum(data.goods_predicted), data.average_price_given);
  data.average_price_mixed =
    settings.demand_price * data.average_price_planned + (1 - settings.demand_price) * data.average_price;

  data.demand_effect_mk =
    (settings.demand_mk *
      Math.pow(sumMkCompressed / settings.demand_ref_mk, settings.demand_pow_mk)) /
    Math.pow(data.average_price_mixed / settings.demand_ref_price, settings.demand_pow_price);

  data.demand_effect_rd =
    settings.demand_rd *
    Math.pow(sumHistoryRd / game.now_period / settings.demand_ref_rd, settings.demand_pow_rd);

  data.orders_demand = settings.demand * (data.demand_effect_rd + data.demand_effect_mk);

  for (let i = 0; i < n; i++) {
    data.share_effect_price[i] = Math.pow(data.average_price_mixed / decisions.price[i], settings.share_pow_price);
    data.share_effect_mk[i] = Math.pow(decisions.mk[i] / decisions.price[i], settings.share_pow_mk);
    data.share_effect_rd[i] = Math.pow(data.history_rd[i], settings.share_pow_rd);
  }

  const sumSharePrice = sum(data.share_effect_price);
  const sumShareMk = sum(data.share_effect_mk);
  const sumShareRd = sum(data.share_effect_rd);

  for (let i = 0; i < n; i++) {
    data.share[i] =
      settings.share_price * div(data.share_effect_price[i], sumSharePrice, 0) +
      settings.share_mk * div(data.share_effect_mk[i], sumShareMk, 0) +
      settings.share_rd * div(data.share_effect_rd[i], sumShareRd, 0);

    data.share_compressed[i] = Math.min(
      (data.share[i] * settings.price_overload) / decisions.price[i],
      data.share[i],
    );

    data.orders[i] = data.orders_demand * data.share_compressed[i];
    data.sold[i] = Math.min(data.orders[i], data.goods[i] / game.delta);
    data.inventory[i] = data.goods[i] - data.sold[i] * game.delta;
    data.unfilled[i] = data.orders[i] - data.sold[i];

    data.goods_cost_sold[i] = data.goods_cost[i] * div(data.sold[i], data.goods[i], 0);
    data.goods_cost_inventory[i] = data.goods_cost[i] - data.goods_cost_sold[i] * game.delta;

    data.sales[i] = decisions.price[i] * data.sold[i];
    data.inventory_charge[i] = settings.inventory_fee * data.inventory[i];

    data.cost_before_tax[i] =
      data.goods_cost_sold[i] +
      data.depreciation[i] +
      decisions.mk[i] +
      decisions.rd[i] -
      data.interest[i] +
      data.inventory_charge[i];
    data.profit_before_tax[i] = data.sales[i] - data.cost_before_tax[i];
    data.tax_charge[i] = settings.tax_rate * data.profit_before_tax[i];
    data.profit[i] = data.profit_before_tax[i] - data.tax_charge[i];

    data.balance[i] =
      data.cash[i] -
      data.loan[i] +
      data.loan_early[i] +
      (data.profit[i] - decisions.ci[i] + data.depreciation[i] + data.goods_cost_sold[i] - data.prod_cost[i]) *
        game.delta;
    data.loan[i] = Math.max(data.loan_early[i], data.loan_early[i] - data.balance[i]);
    data.cash[i] = Math.max(data.balance[i], 0);
    data.retern[i] += data.profit[i] * game.delta;
  }

  data.average_price = div(sum(data.sales), sum(data.sold), data.average_price_given);

  const sumSize = sum(data.size);
  const sumSold = sum(data.sold);

  for (let i = 0; i < n; i++) {
    data.mpi_a[i] =
      settings.mpi_factor_a * n * (data.retern[i] / game.now_period / settings.mpi_retern_factor);
    data.mpi_b[i] =
      settings.mpi_factor_b * n * ((data.history_rd[i] + data.history_mk[i]) / (sumHistoryRd + sumHistoryMk));
    data.mpi_c[i] = settings.mpi_factor_c * n * (data.size[i] / sumSize);
    data.mpi_d[i] = settings.mpi_factor_d * (1 - Math.abs(data.prod_over[i]));
    data.mpi_e[i] = settings.mpi_factor_e * n * div(data.sold[i], sumSold, 0);
    data.mpi_f[i] = settings.mpi_factor_f;
    data.mpi[i] =
      data.mpi_a[i] + data.mpi_b[i] + data.mpi_c[i] + data.mpi_d[i] + data.mpi_e[i] + data.mpi_f[i];
  }

  return game.now_tick < game.total_tick;
}
