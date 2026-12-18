"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import type { CrimeMap as CrimeMapData, CrimeMapMetricKey } from "@/lib/api-contract";

const WIDTH = 640;
const PADDING = 12;

const UNITS: Record<CrimeMapMetricKey, string> = {
  crime_count: "건",
  crime_per_10k: "건",
  arrest_count: "건",
  cctv_count: "대",
  population: "명",
};

const formatValue = (key: CrimeMapMetricKey, value: number) =>
  `${key === "crime_per_10k" ? value.toFixed(1) : Math.round(value).toLocaleString("ko-KR")}${UNITS[key]}`;

/** 위경도를 SVG 좌표로 바꾼다. 서울 중심 위도의 cos 값으로 경도 폭을 줄여 모양이 눌리지 않게 한다. */
function createProjection(data: CrimeMapData) {
  const points = data.districts.flatMap((district) => district.rings.flat());
  const longitudes = points.map(([longitude]) => longitude);
  const latitudes = points.map(([, latitude]) => latitude);
  const minLongitude = Math.min(...longitudes);
  const maxLatitude = Math.max(...latitudes);
  const minLatitude = Math.min(...latitudes);
  const longitudeScale = Math.cos((((maxLatitude + minLatitude) / 2) * Math.PI) / 180);
  const spanX = (Math.max(...longitudes) - minLongitude) * longitudeScale;
  const scale = (WIDTH - PADDING * 2) / spanX;
  const height = (maxLatitude - minLatitude) * scale + PADDING * 2;
  const project = (longitude: number, latitude: number): [number, number] => [
    PADDING + (longitude - minLongitude) * longitudeScale * scale,
    PADDING + (maxLatitude - latitude) * scale,
  ];
  return { project, height };
}

function CrimeMapView({ data }: { data: CrimeMapData }) {
  const [metricKey, setMetricKey] = useState<CrimeMapMetricKey>(data.metrics[0].key);
  const [showPolice, setShowPolice] = useState(true);
  const [selectedName, setSelectedName] = useState(() =>
    data.districts.reduce((top, district) =>
      district.values[metricKey] > top.values[metricKey] ? district : top,
    ).name,
  );
  const [hoveredName, setHoveredName] = useState<string | null>(null);
  const { project, height } = createProjection(data);
  const shownName = hoveredName ?? selectedName;
  const shown = data.districts.find((district) => district.name === shownName) ?? data.districts[0];
  const metricLabel = data.metrics.find((metric) => metric.key === metricKey)?.label ?? "";
  const maxValues = Object.fromEntries(
    data.metrics.map((metric) => [metric.key, Math.max(...data.districts.map((district) => district.values[metric.key]))]),
  );
  // 강조한 구는 맨 뒤에 그려 굵은 테두리가 이웃 구에 가려지지 않게 한다.
  const drawOrder = [...data.districts].sort((a, b) => Number(a.name === shownName) - Number(b.name === shownName));

  return (
    <div className="grid gap-3">
      <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_12rem]">
        <div className="rounded-2xl border p-2">
          <svg viewBox={`0 0 ${WIDTH} ${height}`} role="img" aria-label={`서울 자치구별 ${metricLabel} 지도`} className="h-auto w-full">
            {drawOrder.map((district) => (
              <path
                key={district.name}
                d={district.rings
                  .map((ring) => `M${ring.map(([longitude, latitude]) => project(longitude, latitude).join(",")).join("L")}Z`)
                  .join("")}
                fill={data.colors[district.levels[metricKey]]}
                stroke={district.name === shownName ? "#333" : "white"}
                strokeWidth={district.name === shownName ? 3 : 1.2}
                className="cursor-pointer"
                onMouseEnter={() => setHoveredName(district.name)}
                onMouseLeave={() => setHoveredName(null)}
                onClick={() => setSelectedName(district.name)}
              >
                <title>{`${district.name} · ${formatValue(metricKey, district.values[metricKey])}`}</title>
              </path>
            ))}
            {showPolice &&
              data.police_stations.map((station) => {
                const [x, y] = project(station.longitude, station.latitude);
                return (
                  <circle key={station.name} cx={x} cy={y} r={6} fill="#111" stroke="white" strokeWidth={2} className="pointer-events-none">
                    <title>{`${station.name} (${station.district})`}</title>
                  </circle>
                );
              })}
          </svg>
        </div>

        <section aria-label={`${shown.name} 지표`} className="min-w-0 self-start rounded-2xl border p-4">
          <h4 className="text-sm font-semibold">{shown.name}</h4>
          <ul className="mt-4 grid gap-4">
            {data.metrics.map((metric) => {
              const active = metric.key === metricKey;
              const value = shown.values[metric.key];
              const ratio = maxValues[metric.key] > 0 ? (value / maxValues[metric.key]) * 100 : 0;
              return (
                <li key={metric.key} className="min-w-0">
                  <button
                    type="button"
                    aria-pressed={active}
                    onClick={() => setMetricKey(metric.key)}
                    className={`w-full cursor-pointer text-left text-xs ${active ? "font-semibold" : "text-muted-foreground"}`}
                  >
                    <span className="flex items-center justify-between gap-2">
                      <span className="min-w-0 truncate" title={metric.label}>{metric.label}</span>
                      <span className="shrink-0 tabular-nums">{formatValue(metric.key, value)}</span>
                    </span>
                    <span className="mt-1.5 block h-1.5 w-full" aria-hidden="true">
                      <span
                        className={`block h-full rounded-full transition-[width] duration-500 ease-out ${active ? "bg-red-600" : "bg-emerald-300"}`}
                        style={{ width: `${ratio}%` }}
                      />
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
          <p className="mt-4 text-[11px] text-muted-foreground">막대 길이는 25개 구 중 최댓값 대비 비율입니다.</p>
        </section>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-1.5">
          <span>낮음</span>
          {data.colors.map((color) => (
            <span key={color} className="inline-block h-3.5 w-5" style={{ backgroundColor: color }} />
          ))}
          <span>높음</span>
          <span className="ml-1 text-muted-foreground">(5분위)</span>
        </div>
        <label className="flex cursor-pointer items-center gap-1.5">
          <input type="checkbox" checked={showPolice} onChange={(event) => setShowPolice(event.target.checked)} />
          경찰서 위치
        </label>
      </div>
    </div>
  );
}

export function CrimeMap() {
  const [data, setData] = useState<CrimeMapData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    api("/cctv/map")
      .then((map) => {
        if (active) setData(map);
      })
      .catch((caught: unknown) => {
        if (active) setError(caught instanceof Error ? caught.message : "지도 데이터를 불러오지 못했습니다.");
      });
    return () => {
      active = false;
    };
  }, []);

  if (error) return <p role="alert" className="rounded-xl border p-4 text-sm text-destructive">{error}</p>;
  if (!data) return <p className="rounded-xl border p-4 text-sm text-muted-foreground">지도를 불러오는 중입니다.</p>;
  return <CrimeMapView data={data} />;
}
