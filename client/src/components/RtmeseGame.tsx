import { useState, type FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import { queryKeys } from '../lib/queryKeys';
import { useRtmeseReportQuery } from '../hooks/queries';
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

export function RtmeseGame({ game, user, onMessage }: Props) {
  const queryClient = useQueryClient();
  const reportQuery = useRtmeseReportQuery(game);
  const report = reportQuery.data?.report ?? null;
  const [price, setPrice] = useState(30);
  const [prodRate, setProdRate] = useState(0.8);
  const [mk, setMk] = useState(0);
  const [ci, setCi] = useState(0);
  const [rd, setRd] = useState(0);

  const submitMutation = useMutation({
    mutationFn: () => api.rtmeseSubmit(game, {
      price: parseFloat(String(price)),
      prod_rate: parseFloat(String(prodRate)),
      mk: parseFloat(String(mk)),
      ci: parseFloat(String(ci)),
      rd: parseFloat(String(rd)),
    }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.rtmese.report(game) });
      onMessage('Realtime decision submitted');
    },
    onError: () => onMessage('Realtime submission failed'),
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (submitMutation.isPending) return;
    submitMutation.mutate();
  };

  if (!report) return <div className="card">Joining game...</div>;

  const np = report.now_period;
  const period = typeof np === 'number' ? np.toFixed(2) : '?';
  const progress = report.progress != null ? `${Math.round(Number(report.progress) * 100)}%` : '';
  const isPlayer = !!report.data;
  const s = report.settings as Record<string, unknown> | undefined;
  const lim = limits(s);
  const canSubmit = Boolean(report.playing && isPlayer);

  return (
    <div className="game-view">
      <div className="game-header">
        <h2>Realtime &quot;{game}&quot; - Period {period}</h2>
        {progress && <span className="progress-badge">{progress}</span>}
        <button type="button" className="btn-icon" onClick={() => void reportQuery.refetch()} title="Refresh">R</button>
      </div>

      {typeof report.delay === 'number' && report.delay > 0 && (
        <div className="message-item">Game starts in {report.delay} ticks</div>
      )}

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
              ['Total prod cost', v(report.data, 'production', 'prod_cost'), v(report.data_public, 'production', 'average_prod_cost')],
            ]} />
            <ReportTable title="Orders" rows={[
              ['Orders', v(report.data, 'orders', 'orders'), v(report.data_public, 'orders', 'average_orders')],
              ['Sold', v(report.data, 'orders', 'sold'), v(report.data_public, 'orders', 'average_sold')],
              ['Inventory', v(report.data, 'orders', 'inventory')],
              ['Unfilled', v(report.data, 'orders', 'unfilled')],
            ]} />
            <ReportTable title="Balance" rows={[
              ['Capital', v(report.data, 'balance', 'capital')],
              ['Size', v(report.data, 'balance', 'size')],
              ['Sales income', v(report.data, 'balance', 'sales')],
              ['Profit', v(report.data, 'balance', 'profit')],
              ['Loan', v(report.data, 'balance', 'loan')],
              ['Cash', v(report.data, 'balance', 'cash')],
              ['Retained', v(report.data, 'balance', 'retern')],
            ]} />
            <ReportTable title="MPI" rows={[
              ['MPI', v(report.data, 'mpi', 'mpi'), v(report.data_public, 'mpi', 'average_mpi')],
            ]} />
          </>
        )}
      </div>

      {canSubmit && s && (
        <div className="card submit-card">
          <h3>Adjust Decisions</h3>
          <form onSubmit={handleSubmit} className="submit-form">
            <label>Price
              <input type="number" step="1" min={lim ? num(lim.price_min) : undefined} max={lim ? num(lim.price_max) : undefined}
                value={price} onChange={(e) => setPrice(Number(e.target.value))} />
            </label>
            <label>Prod Rate (0-1)
              <input type="number" step="0.05" min={0} max={1}
                value={prodRate} onChange={(e) => setProdRate(Number(e.target.value))} />
            </label>
            <label>Marketing
              <input type="number" step="100" min={0} max={lim ? num(lim.mk_limit) : undefined}
                value={mk} onChange={(e) => setMk(Number(e.target.value))} />
            </label>
            <label>Capital Investment
              <input type="number" step="100" min={0} max={lim ? num(lim.ci_limit) : undefined}
                value={ci} onChange={(e) => setCi(Number(e.target.value))} />
            </label>
            <label>R&D
              <input type="number" step="100" min={0} max={lim ? num(lim.rd_limit) : undefined}
                value={rd} onChange={(e) => setRd(Number(e.target.value))} />
            </label>
            <button type="submit" disabled={submitMutation.isPending}>
              {submitMutation.isPending ? 'Applying...' : 'Apply'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
