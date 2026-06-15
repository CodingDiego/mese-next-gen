import type { GameState } from './types';

const round100 = (v: number) => Math.round(100 * v) / 100;

function printSettings(game: GameState) {
  const n = game.player_count;
  return {
    limits: {
      price_max: game.settings.price_max,
      price_min: game.settings.price_min,
      mk_limit: game.settings.mk_limit / n,
      ci_limit: game.settings.ci_limit / n,
      rd_limit: game.settings.rd_limit / n,
      loan_limit: game.settings.loan_limit / n,
    },
    production: {
      prod_rate_balanced: game.settings.prod_rate_balanced,
      unit_fee: game.settings.unit_fee,
      depreciation_rate: game.settings.depreciation_rate,
    },
    balance: {
      interest_rate_cash: game.settings.interest_rate_cash,
      interest_rate_loan: game.settings.interest_rate_loan,
      inventory_fee: game.settings.inventory_fee,
      tax_rate: game.settings.tax_rate,
    },
  };
}

function printPlayerData(game: GameState, i: number) {
  const d = game.data;
  return {
    decisions: {
      price: Math.round(d.prod ? game.decisions.price[i] : 0),
      prod_rate: round100(game.decisions.prod_rate[i]),
      mk: Math.round(game.decisions.mk[i]),
      ci: Math.round(game.decisions.ci[i]),
      rd: Math.round(game.decisions.rd[i]),
    },
    production: {
      prod: Math.round(d.prod[i]),
      prod_over: round100(d.prod_over[i]),
      prod_cost_unit: Math.round(d.prod_cost_unit[i]),
      prod_cost_marginal: Math.round(d.prod_cost_marginal[i]),
      prod_cost: Math.round(d.prod_cost[i]),
    },
    goods: {
      goods: Math.round(d.goods[i]),
      goods_cost: Math.round(d.goods_cost[i]),
      goods_max_sales: Math.round(d.goods_max_sales[i]),
      goods_cost_sold: Math.round(d.goods_cost_sold[i]),
      goods_cost_inventory: Math.round(d.goods_cost_inventory[i]),
    },
    orders: {
      orders: Math.round(d.orders[i]),
      sold: Math.round(d.sold[i]),
      inventory: Math.round(d.inventory[i]),
      unfilled: Math.round(d.unfilled[i]),
    },
    balance: {
      depreciation: Math.round(d.depreciation[i]),
      capital: Math.round(d.capital[i]),
      size: Math.round(d.size[i]),
      spending: Math.round(d.spending[i]),
      balance_early: Math.round(d.balance_early[i]),
      loan_early: Math.round(d.loan_early[i]),
      interest: Math.round(d.interest[i]),
      sales: Math.round(d.sales[i]),
      inventory_charge: Math.round(d.inventory_charge[i]),
      cost_before_tax: Math.round(d.cost_before_tax[i]),
      profit_before_tax: Math.round(d.profit_before_tax[i]),
      tax_charge: Math.round(d.tax_charge[i]),
      profit: Math.round(d.profit[i]),
      balance: Math.round(d.balance[i]),
      loan: Math.round(d.loan[i]),
      cash: Math.round(d.cash[i]),
      retern: Math.round(d.retern[i]),
    },
    history: {
      history_mk: Math.round(d.history_mk[i]),
      history_rd: Math.round(d.history_rd[i]),
    },
    mpi: {
      mpi: Math.round(d.mpi[i]),
    },
  };
}

function printPublicData(game: GameState) {
  const n = game.player_count;
  const d = game.data;

  const sum = (arr: number[]) => {
    let s = 0;
    for (let i = 0; i < n; i++) s += arr[i];
    return s;
  };
  const roundAll = (arr: number[]) => arr.slice(0, n).map(v => Math.round(v));

  return {
    decisions: {
      price: roundAll(game.decisions.price),
      average_price_given: Math.round(d.average_price_given),
      average_price: Math.round(d.average_price),
    },
    production: {
      average_prod_cost_unit: Math.round(sum(d.prod_cost_unit) / n),
      average_prod_cost: Math.round(sum(d.prod_cost) / n),
    },
    goods: {
      average_goods: Math.round(sum(d.goods) / n),
      average_goods_cost_sold: Math.round(sum(d.goods_cost_sold) / n),
    },
    orders: {
      average_orders: Math.round(sum(d.orders) / n),
      sold: roundAll(d.sold),
      average_sold: Math.round(sum(d.sold) / n),
      average_inventory: Math.round(sum(d.inventory) / n),
      average_unfilled: Math.round(sum(d.unfilled) / n),
    },
    balance: {
      average_capital: Math.round(sum(d.capital) / n),
      average_size: Math.round(sum(d.size) / n),
      sales: roundAll(d.sales),
      average_sales: Math.round(sum(d.sales) / n),
      cost_before_tax: roundAll(d.cost_before_tax),
      average_cost_before_tax: Math.round(sum(d.cost_before_tax) / n),
      profit_before_tax: roundAll(d.profit_before_tax),
      average_profit_before_tax: Math.round(sum(d.profit_before_tax) / n),
      tax_charge: roundAll(d.tax_charge),
      average_tax_charge: Math.round(sum(d.tax_charge) / n),
      profit: roundAll(d.profit),
      average_profit: Math.round(sum(d.profit) / n),
      retern: roundAll(d.retern),
      average_retern: Math.round(sum(d.retern) / n),
    },
    mpi: {
      mpi: roundAll(d.mpi),
      average_mpi: Math.round(sum(d.mpi) / n),
    },
  };
}

export function printPlayerReport(game: GameState, player: number) {
  return {
    player_count: game.player_count,
    now_period: round100(game.now_period),
    progress: round100(game.now_tick / game.total_tick),
    settings: printSettings(game),
    data: printPlayerData(game, player),
    data_public: printPublicData(game),
  };
}

export function printPublicReport(game: GameState) {
  return {
    player_count: game.player_count,
    now_period: round100(game.now_period),
    progress: round100(game.now_tick / game.total_tick),
    settings: printSettings(game),
    data_public: printPublicData(game),
  };
}
