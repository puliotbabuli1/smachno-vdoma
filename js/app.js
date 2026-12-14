'use strict';
const grid = document.querySelector('#recipe-grid');
const search = document.querySelector('#search');
const chips = [...document.querySelectorAll('[data-category]')];
const dialog = document.querySelector('#recipe-dialog');
const saveButton = document.querySelector('#save');
let category = 'all';
let activeRecipe = null;
let favorites = new Set();
const storageKey = 'smachno-favorites-v1';
// Пошкоджені дані або заборона сховища не зупиняють сайт.
try {
  const stored = JSON.parse(localStorage.getItem(storageKey) || '[]');
  if (Array.isArray(stored)) favorites = new Set(stored.filter(id => recipes.some(r => r.id === id)));
} catch { favorites = new Set(); }
const el = (tag, text, className) => {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
};
function render() {
  const query = search.value.trim().toLocaleLowerCase('uk');
  const visible = recipes.filter(r => {
    const group = category === 'all' || (category === 'saved' ? favorites.has(r.id) : r.category === category);
    const text = [r.name, r.description, ...r.ingredients].join(' ').toLocaleLowerCase('uk');
    return group && text.includes(query);
  });
  grid.replaceChildren();
  for (const recipe of visible) {
    const card = el('article', undefined, 'card');
    const top = el('div', undefined, 'card-top');
    top.append(el('p', recipe.label, 'eyebrow'), el('h3', recipe.name));
    const body = el('div', undefined, 'card-body');
    const open = el('button', 'Переглянути рецепт →', 'card-link');
    open.type = 'button';
    open.setAttribute('aria-label', `Переглянути рецепт: ${recipe.name}`);
    open.addEventListener('click', () => showRecipe(recipe));
    body.append(el('p', recipe.description, 'description'), el('p', `${recipe.time} хв · ${recipe.level}${favorites.has(recipe.id) ? ' · Збережено' : ''}`), open);
    card.append(top, body); grid.append(card);
  }
  document.querySelector('#count').textContent = `Знайдено: ${visible.length}`;
  document.querySelector('#empty').hidden = visible.length !== 0;
}
function showRecipe(recipe) {
  activeRecipe = recipe;
  document.querySelector('#dialog-title').textContent = recipe.name;
  const image = document.querySelector('#dialog-image');
  image.src = `img/${recipe.id}.webp`;
  image.alt = `Умовна ілюстрація: ${recipe.name}`;
  document.querySelector('#dialog-meta').textContent = `${recipe.time} хв · ${recipe.level} · Порцій: ${recipe.portions}`;
  document.querySelector('#ingredients').replaceChildren(...recipe.ingredients.map(s => el('li', s)));
  document.querySelector('#steps').replaceChildren(...recipe.steps.map(s => el('li', s)));
  updateSave(); dialog.showModal();
}
function updateSave() {
  const saved = favorites.has(activeRecipe.id);
  saveButton.textContent = saved ? 'Видалити зі збережених' : 'Зберегти рецепт';
  saveButton.setAttribute('aria-pressed', String(saved));
}
saveButton.addEventListener('click', () => {
  if (!activeRecipe) return;
  const id = activeRecipe.id;
  if (favorites.has(id)) favorites.delete(id); else favorites.add(id);
  try { localStorage.setItem(storageKey, JSON.stringify([...favorites])); } catch { /* Працюємо в межах поточної сесії. */ }
  updateSave();
});
dialog.addEventListener('close', render);
search.addEventListener('input', render);
chips.forEach(chip => chip.addEventListener('click', () => {
  category = chip.dataset.category;
  chips.forEach(c => c.setAttribute('aria-pressed', String(c === chip)));
  render();
}));
document.querySelector('#featured').addEventListener('click', () => showRecipe(recipes.find(r => r.id === 'pasta')));
// Зовнішня ідея: запит до TheMealDB, без передачі пошукових даних.
const randomButton = document.querySelector('#random');
const apiStatus = document.querySelector('#api-status');
const apiResult = document.querySelector('#api-result');
randomButton.addEventListener('click', async () => {
  randomButton.disabled = true;
  apiResult.hidden = true;
  apiResult.replaceChildren();
  apiStatus.textContent = 'Завантаження…';
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  try {
    const response = await fetch('https://www.themealdb.com/api/json/v1/1/random.php', { signal: controller.signal });
    if (!response.ok) throw new Error('HTTP ' + response.status);
    const data = await response.json();
    const meal = data.meals?.[0];
    if (!meal || !meal.strMeal || !/^\d+$/.test(String(meal.idMeal))) throw new Error('Немає даних');
    const link = el('a', 'Детальніше на TheMealDB');
    link.href = `https://www.themealdb.com/meal/${meal.idMeal}`;
    apiResult.append(el('h3', meal.strMeal), el('p', [meal.strCategory, meal.strArea].filter(Boolean).join(' · ')), link);
    apiStatus.textContent = 'Ідея з TheMealDB (назва мовою джерела).';
    apiResult.hidden = false;
  } catch {
    apiStatus.textContent = 'Не вдалося завантажити ідею. Спробуйте пізніше або оберіть локальний рецепт.';
  } finally { clearTimeout(timeout); randomButton.disabled = false; }
});
render();
