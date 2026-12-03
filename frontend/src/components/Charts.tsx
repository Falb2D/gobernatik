import * as echarts from "echarts";
import { useEffect, useRef } from "react";
import type {
  DomainSummaryRow,
  ObjectiveEvaluationRow,
  PrioritizedObjective,
} from "../services/cobit";

function EChartCanvas({
  option,
  height = 320,
}: {
  option: echarts.EChartsOption;
  height?: number;
}) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const chart = echarts.init(el);
    chart.setOption(option);

    const observer = new ResizeObserver(() => {
      chart.resize();
    });
    observer.observe(el);

    return () => {
      observer.disconnect();
      chart.dispose();
    };
  }, [option]);

  return (
    <div
      ref={containerRef}
      style={{ width: "100%", height: `${height}px` }}
      aria-label="Gráfico estadístico COBIT 2019"
    />
  );
}

export function DomainRadarChart({
  domains,
  height = 330,
}: {
  domains: DomainSummaryRow[];
  height?: number;
}) {
  const indicators = domains.map((d) => ({
    name: `${d.code}\n(${d.average_current.toFixed(1)}/${d.average_target.toFixed(1)})`,
    max: 5,
  }));

  const option: echarts.EChartsOption = {
    tooltip: { trigger: "item" },
    legend: {
      bottom: 0,
      data: ["Capacidad Actual", "Capacidad Objetivo"],
      textStyle: { color: "#2b3e55", fontSize: 12 },
    },
    radar: {
      radius: "62%",
      center: ["50%", "46%"],
      indicator: indicators,
      splitNumber: 5,
      axisName: { color: "#14243b", fontWeight: 600, fontSize: 11 },
      splitArea: { areaStyle: { color: ["#ffffff", "#f5f9fc"] } },
      splitLine: { lineStyle: { color: "#d5e0ec" } },
    },
    series: [
      {
        type: "radar",
        data: [
          {
            value: domains.map((d) => d.average_target),
            name: "Capacidad Objetivo",
            lineStyle: { color: "#1e4b7a", width: 2, type: "dashed" },
            itemStyle: { color: "#1e4b7a" },
            areaStyle: { color: "rgba(30, 75, 122, 0.12)" },
          },
          {
            value: domains.map((d) => d.average_current),
            name: "Capacidad Actual",
            lineStyle: { color: "#12645b", width: 2.5 },
            itemStyle: { color: "#12645b" },
            areaStyle: { color: "rgba(18, 100, 91, 0.28)" },
          },
        ],
      },
    ],
  };

  return <EChartCanvas option={option} height={height} />;
}

export function ObjectiveGapBarChart({
  objectives,
  height = 360,
}: {
  objectives: ObjectiveEvaluationRow[];
  height?: number;
}) {
  const scoped = objectives.filter((o) => o.in_scope).slice(0, 16);

  const option: echarts.EChartsOption = {
    tooltip: {
      trigger: "axis",
      axisPointer: { type: "shadow" },
    },
    legend: {
      top: 0,
      data: ["Capacidad Actual", "Capacidad Objetivo"],
    },
    grid: { left: 46, right: 20, top: 38, bottom: 48 },
    xAxis: {
      type: "category",
      data: scoped.map((o) => o.objective_code),
      axisLabel: { rotate: 30, color: "#14243b", fontWeight: 600 },
    },
    yAxis: {
      type: "value",
      min: 0,
      max: 5,
      interval: 1,
      name: "Nivel",
    },
    series: [
      {
        name: "Capacidad Actual",
        type: "bar",
        barMaxWidth: 20,
        data: scoped.map((o) => ({
          value: o.current_level,
          itemStyle: {
            color:
              o.gap >= 1.5 ? "#c93b42" : o.gap > 0.25 ? "#d9822b" : "#12645b",
            borderRadius: [4, 4, 0, 0],
          },
        })),
      },
      {
        name: "Capacidad Objetivo",
        type: "bar",
        barMaxWidth: 20,
        itemStyle: { color: "#9eb7d2", borderRadius: [4, 4, 0, 0] },
        data: scoped.map((o) => o.target_level),
      },
    ],
  };

  return <EChartCanvas option={option} height={height} />;
}

export function DesignPriorityBarChart({
  objectives,
  height = 340,
}: {
  objectives: PrioritizedObjective[];
  height?: number;
}) {
  const top = objectives.slice(0, 12).reverse();

  const option: echarts.EChartsOption = {
    tooltip: {
      trigger: "axis",
      axisPointer: { type: "shadow" },
    },
    grid: { left: 68, right: 28, top: 14, bottom: 26 },
    xAxis: {
      type: "value",
      min: 0,
      max: 100,
      name: "Puntaje",
    },
    yAxis: {
      type: "category",
      data: top.map((o) => o.code),
      axisLabel: { color: "#14243b", fontWeight: 700 },
    },
    series: [
      {
        name: "Importancia COBIT",
        type: "bar",
        barMaxWidth: 18,
        data: top.map((o) => ({
          value: o.score,
          itemStyle: {
            color:
              o.priority_level === "Crítica"
                ? "#101e34"
                : o.priority_level === "Alta"
                  ? "#12645b"
                  : "#4d869c",
            borderRadius: [0, 5, 5, 0],
          },
        })),
        label: {
          show: true,
          position: "right",
          formatter: "{c}",
          color: "#14243b",
          fontWeight: 600,
        },
      },
    ],
  };

  return <EChartCanvas option={option} height={height} />;
}
