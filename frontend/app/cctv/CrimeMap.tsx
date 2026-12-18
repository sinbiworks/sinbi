"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import type { AllocationOptimizationResponse, CrimeMap as CrimeMapData, CrimeMapMetricKey } from "@/lib/api-contract";

type CrimeMapDistrict = CrimeMapData["districts"][number];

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

type MapMetricKey = CrimeMapMetricKey | "allocated_count";

type MapMetric = {
  key: MapMetricKey;
  label: string;
  value: (district: CrimeMapDistrict) => number;
  level: (district: CrimeMapDistrict) => number;
  format: (value: number) => string;
};

function CrimeMapView({ data, allocation }: { data: CrimeMapData; allocation: AllocationOptimizationResponse | null }) {
  const [chosenKey, setChosenKey] = useState<MapMetricKey>(data.metrics[0].key);
  const [shownAllocation, setShownAllocation] = useState(allocation);
  const [showPolice, setShowPolice] = useState(true);
  const [selectedName, setSelectedName] = useState(() =>
    data.districts.reduce((top, district) =>
      district.values[data.metrics[0].key] > top.values[data.metrics[0].key] ? district : top,
    ).name,
  );
  const [hoveredName, setHoveredName] = useState<string | null>(null);

  // 새 배분 결과가 오면 지도를 "신규 배분"으로 바꾸고, 결과가 사라지면 첫 지표로 되돌린다.
  if (allocation !== shownAllocation) {
    setShownAllocation(allocation);
    setChosenKey(allocation ? "allocated_count" : data.metrics[0].key);
  }

  const allocationByName = new Map(allocation?.allocations.map((row) => [row.district, row]));
  const metrics: MapMetric[] = [
    ...(allocation
      ? [
          {
            key: "allocated_count" as const,
            label: "신규 배분",
            value: (district: CrimeMapDistrict) => allocationByName.get(district.name)?.allocated_count ?? 0,
            level: (district: CrimeMapDistrict) => allocationByName.get(district.name)?.allocation_level ?? 0,
            format: (value: number) => `${value.toLocaleString("ko-KR")}대`,
          },
        ]
      : []),
    ...data.metrics.map((metric) => ({
      key: metric.key,
      label: metric.label,
      value: (district: CrimeMapDistrict) => district.values[metric.key],
      level: (district: CrimeMapDistrict) => district.levels[metric.key],
      format: (value: number) => formatValue(metric.key, value),
    })),
  ];
  const activeMetric = metrics.find((metric) => metric.key === chosenKey) ?? metrics[0];
  const { project, height } = createProjection(data);
  const shownName = hoveredName ?? selectedName;
  const shown = data.districts.find((district) => district.name === shownName) ?? data.districts[0];
  // 강조한 구는 맨 뒤에 그려 굵은 테두리가 이웃 구에 가려지지 않게 한다.
  const drawOrder = [...data.districts].sort((a, b) => Number(a.name === shownName) - Number(b.name === shownName));

  return (
    <div className="grid gap-3">
      <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_12rem]">
        <div className="rounded-2xl border p-2">
          <svg viewBox={`0 0 ${WIDTH} ${height}`} role="img" aria-label={`서울 자치구별 ${activeMetric.label} 지도`} className="h-auto w-full">
            {drawOrder.map((district) => (
              <path
                key={district.name}
                d={district.rings
                  .map((ring) => `M${ring.map(([longitude, latitude]) => project(longitude, latitude).join(",")).join("L")}Z`)
                  .join("")}
                fill={data.colors[activeMetric.level(district)]}
                stroke={district.name === shownName ? "#333" : "white"}
                strokeWidth={district.name === shownName ? 3 : 1.2}
                className="cursor-pointer transition-[fill] duration-500"
                onMouseEnter={() => setHoveredName(district.name)}
                onMouseLeave={() => setHoveredName(null)}
                onClick={() => setSelectedName(district.name)}
              >
                <title>{`${district.name} · ${activeMetric.format(activeMetric.value(district))}`}</title>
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
            {metrics.map((metric) => {
              const active = metric.key === activeMetric.key;
              const value = metric.value(shown);
              const maxValue = Math.max(...data.districts.map(metric.value));
              const ratio = maxValue > 0 ? (value / maxValue) * 100 : 0;
              return (
                <li key={metric.key} className="min-w-0">
                  <button
                    type="button"
                    aria-pressed={active}
                    onClick={() => setChosenKey(metric.key)}
                    className={`w-full cursor-pointer text-left text-xs ${active ? "font-semibold" : "text-muted-foreground"}`}
                  >
                    <span className="flex items-center justify-between gap-2">
                      <span className="min-w-0 truncate" title={metric.label}>{metric.label}</span>
                      <span className="shrink-0 tabular-nums">{metric.format(value)}</span>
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
          <span className="ml-1 text-muted-foreground">{activeMetric.key === "allocated_count" ? "(5단계 등간격)" : "(5분위)"}</span>
        </div>
        <label className="flex cursor-pointer items-center gap-1.5">
          <input type="checkbox" checked={showPolice} onChange={(event) => setShowPolice(event.target.checked)} />
          경찰서 위치
        </label>
      </div>
    </div>
  );
}

export function CrimeMap({ allocation }: { allocation: AllocationOptimizationResponse | null }) {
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
  return <CrimeMapView data={data} allocation={allocation} />;
}
