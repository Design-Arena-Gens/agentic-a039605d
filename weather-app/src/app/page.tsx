import { WeatherDashboard } from "../components/weather-dashboard";

export default function Home() {
  return (
    <main className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-emerald-50 px-6 py-10 text-slate-900 sm:px-8 lg:px-16">
      <div className="mx-auto flex max-w-5xl flex-col gap-8">
        <WeatherDashboard />
      </div>
    </main>
  );
}
