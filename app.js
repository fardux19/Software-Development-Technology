// ========== Регулярные выражения (без флага g — используются в .test()) ==========
const RE = {
  login: /^[A-Za-z][A-Za-z0-9_]{3,15}$/,
  email: /^[\w.+-]+@[\w-]+(?:\.[\w-]+)*\.[A-Za-z]{2,}$/,
  emailAllowedDomain: /^[^@]+@(?!(?:temp\.com|mailinator\.com)$)/i,
  date: /^(?<day>\d{2})\.(?<month>\d{2})\.(?<year>\d{4})$/,
  phone: /^\+7 \(\d{3}\) \d{3}-\d{2}-\d{2}$/,
  card: /^\d{4} \d{4} \d{4} \d{4}$/,
  password: /^(?=.{8,}$)(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*])(?!.*\s).*$/,
};

const PASSWORD_RULES = {
  length: /^.{8,}$/,
  lower: /[a-z]/,
  upper: /[A-Z]/,
  digit: /\d/,
  special: /^(?=.*[!@#$%^&*])\S*$/,
};

// ========== Автоформатирование ==========
function formatPhoneInput(value) {
  let digits = value.replace(/\D/g, '');
  if (digits === '') return '';
  digits = /^[78]/.test(digits) ? digits.replace(/^[78]/, '7') : '7' + digits;
  digits = digits.slice(0, 11);

  const rest = digits.slice(1);
  return rest.replace(
    /^(\d{0,3})(\d{0,3})(\d{0,2})(\d{0,2})$/,
    (match, code, part1, part2, part3) => {
      let result = '+7';
      if (code) result += ` (${code}`;
      if (part1) result += `) ${part1}`;
      if (part2) result += `-${part2}`;
      if (part3) result += `-${part3}`;
      return result;
    }
  );
}

function formatCardInput(value) {
  const digits = value.replace(/\D/g, '').slice(0, 16);
  return digits.replace(/(\d{4})(?=\d)/g, '$1 ');
}

function formatDateInput(value) {
  const digits = value.replace(/\D/g, '').slice(0, 8);
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return digits.replace(/(\d{2})(\d+)/, '$1.$2');
  return digits.replace(/(\d{2})(\d{2})(\d+)/, '$1.$2.$3');
}

// ========== Вспомогательные функции ==========
function detectPaymentSystem(cardValue) {
  if (/^2/.test(cardValue)) return 'Мир';
  if (/^4/.test(cardValue)) return 'Visa';
  if (/^5/.test(cardValue)) return 'Mastercard';
  return cardValue ? 'Неизвестная' : '';
}

function isRealDate(day, month, year) {
  const date = new Date(year, month - 1, day);
  return (
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
  );
}

function maskCard(cardValue) {
  return cardValue.replace(/\d(?=(?:\s?\d){4})/g, '*');
}

function dateToIso(dateValue) {
  return dateValue.replace(/^(\d{2})\.(\d{2})\.(\d{4})$/, '$3-$2-$1');
}

// ========== Валидаторы: возвращают текст ошибки или '' ==========
const validators = {
  login(v) {
    if (!v) return 'Введите логин';
    if (!/^[A-Za-z]/.test(v)) return 'Логин должен начинаться с латинской буквы';
    if (!/^[A-Za-z0-9_]+$/.test(v)) return 'Допустимы только латинские буквы, цифры и _';
    if (!RE.login.test(v)) return 'Длина логина — от 4 до 16 символов';
    return '';
  },
  email(v) {
    if (!v) return 'Введите email';
    if (!RE.email.test(v)) return 'Некорректный адрес почты';
    if (!RE.emailAllowedDomain.test(v)) return 'Временные почтовые домены (temp.com, mailinator.com) запрещены';
    return '';
  },
  birthdate(v) {
    if (!v) return 'Введите дату рождения';
    const m = v.match(RE.date);
    if (!m) return 'Формат даты: ДД.ММ.ГГГГ';
    const day = Number(m.groups.day);
    const month = Number(m.groups.month);
    const year = Number(m.groups.year);
    const currentYear = new Date().getFullYear();
    if (year < 1920 || year > currentYear) return `Год должен быть от 1920 до ${currentYear}`;
    if (!isRealDate(day, month, year)) return 'Такой даты не существует';
    if (new Date(year, month - 1, day) > new Date()) return 'Дата рождения не может быть в будущем';
    return '';
  },
  phone(v) {
    if (!v) return 'Введите телефон';
    if (!RE.phone.test(v)) return 'Формат: +7 (999) 123-45-67';
    return '';
  },
  card(v) {
    if (!v) return 'Введите номер карты';
    if (!RE.card.test(v)) return 'Нужно 16 цифр: 1234 5678 9012 3456';
    return '';
  },
  password(v) {
    if (!v) return 'Введите пароль';
    if (!RE.password.test(v)) return 'Пароль не выполняет все требования ниже';
    return '';
  },
  confirm(v) {
    if (!v) return 'Повторите пароль';
    if (v !== fields.password.value) return 'Пароли не совпадают';
    return '';
  },
};

// ========== Элементы ==========
const form = document.getElementById('reg-form');
const fieldNames = ['login', 'email', 'birthdate', 'phone', 'card', 'password', 'confirm'];
const fields = Object.fromEntries(fieldNames.map((n) => [n, document.getElementById(n)]));
const cardSystemEl = document.getElementById('card-system');
const strengthEl = document.getElementById('strength');
const checklistItems = document.querySelectorAll('#password-checklist li');
const resultEl = document.getElementById('result');
const touched = new Set();

function showFieldState(name, message) {
  const input = fields[name];
  document.getElementById(`${name}-error`).textContent = message;
  input.classList.toggle('invalid', message !== '');
  input.classList.toggle('valid', message === '');
}

function validateField(name) {
  const message = validators[name](fields[name].value);
  showFieldState(name, message);
  return message === '';
}

function updatePasswordChecklist(value) {
  let passed = 0;
  checklistItems.forEach((li) => {
    const ok = PASSWORD_RULES[li.dataset.rule].test(value);
    li.classList.toggle('ok', ok);
    if (ok) passed++;
  });

  let label = 'Слабый';
  let cls = 'weak';
  if (passed === 5) { label = 'Надёжный'; cls = 'strong'; }
  else if (passed >= 3) { label = 'Средний'; cls = 'medium'; }
  strengthEl.textContent = label;
  strengthEl.className = cls;
}

// ========== Обработчики ввода ==========
const formatters = {
  phone: formatPhoneInput,
  card: formatCardInput,
  birthdate: formatDateInput,
};

for (const name of fieldNames) {
  const input = fields[name];

  input.addEventListener('input', () => {
    if (formatters[name]) input.value = formatters[name](input.value);
    if (name === 'card') cardSystemEl.textContent = detectPaymentSystem(input.value);
    if (name === 'password') {
      updatePasswordChecklist(input.value);
      if (touched.has('confirm') || fields.confirm.value) validateField('confirm');
    }
    if (touched.has(name)) validateField(name);
  });

  input.addEventListener('blur', () => {
    touched.add(name);
    validateField(name);
  });
}

// ========== Отправка ==========
function addResultLine(title, value) {
  const p = document.createElement('p');
  const b = document.createElement('b');
  b.textContent = `${title}: `;
  p.append(b, document.createTextNode(value));
  resultEl.append(p);
}

function renderResult() {
  resultEl.textContent = '';
  const h2 = document.createElement('h2');
  h2.textContent = 'Регистрация выполнена';
  resultEl.append(h2);

  addResultLine('Логин', fields.login.value);
  addResultLine('Email', fields.email.value);
  addResultLine('Дата рождения (ISO)', dateToIso(fields.birthdate.value));
  addResultLine('Телефон', fields.phone.value);
  addResultLine('Карта', `${maskCard(fields.card.value)} (${detectPaymentSystem(fields.card.value)})`);
  addResultLine('Пароль', 'Пароль задан');
  resultEl.hidden = false;
}

form.addEventListener('submit', (e) => {
  e.preventDefault();
  let firstInvalid = null;

  for (const name of fieldNames) {
    touched.add(name);
    if (!validateField(name) && !firstInvalid) firstInvalid = fields[name];
  }

  if (firstInvalid) {
    resultEl.hidden = true;
    firstInvalid.focus();
    return;
  }
  renderResult();
});
