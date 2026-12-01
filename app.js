const themeBtn = document.querySelector('#theme-btn');
const taskInput = document.querySelector('#task-input');
const addBtn = document.querySelector('#add-btn');
const taskList = document.querySelector('#task-list');
const counter = document.querySelector('#counter');

themeBtn.addEventListener('click', () => {
  document.body.classList.toggle('dark');
});

function updateCounter() {
  counter.textContent = taskList.children.length;
}

function createTask(text) {
  const li = document.createElement('li');

  const span = document.createElement('span');
  span.className = 'task-text';
  span.textContent = text;

  span.addEventListener('click', () => {
    li.classList.toggle('done');
  });

  const deleteBtn = document.createElement('button');
  deleteBtn.textContent = 'Удалить';

  deleteBtn.addEventListener('click', () => {
    li.remove();
    updateCounter();
  });

  li.append(span, deleteBtn);
  return li;
}

function addTask() {
  const text = taskInput.value.trim();

  if (text === '') {
    taskInput.style.outline = '2px solid red';
    taskInput.placeholder = 'Сначала введите текст задачи!';
    taskInput.focus();
    return;
  }

  taskInput.style.outline = '';
  taskInput.placeholder = 'Введите задачу...';

  taskList.append(createTask(text));
  taskInput.value = '';
  taskInput.focus();
  updateCounter();
}

addBtn.addEventListener('click', addTask);

taskInput.addEventListener('keydown', (event) => {
  if (event.key === 'Enter') {
    addTask();
  }
});

updateCounter();