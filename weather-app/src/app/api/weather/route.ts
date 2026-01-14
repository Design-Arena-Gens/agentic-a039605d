import { NextResponse } from "next/server";

const CITIES = [
  { name: "New Delhi", latitude: 28.6139, longitude: 77.209 },
  { name: "Mumbai", latitude: 19.076, longitude: 72.8777 },
  { name: "Bengaluru", latitude: 12.9716, longitude: 77.5946 },
  { name: "Chennai", latitude: 13.0827, longitude: 80.2707 },
  { name: "Kolkata", latitude: 22.5726, longitude: 88.3639 },
  { name: "Hyderabad", latitude: 17.385, longitude: 78.4867 },
  { name: "Ahmedabad", latitude: 23.0225, longitude: 72.5714 },
  { name: "Pune", latitude: 18.5204, longitude: 73.8567 },
  { name: "Jaipur", latitude: 26.9124, longitude: 75.7873 },
];

const WEATHER_CODE_MAP = new Map<number, string>([
  [0, "Clear sky"],
  [1, "Mostly clear"],
  [2, "Partly cloudy"],
  [3, "Overcast"],
  [45, "Fog"],
  [48, "Depositing rime fog"],
  [51, "Light drizzle"],
  [53, "Drizzle"],
  [55, "Heavy drizzle"],
  [56, "Freezing drizzle"],
  [57, "Dense freezing drizzle"],
  [61, "Light rain"],
  [63, "Rain"],
  [65, "Heavy rain"],
  [66, "Freezing rain"],
  [67, "Heavy freezing rain"],
  [71, "Light snow"],
  [73, "Snow"],
  [75, "Heavy snow"],
  [77, "Snow grains"],
  [80, "Light showers"],
  [81, "Showers"],
  [82, "Heavy showers"],
  [85, "Snow showers"],
  [86, "Heavy snow showers"],
  [95, "Thunderstorm"],
  [96, "Thunderstorm with hail"],
  [99, "Heavy thunderstorm with hail"],
]);

type OpenMeteoResponse = {
  current_weather: {
    temperature: number;
    windspeed: number;
    winddirection: number;
    weathercode: number;
    time: string;
  };
  hourly: {
    time: string[];
    temperature_2m: number[];
    relative_humidity_2m: number[];
    precipitation_probability: number[];
  };
};

const parseCityWeather = (city: (typeof CITIES)[number], data: OpenMeteoResponse) => {
  const condition =
    WEATHER_CODE_MAP.get(data.current_weather.weathercode) ?? "Unknown";

  const currentIndex = data.hourly.time.findIndex(
    (time) => time === data.current_weather.time,
  );

  const humidity =
    currentIndex >= 0 ? data.hourly.relative_humidity_2m[currentIndex] : null;
  const precipitationProbability =
    currentIndex >= 0
      ? data.hourly.precipitation_probability[currentIndex]
      : null;

  return {
    ...city,
    temperature: data.current_weather.temperature,
    windSpeed: data.current_weather.windspeed,
    windDirection: data.current_weather.winddirection,
    weatherCode: data.current_weather.weathercode,
    condition,
    humidity,
    precipitationProbability,
    time: data.current_weather.time,
    hourly: {
      time: data.hourly.time,
      temperature: data.hourly.temperature_2m,
      humidity: data.hourly.relative_humidity_2m,
      precipitationProbability: data.hourly.precipitation_probability,
    },
  };
};

export async function GET() {
  try {
    const results = await Promise.all(
      CITIES.map(async (city) => {
        const query = new URL("https://api.open-meteo.com/v1/forecast");
        query.searchParams.set("latitude", city.latitude.toString());
        query.searchParams.set("longitude", city.longitude.toString());
        query.searchParams.set("current_weather", "true");
        query.searchParams.set(
          "hourly",
          "temperature_2m,relative_humidity_2m,precipitation_probability",
        );
        query.searchParams.set("forecast_days", "1");
        query.searchParams.set("timezone", "auto");

        const response = await fetch(query, { cache: "no-store" });
        if (!response.ok) {
          throw new Error(`Open-Meteo request failed for ${city.name}`);
        }

        const data = (await response.json()) as OpenMeteoResponse;
        return parseCityWeather(city, data);
      }),
    );

    return NextResponse.json({
      generatedAt: new Date().toISOString(),
      cities: results,
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      {
        error: "Unable to fetch weather data",
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 },
    );
  }
}
