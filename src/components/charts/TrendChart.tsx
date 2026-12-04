"use client";

import Chart from "chart.js/auto";
import { useApp } from "@/context/AppContext";
import { baseChartOptions, useChart } from "@/hooks/useChart";
import { DAY } from "@/lib/constants";
import { notIndexed } from "@/lib/format";

/** 30-day indexing trend. History is synthetic and ends exactly on today's totals. */
export function TrendChart() {
  const { site } = useApp();
  const ref = useChart(
    (canvas) => {
      const c = site.counts;
      const labels = [...Array(30)].map((_, i) =>
        new Date(Date.now() - (29 - i) * DAY).toLocaleDateString("en-GB", { day: "numeric", month: "short" }),
      );
      const series = (end: number, delta: number) =>
        labels.map((_, i) =>
          Math.max(0, Math.round(end - (delta * end * (29 - i)) / 29 + (i < 29 ? Math.sin(i * 1.7) * end * 0.006 : 0))),
        );
      const line = (label: string, data: number[], color: string) => ({
        label, data, borderColor: color, backgroundColor: color, borderWidth: 2, pointRadius: 0, tension: 0.3,
      });

      return new Chart(canvas, {
        type: "line",
        data: {
          labels,
          datasets: [
            line("Indexed", series(c.indexed, 0.04), "#2563eb"),
            line("Not indexed", series(notIndexed(site), -0.03), "#f59e0b"),
            line("Errors", series(c.error, -0.05), "#dc2626"),
          ],
        },
        options: {
          ...baseChartOptions,
          interaction: { mode: "index", intersect: false },
          scales: { x: { grid: { display: false }, ticks: { maxTicksLimit: 7 } }, y: { beginAtZero: true } },
        },
      });
    },
  );

  return (
    <div className="chart">
      <canvas ref={ref} />
    </div>
  );
}
