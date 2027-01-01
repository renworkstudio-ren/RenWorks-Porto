(function () {
  'use strict';

  /* ============ CONSTANTS ============ */
  var OWNER = { username: 'Daren', password: 'renworksstudio' };
  var DATA_KEY = 'renworks.data.v1';
  var THEME_KEY = 'renworks.theme.v1';
  var SESSION_KEY = 'renworks.session.v1';
  var PAGE = document.body.getAttribute('data-page') || 'welcome';

  /* ============ HELPERS ============ */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function uid() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }

  function normalizeLink(raw) {
    var u = String(raw == null ? '' : raw).trim();
    if (!u) return '';
    if (/^(https?:\/\/|mailto:)/i.test(u)) return u;
    if (/^\/\//.test(u)) return 'https:' + u;
    return 'https://' + u.replace(/^\/+/, '');
  }

  function initialFor(text) {
    var t = String(text || '').trim();
    return t ? t.charAt(0).toUpperCase() : 'R';
  }

  /* ============ DATA ============ */
  function seedData() {
    return {
      sections: [
        { id: 'sec-web', name: 'Web Development' },
        { id: 'sec-apps', name: 'Apps' },
        { id: 'sec-design', name: 'Design' },
        { id: 'sec-games', name: 'Games' }
      ],
      projects: [
        {
          id: 'prj-nebula',
          title: 'Nebula Landing Page',
          sectionId: 'sec-web',
          description: 'A responsive product landing page with smooth motion and a clean component system.\nThis is a placeholder. Edit or delete it in the Creator Access dashboard.',
          tags: ['HTML', 'CSS', 'JavaScript'],
          link: '',
          image: '',
          createdAt: Date.now() - 1000
        },
        {
          id: 'prj-aurora',
          title: 'Aurora Mobile App',
          sectionId: 'sec-apps',
          description: 'A minimal habit tracker concept with a dark interface and soft gradients.\nReplace this sample with your own project.',
          tags: ['UI Design', 'Prototype'],
          link: '',
          image: '',
          createdAt: Date.now() - 2000
        }
      ]
    };
  }

  function normalizeData(raw) {
    if (!raw || typeof raw !== 'object') return null;
    if (!Array.isArray(raw.sections) || !Array.isArray(raw.projects)) return null;
    var sections = [];
    var seen = {};
    raw.sections.forEach(function (s) {
      if (!s || typeof s !== 'object') return;
      var name = String(s.name || '').trim();
      if (!name) return;
      var id = typeof s.id === 'string' && s.id ? s.id : uid();
      if (seen[id]) id = uid();
      seen[id] = true;
      sections.push({ id: id, name: name.slice(0, 40) });
    });
    if (!sections.length) return null;
    var ids = {};
    sections.forEach(function (s) { ids[s.id] = true; });
    var projects = [];
    raw.projects.forEach(function (p) {
      if (!p || typeof p !== 'object') return;
      projects.push({
        id: typeof p.id === 'string' && p.id ? p.id : uid(),
        title: String(p.title || 'Untitled').slice(0, 90),
        sectionId: ids[p.sectionId] ? p.sectionId : sections[0].id,
        description: String(p.description || ''),
        tags: Array.isArray(p.tags) ? p.tags.map(function (t) { return String(t).trim(); }).filter(Boolean).slice(0, 12) : [],
        link: normalizeLink(p.link),
        image: String(p.image || ''),
        createdAt: Number(p.createdAt) || Date.now()
      });
    });
    return { sections: sections, projects: projects };
  }

  function loadData() {
    var raw = null;
    try {
      var text = localStorage.getItem(DATA_KEY);
      if (text) raw = JSON.parse(text);
    } catch (err) { raw = null; }
    var data = normalizeData(raw);
    if (data) return data;
    return seedData();
  }

  function saveData() {
    try {
      localStorage.setItem(DATA_KEY, JSON.stringify(state));
      return true;
    } catch (err) {
      toast('Could not save. Browser storage may be full. Try a smaller image.', 'error');
      return false;
    }
  }

  var state = loadData();
  var isAdmin = false;
  var activeFilter = 'all';
  try { isAdmin = sessionStorage.getItem(SESSION_KEY) === '1'; } catch (err) { isAdmin = false; }

  /* ============ THEME ============ */
  function applyTheme(theme) {
    var t = theme === 'light' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', t);
    $$('.theme-toggle').forEach(function (btn) {
      btn.setAttribute('aria-label', t === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
      btn.setAttribute('title', t === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
    });
  }
  function toggleTheme() {
    var cur = document.documentElement.getAttribute('data-theme');
    var next = cur === 'light' ? 'dark' : 'light';
    applyTheme(next);
    try { localStorage.setItem(THEME_KEY, next); } catch (err) { /* ignore */ }
  }
  var savedTheme = 'dark';
  try { savedTheme = localStorage.getItem(THEME_KEY) || 'dark'; } catch (err) { savedTheme = 'dark'; }

  /* ============ TOASTS ============ */
  function toast(message, type) {
    var wrap = $('#toasts');
    if (!wrap) return;
    var el = document.createElement('div');
    el.className = 'toast' + (type === 'error' ? ' error' : '');
    el.textContent = message;
    wrap.appendChild(el);
    setTimeout(function () {
      el.classList.add('out');
      setTimeout(function () { el.remove(); }, 260);
    }, 2800);
  }

  /* ============ MODALS ============ */
  function syncScrollLock() {
    var anyOpen = $$('.modal-backdrop').some(function (m) { return !m.hidden; });
    document.body.style.overflow = anyOpen ? 'hidden' : '';
  }
  function openModal(sel) {
    var el = typeof sel === 'string' ? $(sel) : sel;
    if (!el) return;
    el.hidden = false;
    syncScrollLock();
  }
  function closeBackdrop(bd) {
    if (!bd || bd.hidden) return;
    bd.hidden = true;
    if (bd.id === 'confirm-modal' && confirmResolver) {
      var r = confirmResolver;
      confirmResolver = null;
      r(false);
    }
    /* Closing the login without signing in sends the visitor back home. */
    if (bd.id === 'login-modal' && PAGE === 'admin' && !isAdmin) {
      window.location.href = 'index.html';
      return;
    }
    syncScrollLock();
  }

  var confirmResolver = null;
  function confirmDialog(opts) {
    return new Promise(function (resolve) {
      confirmResolver = resolve;
      $('#confirm-title').textContent = opts.title || 'Are you sure?';
      $('#confirm-msg').textContent = opts.message || '';
      var ok = $('#confirm-ok');
      ok.textContent = opts.confirmLabel || 'Confirm';
      ok.className = 'btn ' + (opts.danger ? 'btn-danger' : 'btn-primary');
      openModal('#confirm-modal');
      setTimeout(function () { ok.focus(); }, 40);
    });
  }

  /* ============ PUBLIC GALLERY ============ */
  function thumbHtml(p, extraClass) {
    return '<div class="thumb ' + (extraClass || '') + '">' +
      '<div class="thumb-fallback" aria-hidden="true"><span class="ph-initial">' + esc(initialFor(p.title)) + '</span><span class="ph-title">' + esc(p.title) + '</span></div>' +
      (p.image ? '<img src="' + esc(p.image) + '" alt="' + esc(p.title) + '" loading="lazy" onerror="this.remove()" />' : '') +
      '</div>';
  }

  var ARROW_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17 17 7M8 7h9v9"/></svg>';

  function emptyHtml(title, text) {
    return '<div class="empty">' +
      '<div class="empty-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg></div>' +
      '<h3>' + esc(title) + '</h3><p>' + esc(text) + '</p></div>';
  }

  function cardHtml(p, secName, delay) {
    var tags = p.tags.slice(0, 3).map(function (t) { return '<span class="tag">' + esc(t) + '</span>'; }).join('');
    var more = p.tags.length > 3 ? '<span class="tag tag-more">+' + (p.tags.length - 3) + '</span>' : '';
    var link = normalizeLink(p.link);
    var quick = link
      ? '<a class="card-link" href="' + esc(link) + '" target="_blank" rel="noopener noreferrer" aria-label="Open ' + esc(p.title) + ' in a new tab" title="Open project ↗">' + ARROW_SVG + '</a>'
      : '';
    return '<article class="card reveal" data-id="' + esc(p.id) + '" tabindex="0" role="button" aria-label="Open project: ' + esc(p.title) + '" style="animation-delay:' + delay + 'ms">' +
      thumbHtml(p, 'card-media') + quick +
      '<div class="card-body">' +
        '<span class="badge">' + esc(secName) + '</span>' +
        '<h3>' + esc(p.title) + '</h3>' +
        (p.description ? '<p>' + esc(p.description) + '</p>' : '') +
        (tags || more ? '<div class="card-tags">' + tags + more + '</div>' : '') +
      '</div></article>';
  }

  function renderPublic() {
    var dashBtn = $('#btn-dashboard');
    if (!dashBtn) return;
    dashBtn.hidden = !isAdmin;
    if (activeFilter !== 'all' && !state.sections.some(function (s) { return s.id === activeFilter; })) activeFilter = 'all';

    var allTab = { id: 'all', name: 'All' };
    var tabs = [allTab].concat(state.sections);
    $('#tabs').innerHTML = tabs.map(function (s) {
      var count = s.id === 'all' ? state.projects.length : state.projects.filter(function (p) { return p.sectionId === s.id; }).length;
      var active = activeFilter === s.id;
      return '<button class="tab' + (active ? ' active' : '') + '" type="button" role="tab" aria-selected="' + active + '" data-filter="' + esc(s.id) + '">' +
        esc(s.name) + '<span class="tab-count">' + count + '</span></button>';
    }).join('');

    var sections = activeFilter === 'all' ? state.sections : state.sections.filter(function (s) { return s.id === activeFilter; });
    var html = '';
    var delay = 0;
    sections.forEach(function (sec) {
      var items = state.projects.filter(function (p) { return p.sectionId === sec.id; });
      if (!items.length) return;
      html += '<section class="group"><div class="group-head"><h2>' + esc(sec.name) + '</h2>' +
        '<span class="count">' + items.length + (items.length === 1 ? ' project' : ' projects') + '</span></div><div class="grid">';
      items.forEach(function (p) {
        html += cardHtml(p, sec.name, Math.min(delay, 480));
        delay += 55;
      });
      html += '</div></section>';
    });

    if (!html) {
      html = activeFilter === 'all'
        ? emptyHtml('No projects yet', 'New work is on the way. Check back soon.')
        : emptyHtml('Nothing in this section yet', 'Pick another section, or view all projects.');
    }
    $('#groups').innerHTML = html;
  }

  function openDetail(id) {
    var p = state.projects.find(function (x) { return x.id === id; });
    if (!p) return;
    var sec = state.sections.find(function (s) { return s.id === p.sectionId; });
    var link = normalizeLink(p.link);
    $('#detail-content').innerHTML =
      thumbHtml(p, 'detail-media') +
      '<div class="detail-body">' +
        '<span class="badge">' + esc(sec ? sec.name : 'Uncategorized') + '</span>' +
        '<h2>' + esc(p.title) + '</h2>' +
        (p.description ? '<p class="detail-desc">' + esc(p.description) + '</p>' : '') +
        (p.tags.length ? '<div class="detail-tags">' + p.tags.map(function (t) { return '<span class="tag">' + esc(t) + '</span>'; }).join('') + '</div>' : '') +
      '</div>' +
      '<div class="detail-bar">' +
        (link ? '<a class="btn btn-primary detail-visit" href="' + esc(link) + '" target="_blank" rel="noopener noreferrer">Visit Project ' + ARROW_SVG + '</a>' : '') +
        '<button class="btn btn-outline detail-close-btn" type="button" data-close>Close</button>' +
      '</div>';
    openModal('#detail-modal');
    var modal = $('#detail-modal .modal');
    if (modal) modal.scrollTop = 0;
  }

  /* ============ ADMIN DASHBOARD ============ */
  function renderAdmin() {
    if (!isAdmin) return;
    $('#section-count').textContent = state.sections.length;
    $('#project-count').textContent = state.projects.length;

    $('#section-list').innerHTML = state.sections.map(function (s) {
      var n = state.projects.filter(function (p) { return p.sectionId === s.id; }).length;
      var onlyOne = state.sections.length <= 1;
      return '<li class="section-item">' +
        '<div class="sec-info"><span class="sec-name">' + esc(s.name) + '</span><span class="sec-count">' + n + '</span></div>' +
        '<div class="sec-actions">' +
          '<button class="btn btn-sm btn-ghost" type="button" data-action="rename-section" data-id="' + esc(s.id) + '">Rename</button>' +
          '<button class="btn btn-sm btn-ghost danger" type="button" data-action="delete-section" data-id="' + esc(s.id) + '"' + (onlyOne ? ' disabled title="Keep at least one section"' : '') + '>Delete</button>' +
        '</div></li>';
    }).join('');

    var wrap = $('#admin-projects');
    if (!state.projects.length) {
      wrap.innerHTML = emptyHtml('No projects yet', 'Click "+ Add Project" to publish your first piece of work.');
      return;
    }
    wrap.innerHTML = state.projects.map(function (p) {
      var sec = state.sections.find(function (s) { return s.id === p.sectionId; });
      var tagLine = p.tags.length ? '<span class="meta-tags">' + esc(p.tags.slice(0, 3).join(' \u00b7 ')) + (p.tags.length > 3 ? ' \u2026' : '') + '</span>' : '';
      return '<div class="admin-proj">' +
        thumbHtml(p, 'admin-thumb') +
        '<div class="admin-proj-info">' +
          '<div class="admin-proj-title">' + esc(p.title) + '</div>' +
          '<div class="admin-proj-meta"><span class="mini-badge">' + esc(sec ? sec.name : 'No section') + '</span>' + tagLine + '</div>' +
        '</div>' +
        '<div class="admin-proj-actions">' +
          '<button class="btn btn-sm btn-outline" type="button" data-action="edit-project" data-id="' + esc(p.id) + '">Edit</button>' +
          '<button class="btn btn-sm btn-ghost danger" type="button" data-action="delete-project" data-id="' + esc(p.id) + '">Delete</button>' +
        '</div></div>';
    }).join('');
  }

  function openLogin() {
    $('#login-form').reset();
    $('#login-error').hidden = true;
    var modal = $('#login-modal .modal');
    if (modal) modal.classList.remove('shake');
    openModal('#login-modal');
    setTimeout(function () { $('#login-user').focus(); }, 60);
  }

  function showAdmin() {
    var main = $('#admin-main');
    if (main) main.hidden = false;
    renderAdmin();
  }

  function validateSectionName(name, excludeId) {
    if (!name) return 'Section name is required.';
    if (name.length > 40) return 'Section name is too long (max 40 characters).';
    var lower = name.toLowerCase();
    var dup = state.sections.some(function (s) { return s.id !== excludeId && s.name.toLowerCase() === lower; });
    if (dup) return 'A section with that name already exists.';
    return '';
  }

  var editingSectionId = null;
  function openSectionModal(id) {
    var sec = state.sections.find(function (s) { return s.id === id; });
    if (!sec) return;
    editingSectionId = id;
    $('#sf-name').value = sec.name;
    $('#sf-error').hidden = true;
    openModal('#section-modal');
    setTimeout(function () { $('#sf-name').focus(); $('#sf-name').select(); }, 60);
  }

  function deleteSection(id) {
    if (!isAdmin) return;
    var sec = state.sections.find(function (s) { return s.id === id; });
    if (!sec) return;
    var others = state.sections.filter(function (s) { return s.id !== id; });
    if (!others.length) { toast('Keep at least one section.', 'error'); return; }
    var affected = state.projects.filter(function (p) { return p.sectionId === id; });
    var msg = affected.length
      ? 'Delete the "' + sec.name + '" section? Its ' + affected.length + (affected.length === 1 ? ' project' : ' projects') + ' will move to "' + others[0].name + '".'
      : 'Delete the "' + sec.name + '" section? This cannot be undone.';
    confirmDialog({ title: 'Delete section', message: msg, confirmLabel: 'Delete Section', danger: true }).then(function (ok) {
      if (!ok) return;
      affected.forEach(function (p) { p.sectionId = others[0].id; });
      state.sections = others;
      if (activeFilter === id) activeFilter = 'all';
      saveData();
      renderAdmin();
      toast('Section deleted.');
    });
  }

  var editingProjectId = null;
  var formImage = '';

  function syncImagePreview() {
    var wrap = $('#pf-preview');
    var img = wrap.querySelector('img');
    var clear = $('#pf-image-clear');
    if (formImage) {
      wrap.hidden = false;
      img.style.display = '';
      img.src = formImage;
      clear.hidden = false;
    } else {
      wrap.hidden = true;
      img.removeAttribute('src');
      clear.hidden = true;
    }
  }

  function openProjectModal(id) {
    if (!isAdmin) return;
    if (!state.sections.length) { toast('Add a section first.', 'error'); return; }
    editingProjectId = id || null;
    var p = id ? state.projects.find(function (x) { return x.id === id; }) : null;
    $('#pf-section').innerHTML = state.sections.map(function (s) {
      return '<option value="' + esc(s.id) + '">' + esc(s.name) + '</option>';
    }).join('');
    $('#project-modal-title').textContent = p ? 'Edit Project' : 'Add Project';
    $('#pf-submit').textContent = p ? 'Save Changes' : 'Add Project';
    $('#pf-title').value = p ? p.title : '';
    $('#pf-section').value = p && state.sections.some(function (s) { return s.id === p.sectionId; }) ? p.sectionId : state.sections[0].id;
    $('#pf-desc').value = p ? p.description : '';
    var img = p ? p.image : '';
    formImage = img || '';
    $('#pf-image').value = img && img.indexOf('data:') !== 0 ? img : '';
    $('#pf-tags').value = p ? p.tags.join(', ') : '';
    $('#pf-link').value = p ? p.link : '';
    $('#pf-file').value = '';
    $('#pf-error').hidden = true;
    syncImagePreview();
    openModal('#project-modal');
    setTimeout(function () { $('#pf-title').focus(); }, 60);
  }

  function deleteProject(id) {
    if (!isAdmin) return;
    var p = state.projects.find(function (x) { return x.id === id; });
    if (!p) return;
    confirmDialog({ title: 'Delete project', message: 'Delete "' + p.title + '"? This cannot be undone.', confirmLabel: 'Delete Project', danger: true }).then(function (ok) {
      if (!ok) return;
      state.projects = state.projects.filter(function (x) { return x.id !== id; });
      saveData();
      renderAdmin();
      toast('Project deleted.');
    });
  }

  function handleAction(action, id) {
    if (!isAdmin) return;
    if (action === 'rename-section') openSectionModal(id);
    else if (action === 'delete-section') deleteSection(id);
    else if (action === 'edit-project') openProjectModal(id);
    else if (action === 'delete-project') deleteProject(id);
  }

  function initAdmin() {
    $('#section-add-form').addEventListener('submit', function (e) {
      e.preventDefault();
      if (!isAdmin) return;
      var input = $('#new-section-name');
      var name = input.value.trim().replace(/\s+/g, ' ');
      var err = validateSectionName(name, null);
      if (err) { toast(err, 'error'); input.focus(); return; }
      state.sections.push({ id: uid(), name: name });
      saveData();
      input.value = '';
      renderAdmin();
      toast('Section "' + name + '" added.');
    });

    $('#section-form').addEventListener('submit', function (e) {
      e.preventDefault();
      if (!isAdmin) return;
      var name = $('#sf-name').value.trim().replace(/\s+/g, ' ');
      var err = validateSectionName(name, editingSectionId);
      var errEl = $('#sf-error');
      if (err) { errEl.textContent = err; errEl.hidden = false; $('#sf-name').focus(); return; }
      var sec = state.sections.find(function (s) { return s.id === editingSectionId; });
      if (!sec) { closeBackdrop($('#section-modal')); return; }
      sec.name = name;
      saveData();
      closeBackdrop($('#section-modal'));
      renderAdmin();
      toast('Section renamed.');
    });

    $('#pf-preview img').addEventListener('error', function () {
      if (formImage) $('#pf-preview').hidden = true;
    });

    $('#pf-image').addEventListener('input', function () {
      formImage = this.value.trim();
      if (formImage) $('#pf-file').value = '';
      syncImagePreview();
    });

    $('#pf-file').addEventListener('change', function () {
      var file = this.files && this.files[0];
      if (!file) return;
      if (file.type.indexOf('image/') !== 0) { toast('Please choose an image file.', 'error'); this.value = ''; return; }
      if (file.size > 3 * 1024 * 1024) toast('Large image. It may not fit in browser storage.', 'error');
      var reader = new FileReader();
      var input = this;
      reader.onload = function () {
        formImage = String(reader.result || '');
        $('#pf-image').value = '';
        syncImagePreview();
      };
      reader.onerror = function () {
        toast('Could not read that image.', 'error');
        input.value = '';
      };
      reader.readAsDataURL(file);
    });

    $('#pf-image-clear').addEventListener('click', function () {
      formImage = '';
      $('#pf-image').value = '';
      $('#pf-file').value = '';
      syncImagePreview();
    });

    $('#project-form').addEventListener('submit', function (e) {
      e.preventDefault();
      if (!isAdmin) return;
      var title = $('#pf-title').value.trim();
      var sectionId = $('#pf-section').value;
      var errEl = $('#pf-error');
      if (!title) { errEl.textContent = 'Please enter a project title.'; errEl.hidden = false; $('#pf-title').focus(); return; }
      if (!state.sections.some(function (s) { return s.id === sectionId; })) { errEl.textContent = 'Please pick a valid section.'; errEl.hidden = false; return; }
      var tags = [];
      $('#pf-tags').value.split(',').forEach(function (t) {
        var clean = t.trim();
        if (clean && tags.indexOf(clean) === -1) tags.push(clean);
      });
      tags = tags.slice(0, 12);
      var data = {
        title: title.slice(0, 90),
        sectionId: sectionId,
        description: $('#pf-desc').value.trim(),
        tags: tags,
        link: normalizeLink($('#pf-link').value),
        image: formImage.trim()
      };
      if (editingProjectId) {
        var p = state.projects.find(function (x) { return x.id === editingProjectId; });
        if (p) Object.assign(p, data);
        toast('Project updated.');
      } else {
        state.projects.unshift(Object.assign({ id: uid(), createdAt: Date.now() }, data));
        toast('Project added.');
      }
      saveData();
      closeBackdrop($('#project-modal'));
      renderAdmin();
    });

    $('#btn-add-project').addEventListener('click', function () { openProjectModal(null); });

    $('#confirm-ok').addEventListener('click', function () {
      var bd = $('#confirm-modal');
      var r = confirmResolver;
      confirmResolver = null;
      bd.hidden = true;
      syncScrollLock();
      if (r) r(true);
    });

    /* Backup: export JSON */
    $('#btn-export').addEventListener('click', function () {
      var payload = {
        app: 'RenWorks Studio',
        version: 1,
        exportedAt: new Date().toISOString(),
        sections: state.sections,
        projects: state.projects
      };
      var blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = 'renworks-backup-' + new Date().toISOString().slice(0, 10) + '.json';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
      toast('Backup exported.');
    });

    $('#btn-import').addEventListener('click', function () {
      $('#import-file').value = '';
      $('#import-file').click();
    });

    $('#import-file').addEventListener('change', function () {
      var file = this.files && this.files[0];
      if (!file) return;
      var reader = new FileReader();
      reader.onload = function () {
        var parsed = null;
        try { parsed = JSON.parse(String(reader.result || '')); } catch (err) { parsed = null; }
        var data = normalizeData(parsed);
        if (!data) { toast('Invalid backup file. Nothing was changed.', 'error'); return; }
        confirmDialog({
          title: 'Restore backup?',
          message: 'This replaces all current sections and projects with the backup (' + data.sections.length + ' sections, ' + data.projects.length + ' projects).',
          confirmLabel: 'Restore Backup',
          danger: true
        }).then(function (ok) {
          if (!ok) return;
          state = data;
          activeFilter = 'all';
          saveData();
          renderAdmin();
          toast('Backup restored.');
        });
      };
      reader.onerror = function () { toast('Could not read that file.', 'error'); };
      reader.readAsText(file);
    });

    /* Login / logout */
    $('#login-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var user = $('#login-user').value.trim();
      var pass = $('#login-pass').value;
      if (user === OWNER.username && pass === OWNER.password) {
        isAdmin = true;
        try { sessionStorage.setItem(SESSION_KEY, '1'); } catch (err) { /* ignore */ }
        closeBackdrop($('#login-modal'));
        showAdmin();
        toast('Welcome back, Daren.');
      } else {
        var errEl = $('#login-error');
        errEl.textContent = 'Incorrect username or password. Please try again.';
        errEl.hidden = false;
        var modal = $('#login-modal .modal');
        modal.classList.remove('shake');
        void modal.offsetWidth;
        modal.classList.add('shake');
        $('#login-pass').value = '';
        $('#login-pass').focus();
      }
    });

    $('#btn-logout').addEventListener('click', function () {
      isAdmin = false;
      try { sessionStorage.removeItem(SESSION_KEY); } catch (err) { /* ignore */ }
      activeFilter = 'all';
      window.location.href = 'index.html';
    });

    /* Start state: show the dashboard only after login. */
    if (isAdmin) showAdmin();
    else openLogin();
  }

  /* ============ GLOBAL EVENTS ============ */
  document.addEventListener('click', function (e) {
    if (e.target.classList && e.target.classList.contains('modal-backdrop')) {
      closeBackdrop(e.target);
      return;
    }
    var closeEl = e.target.closest('[data-close]');
    if (closeEl) { closeBackdrop(closeEl.closest('.modal-backdrop')); return; }

    var themeBtn = e.target.closest('.theme-toggle');
    if (themeBtn) { toggleTheme(); return; }

    if (PAGE === 'work') {
      var tab = e.target.closest('[data-filter]');
      if (tab) { activeFilter = tab.getAttribute('data-filter'); renderPublic(); return; }
      if (e.target.closest('.card-link')) return;
      var card = e.target.closest('.card');
      if (card) { openDetail(card.getAttribute('data-id')); return; }
    }

    if (PAGE === 'admin') {
      var actionEl = e.target.closest('[data-action]');
      if (actionEl) { handleAction(actionEl.getAttribute('data-action'), actionEl.getAttribute('data-id')); return; }
    }
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      var open = $$('.modal-backdrop').filter(function (m) { return !m.hidden; });
      if (open.length) closeBackdrop(open[open.length - 1]);
      return;
    }
    if (PAGE === 'work' && (e.key === 'Enter' || e.key === ' ') && e.target && e.target.classList && e.target.classList.contains('card')) {
      e.preventDefault();
      openDetail(e.target.getAttribute('data-id'));
    }
  });

  /* ============ INIT ============ */
  applyTheme(savedTheme);

  if (PAGE === 'work') {
    renderPublic();
  } else if (PAGE === 'admin') {
    initAdmin();
  }
})();
