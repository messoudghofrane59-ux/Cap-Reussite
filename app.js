const STORAGE_KEY = 'cap-reussite-tasks-v1';
const form = document.querySelector('#task-form');
const taskList = document.querySelector('#task-list');
const emptyState = document.querySelector('#empty-state');
const filterButtons = [...document.querySelectorAll('.filter-button')];
let tasks = loadTasks();
let currentFilter = 'all';
let timerSeconds = 25 * 60;
let timerInterval = null;

function loadTasks() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}
function saveTasks() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}
function formatDate(dateString) {
  if (!dateString) return 'Sans échéance';
  const date = new Date(`${dateString}T12:00:00`);
  return new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short' }).format(date);
}
function updateStats() {
  const completed = tasks.filter(task => task.done).length;
  const progress = tasks.length ? Math.round((completed / tasks.length) * 100) : 0;
  document.querySelector('#stat-total').textContent = tasks.length;
  document.querySelector('#stat-done').textContent = completed;
  document.querySelector('#stat-progress').textContent = progress;
  document.querySelector('#progress-fill').style.width = `${progress}%`;
  const count = tasks.length;
  document.querySelector('#task-count').textContent = `${count} tâche${count === 1 ? '' : 's'}`;
}
function renderTasks() {
  taskList.replaceChildren();
  const visibleTasks = tasks.filter(task => currentFilter === 'all' || (currentFilter === 'done' ? task.done : !task.done));
  emptyState.classList.toggle('visible', visibleTasks.length === 0);
  if (tasks.length && visibleTasks.length === 0) {
    emptyState.querySelector('h3').textContent = currentFilter === 'done' ? 'Pas encore de tâche terminée' : 'Tout est à jour !';
    emptyState.querySelector('p').textContent = currentFilter === 'done' ? 'Les tâches terminées apparaîtront ici.' : 'Tu as terminé toutes tes tâches.';
  } else {
    emptyState.querySelector('h3').textContent = 'Ton planning est prêt';
    emptyState.querySelector('p').textContent = 'Ajoute une première tâche pour commencer.';
  }

  visibleTasks.forEach(task => {
    const item = document.createElement('article');
    item.className = `task-item${task.done ? ' completed' : ''}`;
    const checkbox = document.createElement('input');
    checkbox.className = 'task-check';
    checkbox.type = 'checkbox';
    checkbox.checked = task.done;
    checkbox.setAttribute('aria-label', `Terminer : ${task.title}`);
    checkbox.addEventListener('change', () => {
      task.done = checkbox.checked;
      saveTasks();
      renderTasks();
    });

    const main = document.createElement('div');
    main.className = 'task-main';
    const title = document.createElement('span');
    title.className = 'task-title';
    title.textContent = task.title;
    const meta = document.createElement('div');
    meta.className = 'task-meta';
    const subject = document.createElement('span');
    subject.textContent = task.subject;
    const separator = document.createElement('span');
    separator.textContent = '·';
    const date = document.createElement('span');
    date.textContent = formatDate(task.date);
    meta.append(subject, separator, date);
    if (task.priority === 'important') {
      const priority = document.createElement('span');
      priority.className = 'priority';
      priority.textContent = 'Importante';
      meta.append(priority);
    }
    main.append(title, meta);

    const actions = document.createElement('div');
    actions.className = 'task-actions';
    const remove = document.createElement('button');
    remove.className = 'task-action';
    remove.type = 'button';
    remove.textContent = '×';
    remove.setAttribute('aria-label', `Supprimer : ${task.title}`);
    remove.addEventListener('click', () => {
      tasks = tasks.filter(item => item.id !== task.id);
      saveTasks();
      renderTasks();
    });
    actions.append(remove);
    item.append(checkbox, main, actions);
    taskList.append(item);
  });
  updateStats();
}

form.addEventListener('submit', event => {
  event.preventDefault();
  const data = new FormData(form);
  const title = String(data.get('title') || '').trim();
  if (!title) return;
  tasks.unshift({
    id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
    title,
    subject: String(data.get('subject') || 'Général'),
    date: String(data.get('date') || ''),
    priority: String(data.get('priority') || 'normal'),
    done: false
  });
  saveTasks();
  form.reset();
  renderTasks();
  document.querySelector('#task-title').focus();
});

filterButtons.forEach(button => button.addEventListener('click', () => {
  currentFilter = button.dataset.filter;
  filterButtons.forEach(item => item.classList.toggle('active', item === button));
  renderTasks();
}));

document.querySelector('#today-label').textContent = new Intl.DateTimeFormat('fr-FR', {
  weekday: 'long', day: 'numeric', month: 'long'
}).format(new Date());

function updateTimerDisplay() {
  const minutes = Math.floor(timerSeconds / 60).toString().padStart(2, '0');
  const seconds = (timerSeconds % 60).toString().padStart(2, '0');
  document.querySelector('#timer-display').textContent = `${minutes}:${seconds}`;
}
document.querySelector('#timer-toggle').addEventListener('click', event => {
  const button = event.currentTarget;
  if (timerInterval) {
    clearInterval(timerInterval);
    timerInterval = null;
    button.textContent = 'Reprendre';
    return;
  }
  if (timerSeconds === 0) timerSeconds = 25 * 60;
  button.textContent = 'Pause';
  document.querySelector('#timer-message').textContent = 'Reste concentré·e, tu avances bien.';
  timerInterval = setInterval(() => {
    timerSeconds -= 1;
    updateTimerDisplay();
    if (timerSeconds <= 0) {
      clearInterval(timerInterval);
      timerInterval = null;
      button.textContent = 'Recommencer';
      document.querySelector('#timer-message').textContent = 'Bravo ! C’est le moment de faire une pause.';
    }
  }, 1000);
});
document.querySelector('#timer-reset').addEventListener('click', () => {
  clearInterval(timerInterval);
  timerInterval = null;
  timerSeconds = 25 * 60;
  updateTimerDisplay();
  document.querySelector('#timer-toggle').textContent = 'Démarrer';
  document.querySelector('#timer-message').textContent = 'Tu peux le faire, une minute à la fois.';
});

renderTasks();
updateTimerDisplay();
