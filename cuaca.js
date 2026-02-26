const apiKey = "c9e8254be18e48ee8023858654f9b069";
let chart = null;
let intervalId = null;

const cities = {
    Jakarta: { lat: -6.2000, lon: 106.8166 },
    Bandung: { lat: -6.9175, lon: 107.6191 },
    Surabaya: { lat: -7.2504, lon: 112.7688 },
    Denpasar: { lat: -8.6705, lon: 115.2126 },
    Medan: { lat: 3.5952, lon: 98.6722 }
};

// INJECT SPINNER CSS
const style = document.createElement("style");
style.innerHTML = `
#spinner {
  width: 50px;
  height: 50px;
  border: 6px solid #444;
  border-top: 6px solid #3b82f6;
  border-radius: 50%;
  animation: spin 1s linear infinite;
}
@keyframes spin {
  to { transform: rotate(360deg); }
}`;
document.head.appendChild(style);

// SHOW/HIDE LOADING
function showLoading() {
    const el = document.getElementById("loading");
    if (el) el.style.display = "flex";
}
function hideLoading() {
    const el = document.getElementById("loading");
    if (el) el.style.display = "none";
}

// INIT CHART
function initChart() {
    const ctx = document.getElementById("weatherChart").getContext("2d");
    chart = new Chart(ctx, {
        type: "line",
        data: {
            labels: [],
            datasets: [{
                label: "Suhu (°C)",
                data: [],
                borderColor: "#3b82f6",
                backgroundColor: "rgba(59,130,246,0.25)",
                tension: 0.4,
                fill: true,
                pointRadius: 3
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                x: { title: { display: true, text: "Waktu" } },
                y: { title: { display: true, text: "°C" } }
            }
        }
    });
}

// FETCH WEATHER
async function fetchWeather(lat, lon, useReverseGeocode = false) {
    showLoading();
    try {
        const res = await fetch(
            `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&units=metric&appid=${apiKey}`
        );
        if (!res.ok) throw new Error("Fetch gagal");
        const data = await res.json();
        const temp = data.main.temp;

        let locationName = data.name;
        if (useReverseGeocode) {
            const geoRes = await fetch(
                `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json`
            );
            const geoData = await geoRes.json();
            locationName = geoData.display_name;
        }

        // UPDATE UI
        document.getElementById("weatherStatus").innerText = `📍 ${locationName} • ${temp.toFixed(1)}°C`;
        document.getElementById("temp").innerText = temp.toFixed(1) + " °C";
        document.getElementById("humidity").innerText = data.main.humidity + " %";
        document.getElementById("pressure").innerText = data.main.pressure + " hPa";
        document.getElementById("wind").innerText = data.wind.speed + " m/s";

        // UPDATE CHART
        const now = new Date();
        const timeLabel = now.getHours() + ":" + String(now.getMinutes()).padStart(2,"0");
        chart.data.labels.push(timeLabel);
        chart.data.datasets[0].data.push(temp);
        if(chart.data.datasets[0].data.length > 12){
            chart.data.labels.shift();
            chart.data.datasets[0].data.shift();
        }
        chart.update();

    } catch(err){
        console.error(err);
        document.getElementById("weatherStatus").innerText = "❌ Gagal mengambil data cuaca";
    }
    hideLoading();
}

// AUTO UPDATE
function startAutoUpdate(lat, lon, useReverseGeocode = false){
    if(intervalId) clearInterval(intervalId);
    fetchWeather(lat, lon, useReverseGeocode);
    intervalId = setInterval(() => {
        fetchWeather(lat, lon, useReverseGeocode);
    }, 30000);
}

// DROPDOWN
function getWeather(){
    const city = document.getElementById("citySelect").value;
    const {lat, lon} = cities[city];
    startAutoUpdate(lat, lon, false);
}

// GPS
function getWeatherByGPS(){
    if(!navigator.geolocation){
        alert("GPS tidak tersedia");
        return;
    }
    navigator.geolocation.getCurrentPosition(
        (pos) => {
            const { latitude, longitude } = pos.coords;
            // reset dropdown
            document.getElementById("citySelect").selectedIndex = -1;
            startAutoUpdate(latitude, longitude, true);
        },
        (err) => {
            alert("Izin lokasi ditolak");
            console.error(err);
        }
    );
}

// INIT
window.addEventListener("DOMContentLoaded", ()=>{
    document.getElementById("citySelect").value = "Jakarta";
    initChart();
    getWeather();
    document.getElementById("btnWeather").onclick = getWeather;
    document.getElementById("btnGPS").onclick = getWeatherByGPS;
});