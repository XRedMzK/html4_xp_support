/* TO-DO LIST XP - ES3 + jQuery */
(function ($) {
  var STORE_KEY = "app";
  var STORE_NAME = "todo_list_xp";

  var App = {
    data: null,
    currentUser: null,
    filter: "all",
    sort: "updated_desc",
    search: "",
    editingId: null,
    confirmId: null,
    modal: null
  };

  var Storage = {
    type: "",
    el: null,
    init: function () {
      if (window.localStorage) {
        this.type = "local";
        return;
      }
      var el = document.createElement("div");
      el.style.display = "none";
      if (el.addBehavior) {
        el.addBehavior("#default#userData");
        document.body.appendChild(el);
        this.el = el;
        this.type = "userData";
      } else {
        this.type = "cookie";
      }
    },
    get: function (key) {
      if (this.type === "local") {
        return window.localStorage.getItem(key) || "";
      }
      if (this.type === "userData") {
        try {
          this.el.load(STORE_NAME);
          return this.el.getAttribute(key) || "";
        } catch (e) {
          return "";
        }
      }
      return this.getCookie(key);
    },
    set: function (key, value) {
      if (this.type === "local") {
        window.localStorage.setItem(key, value);
        return;
      }
      if (this.type === "userData") {
        this.el.setAttribute(key, value);
        this.el.save(STORE_NAME);
        return;
      }
      this.setCookie(key, value, 365);
    },
    setCookie: function (name, value, days) {
      var expires = "";
      if (days) {
        var date = new Date();
        date.setTime(date.getTime() + (days * 24 * 60 * 60 * 1000));
        expires = "; expires=" + date.toGMTString();
      }
      document.cookie = name + "=" + escape(value) + expires + "; path=/";
    },
    getCookie: function (name) {
      var nameEq = name + "=";
      var ca = document.cookie.split(';');
      var i;
      for (i = 0; i < ca.length; i++) {
        var c = ca[i];
        while (c.charAt(0) === ' ') {
          c = c.substring(1, c.length);
        }
        if (c.indexOf(nameEq) === 0) {
          return unescape(c.substring(nameEq.length, c.length));
        }
      }
      return "";
    }
  };

  var Util = {
    trim: function (str) {
      return String(str).replace(/^\s+|\s+$/g, "");
    },
    esc: function (str) {
      var s = String(str);
      s = s.replace(/&/g, "&amp;");
      s = s.replace(/</g, "&lt;");
      s = s.replace(/>/g, "&gt;");
      s = s.replace(/\"/g, "&quot;");
      return s;
    },
    nl2br: function (str) {
      var s = Util.esc(str);
      s = s.replace(/\r\n/g, "<br>");
      s = s.replace(/\n/g, "<br>");
      s = s.replace(/\r/g, "<br>");
      return s;
    },
    lower: function (str) {
      return String(str).toLowerCase();
    },
    pad2: function (num) {
      return num < 10 ? "0" + num : String(num);
    },
    formatDate: function (ts) {
      var d = new Date(ts);
      var y = d.getFullYear();
      var m = Util.pad2(d.getMonth() + 1);
      var day = Util.pad2(d.getDate());
      var h = Util.pad2(d.getHours());
      var min = Util.pad2(d.getMinutes());
      return y + "-" + m + "-" + day + " " + h + ":" + min;
    },
    stringify: function (obj) {
      var t = typeof obj;
      if (obj === null) {
        return "null";
      }
      if (t === "string") {
        return '"' + Util.escapeString(obj) + '"';
      }
      if (t === "number" || t === "boolean") {
        return String(obj);
      }
      if (obj instanceof Array) {
        return Util.stringifyArray(obj);
      }
      if (t === "object") {
        return Util.stringifyObject(obj);
      }
      return "null";
    },
    escapeString: function (str) {
      var s = String(str);
      s = s.replace(/\\/g, "\\\\");
      s = s.replace(/\"/g, "\\\"");
      s = s.replace(/\r/g, "\\r");
      s = s.replace(/\n/g, "\\n");
      s = s.replace(/\t/g, "\\t");
      return s;
    },
    stringifyArray: function (arr) {
      var i;
      var out = [];
      for (i = 0; i < arr.length; i++) {
        out[out.length] = Util.stringify(arr[i]);
      }
      return "[" + out.join(",") + "]";
    },
    stringifyObject: function (obj) {
      var out = [];
      var k;
      for (k in obj) {
        if (Object.prototype.hasOwnProperty.call(obj, k)) {
          out[out.length] = Util.stringify(k) + ":" + Util.stringify(obj[k]);
        }
      }
      return "{" + out.join(",") + "}";
    },
    parse: function (str) {
      if (!str) {
        return null;
      }
      try {
        return eval("(" + str + ")");
      } catch (e) {
        return null;
      }
    }
  };

  function defaultData() {
    return {
      users: {},
      notes: {},
      lastUser: ""
    };
  }

  function loadData() {
    var raw = Storage.get(STORE_KEY);
    var data = Util.parse(raw);
    if (!data || !data.users) {
      return defaultData();
    }
    if (!data.notes) {
      data.notes = {};
    }
    if (!data.lastUser) {
      data.lastUser = "";
    }
    return data;
  }

  function saveData() {
    Storage.set(STORE_KEY, Util.stringify(App.data));
  }

  function bindEvents() {
    $("#tab-login").click(function (e) {
      e.preventDefault();
      switchAuthTab("login");
    });
    $("#tab-register").click(function (e) {
      e.preventDefault();
      switchAuthTab("register");
    });

    $("#form-login").submit(function (e) {
      e.preventDefault();
      handleLogin();
    });

    $("#form-register").submit(function (e) {
      e.preventDefault();
      handleRegister();
    });

    $("#logout").click(function (e) {
      e.preventDefault();
      handleLogout();
    });

    $("#btn-add").click(function (e) {
      e.preventDefault();
      openNoteModal(null);
    });

    $("#btn-toggle-all").click(function (e) {
      e.preventDefault();
      toggleAll();
    });

    $("#btn-clear-completed").click(function (e) {
      e.preventDefault();
      clearCompleted();
    });

    $("#modal-cancel").click(function () {
      closeModal();
    });

    $("#modal-form").submit(function (e) {
      e.preventDefault();
      saveNoteFromModal();
    });

    $("#confirm-ok").click(function () {
      deleteConfirmed();
    });

    $("#confirm-cancel").click(function () {
      closeModal();
    });

    $("#search").keyup(function () {
      App.search = Util.lower(Util.trim($(this).val()));
      renderList();
    });

    $("#sort").change(function () {
      App.sort = $(this).val();
      renderList();
    });

    $(".filter-link").click(function (e) {
      e.preventDefault();
      setFilter($(this).attr("rel"));
    });

    $("#note-list").on("click", ".note-edit", function (e) {
      e.preventDefault();
      var id = getNoteId($(this));
      var note = findNoteById(id);
      if (note) {
        openNoteModal(note);
      }
    });

    $("#note-list").on("click", ".note-delete", function (e) {
      e.preventDefault();
      var id = getNoteId($(this));
      openConfirm(id);
    });

    $("#note-list").on("click", ".note-toggle", function () {
      var id = getNoteId($(this));
      toggleNote(id);
    });

    $(window).resize(function () {
      syncLayout();
      syncModal();
    });

    $(window).scroll(function () {
      syncModal();
    });

    $(document).keydown(function (e) {
      e = e || window.event;
      if (e.keyCode === 27) {
        closeModal();
      }
    });
  }

  function switchAuthTab(mode) {
    if (mode === "login") {
      $("#tab-login").addClass("active");
      $("#tab-register").removeClass("active");
      $("#form-login").removeClass("hidden");
      $("#form-register").addClass("hidden");
      $("#login-msg").text("");
    } else {
      $("#tab-register").addClass("active");
      $("#tab-login").removeClass("active");
      $("#form-register").removeClass("hidden");
      $("#form-login").addClass("hidden");
      $("#register-msg").text("");
    }
  }

  function showAuthView() {
    $("#view-auth").removeClass("hidden");
    $("#view-app").addClass("hidden");
  }

  function showAppView() {
    $("#view-auth").addClass("hidden");
    $("#view-app").removeClass("hidden");
    resetViewState();
  }

  function resetViewState() {
    App.filter = "all";
    App.sort = "updated_desc";
    App.search = "";
    $("#search").val("");
    $("#sort").val("updated_desc");
    setFilter("all");
  }

  function handleRegister() {
    var nick = Util.trim($("#reg-nick").val());
    var pass = Util.trim($("#reg-pass").val());
    var pass2 = Util.trim($("#reg-pass2").val());
    var msg = "";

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
      $("#register-msg").text(msg);
      return;
    }

    App.data.users[nick] = {
      password: pass,
      createdAt: new Date().getTime()
    };
    App.data.notes[nick] = [];
    App.data.lastUser = nick;
    saveData();
    setCurrentUser(nick);
    showAppView();
  }

  function handleLogin() {
    var nick = Util.trim($("#login-nick").val());
    var pass = Util.trim($("#login-pass").val());
    if (!nick || !pass) {
      $("#login-msg").text("Введите ник и пароль.");
      return;
    }
    var user = App.data.users[nick];
    if (!user || user.password !== pass) {
      $("#login-msg").text("Неверный ник или пароль.");
      return;
    }
    if ($("#login-remember").attr("checked")) {
      App.data.lastUser = nick;
    } else {
      App.data.lastUser = "";
    }
    saveData();
    setCurrentUser(nick);
    showAppView();
  }

  function handleLogout() {
    App.currentUser = null;
    $("#login-pass").val("");
    showAuthView();
  }

  function setCurrentUser(nick) {
    App.currentUser = nick;
    $("#user-name").text(nick);
  }

  function getUserNotes() {
    if (!App.data.notes[App.currentUser]) {
      App.data.notes[App.currentUser] = [];
    }
    return App.data.notes[App.currentUser];
  }

  function openNoteModal(note) {
    App.editingId = note ? note.id : null;
    $("#modal-note-title").text(note ? "Редактировать заметку" : "Новая заметка");
    $("#note-title").val(note ? note.title : "");
    $("#note-body").val(note ? note.body : "");
    $("#note-priority").val(note ? note.priority : "normal");
    $("#note-due").val(note ? note.due : "");
    $("#note-msg").text("");
    showModal($("#modal-note"));
  }

  function saveNoteFromModal() {
    var title = Util.trim($("#note-title").val());
    var body = Util.trim($("#note-body").val());
    var priority = $("#note-priority").val();
    var due = Util.trim($("#note-due").val());

    if (!title) {
      $("#note-msg").text("Название обязательно.");
      return;
    }
    if (due && !/^\d{4}-\d{2}-\d{2}$/.test(due)) {
      $("#note-msg").text("Срок должен быть в формате ГГГГ-ММ-ДД.");
      return;
    }

    if (App.editingId) {
      updateNote(App.editingId, title, body, priority, due);
    } else {
      addNote(title, body, priority, due);
    }
    closeModal();
  }

  function addNote(title, body, priority, due) {
    var list = getUserNotes();
    var now = new Date().getTime();
    list[list.length] = {
      id: generateId(),
      title: title,
      body: body,
      priority: priority,
      due: due,
      completed: false,
      createdAt: now,
      updatedAt: now
    };
    saveData();
    renderList();
  }

  function updateNote(id, title, body, priority, due) {
    var list = getUserNotes();
    var i;
    for (i = 0; i < list.length; i++) {
      if (list[i].id === id) {
        list[i].title = title;
        list[i].body = body;
        list[i].priority = priority;
        list[i].due = due;
        list[i].updatedAt = new Date().getTime();
        break;
      }
    }
    saveData();
    renderList();
  }

  function openConfirm(id) {
    App.confirmId = id;
    showModal($("#modal-confirm"));
  }

  function deleteConfirmed() {
    if (!App.confirmId) {
      closeModal();
      return;
    }
    deleteNote(App.confirmId);
    App.confirmId = null;
    closeModal();
  }

  function deleteNote(id) {
    var list = getUserNotes();
    var out = [];
    var i;
    for (i = 0; i < list.length; i++) {
      if (list[i].id !== id) {
        out[out.length] = list[i];
      }
    }
    App.data.notes[App.currentUser] = out;
    saveData();
    renderList();
  }

  function toggleNote(id) {
    var list = getUserNotes();
    var i;
    for (i = 0; i < list.length; i++) {
      if (list[i].id === id) {
        list[i].completed = !list[i].completed;
        list[i].updatedAt = new Date().getTime();
        break;
      }
    }
    saveData();
    renderList();
  }

  function toggleAll() {
    var list = getUserNotes();
    var i;
    var hasOpen = false;
    for (i = 0; i < list.length; i++) {
      if (!list[i].completed) {
        hasOpen = true;
        break;
      }
    }
    for (i = 0; i < list.length; i++) {
      list[i].completed = hasOpen;
      list[i].updatedAt = new Date().getTime();
    }
    saveData();
    renderList();
  }

  function clearCompleted() {
    var list = getUserNotes();
    var out = [];
    var i;
    for (i = 0; i < list.length; i++) {
      if (!list[i].completed) {
        out[out.length] = list[i];
      }
    }
    App.data.notes[App.currentUser] = out;
    saveData();
    renderList();
  }

  function setFilter(value) {
    App.filter = value;
    $(".filter-link").removeClass("active");
    $(".filter-link").each(function () {
      if ($(this).attr("rel") === value) {
        $(this).addClass("active");
      }
    });
    renderList();
  }

  function renderList() {
    if (!App.currentUser) {
      return;
    }
    var list = getUserNotes();
    var filtered = [];
    var i;
    for (i = 0; i < list.length; i++) {
      var note = list[i];
      if (App.filter === "active" && note.completed) {
        continue;
      }
      if (App.filter === "completed" && !note.completed) {
        continue;
      }
      if (App.search) {
        var text = Util.lower(note.title + " " + note.body);
        if (text.indexOf(App.search) === -1) {
          continue;
        }
      }
      filtered[filtered.length] = note;
    }

    filtered.sort(compareNotes);

    var html = [];
    for (i = 0; i < filtered.length; i++) {
      html[html.length] = buildNoteHtml(filtered[i]);
    }

    $("#note-list").html(html.join(""));
    if (html.length === 0) {
      $("#empty-state").removeClass("hidden");
    } else {
      $("#empty-state").addClass("hidden");
    }
    updateStats();
  }

  function compareNotes(a, b) {
    if (App.sort === "updated_desc") {
      return b.updatedAt - a.updatedAt;
    }
    if (App.sort === "updated_asc") {
      return a.updatedAt - b.updatedAt;
    }
    if (App.sort === "title_asc") {
      var ta = Util.lower(a.title);
      var tb = Util.lower(b.title);
      if (ta > tb) {
        return 1;
      }
      if (ta < tb) {
        return -1;
      }
      return 0;
    }
    if (App.sort === "title_desc") {
      var tda = Util.lower(a.title);
      var tdb = Util.lower(b.title);
      if (tda > tdb) {
        return -1;
      }
      if (tda < tdb) {
        return 1;
      }
      return 0;
    }
    return 0;
  }

  function buildNoteHtml(note) {
    var title = Util.esc(note.title);
    var body = Util.nl2br(note.body);
    var due = note.due ? Util.esc(note.due) : "-";
    var priority = note.priority || "normal";
    var label = "Обычный";
    if (priority === "low") {
      label = "Низкий";
    } else if (priority === "high") {
      label = "Высокий";
    }
    var cls = "note-item" + (note.completed ? " done" : "");
    var html = "";
    html += '<li class="' + cls + '" id="note-' + note.id + '">';
    html += '<div class="note-check"><input type="checkbox" class="note-toggle"';
    if (note.completed) {
      html += ' checked="checked"';
    }
    html += '></div>';
    html += '<div class="note-main">';
    html += '<div class="note-title">' + title + ' <span class="badge ' + priority + '">' + label + '</span></div>';
    html += '<div class="note-meta">Обновлено: ' + Util.formatDate(note.updatedAt) + ' | Срок: ' + due + '</div>';
    html += '<div class="note-body">' + body + '</div>';
    html += '</div>';
    html += '<div class="note-actions">';
    html += '<a href="#" class="note-edit">Править</a>';
    html += '<a href="#" class="note-delete">Удалить</a>';
    html += '</div>';
    html += '<div class="clear"></div>';
    html += '</li>';
    return html;
  }

  function updateStats() {
    if (!App.currentUser) {
      return;
    }
    var list = getUserNotes();
    var total = list.length;
    var done = 0;
    var i;
    for (i = 0; i < list.length; i++) {
      if (list[i].completed) {
        done++;
      }
    }
    var left = total - done;
    $("#count-total").text(total);
    $("#count-done").text(done);
    $("#count-left").text(left);
    var percent = total ? Math.round((done * 100) / total) : 0;
    $("#progress-bar").css("width", percent + "%");
    $("#progress-text").text(percent + "%");
  }

  function generateId() {
    return "n" + new Date().getTime() + "_" + Math.floor(Math.random() * 10000);
  }

  function getNoteId($el) {
    var $li = $el.closest("li");
    var id = $li.attr("id");
    if (!id) {
      return "";
    }
    return id.replace(/^note-/, "");
  }

  function findNoteById(id) {
    var list = getUserNotes();
    var i;
    for (i = 0; i < list.length; i++) {
      if (list[i].id === id) {
        return list[i];
      }
    }
    return null;
  }

  function syncLayout() {
    var w = $(window).width();
    if (w < 760) {
      $(document.body).addClass("narrow");
    } else {
      $(document.body).removeClass("narrow");
    }
  }

  function showModal($modal) {
    App.modal = $modal;
    syncMask();
    $modal.show();
    $("#modal-mask").show();
    $("#modal-shim").show();
    centerModal($modal);
  }

  function closeModal() {
    if (App.modal) {
      App.modal.hide();
      App.modal = null;
    }
    $("#modal-mask").hide();
    $("#modal-shim").hide();
    $("#note-msg").text("");
  }

  function syncMask() {
    var doc = $(document);
    var w = Math.max(doc.width(), $(window).width());
    var h = Math.max(doc.height(), $(window).height());
    $("#modal-mask").css({
      width: w,
      height: h
    });
    $("#modal-shim").css({
      width: w,
      height: h
    });
  }

  function centerModal($modal) {
    var win = $(window);
    var top = win.scrollTop() + (win.height() - $modal.outerHeight()) / 2;
    var left = win.scrollLeft() + (win.width() - $modal.outerWidth()) / 2;
    if (top < 20) {
      top = 20;
    }
    if (left < 20) {
      left = 20;
    }
    $modal.css({
      top: top,
      left: left
    });
  }

  function syncModal() {
    if (App.modal) {
      syncMask();
      centerModal(App.modal);
    }
  }

  $(function () {
    Storage.init();
    App.data = loadData();
    bindEvents();

    if (App.data.lastUser && App.data.users[App.data.lastUser]) {
      $("#login-nick").val(App.data.lastUser);
      $("#login-remember").attr("checked", "checked");
    }

    switchAuthTab("login");
    showAuthView();
    syncLayout();
  });
})(jQuery);
