const SAMPLE_TEXT = `<div>   Привет!   Срочная  РЕКЛАМА нового курса. </div>
Контакты менеджера: ivan.petrov@example.com, support@shop-test.ru (дубль: ivan.petrov@example.com).
Телефоны: +7 (999) 123-45-67, 8-800-555-35-35 и +7 905 111 22 33.



<p>Ссылки:</p> https://developer.mozilla.org/ru/docs/Web/JavaScript и http://example.org/promo?id=42
Цены: базовый тариф 1500 ₽, расширенный 4 990 руб., скидка 250$ только сегодня!
Это не спам, всё абсолютно Бесплатно!`;

// ========== Регулярные выражения ==========
const PATTERNS = {
  email: /[\w.+-]+@[\w-]+(?:\.[\w-]+)*\.[a-zA-Z]{2,}/g,
  url: /https?:\/\/[^\s<>"']*[^\s<>"'.,;:!?)]/g,
  phone: /(?:\+7|\b8)[\s(-]*\d{3}[\s)-]*\d{3}[\s-]*\d{2}[\s-]*\d{2}(?!\d)/g,
  price: /\b\d+(?:[  ]\d{3})*(?:[.,]\d+)?\s?(?:₽|руб\.?|\$)/g,
};

const CATEGORIES = [
  { key: 'email', title: 'Email' },
  { key: 'phone', title: 'Телефоны' },
  { key: 'url', title: 'Ссылки' },
  { key: 'price', title: 'Цены' },
];

const STOP_WORDS = /реклама|спам|бесплатно/gi;

// ========== Элементы страницы ==========
const sourceEl = document.getElementById('source');
const entitiesEl = document.getElementById('entities');
const cleanedEl = document.getElementById('cleaned');
const statsEl = document.getElementById('stats');
const searchEl = document.getElementById('search');
const caseEl = document.getElementById('case-sensitive');
const counterEl = document.getElementById('counter');
const previewEl = document.getElementById('preview');

// ========== 1. Парсинг ==========
function unique(list) {
  return [...new Set(list)];
}

function parseEntities(text) {
  const result = {};
  for (const { key } of CATEGORIES) {
    const found = text.match(PATTERNS[key]) || [];
    result[key] = unique(found.map((item) => item.trim()));
  }
  return result;
}

function renderEntities(entities) {
  entitiesEl.textContent = '';
  for (const { key, title } of CATEGORIES) {
    const items = entities[key];
    const block = document.createElement('div');
    block.className = 'entity-block';

    const heading = document.createElement('h3');
    heading.textContent = `${title} (${items.length})`;
    block.append(heading);

    if (items.length === 0) {
      const empty = document.createElement('p');
      empty.className = 'empty';
      empty.textContent = 'Не найдено';
      block.append(empty);
    } else {
      const list = document.createElement('ul');
      for (const item of items) {
        const li = document.createElement('li');
        li.textContent = item;
        list.append(li);
      }
      block.append(list);
    }
    entitiesEl.append(block);
  }
}

// ========== 2. Очистка ==========
function cleanText(text) {
  return text
    .replace(/<[^>]+>/g, '')
    .replace(/[ \t]+/g, ' ')
    .replace(/^[ \t]+|[ \t]+$/gm, '')
    .replace(/\n{3,}/g, '\n\n')
    .replace(STOP_WORDS, '***');
}

function renderCleaned(original, cleaned) {
  cleanedEl.textContent = cleaned;
  const removed = original.length - cleaned.length;
  statsEl.textContent =
    `Символов до очистки: ${original.length} | после: ${cleaned.length} | удалено: ${removed}`;
}

// ========== 3. Живой поиск ==========
function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function renderHighlight() {
  const text = sourceEl.value;
  const query = searchEl.value;
  previewEl.textContent = '';

  if (query === '') {
    previewEl.textContent = text;
    counterEl.textContent = 'Найдено совпадений: 0';
    return;
  }

  const flags = caseEl.checked ? 'g' : 'gi';
  const regex = new RegExp(`(${escapeRegex(query)})`, flags);
  const parts = text.split(regex);
  let count = 0;

  parts.forEach((part, index) => {
    if (index % 2 === 1) {
      const mark = document.createElement('mark');
      mark.textContent = part;
      previewEl.append(mark);
      count++;
    } else if (part) {
      previewEl.append(document.createTextNode(part));
    }
  });

  counterEl.textContent = `Найдено совпадений: ${count}`;
}

// ========== Обработчики ==========
document.getElementById('btn-sample').addEventListener('click', () => {
  sourceEl.value = SAMPLE_TEXT;
  renderHighlight();
});

document.getElementById('btn-parse').addEventListener('click', () => {
  renderEntities(parseEntities(sourceEl.value));
});

document.getElementById('btn-clean').addEventListener('click', () => {
  const original = sourceEl.value;
  renderCleaned(original, cleanText(original));
});

searchEl.addEventListener('input', renderHighlight);
caseEl.addEventListener('change', renderHighlight);
sourceEl.addEventListener('input', renderHighlight);
