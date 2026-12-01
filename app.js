const API_KEY = process.argv[2] || process.env.OPENWEATHER_KEY;
const CITY = process.argv[3] || 'Moscow';
const URL = 'https://api.openweathermap.org/data/2.5/weather';

async function getWeather(city, apiKey) {
  const params = new URLSearchParams({
    q: city,
    appid: apiKey,
    units: 'metric',
    lang: 'ru',
  });

  const response = await fetch(`${URL}?${params}`);
  const data = await response.json();

  if (response.status === 401) {
    throw new Error(
      'Ошибка 401: API-ключ неверный, ещё не активирован или просрочен. ' +
      'Проверьте ключ в личном кабинете OpenWeather (новый ключ активируется до 2 часов).'
    );
  }
  if (response.status === 404) {
    throw new Error(`Ошибка 404: город «${city}» не найден.`);
  }
  if (response.status === 429) {
    throw new Error('Ошибка 429: превышен лимит запросов для бесплатного тарифа.');
  }
  if (!response.ok) {
    throw new Error(`Ошибка ${response.status}: ${data.message}`);
  }

  return data;
}

async function main() {
  if (!API_KEY) {
    console.error('Не передан API-ключ. Пример: node weather.js ВАШ_КЛЮЧ Moscow');
    process.exit(1);
  }

  try {
    const data = await getWeather(CITY, API_KEY);
    console.log('Полный ответ API:');
    console.log(data);
    console.log('\nКратко:');
    console.table({
      Город: data.name,
      Температура: `${data.main.temp} °C`,
      'Ощущается как': `${data.main.feels_like} °C`,
      Влажность: `${data.main.humidity} %`,
      Ветер: `${data.wind.speed} м/с`,
      Описание: data.weather[0].description,
    });
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}

main();
