"use client";

import { useEffect, useMemo, useState } from "react";

type WeatherCity = {
  name: string;
  latitude: number;
  longitude: number;
  temperature: number;
  windSpeed: number;
  windDirection: number;
  weatherCode: number;
  condition: string;
  humidity: number | null;
  precipitationProbability: number | null;
  time: string;
  hourly: {
    time: string[];
    temperature: number[];
    humidity: number[];
    precipitationProbability: number[];
  };
};

type WeatherResponse = {
  generatedAt: string;
  cities: WeatherCity[];
};

const formatTime = (iso: string) =>
  new Intl.DateTimeFormat("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));

const formatDateTime = (iso: string) =>
  new Intl.DateTimeFormat("en-IN", {
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  }).format(new Date(iso));

const formatNumber = (value: number, fractionDigits = 1) =>
  new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: fractionDigits,
    minimumFractionDigits: fractionDigits,
  }).format(value);

const cardinalDirection = (degrees: number) => {
  const directions = [
    "N",
    "NNE",
    "NE",
    "ENE",
    "E",
    "ESE",
    "SE",
    "SSE",
    "S",
    "SSW",
    "SW",
    "WSW",
    "W",
    "WNW",
    "NW",
    "NNW",
  ];
  return directions[Math.round(degrees / 22.5) % 16];
};

export function WeatherDashboard() {
  const [data, setData] = useState<WeatherResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedCity, setSelectedCity] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const refresh = async () => {
    try {
      setIsLoading(true);
      setError(null);
      const response = await fetch("/api/weather", { cache: "no-store" });
      if (!response.ok) {
        throw new Error("Unable to fetch weather data");
      }
      const payload: WeatherResponse = await response.json();
      setData(payload);
      if (!selectedCity && payload.cities.length > 0) {
        setSelectedCity(payload.cities[0]?.name ?? null);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    refresh();
    const interval = setInterval(refresh, 1000 * 60);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const city = useMemo(
    () => data?.cities.find((item) => item.name === selectedCity) ?? null,
    [data?.cities, selectedCity],
  );

  const generatedAt = data?.generatedAt
    ? formatDateTime(data.generatedAt)
    : null;

  return (
    <div className="flex w-full flex-col gap-6">
      <header className="flex flex-col gap-3">
        <h1 className="text-3xl font-semibold text-slate-900 md:text-4xl">
          India Weather Live
        </h1>
        <p className="text-base text-slate-600">
          Real-time weather conditions across major Indian cities. Data refreshes
          automatically every minute using Open-Meteo.
        </p>
        <div className="flex flex-wrap items-center gap-3 text-sm text-slate-500">
          <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1 font-medium text-slate-700">
            {isLoading ? "Refreshing…" : "Live"}
          </span>
          {generatedAt ? (
            <span className="rounded-full bg-slate-100 px-3 py-1">
              Updated: {generatedAt}
            </span>
          ) : null}
        </div>
        {error ? (
          <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}. Retrying automatically.
          </div>
        ) : null}
      </header>

      <section className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {data?.cities.map((item) => {
          const isActive = item.name === city?.name;
          return (
            <button
              key={item.name}
              type="button"
              onClick={() => setSelectedCity(item.name)}
              className={`flex flex-col gap-2 rounded-2xl border p-4 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                isActive
                  ? "border-indigo-200 bg-indigo-50 shadow-sm"
                  : "border-slate-200 bg-white hover:border-indigo-200 hover:shadow-sm"
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="text-lg font-semibold text-slate-900">
                  {item.name}
                </div>
                <div className="text-2xl font-bold text-indigo-600">
                  {formatNumber(item.temperature)}°C
                </div>
              </div>
              <div className="text-sm text-slate-600">{item.condition}</div>
              <dl className="grid grid-cols-2 gap-3 text-xs text-slate-500 sm:grid-cols-3">
                <div>
                  <dt className="font-medium text-slate-700">Wind</dt>
                  <dd>
                    {formatNumber(item.windSpeed)} km/h{" "}
                    {cardinalDirection(item.windDirection)}
                  </dd>
                </div>
                <div>
                  <dt className="font-medium text-slate-700">Humidity</dt>
                  <dd>
                    {item.humidity != null
                      ? `${formatNumber(item.humidity, 0)}%`
                      : "—"}
                  </dd>
                </div>
                <div>
                  <dt className="font-medium text-slate-700">Rain chance</dt>
                  <dd>
                    {item.precipitationProbability != null
                      ? `${formatNumber(item.precipitationProbability, 0)}%`
                      : "—"}
                  </dd>
                </div>
              </dl>
              <div className="text-xs text-slate-500">
                As of {formatTime(item.time)}
              </div>
            </button>
          );
        })}
      </section>

      {city ? (
        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <h2 className="text-2xl font-semibold text-slate-900">
                {city.name} forecast
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Next 12-hour outlook with humidity and precipitation trends.
              </p>
            </div>
            <button
              type="button"
              onClick={refresh}
              className="inline-flex items-center justify-center rounded-full bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-indigo-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            >
              Refresh now
            </button>
          </div>

          <div className="mt-6 grid gap-4 lg:grid-cols-5">
            <div className="flex flex-col gap-2 rounded-2xl bg-slate-50 p-4 lg:col-span-2">
              <h3 className="text-sm font-semibold text-slate-700">
                Current snapshot
              </h3>
              <div className="flex items-baseline gap-2">
                <span className="text-4xl font-bold text-slate-900">
                  {formatNumber(city.temperature)}°C
                </span>
                <span className="text-sm text-slate-500">{city.condition}</span>
              </div>
              <dl className="grid grid-cols-2 gap-3 text-sm text-slate-600">
                <div>
                  <dt className="text-xs uppercase tracking-wide text-slate-500">
                    Wind
                  </dt>
                  <dd className="font-medium">
                    {formatNumber(city.windSpeed)} km/h{" "}
                    {cardinalDirection(city.windDirection)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs uppercase tracking-wide text-slate-500">
                    Humidity
                  </dt>
                  <dd className="font-medium">
                    {city.humidity != null
                      ? `${formatNumber(city.humidity, 0)}%`
                      : "—"}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs uppercase tracking-wide text-slate-500">
                    Rain chance
                  </dt>
                  <dd className="font-medium">
                    {city.precipitationProbability != null
                      ? `${formatNumber(city.precipitationProbability, 0)}%`
                      : "—"}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs uppercase tracking-wide text-slate-500">
                    Updated
                  </dt>
                  <dd className="font-medium">{formatTime(city.time)}</dd>
                </div>
              </dl>
            </div>
            <div className="rounded-2xl border border-slate-200 p-4 lg:col-span-3">
              <h3 className="text-sm font-semibold text-slate-700">
                Hourly temperature
              </h3>
              <div className="mt-4 grid grid-cols-4 gap-2 text-xs text-slate-600 sm:grid-cols-6 lg:grid-cols-4 xl:grid-cols-6">
                {city.hourly.time.slice(0, 12).map((time, index) => (
                  <div
                    key={time}
                    className="flex flex-col items-center gap-1 rounded-xl bg-slate-50 px-2 py-3"
                  >
                    <span className="font-medium text-slate-900">
                      {formatNumber(city.hourly.temperature[index])}°C
                    </span>
                    <span>{formatTime(time)}</span>
                    <span className="text-[11px] text-slate-500">
                      H: {formatNumber(city.hourly.humidity[index], 0)}% • R:{" "}
                      {formatNumber(
                        city.hourly.precipitationProbability[index],
                        0,
                      )}
                      %
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      ) : null}
    </div>
  );
}
