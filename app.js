const API_URL = 'https://dummyjson.com/products';
const LIMIT = 10;

// Состояние
const state = {
  products: [], // товары с сервера, которые сейчас в списке
  skip: 0,
  total: 0,
  mode: 'all', // 'all' | 'search' | 'category'
  added: loadFromStorage('addedProducts'), // добавленные вручную
  favorites: loadFromStorage('favorites'), // объекты избранных товаров
};

// Элементы DOM
const statusEl = document.getElementById('status');
const listEl = document.getElementById('product-list');
const loadMoreBtn = document.getElementById('load-more');
const searchInput = document.getElementById('search');
const categoryFilter = document.getElementById('category-filter');
const sortSelect = document.getElementById('sort');
const onlyFavCheckbox = document.getElementById('only-fav');
const resetBtn = document.getElementById('reset-btn');
const categoriesStatus = document.getElementById('categories-status');

const form = document.getElementById('add-form');
const formCategory = document.getElementById('form-category');
const addBtn = document.getElementById('add-btn');
const formMessage = document.getElementById('form-message');

const modal = document.getElementById('modal');
const modalBody = document.getElementById('modal-body');
const modalCloseBtn = document.getElementById('modal-close');

// localStorage
function loadFromStorage(key) {
  const data = localStorage.getItem(key);
  return data ? JSON.parse(data) : [];
}

function saveToStorage(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

// Работа с API
async function request(url, options) {
  const response = await fetch(url, options);
  if (!response.ok) {
    throw new Error('Ошибка сервера: ' + response.status);
  }
  return response.json();
}

function fetchProducts(skip) {
  return request(`${API_URL}?limit=${LIMIT}&skip=${skip}`);
}

function fetchSearch(query) {
  return request(`${API_URL}/search?q=${encodeURIComponent(query)}`);
}

function fetchByCategory(category) {
  return request(`${API_URL}/category/${encodeURIComponent(category)}`);
}

function fetchCategories() {
  return request(`${API_URL}/category-list`);
}

function fetchProduct(id) {
  return request(`${API_URL}/${id}`);
}

async function postProduct(product) {
  const response = await fetch(`${API_URL}/add`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(product),
  });
  if (response.status !== 201) {
    throw new Error('Ошибка сервера: ' + response.status);
  }
  return response.json();
}

// Статус загрузки / ошибки
function showLoading() {
  statusEl.textContent = 'Загрузка...';
  loadMoreBtn.hidden = true;
}

function hideStatus() {
  statusEl.textContent = '';
}

function showError(message, retry) {
  statusEl.textContent = '';

  const text = document.createElement('p');
  text.className = 'error';
  text.textContent = message;

  const retryBtn = document.createElement('button');
  retryBtn.type = 'button';
  retryBtn.textContent = 'Повторить';
  retryBtn.addEventListener('click', retry);

  statusEl.append(text, retryBtn);
}

// Загрузка данных
async function loadProducts() {
  state.mode = 'all';
  showLoading();
  try {
    const data = await fetchProducts(state.skip);
    state.products = state.products.concat(data.products);
    state.skip += data.products.length;
    state.total = data.total;
    hideStatus();
    renderList();
  } catch (error) {
    showError(error.message, loadProducts);
  }
}

// Начать список заново (первые 10 товаров)
function resetAndLoadProducts() {
  state.products = [];
  state.skip = 0;
  state.total = 0;
  showLoading();
  renderList();
  loadProducts();
}

async function searchProducts(query) {
  state.mode = 'search';
  state.products = [];
  showLoading();
  renderList();
  try {
    const data = await fetchSearch(query);
    state.products = data.products;
    hideStatus();
    renderList();
  } catch (error) {
    showError(error.message, () => searchProducts(query));
  }
}

async function loadCategoryProducts(category) {
  state.mode = 'category';
  state.products = [];
  showLoading();
  renderList();
  try {
    const data = await fetchByCategory(category);
    state.products = data.products;
    hideStatus();
    renderList();
  } catch (error) {
    showError(error.message, () => loadCategoryProducts(category));
  }
}

async function loadCategories() {
  categoriesStatus.textContent = '';
  try {
    const categories = await fetchCategories();
    renderCategories(categories);
  } catch (error) {
    categoriesStatus.textContent = 'Не удалось загрузить категории: ' + error.message + ' ';
    const retryBtn = document.createElement('button');
    retryBtn.type = 'button';
    retryBtn.textContent = 'Повторить';
    retryBtn.addEventListener('click', loadCategories);
    categoriesStatus.append(retryBtn);
  }
}

// Вспомогательные функции
function isFavorite(id) {
  return state.favorites.some((item) => item.id === id);
}

// Ищем товар в памяти: добавленные, загруженные, избранные
function findProduct(id) {
  const all = state.added.concat(state.products, state.favorites);
  return all.find((item) => item.id === id);
}

// Какие товары показывать сейчас
function getVisibleProducts() {
  let list;
  if (onlyFavCheckbox.checked) {
    list = state.favorites;
  } else if (state.mode === 'all') {
    list = state.added.concat(state.products);
  } else {
    list = state.products;
  }
  return sortProducts(list);
}

function sortProducts(list) {
  const value = sortSelect.value;
  if (!value) return list;

  const [field, direction] = value.split('-');
  const sorted = list.slice();
  sorted.sort((a, b) => {
    const x = a[field] || 0;
    const y = b[field] || 0;
    return direction === 'asc' ? x - y : y - x;
  });
  return sorted;
}

// Отрисовка
function createProductCard(product) {
  const card = document.createElement('div');
  card.className = 'product';
  card.dataset.id = product.id;

  if (product.thumbnail) {
    const img = document.createElement('img');
    img.src = product.thumbnail;
    img.alt = product.title;
    card.append(img);
  } else {
    const noImage = document.createElement('div');
    noImage.className = 'no-image';
    noImage.textContent = 'Нет фото';
    card.append(noImage);
  }

  const title = document.createElement('h3');
  title.textContent = product.title;

  const category = document.createElement('p');
  category.textContent = 'Категория: ' + product.category;

  const price = document.createElement('p');
  price.textContent = 'Цена: $' + product.price;

  const rating = document.createElement('p');
  rating.textContent = 'Рейтинг: ' + (product.rating ?? '—');

  const favBtn = document.createElement('button');
  favBtn.type = 'button';
  favBtn.className = 'fav-btn';
  favBtn.textContent = isFavorite(product.id) ? '★ В избранном' : '☆ В избранное';

  card.append(title, category, price, rating, favBtn);
  return card;
}

function renderList() {
  listEl.textContent = '';
  const products = getVisibleProducts();

  if (products.length === 0 && !statusEl.textContent) {
    const empty = document.createElement('p');
    empty.textContent = 'Ничего не найдено';
    listEl.append(empty);
  }

  products.forEach((product) => {
    listEl.append(createProductCard(product));
  });

  // «Загрузить ещё» только в обычном режиме и пока есть товары
  loadMoreBtn.hidden =
    state.mode !== 'all' || onlyFavCheckbox.checked || state.skip >= state.total;
}

function renderCategories(categories) {
  categories.forEach((category) => {
    const option1 = document.createElement('option');
    option1.value = category;
    option1.textContent = category;
    categoryFilter.append(option1);

    const option2 = document.createElement('option');
    option2.value = category;
    option2.textContent = category;
    formCategory.append(option2);
  });
}

// Модальное окно
function openModal(content) {
  modalBody.textContent = '';
  modalBody.append(content);
  modal.hidden = false;
}

function closeModal() {
  modal.hidden = true;
  modalBody.textContent = '';
}

function createDetails(product) {
  const wrapper = document.createElement('div');

  const title = document.createElement('h2');
  title.textContent = product.title;

  const description = document.createElement('p');
  description.textContent = product.description || '—';

  const brand = document.createElement('p');
  brand.textContent = 'Бренд: ' + (product.brand || '—');

  const stock = document.createElement('p');
  stock.textContent = 'Остаток: ' + (product.stock ?? '—');

  const price = document.createElement('p');
  price.textContent = 'Цена: $' + product.price;

  const rating = document.createElement('p');
  rating.textContent = 'Рейтинг: ' + (product.rating ?? '—');

  wrapper.append(title, description, brand, stock, price, rating);
  return wrapper;
}

async function openProductModal(id) {
  const product = findProduct(id);

  // Локальный товар: на сервере его нет, берём из памяти
  if (product && product.isLocal) {
    openModal(createDetails(product));
    return;
  }

  const loading = document.createElement('p');
  loading.textContent = 'Загрузка...';
  openModal(loading);

  try {
    const data = await fetchProduct(id);
    if (!modal.hidden) {
      openModal(createDetails(data));
    }
  } catch (error) {
    const errorBox = document.createElement('div');
    const text = document.createElement('p');
    text.className = 'error';
    text.textContent = error.message;
    const retryBtn = document.createElement('button');
    retryBtn.type = 'button';
    retryBtn.textContent = 'Повторить';
    retryBtn.addEventListener('click', () => openProductModal(id));
    errorBox.append(text, retryBtn);
    openModal(errorBox);
  }
}

// Избранное
function toggleFavorite(id) {
  if (isFavorite(id)) {
    state.favorites = state.favorites.filter((item) => item.id !== id);
  } else {
    const product = findProduct(id);
    if (product) state.favorites.push(product);
  }
  saveToStorage('favorites', state.favorites);
  renderList();
}

// Форма
function validateForm(values) {
  const errors = {};
  if (values.title.length < 3) {
    errors.title = 'Название должно быть не короче 3 символов';
  }
  if (!(values.price > 0)) {
    errors.price = 'Цена должна быть больше 0';
  }
  if (values.description.length < 10) {
    errors.description = 'Описание должно быть не короче 10 символов';
  }
  return errors;
}

function showFormErrors(errors) {
  document.getElementById('title-error').textContent = errors.title || '';
  document.getElementById('price-error').textContent = errors.price || '';
  document.getElementById('description-error').textContent = errors.description || '';
}

async function handleFormSubmit(event) {
  event.preventDefault();
  formMessage.textContent = '';

  const values = {
    title: form.elements.title.value.trim(),
    price: Number(form.elements.price.value),
    category: form.elements.category.value,
    description: form.elements.description.value.trim(),
  };

  const errors = validateForm(values);
  showFormErrors(errors);
  if (Object.keys(errors).length > 0) return;

  addBtn.disabled = true;
  try {
    const data = await postProduct(values);
    // DummyJSON всегда возвращает одинаковый id, подменяем на уникальный
    const newProduct = { ...data, id: Date.now(), isLocal: true };
    state.added.unshift(newProduct);
    saveToStorage('addedProducts', state.added);
    form.reset();
    formMessage.textContent = 'Товар добавлен';
    renderList();
  } catch (error) {
    formMessage.textContent = 'Не удалось добавить товар: ' + error.message;
  } finally {
    addBtn.disabled = false;
  }
}

// События
let searchTimer;

function handleSearchInput() {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => {
    const query = searchInput.value.trim();
    categoryFilter.value = ''; // поиск и категория работают по отдельности
    if (query) {
      searchProducts(query);
    } else {
      resetAndLoadProducts();
    }
  }, 400);
}

function handleCategoryChange() {
  clearTimeout(searchTimer);
  searchInput.value = '';
  if (categoryFilter.value) {
    loadCategoryProducts(categoryFilter.value);
  } else {
    resetAndLoadProducts();
  }
}

function handleReset() {
  clearTimeout(searchTimer);
  searchInput.value = '';
  categoryFilter.value = '';
  sortSelect.value = '';
  onlyFavCheckbox.checked = false;
  resetAndLoadProducts();
}

// Один обработчик на весь список (делегирование)
function handleListClick(event) {
  const card = event.target.closest('.product');
  if (!card) return;

  const id = Number(card.dataset.id);
  if (event.target.closest('.fav-btn')) {
    toggleFavorite(id);
  } else {
    openProductModal(id);
  }
}

function setupEvents() {
  listEl.addEventListener('click', handleListClick);
  loadMoreBtn.addEventListener('click', loadProducts);
  searchInput.addEventListener('input', handleSearchInput);
  categoryFilter.addEventListener('change', handleCategoryChange);
  sortSelect.addEventListener('change', renderList);
  onlyFavCheckbox.addEventListener('change', renderList);
  resetBtn.addEventListener('click', handleReset);
  form.addEventListener('submit', handleFormSubmit);

  // Закрытие модалки: кнопка, фон, Escape
  modalCloseBtn.addEventListener('click', closeModal);
  modal.addEventListener('click', (event) => {
    if (event.target === modal) closeModal();
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !modal.hidden) closeModal();
  });
}

// Старт
setupEvents();
loadCategories();
loadProducts();