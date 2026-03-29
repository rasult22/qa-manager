import { h, Fragment, render } from 'preact';
import { useState, useEffect, useCallback } from 'preact/hooks';

// --- API ---
const api = {
  async get(p) { const r = await fetch(`/api${p}`); if (!r.ok) throw new Error(await r.text()); return r.json(); },
  async post(p, b) { const r = await fetch(`/api${p}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) }); if (!r.ok) throw new Error(await r.text()); return r.json(); },
  async put(p, b) { const r = await fetch(`/api${p}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) }); if (!r.ok) throw new Error(await r.text()); return r.json(); },
  async del(p) { const r = await fetch(`/api${p}`, { method: 'DELETE' }); if (!r.ok) throw new Error(await r.text()); return r.json(); },
};

// --- Router ---
function useRouter() {
  const [route, setRoute] = useState(window.location.hash || '#/');
  useEffect(() => {
    const fn = () => setRoute(window.location.hash || '#/');
    window.addEventListener('hashchange', fn);
    return () => window.removeEventListener('hashchange', fn);
  }, []);
  return route;
}

function navigate(h) { window.location.hash = h; }

// --- Icons ---
const icons = {
  dashboard: h('svg', { viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.5' },
    h('rect', { x: '1.5', y: '1.5', width: '5', height: '5', rx: '1' }),
    h('rect', { x: '9.5', y: '1.5', width: '5', height: '5', rx: '1' }),
    h('rect', { x: '1.5', y: '9.5', width: '5', height: '5', rx: '1' }),
    h('rect', { x: '9.5', y: '9.5', width: '5', height: '5', rx: '1' }),
  ),
  project: h('svg', { viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.5' },
    h('circle', { cx: '8', cy: '8', r: '6' }),
    h('path', { d: 'M8 5v3l2 2' }),
  ),
  tasks: h('svg', { viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.5' },
    h('path', { d: 'M3 4h10M3 8h10M3 12h6' }),
  ),
  tests: h('svg', { viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.5' },
    h('path', { d: 'M4 8l2.5 2.5L12 5' }),
  ),
  arrow: h('svg', { width: '14', height: '14', viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.5' },
    h('path', { d: 'M10 4l-4 4 4 4' }),
  ),
};

// --- Components ---
function Badge({ status }) {
  return h('span', { class: `badge badge-${status}` }, status.replace('-', ' '));
}

function Priority({ level }) {
  return h('span', { class: `priority priority-${level}` }, level);
}

function Loading() {
  return h('div', { class: 'loading' }, 'Loading');
}

function Sidebar({ route, projectName, logoUrl }) {
  const links = [
    ['#/', 'Dashboard', icons.dashboard],
    ['#/project', 'Project', icons.project],
    ['#/tasks', 'Tasks', icons.tasks],
    ['#/tests', 'Test Cases', icons.tests],
  ];

  return h('aside', { class: 'sidebar' },
    h('a', { class: 'sidebar-brand', href: '#/' },
      logoUrl
        ? h('img', { class: 'logo-img', src: logoUrl, alt: projectName || 'Logo' })
        : h('div', { class: 'logo' }, h('div', { class: 'logo-inner' })),
      h('span', null, projectName || 'QA Manager'),
    ),
    h('nav', null,
      links.map(([href, label, icon]) =>
        h('a', {
          href,
          class: route === href || (href !== '#/' && route.startsWith(href)) ? 'active' : '',
        }, icon, h('span', null, label))
      )
    ),
    h('div', { class: 'sidebar-footer' }, 'v0.1.0'),
  );
}

// --- Test Row with inline feedback ---
function TestRowWithFeedback({ tc, onUpdate }) {
  const [pendingStatus, setPendingStatus] = useState(null);
  const [fbText, setFbText] = useState('');
  const [createTask, setCreateTask] = useState(false);

  function onStatusClick(status, e) {
    e.stopPropagation();
    if (pendingStatus === status) {
      setPendingStatus(null);
    } else {
      setPendingStatus(status);
      setFbText('');
      setCreateTask(false);
    }
  }

  async function submit(e) {
    e.preventDefault();
    // Update test status
    await api.put(`/tests/${tc.id}`, { status: pendingStatus });
    // Add feedback with status
    if (fbText.trim()) {
      await api.post('/feedback', {
        target: tc.id,
        message: fbText.trim(),
        author: 'human',
        status: pendingStatus,
      });
    }
    // Create a new task from failed test if requested
    if (createTask && fbText.trim()) {
      await api.post('/tasks', {
        title: `Fix: ${tc.title}`,
        description: `Created from ${tc.id} (${pendingStatus})\n\n${fbText.trim()}`,
        priority: pendingStatus === 'fail' ? 'high' : 'medium',
      });
    }
    setPendingStatus(null);
    setFbText('');
    setCreateTask(false);
    onUpdate();
  }

  function cancel() {
    setPendingStatus(null);
    setFbText('');
    setCreateTask(false);
  }

  const statusLabels = { pass: 'Pass', fail: 'Fail', neutral: 'Neutral' };
  const lastFb = tc.content ? getLastFeedback(tc.content) : null;
  const baseCols = tc.showTask ? 6 : 5;

  return h(Fragment, null,
    h('tr', { key: tc.id },
      h('td', { class: 'id-col' }, h('a', { href: `#/tests/${tc.id}` }, tc.id)),
      h('td', { class: 'title-col' },
        tc.title,
        tc.path && h('span', { class: 'path-tag' }, tc.path),
      ),
      tc.showTask && h('td', { class: 'id-col' }, h('a', { href: `#/tasks/${tc.taskId}` }, tc.taskId)),
      h('td', null, h(Badge, { status: tc.status })),
      h('td', { class: 'feedback-col' },
        lastFb
          ? h('div', { class: 'feedback-preview' },
              h('span', { class: `fb-author fb-author-${lastFb.author}` }, lastFb.author),
              h('span', { class: 'fb-text' }, truncate(lastFb.message, 50)),
            )
          : h('span', { class: 'fb-empty' }, '\u2014'),
      ),
      h('td', { class: 'actions-col' },
        h('div', { class: 'quick-actions' },
          h('button', {
            class: `btn btn-sm btn-pass ${tc.status === 'pass' ? 'active' : ''} ${pendingStatus === 'pass' ? 'active' : ''}`,
            onClick: (e) => onStatusClick('pass', e),
          }, 'Pass'),
          h('button', {
            class: `btn btn-sm btn-fail ${tc.status === 'fail' ? 'active' : ''} ${pendingStatus === 'fail' ? 'active' : ''}`,
            onClick: (e) => onStatusClick('fail', e),
          }, 'Fail'),
          h('button', {
            class: `btn btn-sm btn-neutral ${tc.status === 'neutral' ? 'active' : ''} ${pendingStatus === 'neutral' ? 'active' : ''}`,
            onClick: (e) => onStatusClick('neutral', e),
          }, 'Neutral'),
        ),
      ),
    ),
    pendingStatus && h('tr', null,
      h('td', { colspan: baseCols, style: 'padding: 0 16px 12px' },
        h('div', { class: 'test-feedback-inline' },
          h('div', { class: 'tfb-header' },
            'Marking as ',
            h(Badge, { status: pendingStatus }),
            h('span', { style: 'color: var(--text-tertiary)' }, '\u2014 add feedback (optional)'),
          ),
          h('form', { onSubmit: submit },
            h('textarea', {
              placeholder: `Feedback for ${tc.id}...`,
              value: fbText,
              onInput: (e) => setFbText(e.target.value),
              rows: 2,
            }),
            h('div', { class: 'tfb-actions' },
              h('label', { class: 'tfb-checkbox' },
                h('input', { type: 'checkbox', checked: createTask, onChange: (e) => setCreateTask(e.target.checked) }),
                h('span', null, 'Create task from this'),
              ),
              h('button', { type: 'button', class: 'btn', onClick: cancel }, 'Cancel'),
              h('button', { type: 'submit', class: 'btn btn-primary' },
                `Mark as ${statusLabels[pendingStatus]}`,
              ),
            ),
          ),
        ),
      ),
    ),
  );
}

// --- Dashboard ---
function Dashboard() {
  const [stats, setStats] = useState(null);
  const [tasks, setTasks] = useState([]);

  useEffect(() => {
    api.get('/stats').then(setStats);
    api.get('/tasks').then(setTasks);
  }, []);

  if (!stats) return h(Loading);

  return h(Fragment, null,
    h('div', { class: 'page-header' },
      h('div', null,
        h('h1', null, 'Dashboard'),
        h('div', { class: 'page-header-sub' }, 'Overview of your project'),
      ),
    ),
    h('div', { class: 'stats-grid' },
      h('div', { class: 'stat-card' },
        h('div', { class: 'stat-value' }, stats.tasks.total),
        h('div', { class: 'stat-label' }, 'Total Tasks'),
      ),
      h('div', { class: 'stat-card' },
        h('div', { class: 'stat-value yellow' }, stats.tasks['in-progress']),
        h('div', { class: 'stat-label' }, 'In Progress'),
      ),
      h('div', { class: 'stat-card' },
        h('div', { class: 'stat-value green' }, stats.tasks.done),
        h('div', { class: 'stat-label' }, 'Completed'),
      ),
      h('div', { class: 'stat-card' },
        h('div', { class: 'stat-value green' }, stats.testCases.pass),
        h('div', { class: 'stat-label' }, 'Tests Passed'),
      ),
      h('div', { class: 'stat-card' },
        h('div', { class: 'stat-value red' }, stats.testCases.fail),
        h('div', { class: 'stat-label' }, 'Tests Failed'),
      ),
      h('div', { class: 'stat-card' },
        h('div', { class: 'stat-value' }, stats.testCases.pending),
        h('div', { class: 'stat-label' }, 'Tests Pending'),
      ),
    ),

    h('div', { class: 'section-header' },
      h('h2', null, 'Recent Tasks'),
    ),
    tasks.length === 0
      ? h('div', { class: 'empty-state' }, h('p', null, 'No tasks yet. Create your first task!'))
      : h('div', { class: 'table-wrap' },
          h('table', { class: 'data-table' },
            h('thead', null,
              h('tr', null,
                h('th', null, 'ID'),
                h('th', null, 'Title'),
                h('th', null, 'Status'),
                h('th', null, 'Priority'),
              ),
            ),
            h('tbody', null,
              tasks.slice(0, 10).map(t =>
                h('tr', { key: t.id, class: 'clickable', onClick: () => navigate(`#/tasks/${t.id}`) },
                  h('td', { class: 'id-col' }, t.id),
                  h('td', { class: 'title-col' }, t.title),
                  h('td', null, h(Badge, { status: t.status })),
                  h('td', null, h(Priority, { level: t.priority })),
                ),
              ),
            ),
          ),
        ),
  );
}

// --- Project ---
function ProjectPage({ onProjectUpdate }) {
  const [project, setProject] = useState(null);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ name: '', mission: '', description: '', goals: '' });
  const [logoPreview, setLogoPreview] = useState(null);
  const [hasLogo, setHasLogo] = useState(false);

  const load = useCallback(() => {
    api.get('/project').then((p) => {
      setProject(p);
      const c = p.content || '';
      setForm({
        name: p.name || '',
        mission: extractSection(c, 'Mission'),
        description: extractSection(c, 'Description'),
        goals: extractSection(c, 'Goals'),
      });
    });
    fetch('/api/logo').then((r) => {
      setHasLogo(r.ok);
      setLogoPreview(r.ok ? '/api/logo?' + Date.now() : null);
    }).catch(() => {});
  }, []);
  useEffect(load, []);

  if (!project) return h(Loading);

  async function save() {
    const content = `## Mission\n${form.mission}\n\n## Description\n${form.description}\n\n## Goals\n${form.goals}`;
    await api.put('/project', { name: form.name, content });
    setEditing(false);
    load();
    if (onProjectUpdate) onProjectUpdate();
  }

  async function uploadLogo(e) {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      const base64 = reader.result.split(',')[1];
      await api.post('/logo', { data: base64, mimeType: file.type });
      setLogoPreview('/api/logo?' + Date.now());
      setHasLogo(true);
      if (onProjectUpdate) onProjectUpdate();
    };
    reader.readAsDataURL(file);
  }

  async function removeLogo() {
    await api.del('/logo');
    setLogoPreview(null);
    setHasLogo(false);
    if (onProjectUpdate) onProjectUpdate();
  }

  if (editing) {
    return h(Fragment, null,
      h('div', { class: 'page-header' }, h('h1', null, 'Edit Project')),
      h('div', { class: 'form-card' },
        h('div', { class: 'form-group' },
          h('label', { class: 'form-label' }, 'Logo'),
          h('div', { class: 'logo-upload' },
            logoPreview
              ? h('div', { class: 'logo-upload-preview' },
                  h('img', { src: logoPreview, alt: 'Logo' }),
                  h('button', { type: 'button', class: 'btn btn-sm', onClick: removeLogo }, 'Remove'),
                )
              : null,
            h('label', { class: 'btn' },
              logoPreview ? 'Change logo' : 'Upload logo',
              h('input', { type: 'file', accept: 'image/*', style: 'display:none', onChange: uploadLogo }),
            ),
          ),
        ),
        h('div', { class: 'form-group' },
          h('label', { class: 'form-label' }, 'Project Name'),
          h('input', { class: 'form-input', type: 'text', value: form.name, onInput: (e) => setForm({ ...form, name: e.target.value }), placeholder: 'My Project' }),
        ),
        h('div', { class: 'form-group' },
          h('label', { class: 'form-label' }, 'Mission'),
          h('textarea', { class: 'form-textarea', rows: 3, value: form.mission, onInput: (e) => setForm({ ...form, mission: e.target.value }) }),
        ),
        h('div', { class: 'form-group' },
          h('label', { class: 'form-label' }, 'Description'),
          h('textarea', { class: 'form-textarea', rows: 5, value: form.description, onInput: (e) => setForm({ ...form, description: e.target.value }) }),
        ),
        h('div', { class: 'form-group' },
          h('label', { class: 'form-label' }, 'Goals'),
          h('textarea', { class: 'form-textarea', rows: 4, value: form.goals, onInput: (e) => setForm({ ...form, goals: e.target.value }), placeholder: '- Goal 1\n- Goal 2' }),
        ),
        h('div', { class: 'form-actions' },
          h('button', { class: 'btn btn-primary', onClick: save }, 'Save Changes'),
          h('button', { class: 'btn', onClick: () => setEditing(false) }, 'Cancel'),
        ),
      ),
    );
  }

  return h(Fragment, null,
    h('div', { class: 'page-header' },
      h('div', null, h('h1', null, project.name || 'Project')),
      h('button', { class: 'btn', onClick: () => setEditing(true) }, 'Edit'),
    ),
    h('div', { class: 'meta-row' },
      h('dl', { class: 'meta-item' }, h('dt', null, 'Status'), h('dd', null, h(Badge, { status: project.status }))),
      h('dl', { class: 'meta-item' }, h('dt', null, 'Created'), h('dd', null, new Date(project.createdAt).toLocaleDateString())),
    ),
    h('div', { class: 'md-content', dangerouslySetInnerHTML: { __html: simpleMarkdown(project.content) } }),
  );
}

// --- Tasks ---
function TasksPage() {
  const [tasks, setTasks] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [moduleFilter, setModuleFilter] = useState('');
  const [form, setForm] = useState({ title: '', description: '', priority: 'medium', module: '' });

  const load = useCallback(() => { api.get('/tasks').then(setTasks); }, []);
  useEffect(load, []);

  const modules = [...new Set(tasks.map(t => t.module).filter(Boolean))].sort();
  const filtered = moduleFilter ? tasks.filter(t => t.module === moduleFilter) : tasks;

  async function create(e) {
    e.preventDefault();
    await api.post('/tasks', form);
    setForm({ title: '', description: '', priority: 'medium', module: '' });
    setShowForm(false);
    load();
  }

  return h(Fragment, null,
    h('div', { class: 'page-header' },
      h('div', null, h('h1', null, 'Tasks')),
      h('div', { class: 'page-header-actions' },
        modules.length > 0 && h('select', {
          class: 'form-select filter-select',
          value: moduleFilter,
          onChange: (e) => setModuleFilter(e.target.value),
        },
          h('option', { value: '' }, 'All modules'),
          modules.map(m => h('option', { value: m, key: m }, m)),
        ),
        h('button', { class: showForm ? 'btn' : 'btn btn-primary', onClick: () => setShowForm(!showForm) }, showForm ? 'Cancel' : 'New Task'),
      ),
    ),
    showForm && h('form', { class: 'form-card', onSubmit: create },
      h('div', { class: 'form-row' },
        h('div', { class: 'form-group form-group-grow' },
          h('label', { class: 'form-label' }, 'Title'),
          h('input', { class: 'form-input', type: 'text', required: true, value: form.title, onInput: (e) => setForm({ ...form, title: e.target.value }), placeholder: 'What needs to be done?' }),
        ),
        h('div', { class: 'form-group' },
          h('label', { class: 'form-label' }, 'Module'),
          h('input', { class: 'form-input', type: 'text', value: form.module, onInput: (e) => setForm({ ...form, module: e.target.value }), placeholder: 'e.g. CLI, Web UI, API', list: 'modules-list' }),
          modules.length > 0 && h('datalist', { id: 'modules-list' }, modules.map(m => h('option', { value: m, key: m }))),
        ),
      ),
      h('div', { class: 'form-group' },
        h('label', { class: 'form-label' }, 'Description'),
        h('textarea', { class: 'form-textarea', rows: 3, value: form.description, onInput: (e) => setForm({ ...form, description: e.target.value }) }),
      ),
      h('div', { class: 'form-group' },
        h('label', { class: 'form-label' }, 'Priority'),
        h('select', { class: 'form-select', value: form.priority, onChange: (e) => setForm({ ...form, priority: e.target.value }) },
          h('option', { value: 'low' }, 'Low'),
          h('option', { value: 'medium' }, 'Medium'),
          h('option', { value: 'high' }, 'High'),
          h('option', { value: 'critical' }, 'Critical'),
        ),
      ),
      h('div', { class: 'form-actions' },
        h('button', { type: 'submit', class: 'btn btn-primary' }, 'Create Task'),
      ),
    ),
    filtered.length === 0
      ? h('div', { class: 'empty-state' }, h('p', null, moduleFilter ? 'No tasks in this module.' : 'No tasks yet.'))
      : h('div', { class: 'table-wrap' },
          h('table', { class: 'data-table' },
            h('thead', null,
              h('tr', null, h('th', null, 'ID'), h('th', null, 'Title'), h('th', null, 'Module'), h('th', null, 'Status'), h('th', null, 'Priority'), h('th', null, 'Tests')),
            ),
            h('tbody', null,
              filtered.map(t =>
                h('tr', { key: t.id, class: 'clickable', onClick: () => navigate(`#/tasks/${t.id}`) },
                  h('td', { class: 'id-col' }, t.id),
                  h('td', { class: 'title-col' }, t.title),
                  h('td', null, t.module ? h('span', { class: 'module-tag' }, t.module) : h('span', { class: 'fb-empty' }, '\u2014')),
                  h('td', null, h(Badge, { status: t.status })),
                  h('td', null, h(Priority, { level: t.priority })),
                  h('td', { style: 'color: var(--text-tertiary); font-family: var(--font-mono); font-size: 0.8125rem' }, t.testCases ? t.testCases.length : 0),
                ),
              ),
            ),
          ),
        ),
  );
}

// --- Task Detail ---
function TaskDetail({ id }) {
  const [task, setTask] = useState(null);
  const [tests, setTests] = useState([]);
  const [feedback, setFeedback] = useState('');
  const [showTestForm, setShowTestForm] = useState(false);
  const [testForm, setTestForm] = useState({ title: '', steps: '', expected: '', module: '', path: '' });

  const load = useCallback(() => {
    api.get(`/tasks/${id}`).then((t) => { setTask(t); setTests(t.testCaseDetails || []); });
  }, [id]);
  useEffect(load, [id]);

  if (!task) return h(Loading);

  async function updateStatus(s) { await api.put(`/tasks/${id}`, { status: s }); load(); }
  async function addFb(e) { e.preventDefault(); await api.post('/feedback', { target: id, message: feedback, author: 'human' }); setFeedback(''); load(); }
  async function createTest(e) {
    e.preventDefault();
    await api.post('/tests', { title: testForm.title, taskId: id, steps: testForm.steps, expectedResult: testForm.expected, module: testForm.module || task.module, path: testForm.path });
    setTestForm({ title: '', steps: '', expected: '', module: '', path: '' }); setShowTestForm(false); load();
  }

  const feedbackEntries = parseFeedback(task.content);

  return h(Fragment, null,
    h('a', { class: 'back-link', href: '#/tasks' }, icons.arrow, ' Tasks'),
    h('div', { class: 'detail-title' },
      h('span', { class: 'id-tag' }, task.id),
      task.title,
    ),
    h('div', { class: 'meta-row' },
      h('dl', { class: 'meta-item' },
        h('dt', null, 'Status'),
        h('dd', null, h('select', { value: task.status, onChange: (e) => updateStatus(e.target.value) },
          h('option', { value: 'todo' }, 'Todo'),
          h('option', { value: 'in-progress' }, 'In Progress'),
          h('option', { value: 'done' }, 'Done'),
          h('option', { value: 'blocked' }, 'Blocked'),
        )),
      ),
      h('dl', { class: 'meta-item' }, h('dt', null, 'Priority'), h('dd', null, h(Priority, { level: task.priority }))),
      h('dl', { class: 'meta-item' }, h('dt', null, 'Created'), h('dd', null, new Date(task.createdAt).toLocaleDateString())),
      h('dl', { class: 'meta-item' }, h('dt', null, 'Updated'), h('dd', null, new Date(task.updatedAt).toLocaleDateString())),
    ),
    h('div', { class: 'md-content', dangerouslySetInnerHTML: { __html: simpleMarkdown(extractBeforeFeedback(task.content)) } }),

    h('div', { class: 'section-divider' }),
    h('div', { class: 'section-header' },
      h('h2', null, 'Test Cases', h('span', { class: 'count' }, tests.length)),
      h('button', { class: showTestForm ? 'btn' : 'btn btn-primary', onClick: () => setShowTestForm(!showTestForm) }, showTestForm ? 'Cancel' : 'Add Test'),
    ),
    showTestForm && h('form', { class: 'form-card', onSubmit: createTest },
      h('div', { class: 'form-row' },
        h('div', { class: 'form-group form-group-grow' },
          h('label', { class: 'form-label' }, 'Title'),
          h('input', { class: 'form-input', type: 'text', required: true, value: testForm.title, onInput: (e) => setTestForm({ ...testForm, title: e.target.value }) }),
        ),
        h('div', { class: 'form-group' },
          h('label', { class: 'form-label' }, 'Path'),
          h('input', { class: 'form-input', type: 'text', value: testForm.path, onInput: (e) => setTestForm({ ...testForm, path: e.target.value }), placeholder: '/api/tasks, #/project' }),
        ),
      ),
      h('div', { class: 'form-group' },
        h('label', { class: 'form-label' }, 'Steps'),
        h('textarea', { class: 'form-textarea', rows: 3, value: testForm.steps, onInput: (e) => setTestForm({ ...testForm, steps: e.target.value }), placeholder: '1. Step one\n2. Step two' }),
      ),
      h('div', { class: 'form-group' },
        h('label', { class: 'form-label' }, 'Expected Result'),
        h('textarea', { class: 'form-textarea', rows: 2, value: testForm.expected, onInput: (e) => setTestForm({ ...testForm, expected: e.target.value }) }),
      ),
      h('div', { class: 'form-actions' },
        h('button', { type: 'submit', class: 'btn btn-primary' }, 'Create Test Case'),
      ),
    ),
    tests.length === 0
      ? h('div', { class: 'empty-state' }, h('p', null, 'No test cases yet.'))
      : h('div', { class: 'table-wrap' },
          h('table', { class: 'data-table' },
            h('thead', null, h('tr', null, h('th', null, 'ID'), h('th', null, 'Title'), h('th', null, 'Status'), h('th', null, 'Feedback'), h('th', null, 'Actions'))),
            h('tbody', null,
              tests.map(tc => h(TestRowWithFeedback, { key: tc.id, tc: { ...tc, showTask: false }, onUpdate: load })),
            ),
          ),
        ),

    h('div', { class: 'section-divider' }),
    h('div', { class: 'section-header' },
      h('h2', null, 'Feedback', h('span', { class: 'count' }, feedbackEntries.length)),
    ),
    h('div', { class: 'feedback-list' },
      feedbackEntries.length === 0
        ? h('div', { class: 'empty-state' }, h('p', null, 'No feedback yet.'))
        : feedbackEntries.map((f, i) =>
            h('div', { key: i, class: `feedback-entry ${f.author}` },
              h('div', { class: 'feedback-meta' },
                h('span', { class: 'author' }, f.author),
                h('span', { class: 'timestamp' }, f.timestamp),
                f.status && h(Badge, { status: f.status }),
              ),
              h('div', { class: 'feedback-message' }, f.message),
            ),
          ),
    ),
    h('form', { class: 'feedback-form', onSubmit: addFb },
      h('textarea', { rows: 1, placeholder: 'Write feedback...', value: feedback, onInput: (e) => setFeedback(e.target.value), required: true }),
      h('button', { type: 'submit', class: 'btn btn-primary' }, 'Send'),
    ),
  );
}

// --- Tests Page ---
function TestsPage() {
  const [tests, setTests] = useState([]);
  const [moduleFilter, setModuleFilter] = useState('');
  const load = useCallback(() => { api.get('/tests').then(setTests); }, []);
  useEffect(load, []);

  const modules = [...new Set(tests.map(t => t.module).filter(Boolean))].sort();
  const filtered = moduleFilter ? tests.filter(t => t.module === moduleFilter) : tests;

  return h(Fragment, null,
    h('div', { class: 'page-header' },
      h('div', null, h('h1', null, 'Test Cases')),
      modules.length > 0 && h('select', {
        class: 'form-select filter-select',
        value: moduleFilter,
        onChange: (e) => setModuleFilter(e.target.value),
      },
        h('option', { value: '' }, 'All modules'),
        modules.map(m => h('option', { value: m, key: m }, m)),
      ),
    ),
    filtered.length === 0
      ? h('div', { class: 'empty-state' }, h('p', null, moduleFilter ? 'No tests in this module.' : 'No test cases yet. Create them from a task page.'))
      : h('div', { class: 'table-wrap' },
          h('table', { class: 'data-table' },
            h('thead', null,
              h('tr', null, h('th', null, 'ID'), h('th', null, 'Title'), h('th', null, 'Task'), h('th', null, 'Status'), h('th', null, 'Feedback'), h('th', null, 'Actions')),
            ),
            h('tbody', null,
              filtered.map(tc => h(TestRowWithFeedback, { key: tc.id, tc: { ...tc, showTask: true }, onUpdate: load })),
            ),
          ),
        ),
  );
}

// --- Test Detail ---
function TestDetail({ id }) {
  const [tc, setTc] = useState(null);
  const [feedback, setFeedback] = useState('');

  const load = useCallback(() => { api.get(`/tests/${id}`).then(setTc); }, [id]);
  useEffect(load, [id]);

  if (!tc) return h(Loading);

  async function updateStatus(s) { await api.put(`/tests/${id}`, { status: s }); load(); }
  async function addFb(e) { e.preventDefault(); await api.post('/feedback', { target: id, message: feedback, author: 'human' }); setFeedback(''); load(); }

  const feedbackEntries = parseFeedback(tc.content);

  return h(Fragment, null,
    h('a', { class: 'back-link', href: `#/tasks/${tc.taskId}` }, icons.arrow, ` ${tc.taskId}`),
    h('div', { class: 'detail-title' },
      h('span', { class: 'id-tag' }, tc.id),
      tc.title,
    ),
    h('div', { class: 'meta-row' },
      h('dl', { class: 'meta-item' },
        h('dt', null, 'Task'),
        h('dd', null, h('a', { href: `#/tasks/${tc.taskId}`, style: 'color: var(--accent-blue)' }, tc.taskId)),
      ),
      h('dl', { class: 'meta-item' },
        h('dt', null, 'Status'),
        h('dd', null, h('select', { value: tc.status, onChange: (e) => updateStatus(e.target.value) },
          h('option', { value: 'pending' }, 'Pending'),
          h('option', { value: 'pass' }, 'Pass'),
          h('option', { value: 'fail' }, 'Fail'),
          h('option', { value: 'neutral' }, 'Neutral'),
          h('option', { value: 'skip' }, 'Skip'),
        )),
      ),
      h('dl', { class: 'meta-item' }, h('dt', null, 'Tested At'), h('dd', null, tc.testedAt ? new Date(tc.testedAt).toLocaleString() : '\u2014')),
      h('dl', { class: 'meta-item' }, h('dt', null, 'Tested By'), h('dd', null, tc.testedBy || '\u2014')),
    ),
    h('div', { class: 'md-content', dangerouslySetInnerHTML: { __html: simpleMarkdown(extractBeforeFeedback(tc.content)) } }),

    h('div', { class: 'section-divider' }),
    h('div', { class: 'section-header' },
      h('h2', null, 'Feedback', h('span', { class: 'count' }, feedbackEntries.length)),
    ),
    h('div', { class: 'feedback-list' },
      feedbackEntries.length === 0
        ? h('div', { class: 'empty-state' }, h('p', null, 'No feedback yet.'))
        : feedbackEntries.map((f, i) =>
            h('div', { key: i, class: `feedback-entry ${f.author}` },
              h('div', { class: 'feedback-meta' },
                h('span', { class: 'author' }, f.author),
                h('span', { class: 'timestamp' }, f.timestamp),
                f.status && h(Badge, { status: f.status }),
              ),
              h('div', { class: 'feedback-message' }, f.message),
            ),
          ),
    ),
    h('form', { class: 'feedback-form', onSubmit: addFb },
      h('textarea', { rows: 1, placeholder: 'Write feedback...', value: feedback, onInput: (e) => setFeedback(e.target.value), required: true }),
      h('button', { type: 'submit', class: 'btn btn-primary' }, 'Send'),
    ),
  );
}

// --- Helpers ---
function extractSection(c, h) {
  const m = c.match(new RegExp(`## ${h}\\n([\\s\\S]*?)(?=\\n## |$)`));
  return m ? m[1].trim() : '';
}

function extractBeforeFeedback(c) {
  const i = c.indexOf('## Feedback');
  return i !== -1 ? c.substring(0, i).trim() : c;
}

function parseFeedback(c) {
  const i = c.indexOf('## Feedback');
  if (i === -1) return [];
  const s = c.substring(i + 11);
  const entries = [];
  const re = /### \[(.+?)\] (\w+)(?:\s+\((\w+)\))?\n([\s\S]*?)(?=\n### \[|$)/g;
  let m;
  while ((m = re.exec(s)) !== null) {
    entries.push({ timestamp: m[1], author: m[2].toLowerCase(), status: m[3]?.toLowerCase(), message: m[4].trim() });
  }
  return entries;
}

function getLastFeedback(content) {
  const entries = parseFeedback(content);
  return entries.length > 0 ? entries[entries.length - 1] : null;
}

function truncate(str, max) {
  if (!str) return '';
  return str.length > max ? str.substring(0, max) + '\u2026' : str;
}

function simpleMarkdown(t) {
  if (!t) return '';
  return t
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/^### (.+)$/gm, '<h3>$1</h3>')
    .replace(/^## (.+)$/gm, '<h2>$1</h2>')
    .replace(/^# (.+)$/gm, '<h1>$1</h1>')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    .replace(/`(.+?)`/g, '<code>$1</code>')
    .replace(/^- (.+)$/gm, '<li>$1</li>')
    .replace(/(<li>.*<\/li>\n?)+/g, '<ul>$&</ul>')
    .replace(/^\d+\. (.+)$/gm, '<li>$1</li>')
    .replace(/^(?!<[hulo]|<li)(.*\S.*)$/gm, '<p>$1</p>')
    .replace(/_Pending testing_/g, '<em>Pending testing</em>');
}

// --- App ---
function App() {
  const route = useRouter();
  const [projectName, setProjectName] = useState('');
  const [logoUrl, setLogoUrl] = useState(null);

  const loadProjectInfo = useCallback(() => {
    api.get('/project').then((p) => {
      const name = p.name || '';
      setProjectName(name);
      document.title = name ? `${name} — QA Manager` : 'QA Manager';
    }).catch(() => {});
    // Check if logo exists
    fetch('/api/logo').then((r) => {
      if (r.ok) setLogoUrl('/api/logo?' + Date.now());
      else setLogoUrl(null);
    }).catch(() => setLogoUrl(null));
  }, []);
  useEffect(loadProjectInfo, []);

  let page;
  if (route === '#/' || route === '') page = h(Dashboard);
  else if (route === '#/project') page = h(ProjectPage, { onProjectUpdate: loadProjectInfo });
  else if (route === '#/tasks') page = h(TasksPage);
  else if (route.startsWith('#/tasks/')) page = h(TaskDetail, { id: route.replace('#/tasks/', ''), key: route });
  else if (route === '#/tests') page = h(TestsPage);
  else if (route.startsWith('#/tests/')) page = h(TestDetail, { id: route.replace('#/tests/', ''), key: route });
  else page = h('div', { class: 'empty-state' }, h('p', null, '404 \u2014 Not Found'));

  return h('div', { class: 'app-layout' },
    h(Sidebar, { route, projectName, logoUrl }),
    h('main', { class: 'main-content' }, page),
  );
}

render(h(App), document.getElementById('app'));
