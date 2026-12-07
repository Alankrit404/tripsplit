"use client";

import { useId } from "react";
import { cn } from "@/lib/utils";

export function Donut({
  data,
  size = 160,
  thickness = 22,
  centerLabel,
  centerValue,
}: {
  data: { label: string; value: number; color: string }[];
  size?: number;
  thickness?: number;
  centerLabel?: string;
  centerValue?: string;
}) {
  const total = data.reduce((acc, row) => acc + row.value, 0);
  const radius = (size - thickness) / 2;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  return (
    <div className="relative inline-grid place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" role="img" aria-label="Category breakdown">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#f1ebe1"
          strokeWidth={thickness}
        />
        {total > 0
          ? data
              .filter((row) => row.value > 0)
              .map((row) => {
                const length = (row.value / total) * circumference;
                const dash = `${length} ${circumference - length}`;
                const element = (
                  <circle
                    key={row.label}
                    cx={size / 2}
                    cy={size / 2}
                    r={radius}
                    fill="none"
                    stroke={row.color}
                    strokeWidth={thickness}
                    strokeDasharray={dash}
                    strokeDashoffset={-offset}
                    strokeLinecap="butt"
                  />
                );
                offset += length;
                return element;
              })
          : null}
      </svg>
      <div className="absolute text-center">
        {centerValue ? (
          <p className="text-lg font-semibold tracking-tight text-ink">{centerValue}</p>
        ) : null}
        {centerLabel ? <p className="text-[10px] text-ink-soft">{centerLabel}</p> : null}
      </div>
    </div>
  );
}

export function DayBars({
  data,
  currency = "INR",
  className,
}: {
  data: { date: string; amountMinor: number; label?: string }[];
  currency?: string;
  className?: string;
}) {
  const max = Math.max(1, ...data.map((row) => row.amountMinor));
  const gradId = useId();
  return (
    <div className={cn("flex h-32 items-end gap-1.5", className)}>
      {data.map((row) => {
        const height = Math.max(4, Math.round((row.amountMinor / max) * 100));
        return (
          <div key={row.date} className="group flex h-full flex-1 flex-col items-center justify-end gap-1">
            <div className="relative flex w-full flex-1 items-end">
              <div
                className="w-full rounded-t-md bg-teal/75 transition group-hover:bg-teal"
                style={{ height: `${height}%` }}
                title={`${row.label ?? row.date}: ${new Intl.NumberFormat("en-IN", { style: "currency", currency, maximumFractionDigits: 0 }).format(row.amountMinor / 100)}`}
              />
            </div>
            <span className="w-full truncate text-center text-[9px] text-ink-soft">
              {row.label ?? row.date.slice(8)}
            </span>
          </div>
        );
      })}
      <svg width="0" height="0" aria-hidden="true">
        <defs>
          <linearGradient id={gradId} />
        </defs>
      </svg>
    </div>
  );
}

export function HorizontalBars({
  data,
  currency,
}: {
  data: { label: string; value: number; color: string }[];
  currency: string;
}) {
  const total = data.reduce((acc, row) => acc + row.value, 0);
  const max = Math.max(1, ...data.map((row) => row.value));
  return (
    <div className="space-y-2.5">
      {data.map((row) => (
        <div key={row.label}>
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-medium text-ink">{row.label}</span>
            <span className="tabular-nums text-ink-soft">
              {new Intl.NumberFormat("en-IN", {
                style: "currency",
                currency,
                maximumFractionDigits: 0,
              }).format(row.value / 100)}
              {total > 0 ? (
                <span className="ml-1 text-[10px] text-ink-soft/70">
                  {Math.round((row.value / total) * 100)}%
                </span>
              ) : null}
            </span>
          </div>
          <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-sand-dark">
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{ width: `${(row.value / max) * 100}%`, backgroundColor: row.color }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

export function MiniSparkline({
  values,
  color = "#0f766e",
}: {
  values: number[];
  color?: string;
}) {
  if (values.length === 0) return null;
  const width = 72;
  const height = 24;
  const max = Math.max(...values, 1);
  const min = Math.min(...values, 0);
  const step = values.length > 1 ? width / (values.length - 1) : width;
  const points = values
    .map((value, index) => {
      const x = index * step;
      const y = height - ((value - min) / Math.max(1, max - min)) * height;
      return `${x},${y}`;
    })
    .join(" ");
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
      <polyline
        points={points}
        fill="none"
        stroke={color}
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
