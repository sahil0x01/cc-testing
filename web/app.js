(function () {
  'use strict';

  // API_BASE: in production the nginx proxy forwards /api to the backend.
  // In development, change this to http://localhost:8080 (or set data-api-base
  // on the <main> element).
  var main = document.querySelector('.app');
  var API_BASE = main ? main.getAttribute('data-api-base') || '/api' : '/api';

  var form = document.getElementById('new-todo-form');
  var input = document.getElementById('new-todo-input');
  var list = document.getElementById('todo-list');
  var emptyState = document.getElementById('empty-state');
  var countEl = document.getElementById('todo-count');
  var progressFill = document.getElementById('progress-fill');
  var progressLabel = document.getElementById('progress-label');
  var progressBar = document.getElementById('progress-bar');
  var errorBanner = document.getElementById('error-banner');

  var todos = [];

  /* ---------- api helpers ---------- */

  function apiUrl(path) {
    return API_BASE + path;
  }

  function showError(msg) {
    if (msg) {
      errorBanner.textContent = msg;
      errorBanner.hidden = false;
    } else {
      errorBanner.hidden = true;
    }
  }

  async function apiFetch(method, path, body) {
    var opts = {
      method: method,
      headers: { 'Accept': 'application/json' },
    };
    if (body !== undefined) {
      opts.headers['Content-Type'] = 'application/json';
      opts.body = JSON.stringify(body);
    }
    var res = await fetch(apiUrl(path), opts);
    if (res.status === 204) return null; // No Content
    var data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Request failed');
    }
    return data;
  }

  /* ---------- crud ---------- */

  async function loadTodos() {
    try {
      todos = (await apiFetch('GET', '/todos')) || [];
      showError(null);
    } catch (err) {
      showError('Failed to load todos: ' + err.message);
      todos = [];
    }
    render();
  }

  async function addTodo(text) {
    text = (text || '').trim();
    if (!text) return;
    try {
      var todo = await apiFetch('POST', '/todos', { text: text });
      todos.push(todo);
      showError(null);
      render();
    } catch (err) {
      showError('Failed to add todo: ' + err.message);
    }
  }

  async function toggleTodo(id) {
    try {
      var toggled = await apiFetch('PATCH', '/todos/' + encodeURIComponent(id) + '/toggle');
      if (toggled) {
        for (var i = 0; i < todos.length; i++) {
          if (todos[i].id === id) {
            todos[i].done = toggled.done;
            break;
          }
        }
      }
      showError(null);
      render();
    } catch (err) {
      showError('Failed to toggle todo: ' + err.message);
    }
  }

  async function deleteTodo(id) {
    try {
      await apiFetch('DELETE', '/todos/' + encodeURIComponent(id));
      todos = todos.filter(function (t) { return t.id !== id; });
      showError(null);
      render();
    } catch (err) {
      showError('Failed to delete todo: ' + err.message);
    }
  }

  /* ---------- progress ---------- */

  function updateProgress() {
    var total = todos.length;
    var done = 0;
    for (var i = 0; i < todos.length; i++) {
      if (todos[i].done) done++;
    }
    var pct = total === 0 ? 0 : Math.round(done / total * 100);
    progressFill.style.width = pct + '%';
    progressLabel.textContent = done + ' of ' + total + ' done';
    progressBar.setAttribute('aria-valuemax', '' + total);
    progressBar.setAttribute('aria-valuenow', '' + done);
  }

  /* ---------- rendering ---------- */

  function makeButton(label, className, onClick) {
    var button = document.createElement('button');
    button.type = 'button';
    button.className = className;
    button.textContent = label;
    button.addEventListener('click', onClick);
    return button;
  }

  function renderItem(todo) {
    var item = document.createElement('li');
    item.className = 'todo' + (todo.done ? ' done' : '');
    item.dataset.id = todo.id;

    var checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.className = 'todo-checkbox';
    checkbox.checked = todo.done;
    checkbox.setAttribute('aria-label', 'Mark "' + todo.text + '" as ' + (todo.done ? 'not done' : 'done'));
    checkbox.addEventListener('change', function () {
      toggleTodo(todo.id);
    });

    var text = document.createElement('span');
    text.className = 'todo-text';
    text.textContent = todo.text;

    var actions = document.createElement('div');
    actions.className = 'todo-actions';
    actions.appendChild(
      makeButton('Delete', 'btn btn-danger', function () {
        deleteTodo(todo.id);
      })
    );

    item.appendChild(checkbox);
    item.appendChild(text);
    item.appendChild(actions);
    return item;
  }

  function render() {
    list.textContent = '';
    for (var i = 0; i < todos.length; i++) {
      var item = renderItem(todos[i]);
      if (i === todos.length - 1) item.classList.add('is-last');
      list.appendChild(item);
    }

    updateProgress();

    emptyState.textContent = 'Nothing to do yet.';
    emptyState.hidden = todos.length > 0;

    var remaining = 0;
    for (var j = 0; j < todos.length; j++) {
      if (!todos[j].done) remaining++;
    }
    countEl.textContent = todos.length === 0 ? '' : remaining + ' of ' + todos.length + ' left';
  }

  /* ---------- events ---------- */

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    addTodo(input.value);
    input.value = '';
    input.focus();
  });

  /* ---------- init ---------- */

  loadTodos();
})();