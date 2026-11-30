import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip,
  XAxis, YAxis,
} from "recharts";
import { Download } from "lucide-react";

export type DashboardChartProps = {
  title: string;
  rows: { label: string; value: number }[];
  filename: string;
  empty: string;
  dark: boolean;
  kind?: "area" | "bar";
  loading?: boolean;
  error?: boolean;
};

const CHART = { line: "#0079F2", accent: "#0079F2" };

function exportCsv(name: string, rows: Record<string, string | number>[]) {
  if (!rows.length) return;
  const headers = Object.keys(rows[0]!);
  const quote = (value: string | number) => `"${String(value).replaceAll('"', '""')}"`;
  const csv = [headers.map(quote).join(","), ...rows.map((row) => headers.map((header) => quote(row[header]!)).join(","))].join("\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function DashboardChart({ title, rows, filename, empty, dark, kind = "area", loading = false, error = false }: DashboardChartProps) {
  const safeRows = rows.map(({ label, value }) => ({ label, value }));
  return <section className="work-panel span-6">
    <header className="dashboard-chart-heading">
      <h2>{title}</h2>
      {rows.length > 0 && <button className="work-button secondary no-print" onClick={() => exportCsv(filename, safeRows)} aria-label={`Export ${title} chart data as CSV`} data-testid={`button-export-${filename}`}><Download size={13}/> CSV</button>}
    </header>
    {loading ? <div className="skeleton dashboard-chart-placeholder" role="status" aria-label={`Loading ${title}`}/> :
      error ? <div className="error-state">{empty}</div> :
        rows.length === 0 ? <div className="empty-state">{empty}</div> :
          <div className="dashboard-chart-canvas" role="img" aria-label={`${title} chart`}>
            <ResponsiveContainer width="100%" height="100%">
              {kind === "area" ?
                <AreaChart data={rows}>
                  <defs><linearGradient id={`fill-${filename}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={CHART.accent} stopOpacity={.42}/><stop offset="95%" stopColor={CHART.accent} stopOpacity={.03}/></linearGradient></defs>
                  <CartesianGrid strokeDasharray="3 3" stroke={dark ? "#3c3e39" : "#deddd5"}/>
                  <XAxis dataKey="label" tick={{ fontSize: 10, fill: dark ? "#b3b4ad" : "#676960" }}/>
                  <YAxis tick={{ fontSize: 10, fill: dark ? "#b3b4ad" : "#676960" }}/>
                  <Tooltip isAnimationActive={false}/>
                  <Area dataKey="value" name={title} type="linear" stroke={CHART.line} fill={`url(#fill-${filename})`} isAnimationActive={false}/>
                </AreaChart> :
                <BarChart data={rows}>
                  <CartesianGrid strokeDasharray="3 3" stroke={dark ? "#3c3e39" : "#deddd5"}/>
                  <XAxis dataKey="label" tick={{ fontSize: 10, fill: dark ? "#b3b4ad" : "#676960" }}/>
                  <YAxis tick={{ fontSize: 10, fill: dark ? "#b3b4ad" : "#676960" }}/>
                  <Tooltip isAnimationActive={false}/>
                  <Bar dataKey="value" fill={CHART.accent} isAnimationActive={false} radius={[2, 2, 0, 0]}/>
                </BarChart>}
            </ResponsiveContainer>
          </div>}
  </section>;
}
