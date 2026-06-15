import { useEffect, useState, type FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import { queryKeys } from '../lib/queryKeys';
import { useMeseReportQuery } from '../hooks/queries';
import { ReportTable } from './ReportTable';
import { reportSection, reportValue } from '../lib/reportFields';

interface Props {
  game: string;
  user: string;
  onMessage: (msg: string) => void;
}

function v(root: Record<string, unknown> | undefined, a: string, b: string): unknown {
  return reportValue(reportSection(root, a), b);
}

function num(u: unknown): number {
  return typeof u === 'number' && !Number.isNaN(u) ? u : 0;
}

function limits(s: Record<string, unknown> | undefined): Record<string, unknown> | undefined {
  return reportSection(s, 'limits');
}

export function MeseGame({ game, user, onMessage }: Props) {
  const queryClient = useQueryClient();
  const reportQuery = useMeseReportQuery(game);
  const report = reportQuery.data?.report ?? null;
  const [price, setPrice] = useState(30);
  const [prod, setProd] = useState(0);
  const [mk, setMk] = useState(0);
  const [ci, setCi] = useState(0);
  const [rd, setRd] = useState(0);

  useEffect(() => {
    if (!report?.next_settings) return;
    const dec = report.decisions as Record<string, unknown> | undefined;
    setPrice(num(dec ? reportValue(dec, 'price') : undefined) || 30);
    setMk(num(dec ? reportValue(dec, 'mk') : undefined));
    setCi(num(dec ? reportValue(dec, 'ci') : undefined));
    setRd(num(dec ? reportValue(dec, 'rd') : undefined));
    const early = report.data_early;
    const sz = num(v(early, 'balance', 'size'));
    const rate = num(v(early, 'production', 'prod_rate'));
    if (sz && rate != null) setProd(Math.round(sz * rate));
  }, [report]);

  const submitMutation = useMutation({
    mutationFn: () => api.meseSubmit(game, {
      period: report?.now_period ?? 1,
      price: parseFloat(String(price)),
      prod: parseInt(String(prod), 10),
      mk: parseFloat(String(mk)),
      ci: parseFloat(String(ci)),
      rd: parseFloat(String(rd)),
    }),
    onSuccess: (data) => {
      queryClient.setQueryData(queryKeys.mese.report(game), data);
      void queryClient.invalidateQueries({ queryKey: queryKeys.mese.report(game) });
      onMessage('Submission ok');
    },
    onError: () => onMessage('Submission declined'),
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!report || submitMutation.isPending) return;
    submitMutation.mutate();
  };

  if (!report) return <div className="card">Loading game data...</div>;

  const isPlayer = !!report.data;
  const s = (report.next_settings ?? report.settings) as Record<string, unknown> | undefined;
  const lim = limits(s);
  const periodLabel = Math.round((report.now_period ?? 1) - 1);

  return (
    <div className="game-view">
      <div className="game-header">
        <h2>Period {periodLabel} of &quot;{game}&quot;</h2>
        <button type="button" className="btn-icon" onClick={() => void reportQuery.refetch()} title="Refresh">R</button>
      </div>

      {report.players && (
        <div className="players-row">
          {report.players.map((p, i) => (
            <span key={p} className={`player-tag ${p === user ? 'you' : ''}`}>{p}</span>
          ))}
        </div>
      )}

      <div className="report-grid">
        {isPlayer && report.data && (
          <>
            <ReportTable title="Production" rows={[
              ['Prod rate', v(report.data, 'production', 'prod_rate')],
              ['Unit prod cost', v(report.data, 'production', 'prod_cost_unit'), v(report.data_public, 'production', 'average_prod_cost_unit')],
              ['Marginal cost', v(report.data, 'production', 'prod_cost_marginal')],
              ['Total prod cost', v(report.data, 'production', 'prod_cost'), v(report.data_public, 'production', 'average_prod_cost')],
            ]} />
            <ReportTable title="Goods" rows={[
              ['Goods', v(report.data, 'goods', 'goods'), v(report.data_public, 'goods', 'average_goods')],
              ['Cost of goods', v(report.data, 'goods', 'goods_cost')],
              ['Ideal sales', v(report.data, 'goods', 'goods_max_sales')],
            ]} />
            <ReportTable title="Orders" rows={[
              ['Orders', v(report.data, 'orders', 'orders'), v(report.data_public, 'orders', 'average_orders')],
              ['Sold', v(report.data, 'orders', 'sold'), v(report.data_public, 'orders', 'average_sold')],
              ['Inventory', v(report.data, 'orders', 'inventory'), v(report.data_public, 'orders', 'average_inventory')],
              ['Unfilled', v(report.data, 'orders', 'unfilled'), v(report.data_public, 'orders', 'average_unfilled')],
            ]} />
            <ReportTable title="Balance" rows={[
              ['Depreciation', v(report.data, 'balance', 'depreciation')],
              ['Capital', v(report.data, 'balance', 'capital'), v(report.data_public, 'balance', 'average_capital')],
              ['Size', v(report.data, 'balance', 'size'), v(report.data_public, 'balance', 'average_size')],
              ['Sales income', v(report.data, 'balance', 'sales'), v(report.data_public, 'balance', 'average_sales')],
              ['Cost before tax', v(report.data, 'balance', 'cost_before_tax'), v(report.data_public, 'balance', 'average_cost_before_tax')],
              ['Profit before tax', v(report.data, 'balance', 'profit_before_tax'), v(report.data_public, 'balance', 'average_profit_before_tax')],
              ['Profit', v(report.data, 'balance', 'profit'), v(report.data_public, 'balance', 'average_profit')],
              ['Loan', v(report.data, 'balance', 'loan')],
              ['Cash', v(report.data, 'balance', 'cash')],
              ['Retained earning', v(report.data, 'balance', 'retern'), v(report.data_public, 'balance', 'average_retern')],
            ]} />
            <ReportTable title="MPI" rows={[
              ['MPI', v(report.data, 'mpi', 'mpi'), v(report.data_public, 'mpi', 'average_mpi')],
            ]} />
          </>
        )}
      </div>

      {isPlayer && s && (
        <div className="card submit-card">
          <h3>Submit Decisions (Period {report.now_period})</h3>
          <form onSubmit={handleSubmit} className="submit-form">
            <label>Price
              <input type="number" step="0.01" min={lim ? num(lim.price_min) : undefined} max={lim ? num(lim.price_max) : undefined}
                value={price} onChange={(e) => setPrice(Number(e.target.value))} />
            </label>
            <label>Production (units)
              <input type="number" step="1" min={0}
                value={prod} onChange={(e) => setProd(Number(e.target.value))} />
            </label>
            <label>Marketing
              <input type="number" step="0.01" min={0} max={lim ? num(lim.mk_limit) : undefined}
                value={mk} onChange={(e) => setMk(Number(e.target.value))} />
            </label>
            <label>Capital Investment
              <input type="number" step="0.01" min={0} max={lim ? num(lim.ci_limit) : undefined}
                value={ci} onChange={(e) => setCi(Number(e.target.value))} />
            </label>
            <label>R&D
              <input type="number" step="0.01" min={0} max={lim ? num(lim.rd_limit) : undefined}
                value={rd} onChange={(e) => setRd(Number(e.target.value))} />
            </label>
            <button type="submit" disabled={submitMutation.isPending}>
              {submitMutation.isPending ? 'Submitting...' : 'Submit'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
