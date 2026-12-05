// 1. Логика переключения вкладок
document.querySelectorAll('.tabs button').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.tabs button').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById('tab-' + btn.dataset.tab).classList.add('active');
  });
});

// --- ЧЕК-ЛИСТ (Безопасный DOM) ---
let currentChecklistState = {};

function renderChecklist() {
  const condSelect = document.getElementById('plan-conditions');
  if (!condSelect) return;
  
  let cond = condSelect.value;
  if (!cond || !CHECKLIST_RULES[cond]) {
    cond = 'forest';
    condSelect.value = 'forest';
  }

  const items = CHECKLIST_RULES[cond] || [];
  const container = document.getElementById('checklist');
  if (!container) return; 
  
  container.innerHTML = ''; // Очищаем контейнер
  
  items.forEach(item => {
    const isChecked = currentChecklistState[item.id] ? 'checked' : '';
    
    // Безопасное создание элементов вместо innerHTML
    const wrapper = document.createElement('div');
    wrapper.style.marginBottom = '8px';

    const label = document.createElement('label');
    label.style.cursor = 'pointer';
    
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.dataset.id = item.id;
    checkbox.checked = !!currentChecklistState[item.id];
    
    checkbox.addEventListener('change', (e) => {
      currentChecklistState[e.target.dataset.id] = e.target.checked;
    });

    const text = document.createTextNode(` ${item.text} `);
    
    // Добавляем источник
    const sourceSpan = document.createElement('span');
    sourceSpan.style.fontSize = '0.8em';
    sourceSpan.style.color = '#666';
    sourceSpan.textContent = `(Источник: ${item.source})`;

    label.appendChild(checkbox);
    label.appendChild(text);
    label.appendChild(sourceSpan);
    wrapper.appendChild(label);
    container.appendChild(wrapper);
  });
}

document.getElementById('plan-conditions').addEventListener('change', renderChecklist);

// --- СОХРАНЕНИЕ, СПИСОК И УДАЛЕНИЕ ПЛАНОВ ---
const STORAGE_KEY = 'safetyPlans';
let currentPlanId = localStorage.getItem('lastOpenedPlanId') || null;

function loadPlans() {
  return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
}

function savePlans(plans) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(plans));
}

function generateId() {
  return crypto.randomUUID ? crypto.randomUUID()
    : 'plan-' + Date.now() + '-' + Math.random().toString(36).slice(2);
}

// Отрисовка списка сохраненных планов
function renderSavedPlans() {
  const list = document.getElementById('saved-plans-list');
  if (!list) return;
  list.innerHTML = ''; // Очищаем

  const plans = loadPlans();
  if (plans.length === 0) {
    list.textContent = 'Нет сохранённых планов.';
    return;
  }

  const ul = document.createElement('ul');
  ul.style.listStyle = 'none';
  ul.style.padding = '0';

  plans.forEach(plan => {
    const li = document.createElement('li');
    li.style.display = 'flex';
    li.style.justifyContent = 'space-between';
    li.style.alignItems = 'center';
    li.style.padding = '8px';
    li.style.borderBottom = '1px solid #eee';

    const titleSpan = document.createElement('span');
    // Используем textContent для безопасности!
    titleSpan.textContent = `${plan.name} (${plan.date || 'без даты'})`;
    
    const btnGroup = document.createElement('div');

    const openBtn = document.createElement('button');
    openBtn.textContent = 'Открыть';
    openBtn.style.marginRight = '5px';
    openBtn.onclick = () => openPlan(plan.id);

    const delBtn = document.createElement('button');
    delBtn.textContent = 'Удалить';
    delBtn.style.color = 'red';
    delBtn.onclick = () => deletePlan(plan.id, plan.name);

    btnGroup.appendChild(openBtn);
    btnGroup.appendChild(delBtn);
    li.appendChild(titleSpan);
    li.appendChild(btnGroup);
    ul.appendChild(li);
  });
  list.appendChild(ul);
}

// Функция удаления
function deletePlan(id, name) {
  if (!confirm(`Удалить план "${name}"?`)) return;
  let plans = loadPlans();
  plans = plans.filter(p => p.id !== id);
  savePlans(plans);
  
  if (currentPlanId === id) {
    // Если удалили открытый план, создаем новый
    document.getElementById('plan-form').reset();
    currentPlanId = null;
    currentChecklistState = {};
    localStorage.removeItem('lastOpenedPlanId');
    renderChecklist();
  }
  renderSavedPlans();
}

document.getElementById('save-plan').addEventListener('click', () => {
  const plan = {
    id: currentPlanId || generateId(),
    name: document.getElementById('plan-name').value,
    location: document.getElementById('plan-location').value,
    date: document.getElementById('plan-date').value,
    work: document.getElementById('plan-work').value,
    conditions: document.getElementById('plan-conditions').value,
    checklist: currentChecklistState,
    updatedAt: new Date().toISOString()
  };

  if(!plan.name || !plan.date) {
    alert('Заполните название и дату!');
    return;
  }

  const plans = loadPlans();
  const idx = plans.findIndex(p => p.id === plan.id);
  if (idx >= 0) plans[idx] = plan;
  else plans.push(plan);
  
  savePlans(plans);
  currentPlanId = plan.id;
  localStorage.setItem('lastOpenedPlanId', plan.id);
  
  alert('План успешно сохранён!');
  renderSavedPlans();
  updateWeather(plan.location); 
});

function openPlan(id) {
  const plan = loadPlans().find(p => p.id === id);
  if (!plan) return;
  
  currentPlanId = plan.id;
  document.getElementById('plan-name').value = plan.name || '';
  document.getElementById('plan-location').value = plan.location || '';
  document.getElementById('plan-date').value = plan.date || '';
  document.getElementById('plan-work').value = plan.work || 'research';
  
  let cond = plan.conditions;
  if (!cond || !CHECKLIST_RULES[cond]) cond = 'forest';
  document.getElementById('plan-conditions').value = cond;
  
  currentChecklistState = plan.checklist || {};
  renderChecklist(); 
  updateWeather(plan.location); 
}

// --- МОНИТОРИНГ ПОГОДЫ ---
async function updateWeather(cityName) {
  const weatherDiv = document.getElementById('weather-info');
  if (!weatherDiv) return;

  if (!cityName) {
    weatherDiv.textContent = 'Укажите локацию в плане, чтобы увидеть погоду.';
    return;
  }

  weatherDiv.textContent = 'Загрузка погоды...';

  try {
    const geoRes = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(cityName)}&count=1&language=ru`);
    const geoData = await geoRes.json();

    if (!geoData.results || geoData.results.length === 0) {
      weatherDiv.textContent = `Город "${cityName}" не найден.`;
      return;
    }

    const lat = geoData.results[0].latitude;
    const lon = geoData.results[0].longitude;
    const weatherRes = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,wind_speed_10m,weather_code`);
    
    if(!weatherRes.ok) throw new Error("Ошибка сервера");
    
    const weatherData = await weatherRes.json();
    const current = weatherData.current;
    const timeNow = new Date().toLocaleTimeString('ru-RU');

    // Безопасный вывод через textContent
    weatherDiv.innerHTML = ''; // Очищаем
    const h3 = document.createElement('h3');
    h3.textContent = `Погода в локации: ${geoData.results[0].name}`;
    
    const ul = document.createElement('ul');
    const li1 = document.createElement('li');
    li1.textContent = `Температура: ${current.temperature_2m} °C`;
    const li2 = document.createElement('li');
    li2.textContent = `Скорость ветра: ${current.wind_speed_10m} км/ч`;
    ul.appendChild(li1); ul.appendChild(li2);
    
    const p1 = document.createElement('p');
    p1.innerHTML = `<small><i>Данные актуальны на момент запроса: ${timeNow}</i></small>`;
    
    const p2 = document.createElement('p');
    p2.style.color = '#666';
    p2.style.fontSize = '0.9em';
    p2.textContent = '⚠️ Если в воздухе чувствуется дым или гарь — откройте вкладку «Источники».';

    weatherDiv.appendChild(h3);
    weatherDiv.appendChild(ul);
    weatherDiv.appendChild(p1);
    weatherDiv.appendChild(p2);

  } catch (error) {
    weatherDiv.textContent = 'Ошибка при загрузке погоды. Проверьте интернет.';
  }
}

// --- ПЕЧАТЬ ОТЧЁТА ---
document.getElementById('print-report').addEventListener('click', () => {
  const plan = loadPlans().find(p => p.id === currentPlanId);
  if (!plan) { alert('Сначала сохраните план!'); return; }

  const cond = plan.conditions || 'forest';
  const items = CHECKLIST_RULES[cond] || [];
  
  let checklistHTML = '';
  items.forEach(i => {
    const done = plan.checklist?.[i.id] ? '✅' : '❌';
    checklistHTML += `<li style="margin-bottom: 5px;">${done} ${i.text} <i>(${i.source})</i></li>`;
  });

  const report = `
    <html>
      <head><title>Отчёт</title><style>body{font-family:sans-serif;padding:20px;line-height:1.5}</style></head>
      <body>
        <h1>Отчёт по плану: ${plan.name}</h1>
        <hr>
        <p><b>Локация:</b> ${plan.location}</p>
        <p><b>Дата:</b> ${plan.date}</p>
        <p><b>Условия:</b> ${cond}</p>
        <h2>Чек-лист подготовки</h2>
        <ul>${checklistHTML}</ul>
        <h2>Источники и ограничения</h2>
        <p><i>Приложение не заменяет официальные инструкции. Данные носят рекомендательный характер.</i></p>
      </body>
    </html>
  `;

  const w = window.open('', '_blank');
  w.document.write(report);
  w.document.close();
  w.print();
});

// --- КНОПКА "ПОДЕЛИТЬСЯ" ---
document.getElementById('share-btn').addEventListener('click', async () => {
    const btn = document.getElementById('share-btn');
    try {
        await navigator.clipboard.writeText(window.location.href);
        btn.classList.add('success');
        btn.innerText = '✅ Скопировано!';
        setTimeout(() => {
            btn.classList.remove('success');
            btn.innerText = '🔗 Поделиться';
        }, 2000);
    } catch (err) {
        alert('Не удалось скопировать ссылку.');
    }
});

// При загрузке страницы
if (currentPlanId) {
  openPlan(currentPlanId);
} else {
  renderChecklist();
}
renderSavedPlans(); // Отрисовываем список сохранённых
