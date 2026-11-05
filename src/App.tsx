
import { useEffect, useState } from "react";
import { cities, type City } from "./data/cities";
import type { WeatherData } from "./types/weather";
import "./App.css";

type Unit = "C" | "F";

function getWeather(code: number) {
  if (code === 0) return { icon: "☀️", description: "Trời quang" };
  if (code === 1) return { icon: "🌤️", description: "Trời khá quang" };
  if (code === 2) return { icon: "⛅", description: "Có mây rải rác" };
  if (code === 3) return { icon: "☁️", description: "Nhiều mây" };
  if ([45, 48].includes(code)) return { icon: "🌫️", description: "Sương mù" };
  if (code >= 51 && code <= 57) return { icon: "🌦️", description: "Mưa phùn" };
  if (code >= 61 && code <= 67) return { icon: "🌧️", description: "Trời mưa" };
  if (code >= 71 && code <= 77) return { icon: "❄️", description: "Có tuyết" };
  if (code >= 80 && code <= 82) return { icon: "🌧️", description: "Mưa rào" };
  if ([85, 86].includes(code)) return { icon: "🌨️", description: "Mưa tuyết" };
  if (code >= 95) return { icon: "⛈️", description: "Có dông" };
  return { icon: "🌥️", description: "Thời tiết thay đổi" };
}

function convertTemp(temp: number, unit: Unit) {
  return unit === "F" ? (temp * 9) / 5 + 32 : temp;
}

function formatTemp(temp: number, unit: Unit) {
  return `${Math.round(convertTemp(temp, unit))}°${unit}`;
}

function formatDate(date: string) {
  const [year, month, day] = date.split("-").map(Number);
  return new Date(year, month - 1, day).toLocaleDateString("vi-VN", {
    weekday: "short",
  });
}

function App() {
  const [selectedCity, setSelectedCity] = useState<City | null>(null);
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [unit, setUnit] = useState<Unit>("C");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    if (!selectedCity) {
      setWeather(null);
      setError("");
      setLoading(false);
      return;
    }

    const controller = new AbortController();

    async function fetchWeather() {
      setLoading(true);
      setError("");
      setWeather(null);

      try {
        const params = new URLSearchParams({
          latitude: String(selectedCity!.latitude),
          longitude: String(selectedCity!.longitude),
          current:
            "temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m",
          daily:
            "weather_code,temperature_2m_max,temperature_2m_min",
          timezone: "Asia/Ho_Chi_Minh",
          forecast_days: "7",
        });

        const response = await fetch(
          `https://api.open-meteo.com/v1/forecast?${params}`,
          { signal: controller.signal },
        );

        if (!response.ok) {
          throw new Error("Không thể lấy dữ liệu thời tiết.");
        }

        const data: WeatherData = await response.json();
        setWeather(data);
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") return;

        setError("Không tải được dữ liệu. Hãy kiểm tra mạng và thử lại.");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    fetchWeather();

    return () => controller.abort();
  }, [selectedCity, retryCount]);

  const current = weather?.current;
  const today = current ? getWeather(current.weather_code) : null;

  return (
    <main className="app">
      <header className="topbar">
        <div className="brand">
          <span className="brand-icon">🌤️</span>
          <div>
            <h1>WEATHER</h1>
            <p>Thời tiết các thành phố Việt Nam</p>
          </div>
        </div>

        <div className="unit-switch">
          <button
            className={unit === "C" ? "active" : ""}
            onClick={() => setUnit("C")}
          >
            °C
          </button>
          <button
            className={unit === "F" ? "active" : ""}
            onClick={() => setUnit("F")}
          >
            °F
          </button>
        </div>
      </header>

      <section className="intro">
        <p className="eyebrow">DỰ BÁO THỜI TIẾT</p>
        <h2>Thời tiết hôm nay thế nào?</h2>
        <p>
          Chọn thành phố để xem thời tiết hiện tại và dự báo 7 ngày.
        </p>
      </section>

      <div className="layout">
        <aside className="city-panel">
          <h3>📍 Thành phố</h3>
          <p className="panel-description">Chọn một địa điểm</p>

          <div className="city-list">
            {cities.map((city) => (
              <button
                key={city.id}
                className={`city-item ${
                  selectedCity?.id === city.id ? "selected" : ""
                }`}
                onClick={() => setSelectedCity(city)}
              >
                <span>📍</span>
                <span>{city.name}</span>
                <span className="city-arrow">›</span>
              </button>
            ))}
          </div>
        </aside>

        <section className="weather-content">
          {!selectedCity && (
            <div className="message-card empty-state">
              <div className="empty-icon">🌏</div>
              <h3>Chào mừng bạn!</h3>
              <p>Hãy chọn một thành phố để xem thời tiết.</p>
            </div>
          )}

          {selectedCity && loading && (
            <div className="message-card">
              <div className="spinner" />
              <h3>Đang tải dữ liệu...</h3>
              <p>Đang lấy thông tin tại {selectedCity.name}.</p>
            </div>
          )}

          {selectedCity && !loading && error && (
            <div className="message-card error-state">
              <div className="empty-icon">⚠️</div>
              <h3>Có lỗi xảy ra</h3>
              <p>{error}</p>
              <button
                className="retry-button"
                onClick={() => setRetryCount((count) => count + 1)}
              >
                Thử lại
              </button>
            </div>
          )}

          {selectedCity && !loading && !error && weather && current && today && (
            <>
              <section className="current-card">
                <div className="current-top">
                  <div>
                    <p className="current-label">THỜI TIẾT HIỆN TẠI</p>
                    <h2>{selectedCity.name}</h2>
                    <p className="updated-time">
                      Cập nhật: {current.time.replace("T", " ")}
                    </p>
                  </div>
                  <div className="current-icon">{today.icon}</div>
                </div>

                <div className="temperature">
                  {formatTemp(current.temperature_2m, unit)}
                </div>
                <p className="weather-description">{today.description}</p>

                <div className="weather-stats">
                  <div className="stat">
                    <span className="stat-icon">💧</span>
                    <div>
                      <p>Độ ẩm</p>
                      <strong>{current.relative_humidity_2m}%</strong>
                    </div>
                  </div>
                  <div className="stat">
                    <span className="stat-icon">💨</span>
                    <div>
                      <p>Tốc độ gió</p>
                      <strong>{current.wind_speed_10m} km/h</strong>
                    </div>
                  </div>
                  <div className="stat">
                    <span className="stat-icon">🌡️</span>
                    <div>
                      <p>Nhiệt độ</p>
                      <strong>{formatTemp(current.temperature_2m, unit)}</strong>
                    </div>
                  </div>
                </div>
              </section>

              <section className="forecast-section">
                <div className="section-heading">
                  <h3>📅 Dự báo 7 ngày</h3>
                  <p>Thông tin thời tiết theo từng ngày</p>
                </div>

                <div className="forecast-grid">
                  {weather.daily.time.map((date, index) => {
                    const info = getWeather(weather.daily.weather_code[index]);

                    return (
                      <article className="forecast-card" key={date}>
                        <p className="forecast-day">
                          {index === 0 ? "Hôm nay" : formatDate(date)}
                        </p>
                        <p className="forecast-date">
                          {date.split("-").reverse().join("/")}
                        </p>
                        <div className="forecast-icon">{info.icon}</div>
                        <p className="forecast-description">{info.description}</p>
                        <strong className="temp-max">
                          {formatTemp(weather.daily.temperature_2m_max[index], unit)}
                        </strong>
                        <span className="temp-min">
                          {formatTemp(weather.daily.temperature_2m_min[index], unit)}
                        </span>
                      </article>
                    );
                  })}
                </div>
              </section>
            </>
          )}
        </section>
      </div>

      
<footer className="footer">
  <p>
    Nguồn dữ liệu:{" "}
    <a
      href="https://open-meteo.com/"
      target="_blank"
      rel="noreferrer"
    >
      Open-Meteo
    </a>
  </p>
  <p>Dự báo thời tiết Việt Nam</p>
</footer>

    </main>
  );
}

export default App;
