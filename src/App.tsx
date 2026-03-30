import React, { useEffect, useState } from "react";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";

interface WeatherData {
  temp: number;
  wind: number;
}

interface ForecastDay {
  date: string;
  temp_max: number;
  temp_min: number;
}

const WeatherApp = () => {
  const [city, setCity] = useState("");
  const [data, setData] = useState<WeatherData | null>(null);
  const [forecast, setForecast] = useState<ForecastDay[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [unit, setUnit] = useState<"C" | "F">("C");
  const [favorites, setFavorites] = useState<string[]>([]);

  // load favorites
  useEffect(() => {
    const saved = localStorage.getItem("favCities");
    if (saved) setFavorites(JSON.parse(saved));
  }, []);

  const saveFavorite = (cityName: string) => {
    const updated = [...new Set([...favorites, cityName])];
    setFavorites(updated);
    localStorage.setItem("favCities", JSON.stringify(updated));
  };

  const convertTemp = (temp: number) => {
    return unit === "C" ? temp : Math.round((temp * 9) / 5 + 32);
  };

  const getLocation = () => {
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        fetchWeatherByCoords(latitude, longitude);
      },
      () => setError("Enable location or search manually")
    );
  };

  const fetchWeatherByCoords = async (lat: number, lon: number) => {
    try {
      setLoading(true);
      setError(null);

      const res = await fetch(
        `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true&daily=temperature_2m_max,temperature_2m_min&timezone=auto`
      );

      const result = await res.json();

      setData({
        temp: Math.round(result.current_weather.temperature),
        wind: result.current_weather.windspeed,
      });

      const days = result.daily.time.map((date: string, i: number) => ({
        date,
        temp_max: result.daily.temperature_2m_max[i],
        temp_min: result.daily.temperature_2m_min[i],
      }));

      setForecast(days.slice(0, 5));
    } catch {
      setError("Failed to fetch weather");
    } finally {
      setLoading(false);
    }
  };

  const fetchCity = async (cityName: string) => {
    try {
      const res = await fetch(
        `https://geocoding-api.open-meteo.com/v1/search?name=${cityName}`
      );
      const result = await res.json();

      if (!result.results?.length) {
        setError("City not found");
        return;
      }

      const { latitude, longitude } = result.results[0];
      fetchWeatherByCoords(latitude, longitude);
      saveFavorite(cityName);
    } catch {
      setError("Search failed");
    }
  };

  useEffect(() => {
    getLocation();
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (city.trim()) fetchCity(city);
  };

  const chartData = forecast.map((day) => ({
    day: new Date(day.date).toLocaleDateString(undefined, { weekday: "short" }),
    max: convertTemp(day.temp_max),
    min: convertTemp(day.temp_min),
  }));

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6">
      <div className="bg-white border border-gray-200 rounded-2xl shadow-xl p-6 w-full max-w-md transition-all">
        <h1 className="text-2xl font-semibold mb-4 text-center text-gray-800">
          Weather Pro ☀️
        </h1>

        {/* Search */}
        <form onSubmit={handleSearch} className="flex gap-2 mb-3">
          <input
            value={city}
            onChange={(e) => setCity(e.target.value)}
            placeholder="Search city..."
            className="flex-1 bg-gray-100 border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-black"
          />
          <button className="bg-black text-white px-4 py-2 rounded-lg hover:scale-105 transition">
            Go
          </button>
        </form>

        {/* Unit Toggle */}
        <div className="flex justify-between items-center mb-3">
          <button
            onClick={() => setUnit(unit === "C" ? "F" : "C")}
            className="text-sm underline text-gray-600"
          >
            Switch to °{unit === "C" ? "F" : "C"}
          </button>
          <button
            onClick={getLocation}
            className="text-sm text-gray-500 hover:underline"
          >
            Use location
          </button>
        </div>

        {/* Favorites */}
        {favorites.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-3">
            {favorites.map((fav, i) => (
              <button
                key={i}
                onClick={() => fetchCity(fav)}
                className="text-xs bg-gray-200 px-2 py-1 rounded-full hover:bg-gray-300"
              >
                {fav}
              </button>
            ))}
          </div>
        )}

        {loading && <p className="text-center text-gray-500">Loading...</p>}
        {error && <p className="text-center text-red-500">{error}</p>}

        {/* Current Weather */}
        {data && !loading && (
          <div className="text-center mb-6 animate-fade-in">
            <p className="text-5xl font-bold">
              {convertTemp(data.temp)}°{unit}
            </p>
            <p className="text-sm text-gray-500 mt-2">
              💨 Wind: {data.wind} km/h
            </p>
          </div>
        )}

        {/* Chart */}
        {forecast.length > 0 && (
          <div className="mb-6">
            <h2 className="font-semibold mb-3 text-gray-700">
              Temperature Trend
            </h2>
            <div className="h-40">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData}>
                  <XAxis dataKey="day" />
                  <YAxis />
                  <Tooltip />
                  <Line type="monotone" dataKey="max" strokeWidth={2} />
                  <Line type="monotone" dataKey="min" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {/* Forecast */}
        {forecast.length > 0 && (
          <div>
            <h2 className="font-semibold mb-3 text-gray-700">
              5-Day Forecast
            </h2>
            <div className="grid grid-cols-5 gap-2 text-xs">
              {forecast.map((day, i) => (
                <div
                  key={i}
                  className="bg-gray-100 border border-gray-200 p-2 rounded-xl text-center hover:scale-105 transition"
                >
                  <p className="text-gray-500">
                    {new Date(day.date).toLocaleDateString(undefined, {
                      weekday: "short",
                    })}
                  </p>
                  <p className="font-semibold">
                    {convertTemp(day.temp_max)}°
                  </p>
                  <p className="text-gray-400">
                    {convertTemp(day.temp_min)}°
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default WeatherApp;
