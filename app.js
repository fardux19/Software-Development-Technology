const API_URL = 'https://jsonplaceholder.typicode.com/posts';
const FAVORITES_KEY = 'favorite-posts';

const postsEl = document.querySelector('#posts');
const statusEl = document.querySelector('#status');
const errorEl = document.querySelector('#error');
const form = document.querySelector('#post-form');
const titleInput = document.querySelector('#title');
const bodyInput = document.querySelector('#body');
const titleError = document.querySelector('#title-error');
const bodyError = document.querySelector('#body-error');
const submitBtn = document.querySelector('#submit-btn');
const formMessage = document.querySelector('#form-message');

let favorites = loadFavorites();

async function getPosts() {
  const response = await fetch(`${API_URL}?_limit=10`);
  if (!response.ok) {
    throw new Error(`Не удалось загрузить посты (код ${response.status})`);
  }
  return response.json();
}

async function createPost(title, body) {
  const response = await fetch(API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title, body, userId: 1 }),
  });
  if (response.status !== 201) {
    throw new Error(`Пост не создан (код ${response.status})`);
  }
  return response.json();
}

async function deletePost(id) {
  const response = await fetch(`${API_URL}/${id}`, { method: 'DELETE' });
  if (!response.ok) {
    throw new Error(`Пост не удалён (код ${response.status})`);
  }
}

function loadFavorites() {
  try {
    const saved = JSON.parse(localStorage.getItem(FAVORITES_KEY));
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

function saveFavorites() {
  localStorage.setItem(FAVORITES_KEY, JSON.stringify(favorites));
}

function toggleFavorite(id) {
  if (favorites.includes(id)) {
    favorites = favorites.filter((favId) => favId !== id);
  } else {
    favorites.push(id);
  }
  saveFavorites();
  return favorites.includes(id);
}

function createPostElement(post) {
  const article = document.createElement('article');
  article.className = 'post';
  article.dataset.id = post.id;

  const title = document.createElement('h3');
  title.textContent = post.title;

  const text = document.createElement('p');
  text.textContent = post.body;

  const actions = document.createElement('div');
  actions.className = 'post__actions';

  const favBtn = document.createElement('button');
  favBtn.type = 'button';
  favBtn.className = 'fav-btn';
  favBtn.dataset.action = 'favorite';
  favBtn.dataset.id = post.id;
  setFavoriteButtonState(favBtn, favorites.includes(post.id));

  const deleteBtn = document.createElement('button');
  deleteBtn.type = 'button';
  deleteBtn.className = 'delete-btn';
  deleteBtn.dataset.action = 'delete';
  deleteBtn.dataset.id = post.id;
  deleteBtn.textContent = 'Удалить';

  actions.append(favBtn, deleteBtn);
  article.append(title, text, actions);
  return article;
}

function setFavoriteButtonState(button, isFavorite) {
  button.classList.toggle('active', isFavorite);
  button.textContent = isFavorite ? '★ В избранном' : '☆ В избранное';
}

function renderPosts(posts) {
  postsEl.replaceChildren(...posts.map(createPostElement));
}

function showError(message) {
  errorEl.textContent = message;
  errorEl.hidden = false;
}

function hideError() {
  errorEl.hidden = true;
  errorEl.textContent = '';
}

function setFieldError(input, errorEl, message) {
  errorEl.textContent = message;
  input.classList.toggle('invalid', message !== '');
}

function validateForm(title, body) {
  let isValid = true;

  if (title === '') {
    setFieldError(titleInput, titleError, 'Введите заголовок');
    isValid = false;
  } else if (title.length < 3) {
    setFieldError(titleInput, titleError, 'Заголовок должен быть не короче 3 символов');
    isValid = false;
  } else {
    setFieldError(titleInput, titleError, '');
  }

  if (body === '') {
    setFieldError(bodyInput, bodyError, 'Введите текст поста');
    isValid = false;
  } else if (body.length < 10) {
    setFieldError(bodyInput, bodyError, 'Текст должен быть не короче 10 символов');
    isValid = false;
  } else {
    setFieldError(bodyInput, bodyError, '');
  }

  return isValid;
}

async function loadPosts() {
  statusEl.hidden = false;
  hideError();
  try {
    const posts = await getPosts();
    renderPosts(posts);
  } catch (error) {
    showError(error.message === 'Failed to fetch'
      ? 'Нет соединения с сервером. Проверьте интернет и обновите страницу.'
      : error.message);
  } finally {
    statusEl.hidden = true;
  }
}

async function handleSubmit(event) {
  event.preventDefault();
  formMessage.textContent = '';

  const title = titleInput.value.trim();
  const body = bodyInput.value.trim();
  if (!validateForm(title, body)) return;

  submitBtn.disabled = true;
  submitBtn.textContent = 'Публикация...';
  try {
    const newPost = await createPost(title, body);
    newPost.id = Date.now();
    postsEl.prepend(createPostElement(newPost));
    form.reset();
    formMessage.textContent = 'Пост опубликован!';
  } catch (error) {
    showError(error.message);
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = 'Опубликовать';
  }
}

async function handlePostsClick(event) {
  const button = event.target.closest('button');
  if (!button || !postsEl.contains(button)) return;

  const id = Number(button.dataset.id);
  const action = button.dataset.action;

  if (action === 'favorite') {
    const isFavorite = toggleFavorite(id);
    setFavoriteButtonState(button, isFavorite);
  }

  if (action === 'delete') {
    button.disabled = true;
    button.textContent = 'Удаление...';
    try {
      await deletePost(id);
      button.closest('.post').remove();
      if (favorites.includes(id)) toggleFavorite(id);
    } catch (error) {
      showError(error.message);
      button.disabled = false;
      button.textContent = 'Удалить';
    }
  }
}

titleInput.addEventListener('input', () => setFieldError(titleInput, titleError, ''));
bodyInput.addEventListener('input', () => setFieldError(bodyInput, bodyError, ''));

form.addEventListener('submit', handleSubmit);
postsEl.addEventListener('click', handlePostsClick);

loadPosts();