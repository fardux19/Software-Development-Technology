const API_URL = 'https://rickandmortyapi.com/api/character/?name=';
const HISTORY_KEY = 'rm-search-history';
const MAX_HISTORY = 5;

const form = document.querySelector('#search-form');
const input = document.querySelector('#search-input');
const searchBtn = document.querySelector('#search-btn');
const statusEl = document.querySelector('#status');
const errorEl = document.querySelector('#error');
const historyEl = document.querySelector('#history');
const clearHistoryBtn = document.querySelector('#clear-history');
const resultsEl = document.querySelector('#results');

let history = loadHistory();

async function fetchCharacters(query) {
  const response = await fetch(API_URL + encodeURIComponent(query));

  if (response.status === 404) {
    throw new Error(`По запросу «${query}» ничего не найдено`);
  }
  if (!response.ok) {
    throw new Error(`Ошибка сервера: ${response.status}`);
  }

  const data = await response.json();
  if (!data.results || data.results.length === 0) {
    throw new Error(`По запросу «${query}» ничего не найдено`);
  }
  return data.results;
}

function createCard(character) {
  const card = document.createElement('article');
  card.className = 'card';

  if (character.image) {
    const img = document.createElement('img');
    img.src = character.image;
    img.alt = character.name;
    card.append(img);
  } else {
    const placeholder = document.createElement('div');
    placeholder.className = 'no-image';
    placeholder.textContent = 'Нет фото';
    card.append(placeholder);
  }

  const body = document.createElement('div');
  body.className = 'card__body';

  const title = document.createElement('h3');
  title.textContent = character.name;

  const status = document.createElement('p');
  status.textContent = `Статус: ${character.status}`;

  const species = document.createElement('p');
  species.textContent = `Раса: ${character.species}`;

  const gender = document.createElement('p');
  gender.textContent = `Пол: ${character.gender}`;

  const location = document.createElement('p');
  location.textContent = `Локация: ${character.location?.name ?? '—'}`;

  body.append(title, status, species, gender, location);
  card.append(body);
  return card;
}

function renderResults(characters) {
  const cards = characters.slice(0, 6).map(createCard);
  resultsEl.replaceChildren(...cards);
}

function showError(message) {
  errorEl.textContent = message;
  errorEl.hidden = false;
}

function hideError() {
  errorEl.textContent = '';
  errorEl.hidden = true;
}

function setLoading(isLoading) {
  statusEl.hidden = !isLoading;
  searchBtn.disabled = isLoading;
}

function loadHistory() {
  try {
    const saved = JSON.parse(localStorage.getItem(HISTORY_KEY));
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

function saveHistory() {
  localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
}

function addToHistory(query) {
  const normalized = query.toLowerCase();
  history = history.filter((item) => item.toLowerCase() !== normalized);
  history.unshift(query);
  history = history.slice(0, MAX_HISTORY);
  saveHistory();
  renderHistory();
}

function renderHistory() {
  const buttons = history.map((query) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'history-btn';
    btn.dataset.query = query;
    btn.textContent = query;
    return btn;
  });
  historyEl.replaceChildren(...buttons);
  clearHistoryBtn.hidden = history.length === 0;
}

async function search(query) {
  setLoading(true);
  hideError();

  try {
    const characters = await fetchCharacters(query);
    renderResults(characters);
    addToHistory(query);
  } catch (error) {
    resultsEl.replaceChildren();
    showError(error.message === 'Failed to fetch'
      ? 'Не удалось подключиться к серверу. Проверьте интернет.'
      : error.message);
  } finally {
    setLoading(false);
  }
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const query = input.value.trim();
  if (query === '') {
    input.value = '';
    return;
  }
  search(query);
});

historyEl.addEventListener('click', (event) => {
  const btn = event.target.closest('.history-btn');
  if (!btn) return;
  input.value = btn.dataset.query;
  search(btn.dataset.query);
});

clearHistoryBtn.addEventListener('click', () => {
  history = [];
  saveHistory();
  renderHistory();
});

renderHistory();