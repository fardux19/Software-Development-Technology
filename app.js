const API_URL = 'https://dummyjson.com/users';
const LIMIT = 6;

const searchInput = document.querySelector('#search');
const messageEl = document.querySelector('#message');
const listEl = document.querySelector('#list');
const loadMoreBtn = document.querySelector('#load-more');

let skip = 0;
let total = 0;
let timerId;
let searchRequestId = 0;

async function request(url) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Ошибка сервера: ${response.status}`);
  }
  return response.json();
}

function getUsers(skipValue) {
  return request(`${API_URL}?limit=${LIMIT}&skip=${skipValue}`);
}

function searchUsers(query) {
  return request(`${API_URL}/search?q=${encodeURIComponent(query)}`);
}

function getUser(id) {
  return request(`${API_URL}/${id}`);
}

function createUserElement(user) {
  const div = document.createElement('div');
  div.className = 'user';
  div.dataset.id = user.id;

  const img = document.createElement('img');
  img.src = user.image;
  img.alt = `${user.firstName} ${user.lastName}`;
  img.width = 50;

  const info = document.createElement('div');

  const name = document.createElement('p');
  const strong = document.createElement('strong');
  strong.textContent = `${user.firstName} ${user.lastName}`;
  name.append(strong);

  const email = document.createElement('p');
  email.textContent = user.email;

  const city = document.createElement('p');
  city.textContent = `Город: ${user.address?.city ?? '—'}`;

  info.append(name, email, city);
  div.append(img, info);
  return div;
}

function appendUsers(users) {
  listEl.append(...users.map(createUserElement));
}

function showMessage(text) {
  messageEl.textContent = text;
}

function updateLoadMoreButton() {
  loadMoreBtn.hidden = skip >= total;
}

async function loadUsers() {
  loadMoreBtn.disabled = true;
  loadMoreBtn.textContent = 'Загрузка...';
  showMessage('');
  try {
    const data = await getUsers(skip);
    total = data.total;
    appendUsers(data.users);
    skip += LIMIT;
    updateLoadMoreButton();
  } catch (error) {
    showMessage(`Не удалось загрузить пользователей. ${error.message}`);
  } finally {
    loadMoreBtn.disabled = false;
    loadMoreBtn.textContent = 'Загрузить ещё';
  }
}

function resetList() {
  listEl.replaceChildren();
  skip = 0;
  total = 0;
}

async function runSearch(query) {
  const requestId = ++searchRequestId;
  resetList();

  if (query === '') {
    loadMoreBtn.hidden = false;
    await loadUsers();
    return;
  }

  loadMoreBtn.hidden = true;
  showMessage('Загрузка...');
  try {
    const data = await searchUsers(query);
    if (requestId !== searchRequestId) return;
    showMessage(data.users.length === 0 ? 'Пользователи не найдены' : '');
    appendUsers(data.users);
  } catch (error) {
    if (requestId !== searchRequestId) return;
    showMessage(`Ошибка поиска. ${error.message}`);
  }
}

function openModal() {
  const overlay = document.createElement('div');
  Object.assign(overlay.style, {
    position: 'fixed',
    inset: '0',
    background: 'rgba(0, 0, 0, 0.5)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: '1000'
  });

  const box = document.createElement('div');
  Object.assign(box.style, {
    background: '#fff',
    padding: '20px',
    borderRadius: '6px',
    maxWidth: '420px',
    width: '90%',
    position: 'relative'
  });

  const closeBtn = document.createElement('button');
  closeBtn.textContent = '×';
  Object.assign(closeBtn.style, {
    position: 'absolute',
    top: '10px',
    right: '10px',
    cursor: 'pointer'
  });

  const content = document.createElement('div');
  content.textContent = 'Загрузка...';

  function onKeydown(event) {
    if (event.key === 'Escape') close();
  }

  function close() {
    overlay.remove();
    document.removeEventListener('keydown', onKeydown);
  }

  closeBtn.addEventListener('click', close);

  overlay.addEventListener('click', (event) => {
    if (event.target === overlay) close();
  });

  document.addEventListener('keydown', onKeydown);

  box.append(closeBtn, content);
  overlay.append(box);
  document.body.append(overlay);

  return { content, close };
}

function createRow(label, value) {
  const p = document.createElement('p');
  const b = document.createElement('b');
  b.textContent = `${label}: `;
  p.append(b, value ?? '—');
  return p;
}

async function showUserDetails(id) {
  const modal = openModal();
  try {
    const user = await getUser(id);
    const title = document.createElement('h2');
    title.textContent = `${user.firstName} ${user.lastName}`;

    const address = user.address
      ? `${user.address.country}, ${user.address.city}, ${user.address.address}`
      : '—';

    modal.content.textContent = '';
    modal.content.append(
      title,
      createRow('Телефон', user.phone),
      createRow('Возраст', String(user.age)),
      createRow('Компания', user.company?.name),
      createRow('Должность', user.company?.title),
      createRow('Адрес', address)
    );
  } catch (error) {
    modal.content.textContent = `Не удалось загрузить данные пользователя. ${error.message}`;
  }
}

loadMoreBtn.addEventListener('click', loadUsers);

searchInput.addEventListener('input', () => {
  clearTimeout(timerId);
  timerId = setTimeout(() => {
    runSearch(searchInput.value.trim());
  }, 400);
});

listEl.addEventListener('click', (event) => {
  const userEl = event.target.closest('[data-id]');
  if (!userEl) return;
  showUserDetails(userEl.dataset.id);
});

loadUsers();