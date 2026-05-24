const weatherForm = document.querySelector(".weatherForm");
const cityInput = document.querySelector(".cityInput");
const weatherDisplay = document.getElementById("weatherDisplay");
const forecastContainer = document.getElementById("forecastContainer");
const locationBtn = document.getElementById("locationBtn");
const unitToggle = document.getElementById("unitToggle");
const apiKey = "f53d8bcb8af8fb23ee76af67c1483ad0";

let isFahrenheit = false;
let currentCity = "";

// Event Listeners
weatherForm.addEventListener("submit", async event => {
    event.preventDefault();
    const city = cityInput.value.trim();
    if (city) {
        currentCity = city;
        await fetchAndDisplayWeather(city);
    } else {
        displayError("Please enter a city name.");
    }
});

locationBtn.addEventListener("click", () => {
    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(async position => {
            const { latitude, longitude } = position.coords;
            await fetchAndDisplayWeatherByCoords(latitude, longitude);
        }, () => {
            displayError("Location access denied. Please search manually.");
        });
    } else {
        displayError("Geolocation is not supported by your browser.");
    }
});

unitToggle.addEventListener("change", () => {
    isFahrenheit = unitToggle.checked;
    if (currentCity) {
        fetchAndDisplayWeather(currentCity);
    }
});

// Weather Fetching
async function fetchAndDisplayWeather(city) {
    try {
        const data = await getWeatherData(city);
        const forecastData = await getForecastData(city);
        displayWeatherInfo(data);
        displayForecast(forecastData);
        updateBackground(data.weather[0].main);
    } catch (error) {
        console.error(error);
        displayError(error.message);
    }
}

async function fetchAndDisplayWeatherByCoords(lat, lon) {
    try {
        const url = `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${apiKey}&units=metric`;
        const response = await fetch(url);
        if (!response.ok) throw new Error("Could not fetch weather data");
        const data = await response.json();
        
        const forecastUrl = `https://api.openweathermap.org/data/2.5/forecast?lat=${lat}&lon=${lon}&appid=${apiKey}&units=metric`;
        const forecastResponse = await fetch(forecastUrl);
        const forecastData = await forecastResponse.json();

        currentCity = data.name;
        displayWeatherInfo(data);
        displayForecast(forecastData);
        updateBackground(data.weather[0].main);
    } catch (error) {
        displayError(error.message);
    }
}

async function getWeatherData(city) {
    const units = isFahrenheit ? "imperial" : "metric";
    const apiUrl = `https://api.openweathermap.org/data/2.5/weather?q=${city}&appid=${apiKey}&units=metric`; // Always metric for processing, convert for display if needed or fetch directly
    const response = await fetch(apiUrl);
    if (!response.ok) throw new Error("City not found");
    return await response.json();
}

async function getForecastData(city) {
    const apiUrl = `https://api.openweathermap.org/data/2.5/forecast?q=${city}&appid=${apiKey}&units=metric`;
    const response = await fetch(apiUrl);
    if (!response.ok) throw new Error("Forecast unavailable");
    return await response.json();
}

// UI Display
function displayWeatherInfo(data) {
    const { name: city, main: { temp, humidity, feels_like, pressure }, weather: [{ description, id, main }], wind: { speed }, sys: { country } } = data;

    weatherDisplay.innerHTML = "";
    const card = document.createElement("div");
    card.classList.add("card");

    const displayTemp = isFahrenheit ? (temp * 9/5 + 32).toFixed(1) : temp.toFixed(1);
    const unit = isFahrenheit ? "°F" : "°C";

    card.innerHTML = `
        <span class="weather-emoji">${getWeatherEmoji(id)}</span>
        <h1 class="city-name">${city}<span class="country">${country}</span></h1>
        <p class="temp-main">${displayTemp}${unit}</p>
        <p class="weather-desc">${description}</p>
        
        <div class="details-grid">
            <div class="detail-item">
                <span class="detail-label">Feels Like</span>
                <span class="detail-value">${isFahrenheit ? (feels_like * 9/5 + 32).toFixed(1) : feels_like.toFixed(1)}${unit}</span>
            </div>
            <div class="detail-item">
                <span class="detail-label">Humidity</span>
                <span class="detail-value">${humidity}%</span>
            </div>
            <div class="detail-item">
                <span class="detail-label">Wind</span>
                <span class="detail-value">${speed} m/s</span>
            </div>
            <div class="detail-item">
                <span class="detail-label">Pressure</span>
                <span class="detail-value">${pressure} hPa</span>
            </div>
        </div>
    `;
    weatherDisplay.appendChild(card);
}

function displayForecast(data) {
    forecastContainer.innerHTML = "";
    // Get one forecast per day (every 8th item as API returns 3h intervals)
    const dailyForecast = data.list.filter((_, index) => index % 8 === 0).slice(0, 5);

    dailyForecast.forEach(day => {
        const date = new Date(day.dt * 1000);
        const dayName = date.toLocaleDateString('en-US', { weekday: 'short' });
        const temp = isFahrenheit ? (day.main.temp * 9/5 + 32).toFixed(0) : day.main.temp.toFixed(0);
        const unit = isFahrenheit ? "°" : "°";

        const fCard = document.createElement("div");
        fCard.classList.add("forecast-card");
        fCard.innerHTML = `
            <div class="forecast-day">${dayName}</div>
            <div class="forecast-emoji">${getWeatherEmoji(day.weather[0].id)}</div>
            <div class="forecast-temp">${temp}${unit}</div>
        `;
        forecastContainer.appendChild(fCard);
    });
}

function updateBackground(condition) {
    document.body.className = ""; // Reset
    const c = condition.toLowerCase();
    if (c.includes("clear")) document.body.classList.add("clear-sky");
    else if (c.includes("cloud")) document.body.classList.add("clouds");
    else if (c.includes("rain") || c.includes("drizzle") || c.includes("thunderstorm")) document.body.classList.add("rain");
    else if (c.includes("snow")) document.body.classList.add("snow");
}

function getWeatherEmoji(weatherId) {
    if (weatherId >= 200 && weatherId < 300) return "⛈️";
    if (weatherId >= 300 && weatherId < 400) return "🌦️";
    if (weatherId >= 500 && weatherId < 600) return "🌧️";
    if (weatherId >= 600 && weatherId < 700) return "❄️";
    if (weatherId >= 700 && weatherId < 800) return "🌫️";
    if (weatherId === 800) return "☀️";
    if (weatherId > 800) return "☁️";
    return "❓";
}

function displayError(message) {
    weatherDisplay.innerHTML = `
        <div class="card">
            <p class="error-message">${message}</p>
        </div>
    `;
    forecastContainer.innerHTML = "";
}
