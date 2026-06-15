interface Props {
  title: string;
  rows: [string, unknown, unknown?][];
}

function fmt(v: unknown): string {
  if (v === undefined || v === null || (typeof v === 'number' && isNaN(v))) return '-';
  if (typeof v === 'number') return v.toLocaleString();
  return String(v);
}

export function ReportTable({ title, rows }: Props) {
  const hasAvg = rows.some((r) => r[2] !== undefined);

  return (
    <div className="card report-card">
      <table>
        <thead>
          <tr>
            <th>{title}</th>
            <th>You</th>
            {hasAvg && <th>Average</th>}
          </tr>
        </thead>
        <tbody>
          {rows.map(([label, you, avg]) => (
            <tr key={label}>
              <td>{label}</td>
              <td className="num">{fmt(you)}</td>
              {hasAvg && <td className="num">{fmt(avg)}</td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
