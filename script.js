// SkyCast - Modern Weather App Logic
const API_KEY = '49919eaa3334d983e5bce1df41857722'; // 1. Put your real API key here!

const UI = {
    input: document.getElementById('city-input'),
    searchBtn: document.getElementById('search-btn'),
    cityName: document.getElementById('city-name'),
    temp: document.getElementById('main-temp'),
    desc: document.getElementById('weather-desc'),
    humidity: document.getElementById('humidity'),
    wind: document.getElementById('wind-speed'),
    feels: document.getElementById('feels-like'),
    sunrise: document.getElementById('sunrise'),
    lottie: document.getElementById('lottie-container'),
    forecast: document.getElementById('forecast-grid'),
    loader: document.getElementById('main-loader'),
    content: document.getElementById('weather-content'),
    themeToggle: document.getElementById('theme-toggle'),
    unitToggle: document.getElementById('unit-toggle'),
    geoBtn: document.getElementById('geo-btn')
};

let units = 'metric';

// Initial Load
document.addEventListener('DOMContentLoaded', () => {
    AOS.init({ duration: 1000, once: true });
    
    // Check if API Key is still the placeholder
    if (API_KEY === '49919eaa3334d983e5bce1df41857722') {
        UI.cityName.innerText = "Please set API Key";
        UI.loader.classList.add('hidden');
        UI.content.classList.remove('hidden');
        console.warn("Weather App: Please insert your OpenWeatherMap API key in script.js");
        return;
    }

    loadLastCity();
    initTheme();
});

// Main Fetch Function
async function fetchWeather(city) {
    if (!city) return;
    
    toggleLoader(true);
    
    try {
        const response = await fetch(
            `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(city)}&units=${units}&appid=${API_KEY}`
        );

        if (!response.ok) {
            // Handle specific error codes
            if (response.status === 404) throw new Error('City not found. Try another name!');
            if (response.status === 401) throw new Error('Invalid API Key.');
            throw new Error('Something went wrong.');
        }

        const data = await response.json();
        updateUI(data);
        fetchForecast(data.coord.lat, data.coord.lon);
        localStorage.setItem('lastCity', city);

    } catch (err) {
        // Show error message on the UI instead of a boring alert
        UI.cityName.innerText = "Error";
        UI.desc.innerText = err.message;
        UI.temp.innerText = "--";
        UI.lottie.innerHTML = '<i class="fas fa-exclamation-triangle" style="font-size: 5rem; color: #ff7675;"></i>';
        console.error(err);
    } finally {
        toggleLoader(false);
    }
}

// Update UI with Data
function updateUI(data) {
    UI.cityName.innerText = `${data.name}, ${data.sys.country}`;
    UI.temp.innerText = Math.round(data.main.temp);
    UI.desc.innerText = data.weather[0].description.charAt(0).toUpperCase() + data.weather[0].description.slice(1);
    UI.humidity.innerText = `${data.main.humidity}%`;
    UI.wind.innerText = `${data.wind.speed} ${units === 'metric' ? 'm/s' : 'mph'}`;
    UI.feels.innerText = `${Math.round(data.main.feels_like)}°`;
    
    const timeOptions = { hour: '2-digit', minute: '2-digit' };
    UI.sunrise.innerText = new Date(data.sys.sunrise * 1000).toLocaleTimeString([], timeOptions);
    
    loadWeatherAnim(data.weather[0].main);
    gsap.from('#weather-content', { opacity: 0, y: 20, duration: 0.8 });
}

// 5-Day Forecast Fetch
async function fetchForecast(lat, lon) {
    try {
        const res = await fetch(
            `https://api.openweathermap.org/data/2.5/forecast?lat=${lat}&lon=${lon}&units=${units}&appid=${API_KEY}`
        );
        const data = await res.json();
        renderForecast(data.list);
    } catch (err) {
        console.error("Forecast Error:", err);
    }
}

function renderForecast(list) {
    UI.forecast.innerHTML = '';
    // OpenWeather returns 40 data points (every 3 hours). We pick 1 per day.
    const dailyData = list.filter((_, index) => index % 8 === 0).slice(0, 5);
    
    dailyData.forEach(day => {
        const date = new Date(day.dt * 1000).toLocaleDateString('en', { weekday: 'short' });
        const icon = day.weather[0].icon;
        const temp = Math.round(day.main.temp);
        
        const card = `
            <div class="glass-card forecast-card" data-aos="fade-up">
                <p>${date}</p>
                <img src="https://openweathermap.org/img/wn/${icon}@2x.png" alt="weather-icon">
                <p><strong>${temp}°</strong></p>
                <p style="font-size: 0.75rem; opacity: 0.8;">${day.weather[0].main}</p>
            </div>
        `;
        UI.forecast.insertAdjacentHTML('beforeend', card);
    });
}

// Animation Loader
function loadWeatherAnim(state) {
    UI.lottie.innerHTML = '';
    const animUrls = {
        'Clear': 'https://assets9.lottiefiles.com/packages/lf20_xl9how.json',
        'Clouds': 'https://assets9.lottiefiles.com/packages/lf20_pw9m7v.json',
        'Rain': 'https://assets5.lottiefiles.com/packages/lf20_b7m9k6.json',
        'Drizzle': 'https://assets5.lottiefiles.com/packages/lf20_b7m9k6.json',
        'Thunderstorm': 'https://assets9.lottiefiles.com/packages/lf20_9h1w7n.json',
        'Snow': 'https://assets9.lottiefiles.com/packages/lf20_6s1k5v.json',
        'Mist': 'https://assets9.lottiefiles.com/packages/lf20_pw9m7v.json'
    };

    lottie.loadAnimation({
        container: UI.lottie,
        renderer: 'svg',
        loop: true,
        autoplay: true,
        path: animUrls[state] || animUrls['Clouds']
    });
}

// Helper Functions
function toggleLoader(loading) {
    if (loading) {
        UI.loader.classList.remove('hidden');
        UI.content.classList.add('hidden');
    } else {
        UI.loader.classList.add('hidden');
        UI.content.classList.remove('hidden');
    }
}

function loadLastCity() {
    const city = localStorage.getItem('lastCity') || 'New York';
    fetchWeather(city);
}

// Event Listeners
UI.searchBtn.addEventListener('click', () => fetchWeather(UI.input.value));

UI.input.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') fetchWeather(UI.input.value);
});

UI.geoBtn.addEventListener('click', () => {
    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(async (position) => {
            const { latitude, longitude } = position.coords;
            toggleLoader(true);
            const res = await fetch(`https://api.openweathermap.org/data/2.5/weather?lat=${latitude}&lon=${longitude}&units=${units}&appid=${API_KEY}`);
            const data = await res.json();
            updateUI(data);
            fetchForecast(latitude, longitude);
            toggleLoader(false);
        });
    }
});

UI.unitToggle.onclick = () => {
    units = units === 'metric' ? 'imperial' : 'metric';
    UI.unitToggle.innerText = units === 'metric' ? '°C' : '°F';
    const city = UI.cityName.innerText.split(',')[0];
    if(city && city !== "Error") fetchWeather(city);
};

UI.themeToggle.onclick = () => {
    document.body.classList.toggle('dark-mode');
    const isDark = document.body.classList.contains('dark-mode');
    UI.themeToggle.innerHTML = isDark ? '<i class="fas fa-sun"></i>' : '<i class="fas fa-moon"></i>';
};

function initTheme() {
    if (window.matchMedia('(prefers-color-scheme: dark)').matches) {
        document.body.classList.add('dark-mode');
        UI.themeToggle.innerHTML = '<i class="fas fa-sun"></i>';
    }
}