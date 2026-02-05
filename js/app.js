/* TO-DO LIST XP - ES2026 */
const STORE_KEY = "app";

const App = {
  data: null,
  currentUser: null,
  filter: "all",
  sort: "updated_desc",
  search: "",
  editingId: null,
  confirmId: null,
  modal: null,
  lastFocus: null
};

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

const dom = {
  viewAuth: $("#view-auth"),
  viewApp: $("#view-app"),
  tabLogin: $("#tab-login"),
  tabRegister: $("#tab-register"),
  formLogin: $("#form-login"),
  formRegister: $("#form-register"),
  loginNick: $("#login-nick"),
  loginPass: $("#login-pass"),
  loginRemember: $("#login-remember"),
  loginMsg: $("#login-msg"),
  regNick: $("#reg-nick"),
  regPass: $("#reg-pass"),
  regPass2: $("#reg-pass2"),
  registerMsg: $("#register-msg"),
  logout: $("#logout"),
  userName: $("#user-name"),
  btnAdd: $("#btn-add"),
  btnToggleAll: $("#btn-toggle-all"),
  btnClearCompleted: $("#btn-clear-completed"),
  search: $("#search"),
  sort: $("#sort"),
  filterLinks: $$(".filter-link"),
  noteList: $("#note-list"),
  emptyState: $("#empty-state"),
  countTotal: $("#count-total"),
  countDone: $("#count-done"),
  countLeft: $("#count-left"),
  progressBar: $("#progress-bar"),
  progressText: $("#progress-text"),
  modalMask: $("#modal-mask"),
  modalNote: $("#modal-note"),
  modalConfirm: $("#modal-confirm"),
  modalNoteTitle: $("#modal-note-title"),
  modalForm: $("#modal-form"),
  noteTitle: $("#note-title"),
  noteBody: $("#note-body"),
  notePriority: $("#note-priority"),
  noteDue: $("#note-due"),
  noteMsg: $("#note-msg"),
  modalCancel: $("#modal-cancel"),
  confirmOk: $("#confirm-ok"),
  confirmCancel: $("#confirm-cancel")
};

const trim = (value) => String(value ?? "").trim();
const lower = (value) => trim(value).toLowerCase();

const pad2 = (num) => String(num).padStart(2, "0");
const formatDate = (ts) => {
  const d = new Date(ts);
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
};

const defaultData = () => ({
  users: {},
  notes: {},
  lastUser: ""
});

const normalizeData = (data) => {
  if (!data || typeof data !== "object") {
    return defaultData();
  }
  return {
    users: data.users ?? {},
    notes: data.notes ?? {},
    lastUser: data.lastUser ?? ""
  };
};

const legacyParse = (raw) => {
  try {
    return Function(`"use strict"; return (${raw});`)();
  } catch (err) {
    return null;
  }
};

const loadData = () => {
  const raw = localStorage.getItem(STORE_KEY);
  if (!raw) {
    return defaultData();
  }
  try {
    return normalizeData(JSON.parse(raw));
  } catch (err) {
    const legacy = legacyParse(raw);
    return legacy ? normalizeData(legacy) : defaultData();
  }
};

const saveData = () => {
  localStorage.setItem(STORE_KEY, JSON.stringify(App.data));
};

const setCurrentUser = (nick) => {
  App.currentUser = nick;
  dom.userName.textContent = nick;
};

const getUserNotes = () => {
  if (!App.data.notes[App.currentUser]) {
    App.data.notes[App.currentUser] = [];
  }
  return App.data.notes[App.currentUser];
};

const switchAuthTab = (mode) => {
  const isLogin = mode === "login";
  dom.tabLogin.classList.toggle("active", isLogin);
  dom.tabRegister.classList.toggle("active", !isLogin);
  dom.tabLogin.setAttribute("aria-selected", String(isLogin));
  dom.tabRegister.setAttribute("aria-selected", String(!isLogin));
  dom.formLogin.classList.toggle("hidden", !isLogin);
  dom.formRegister.classList.toggle("hidden", isLogin);
  dom.loginMsg.textContent = "";
  dom.registerMsg.textContent = "";
};

const showAuthView = () => {
  dom.viewAuth.classList.remove("hidden");
  dom.viewApp.classList.add("hidden");
};

const showAppView = () => {
  dom.viewAuth.classList.add("hidden");
  dom.viewApp.classList.remove("hidden");
  resetViewState();
};

const resetViewState = () => {
  App.filter = "all";
  App.sort = "updated_desc";
  App.search = "";
  dom.search.value = "";
  dom.sort.value = "updated_desc";
  setFilter("all");
};

const handleRegister = () => {
  const nick = trim(dom.regNick.value);
  const pass = trim(dom.regPass.value);
  const pass2 = trim(dom.regPass2.value);
  let msg = "";

  if (!/^[a-zA-Z0-9_]{3,24}$/.test(nick)) {
    msg = "Ник должен быть 3-24 символа (буквы, цифры, подчёркивание).";
  } else if (pass.length < 4) {
    msg = "Пароль должен быть не короче 4 символов.";
  } else if (pass !== pass2) {
    msg = "Пароли не совпадают.";
  } else if (App.data.users[nick]) {
    msg = "Такой ник уже существует.";
  }

  if (msg) {
    dom.registerMsg.textContent = msg;
    return;
  }

  App.data.users[nick] = {
    password: pass,
    createdAt: Date.now()
  };
  App.data.notes[nick] = [];
  App.data.lastUser = nick;
  saveData();
  setCurrentUser(nick);
  showAppView();
};

const handleLogin = () => {
  const nick = trim(dom.loginNick.value);
  const pass = trim(dom.loginPass.value);
  if (!nick || !pass) {
    dom.loginMsg.textContent = "Введите ник и пароль.";
    return;
  }
  const user = App.data.users[nick];
  if (!user || user.password !== pass) {
    dom.loginMsg.textContent = "Неверный ник или пароль.";
    return;
  }
  App.data.lastUser = dom.loginRemember.checked ? nick : "";
  saveData();
  setCurrentUser(nick);
  showAppView();
};

const handleLogout = () => {
  App.currentUser = null;
  dom.loginPass.value = "";
  showAuthView();
};

const openNoteModal = (note) => {
  App.editingId = note ? note.id : null;
  dom.modalNoteTitle.textContent = note ? "Редактировать заметку" : "Новая заметка";
  dom.noteTitle.value = note ? note.title : "";
  dom.noteBody.value = note ? note.body : "";
  dom.notePriority.value = note ? note.priority : "normal";
  dom.noteDue.value = note ? note.due : "";
  dom.noteMsg.textContent = "";
  showModal(dom.modalNote);
};

const saveNoteFromModal = () => {
  const title = trim(dom.noteTitle.value);
  const body = trim(dom.noteBody.value);
  const priority = dom.notePriority.value;
  const due = trim(dom.noteDue.value);

  if (!title) {
    dom.noteMsg.textContent = "Название обязательно.";
    return;
  }
  if (due && !/^\d{4}-\d{2}-\d{2}$/.test(due)) {
    dom.noteMsg.textContent = "Срок должен быть в формате ГГГГ-ММ-ДД.";
    return;
  }

  if (App.editingId) {
    updateNote(App.editingId, title, body, priority, due);
  } else {
    addNote(title, body, priority, due);
  }
  closeModal();
};

const generateId = () => {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return `n_${crypto.randomUUID()}`;
  }
  return `n${Date.now()}_${Math.floor(Math.random() * 10000)}`;
};

const addNote = (title, body, priority, due) => {
  const list = getUserNotes();
  const now = Date.now();
  list.push({
    id: generateId(),
    title,
    body,
    priority,
    due,
    completed: false,
    createdAt: now,
    updatedAt: now
  });
  saveData();
  renderList();
};

const updateNote = (id, title, body, priority, due) => {
  const list = getUserNotes();
  const note = list.find((item) => item.id === id);
  if (!note) {
    return;
  }
  note.title = title;
  note.body = body;
  note.priority = priority;
  note.due = due;
  note.updatedAt = Date.now();
  saveData();
  renderList();
};

const openConfirm = (id) => {
  App.confirmId = id;
  showModal(dom.modalConfirm);
};

const deleteConfirmed = () => {
  if (!App.confirmId) {
    closeModal();
    return;
  }
  deleteNote(App.confirmId);
  App.confirmId = null;
  closeModal();
};

const deleteNote = (id) => {
  const list = getUserNotes();
  App.data.notes[App.currentUser] = list.filter((item) => item.id !== id);
  saveData();
  renderList();
};

const toggleNote = (id) => {
  const list = getUserNotes();
  const note = list.find((item) => item.id === id);
  if (!note) {
    return;
  }
  note.completed = !note.completed;
  note.updatedAt = Date.now();
  saveData();
  renderList();
};

const toggleAll = () => {
  const list = getUserNotes();
  const hasOpen = list.some((item) => !item.completed);
  list.forEach((item) => {
    item.completed = hasOpen;
    item.updatedAt = Date.now();
  });
  saveData();
  renderList();
};

const clearCompleted = () => {
  const list = getUserNotes();
  App.data.notes[App.currentUser] = list.filter((item) => !item.completed);
  saveData();
  renderList();
};

const setFilter = (value) => {
  App.filter = value;
  dom.filterLinks.forEach((btn) => {
    const target = btn.dataset.filter || btn.getAttribute("rel");
    const isActive = target === value;
    btn.classList.toggle("active", isActive);
    btn.setAttribute("aria-pressed", String(isActive));
  });
  renderList();
};

const compareNotes = (a, b) => {
  if (App.sort === "updated_desc") {
    return b.updatedAt - a.updatedAt;
  }
  if (App.sort === "updated_asc") {
    return a.updatedAt - b.updatedAt;
  }
  if (App.sort === "title_asc") {
    return lower(a.title) > lower(b.title) ? 1 : -1;
  }
  if (App.sort === "title_desc") {
    return lower(a.title) < lower(b.title) ? 1 : -1;
  }
  return 0;
};

const getNoteId = (element) => {
  const li = element.closest("li");
  if (!li) {
    return "";
  }
  if (li.dataset.noteId) {
    return li.dataset.noteId;
  }
  if (li.id) {
    return li.id.replace(/^note-/, "");
  }
  return "";
};

const buildNoteElement = (note) => {
  const priority = note.priority || "normal";
  const label = priority === "low" ? "Низкий" : priority === "high" ? "Высокий" : "Обычный";

  const li = document.createElement("li");
  li.className = `note-item${note.completed ? " done" : ""}`;
  li.id = `note-${note.id}`;
  li.dataset.noteId = note.id;

  const checkWrap = document.createElement("label");
  checkWrap.className = "note-check";
  const checkbox = document.createElement("input");
  checkbox.type = "checkbox";
  checkbox.className = "note-toggle";
  checkbox.checked = note.completed;
  checkbox.setAttribute("aria-label", "Отметить выполненной");
  checkWrap.appendChild(checkbox);

  const main = document.createElement("div");
  main.className = "note-main";

  const title = document.createElement("div");
  title.className = "note-title";
  title.textContent = note.title;

  const badge = document.createElement("span");
  badge.className = `badge ${priority}`;
  badge.textContent = label;
  title.appendChild(badge);

  const meta = document.createElement("div");
  meta.className = "note-meta";
  const updated = document.createElement("span");
  updated.className = "meta-chip";
  updated.textContent = `Обновлено: ${formatDate(note.updatedAt)}`;
  const due = document.createElement("span");
  due.className = "meta-chip";
  due.textContent = `Срок: ${note.due || "—"}`;
  meta.append(updated, due);

  const body = document.createElement("div");
  body.className = "note-body";
  body.textContent = note.body || "";

  main.append(title, meta, body);

  const actions = document.createElement("div");
  actions.className = "note-actions";

  const editBtn = document.createElement("button");
  editBtn.type = "button";
  editBtn.className = "note-edit";
  editBtn.textContent = "Править";

  const deleteBtn = document.createElement("button");
  deleteBtn.type = "button";
  deleteBtn.className = "note-delete";
  deleteBtn.textContent = "Удалить";

  actions.append(editBtn, deleteBtn);

  li.append(checkWrap, main, actions);
  return li;
};

const renderList = () => {
  if (!App.currentUser) {
    return;
  }
  const list = getUserNotes();
  const filtered = list.filter((note) => {
    if (App.filter === "active" && note.completed) {
      return false;
    }
    if (App.filter === "completed" && !note.completed) {
      return false;
    }
    if (App.search) {
      const text = lower(`${note.title} ${note.body}`);
      if (!text.includes(App.search)) {
        return false;
      }
    }
    return true;
  });

  filtered.sort(compareNotes);

  const fragment = document.createDocumentFragment();
  filtered.forEach((note) => fragment.appendChild(buildNoteElement(note)));
  dom.noteList.replaceChildren(fragment);

  dom.emptyState.classList.toggle("hidden", filtered.length > 0);
  updateStats();
};

const updateStats = () => {
  const list = getUserNotes();
  const total = list.length;
  const done = list.filter((item) => item.completed).length;
  const left = total - done;
  dom.countTotal.textContent = total;
  dom.countDone.textContent = done;
  dom.countLeft.textContent = left;
  const percent = total ? Math.round((done * 100) / total) : 0;
  dom.progressBar.style.width = `${percent}%`;
  dom.progressText.textContent = `${percent}%`;
};

const showModal = (modal) => {
  App.modal = modal;
  App.lastFocus = document.activeElement;
  document.body.classList.add("modal-open");
  dom.modalMask.classList.remove("hidden");
  modal.classList.remove("hidden");
  const focusTarget = modal.querySelector("input, textarea, select, button");
  if (focusTarget) {
    focusTarget.focus();
  }
};

const closeModal = () => {
  if (!App.modal) {
    return;
  }
  const wasConfirm = App.modal === dom.modalConfirm;
  const wasNote = App.modal === dom.modalNote;
  App.modal.classList.add("hidden");
  App.modal = null;
  dom.modalMask.classList.add("hidden");
  document.body.classList.remove("modal-open");
  dom.noteMsg.textContent = "";
  if (wasConfirm) {
    App.confirmId = null;
  }
  if (wasNote) {
    App.editingId = null;
  }
  if (App.lastFocus && typeof App.lastFocus.focus === "function") {
    App.lastFocus.focus();
  }
};

const bindEvents = () => {
  dom.tabLogin.addEventListener("click", () => switchAuthTab("login"));
  dom.tabRegister.addEventListener("click", () => switchAuthTab("register"));

  dom.formLogin.addEventListener("submit", (event) => {
    event.preventDefault();
    handleLogin();
  });

  dom.formRegister.addEventListener("submit", (event) => {
    event.preventDefault();
    handleRegister();
  });

  dom.logout.addEventListener("click", (event) => {
    event.preventDefault();
    handleLogout();
  });

  dom.btnAdd.addEventListener("click", (event) => {
    event.preventDefault();
    openNoteModal(null);
  });

  dom.btnToggleAll.addEventListener("click", (event) => {
    event.preventDefault();
    toggleAll();
  });

  dom.btnClearCompleted.addEventListener("click", (event) => {
    event.preventDefault();
    clearCompleted();
  });

  dom.modalCancel.addEventListener("click", () => closeModal());

  dom.modalForm.addEventListener("submit", (event) => {
    event.preventDefault();
    saveNoteFromModal();
  });

  dom.confirmOk.addEventListener("click", () => deleteConfirmed());
  dom.confirmCancel.addEventListener("click", () => closeModal());

  dom.search.addEventListener("input", () => {
    App.search = lower(dom.search.value);
    renderList();
  });

  dom.sort.addEventListener("change", () => {
    App.sort = dom.sort.value;
    renderList();
  });

  dom.filterLinks.forEach((btn) => {
    btn.addEventListener("click", () => {
      const value = btn.dataset.filter || btn.getAttribute("rel");
      if (value) {
        setFilter(value);
      }
    });
  });

  dom.noteList.addEventListener("click", (event) => {
    const editBtn = event.target.closest(".note-edit");
    const deleteBtn = event.target.closest(".note-delete");
    if (editBtn) {
      const id = getNoteId(editBtn);
      const note = getUserNotes().find((item) => item.id === id);
      if (note) {
        openNoteModal(note);
      }
      return;
    }
    if (deleteBtn) {
      const id = getNoteId(deleteBtn);
      if (id) {
        openConfirm(id);
      }
    }
  });

  dom.noteList.addEventListener("change", (event) => {
    if (event.target.matches(".note-toggle")) {
      const id = getNoteId(event.target);
      if (id) {
        toggleNote(id);
      }
    }
  });

  dom.modalMask.addEventListener("click", () => closeModal());

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      closeModal();
    }
  });
};

const init = () => {
  App.data = loadData();
  bindEvents();

  if (App.data.lastUser && App.data.users[App.data.lastUser]) {
    dom.loginNick.value = App.data.lastUser;
    dom.loginRemember.checked = true;
  }

  switchAuthTab("login");
  showAuthView();
};

document.addEventListener("DOMContentLoaded", init);
