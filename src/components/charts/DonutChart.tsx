"use client";

import Chart from "chart.js/auto";
import { useApp } from "@/context/AppContext";
import { baseChartOptions, useChart } from "@/hooks/useChart";
import { notIndexed } from "@/lib/format";

export function DonutChart() {
  const { site } = useApp();
  const ref = useChart(
    (canvas) =>
      new Chart(canvas, {
        type: "doughnut",
        data: {
          labels: ["Indexed", "Not indexed", "Errors"],
          datasets: [
            {
              data: [site.counts.indexed, notIndexed(site), site.counts.error],
              backgroundColor: ["#16a34a", "#f59e0b", "#dc2626"],
              borderWidth: 0,
            },
          ],
        },
        options: { ...baseChartOptions, cutout: "72%" },
      }),
  );

  return (
    <div className="chart">
      <canvas ref={ref} />
    </div>
  );
}
