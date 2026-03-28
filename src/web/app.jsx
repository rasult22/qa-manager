import { h, Fragment, render } from 'preact';
import { useState, useEffect, useCallback } from 'preact/hooks';

// --- API helpers ---
const api = {
  async get(path) {
    const res = await fetch(`/api${path}`);
    if (!res.ok) throw new Error(await res.text());
    return res.json();
  },
  async post(path, body) {
    const res = await fetch(`/api${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (!res.ok) throw new Error(await res.text());
    return res.json();
  },
  async put(path, body) {
    const res = await fetch(`/api${path}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (!res.ok) throw new Error(await res.text());
    return res.json();
  },
  async del(path) {
    const res = await fetch(`/api${path}`, { method: 'DELETE' });
    if (!res.ok) throw new Error(await res.text());
    return res.json();
  },
};

// --- Router ---
function useRouter() {
  const [route, setRoute] = useState(window.location.hash || '#/');
  useEffect(() => {
    const handler = () => setRoute(window.location.hash || '#/');
    window.addEventListener('hashchange', handler);
    return () => window.removeEventListener('hashchange', handler);
  }, []);
  return route;
}

function navigate(hash) {
  window.location.hash = hash;
}

// --- Components ---
function Badge({ status }) {
  return h('span', { class: `badge badge-${status}` }, status);
}

function Priority({ level }) {
  return h('span', { class: `priority-${level}` }, level);
}

function Sidebar({ route }) {
  const links = [
    ['#/', 'Dashboard'],
    ['#/project', 'Project'],
    ['#/tasks', 'Tasks'],
    ['#/tests', 'Test Cases'],
  ];
  return h('aside', { class: 'sidebar' },
    h('h2', null, 'QA Manager'),
    h('nav', null,
      links.map(([href, label]) =>
        h('a', {
          href,
          class: route === href || (href !== '#/' && route.startsWith(href)) ? 'active' : '',
        }, label)
      )
    )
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

  if (!stats) return h('p', { 'aria-busy': 'true' }, 'Loading...');

  return h(Fragment, null,
    h('h1', null, 'Dashboard'),
    h('div', { class: 'stats-grid' },
      h('div', { class: 'stat-card' },
        h('div', { class: 'stat-value' }, stats.tasks.total),
        h('div', { class: 'stat-label' }, 'Total Tasks')
      ),
      h('div', { class: 'stat-card' },
        h('div', { class: 'stat-value', style: 'color: #d97706' }, stats.tasks['in-progress']),
        h('div', { class: 'stat-label' }, 'In Progress')
      ),
      h('div', { class: 'stat-card' },
        h('div', { class: 'stat-value', style: 'color: #059669' }, stats.tasks.done),
        h('div', { class: 'stat-label' }, 'Done')
      ),
      h('div', { class: 'stat-card' },
        h('div', { class: 'stat-value', style: 'color: #059669' }, stats.testCases.pass),
        h('div', { class: 'stat-label' }, 'Tests Passed')
      ),
      h('div', { class: 'stat-card' },
        h('div', { class: 'stat-value', style: 'color: #dc2626' }, stats.testCases.fail),
        h('div', { class: 'stat-label' }, 'Tests Failed')
      ),
      h('div', { class: 'stat-card' },
        h('div', { class: 'stat-value' }, stats.testCases.pending),
        h('div', { class: 'stat-label' }, 'Tests Pending')
      ),
    ),
    h('h2', null, 'Recent Tasks'),
    tasks.length === 0
      ? h('p', { class: 'empty-state' }, 'No tasks yet. Create your first task!')
      : h('table', { class: 'data-table', role: 'grid' },
          h('thead', null,
            h('tr', null,
              h('th', null, 'ID'),
              h('th', null, 'Title'),
              h('th', null, 'Status'),
              h('th', null, 'Priority'),
            )
          ),
          h('tbody', null,
            tasks.slice(0, 10).map(t =>
              h('tr', { key: t.id, style: 'cursor:pointer', onClick: () => navigate(`#/tasks/${t.id}`) },
                h('td', { class: 'id-col' }, t.id),
                h('td', { class: 'title-col' }, t.title),
                h('td', null, h(Badge, { status: t.status })),
                h('td', null, h(Priority, { level: t.priority })),
              )
            )
          )
        )
  );
}

// --- Project ---
function ProjectPage() {
  const [project, setProject] = useState(null);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ mission: '', description: '', goals: '' });

  const load = useCallback(() => {
    api.get('/project').then((p) => {
      setProject(p);
      const content = p.content || '';
      const mission = extractSection(content, 'Mission');
      const description = extractSection(content, 'Description');
      const goals = extractSection(content, 'Goals');
      setForm({ mission, description, goals });
    });
  }, []);

  useEffect(load, []);

  if (!project) return h('p', { 'aria-busy': 'true' }, 'Loading...');

  async function save() {
    const content = `## Mission\n${form.mission}\n\n## Description\n${form.description}\n\n## Goals\n${form.goals}`;
    await api.put('/project', { content });
    setEditing(false);
    load();
  }

  if (editing) {
    return h(Fragment, null,
      h('h1', null, 'Project Settings'),
      h('div', { class: 'inline-form' },
        h('label', null, 'Mission',
          h('textarea', {
            rows: 3,
            value: form.mission,
            onInput: (e) => setForm({ ...form, mission: e.target.value }),
          })
        ),
        h('label', null, 'Description',
          h('textarea', {
            rows: 5,
            value: form.description,
            onInput: (e) => setForm({ ...form, description: e.target.value }),
          })
        ),
        h('label', null, 'Goals',
          h('textarea', {
            rows: 4,
            value: form.goals,
            onInput: (e) => setForm({ ...form, goals: e.target.value }),
            placeholder: '- Goal 1\n- Goal 2',
          })
        ),
        h('div', { style: 'display:flex;gap:0.5rem' },
          h('button', { onClick: save }, 'Save'),
          h('button', { class: 'secondary', onClick: () => setEditing(false) }, 'Cancel'),
        ),
      )
    );
  }

  return h(Fragment, null,
    h('div', { style: 'display:flex;justify-content:space-between;align-items:center' },
      h('h1', null, 'Project'),
      h('button', { onClick: () => setEditing(true) }, 'Edit'),
    ),
    h('div', { class: 'meta-grid' },
      h('dt', null, 'Status'), h('dd', null, h(Badge, { status: project.status })),
      h('dt', null, 'Created'), h('dd', null, new Date(project.createdAt).toLocaleDateString()),
    ),
    h('div', { class: 'md-content', dangerouslySetInnerHTML: { __html: simpleMarkdown(project.content) } }),
  );
}

// --- Tasks ---
function TasksPage() {
  const [tasks, setTasks] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ title: '', description: '', priority: 'medium' });

  const load = useCallback(() => { api.get('/tasks').then(setTasks); }, []);
  useEffect(load, []);

  async function create(e) {
    e.preventDefault();
    await api.post('/tasks', form);
    setForm({ title: '', description: '', priority: 'medium' });
    setShowForm(false);
    load();
  }

  return h(Fragment, null,
    h('div', { style: 'display:flex;justify-content:space-between;align-items:center' },
      h('h1', null, 'Tasks'),
      h('button', { onClick: () => setShowForm(!showForm) }, showForm ? 'Cancel' : '+ New Task'),
    ),
    showForm && h('form', { class: 'inline-form', onSubmit: create },
      h('label', null, 'Title',
        h('input', {
          type: 'text', required: true, value: form.title,
          onInput: (e) => setForm({ ...form, title: e.target.value }),
        })
      ),
      h('label', null, 'Description',
        h('textarea', {
          rows: 3, value: form.description,
          onInput: (e) => setForm({ ...form, description: e.target.value }),
        })
      ),
      h('label', null, 'Priority',
        h('select', {
          value: form.priority,
          onChange: (e) => setForm({ ...form, priority: e.target.value }),
        },
          h('option', { value: 'low' }, 'Low'),
          h('option', { value: 'medium' }, 'Medium'),
          h('option', { value: 'high' }, 'High'),
          h('option', { value: 'critical' }, 'Critical'),
        )
      ),
      h('button', { type: 'submit' }, 'Create Task'),
    ),
    tasks.length === 0
      ? h('div', { class: 'empty-state' }, h('p', null, 'No tasks yet.'))
      : h('table', { class: 'data-table', role: 'grid' },
          h('thead', null,
            h('tr', null,
              h('th', null, 'ID'),
              h('th', null, 'Title'),
              h('th', null, 'Status'),
              h('th', null, 'Priority'),
              h('th', null, 'Tests'),
            )
          ),
          h('tbody', null,
            tasks.map(t =>
              h('tr', { key: t.id, style: 'cursor:pointer', onClick: () => navigate(`#/tasks/${t.id}`) },
                h('td', { class: 'id-col' }, t.id),
                h('td', { class: 'title-col' }, t.title),
                h('td', null, h(Badge, { status: t.status })),
                h('td', null, h(Priority, { level: t.priority })),
                h('td', null, t.testCases ? t.testCases.length : 0),
              )
            )
          )
        )
  );
}

// --- Task Detail ---
function TaskDetail({ id }) {
  const [task, setTask] = useState(null);
  const [tests, setTests] = useState([]);
  const [feedback, setFeedback] = useState('');
  const [showTestForm, setShowTestForm] = useState(false);
  const [testForm, setTestForm] = useState({ title: '', steps: '', expected: '' });

  const load = useCallback(() => {
    api.get(`/tasks/${id}`).then((t) => {
      setTask(t);
      setTests(t.testCaseDetails || []);
    });
  }, [id]);
  useEffect(load, [id]);

  if (!task) return h('p', { 'aria-busy': 'true' }, 'Loading...');

  async function updateStatus(status) {
    await api.put(`/tasks/${id}`, { status });
    load();
  }

  async function addFeedback(e) {
    e.preventDefault();
    await api.post('/feedback', { target: id, message: feedback, author: 'human' });
    setFeedback('');
    load();
  }

  async function createTest(e) {
    e.preventDefault();
    await api.post('/tests', {
      title: testForm.title,
      taskId: id,
      steps: testForm.steps,
      expectedResult: testForm.expected,
    });
    setTestForm({ title: '', steps: '', expected: '' });
    setShowTestForm(false);
    load();
  }

  async function quickTestStatus(testId, status) {
    await api.put(`/tests/${testId}`, { status });
    load();
  }

  // Parse feedback from content
  const feedbackEntries = parseFeedback(task.content);

  return h(Fragment, null,
    h('a', { class: 'back-link', href: '#/tasks' }, '< Back to Tasks'),
    h('div', { class: 'detail-header' },
      h('h1', null, `${task.id}: ${task.title}`),
    ),
    h('div', { class: 'meta-grid' },
      h('dt', null, 'Status'),
      h('dd', null,
        h('select', { value: task.status, onChange: (e) => updateStatus(e.target.value) },
          h('option', { value: 'todo' }, 'Todo'),
          h('option', { value: 'in-progress' }, 'In Progress'),
          h('option', { value: 'done' }, 'Done'),
          h('option', { value: 'blocked' }, 'Blocked'),
        )
      ),
      h('dt', null, 'Priority'), h('dd', null, h(Priority, { level: task.priority })),
      h('dt', null, 'Created'), h('dd', null, new Date(task.createdAt).toLocaleString()),
      h('dt', null, 'Updated'), h('dd', null, new Date(task.updatedAt).toLocaleString()),
    ),
    h('div', { class: 'md-content', dangerouslySetInnerHTML: { __html: simpleMarkdown(extractBeforeFeedback(task.content)) } }),

    h('hr', null),
    h('div', { style: 'display:flex;justify-content:space-between;align-items:center' },
      h('h2', null, `Test Cases (${tests.length})`),
      h('button', { onClick: () => setShowTestForm(!showTestForm) }, showTestForm ? 'Cancel' : '+ Add Test'),
    ),
    showTestForm && h('form', { class: 'inline-form', onSubmit: createTest },
      h('label', null, 'Title',
        h('input', { type: 'text', required: true, value: testForm.title, onInput: (e) => setTestForm({ ...testForm, title: e.target.value }) }),
      ),
      h('label', null, 'Steps',
        h('textarea', { rows: 3, value: testForm.steps, onInput: (e) => setTestForm({ ...testForm, steps: e.target.value }), placeholder: '1. Step one\n2. Step two' }),
      ),
      h('label', null, 'Expected Result',
        h('textarea', { rows: 2, value: testForm.expected, onInput: (e) => setTestForm({ ...testForm, expected: e.target.value }) }),
      ),
      h('button', { type: 'submit' }, 'Create Test Case'),
    ),
    tests.length === 0
      ? h('p', { style: 'color: var(--pico-muted-color)' }, 'No test cases yet.')
      : h('table', { class: 'data-table', role: 'grid' },
          h('thead', null,
            h('tr', null,
              h('th', null, 'ID'),
              h('th', null, 'Title'),
              h('th', null, 'Status'),
              h('th', null, 'Actions'),
            )
          ),
          h('tbody', null,
            tests.map(tc =>
              h('tr', { key: tc.id },
                h('td', { class: 'id-col' },
                  h('a', { href: `#/tests/${tc.id}` }, tc.id),
                ),
                h('td', { class: 'title-col' }, tc.title),
                h('td', null, h(Badge, { status: tc.status })),
                h('td', { class: 'actions-col' },
                  h('div', { class: 'quick-actions' },
                    h('button', {
                      class: tc.status === 'pass' ? '' : 'outline',
                      onClick: (e) => { e.stopPropagation(); quickTestStatus(tc.id, 'pass'); },
                    }, 'Pass'),
                    h('button', {
                      class: tc.status === 'fail' ? 'secondary' : 'outline secondary',
                      onClick: (e) => { e.stopPropagation(); quickTestStatus(tc.id, 'fail'); },
                    }, 'Fail'),
                  )
                ),
              )
            )
          )
        ),

    h('hr', null),
    h('h2', null, 'Feedback'),
    h('div', { class: 'feedback-list' },
      feedbackEntries.length === 0
        ? h('p', { style: 'color: var(--pico-muted-color)' }, 'No feedback yet.')
        : feedbackEntries.map((f, i) =>
            h('div', { key: i, class: `feedback-entry ${f.author}` },
              h('div', { class: 'feedback-meta' },
                h('strong', null, f.author), ' ', f.timestamp,
                f.status && h('span', null, ' ', h(Badge, { status: f.status })),
              ),
              h('p', null, f.message),
            )
          )
    ),
    h('form', { onSubmit: addFeedback, style: 'margin-top:1rem' },
      h('textarea', {
        rows: 2,
        placeholder: 'Add feedback...',
        value: feedback,
        onInput: (e) => setFeedback(e.target.value),
        required: true,
      }),
      h('button', { type: 'submit' }, 'Send Feedback'),
    ),
  );
}

// --- Tests Page ---
function TestsPage() {
  const [tests, setTests] = useState([]);
  const load = useCallback(() => { api.get('/tests').then(setTests); }, []);
  useEffect(load, []);

  async function quickStatus(id, status) {
    await api.put(`/tests/${id}`, { status });
    load();
  }

  return h(Fragment, null,
    h('h1', null, 'Test Cases'),
    tests.length === 0
      ? h('div', { class: 'empty-state' }, h('p', null, 'No test cases yet. Create them from a task page.'))
      : h('table', { class: 'data-table', role: 'grid' },
          h('thead', null,
            h('tr', null,
              h('th', null, 'ID'),
              h('th', null, 'Title'),
              h('th', null, 'Task'),
              h('th', null, 'Status'),
              h('th', null, 'Actions'),
            )
          ),
          h('tbody', null,
            tests.map(tc =>
              h('tr', { key: tc.id },
                h('td', { class: 'id-col' },
                  h('a', { href: `#/tests/${tc.id}` }, tc.id)
                ),
                h('td', { class: 'title-col' }, tc.title),
                h('td', null, h('a', { href: `#/tasks/${tc.taskId}` }, tc.taskId)),
                h('td', null, h(Badge, { status: tc.status })),
                h('td', { class: 'actions-col' },
                  h('div', { class: 'quick-actions' },
                    h('button', {
                      class: tc.status === 'pass' ? '' : 'outline',
                      onClick: () => quickStatus(tc.id, 'pass'),
                    }, 'Pass'),
                    h('button', {
                      class: tc.status === 'fail' ? 'secondary' : 'outline secondary',
                      onClick: () => quickStatus(tc.id, 'fail'),
                    }, 'Fail'),
                  )
                ),
              )
            )
          )
        )
  );
}

// --- Test Detail ---
function TestDetail({ id }) {
  const [tc, setTc] = useState(null);
  const [feedback, setFeedback] = useState('');

  const load = useCallback(() => { api.get(`/tests/${id}`).then(setTc); }, [id]);
  useEffect(load, [id]);

  if (!tc) return h('p', { 'aria-busy': 'true' }, 'Loading...');

  async function updateStatus(status) {
    await api.put(`/tests/${id}`, { status });
    load();
  }

  async function addFeedbackHandler(e) {
    e.preventDefault();
    await api.post('/feedback', { target: id, message: feedback, author: 'human' });
    setFeedback('');
    load();
  }

  const feedbackEntries = parseFeedback(tc.content);

  return h(Fragment, null,
    h('a', { class: 'back-link', href: `#/tasks/${tc.taskId}` }, `< Back to ${tc.taskId}`),
    h('div', { class: 'detail-header' },
      h('h1', null, `${tc.id}: ${tc.title}`),
    ),
    h('div', { class: 'meta-grid' },
      h('dt', null, 'Task'), h('dd', null, h('a', { href: `#/tasks/${tc.taskId}` }, tc.taskId)),
      h('dt', null, 'Status'),
      h('dd', null,
        h('select', { value: tc.status, onChange: (e) => updateStatus(e.target.value) },
          h('option', { value: 'pending' }, 'Pending'),
          h('option', { value: 'pass' }, 'Pass'),
          h('option', { value: 'fail' }, 'Fail'),
          h('option', { value: 'skip' }, 'Skip'),
        )
      ),
      h('dt', null, 'Tested At'), h('dd', null, tc.testedAt ? new Date(tc.testedAt).toLocaleString() : '—'),
      h('dt', null, 'Tested By'), h('dd', null, tc.testedBy || '—'),
    ),
    h('div', { class: 'md-content', dangerouslySetInnerHTML: { __html: simpleMarkdown(extractBeforeFeedback(tc.content)) } }),

    h('hr', null),
    h('h2', null, 'Feedback'),
    h('div', { class: 'feedback-list' },
      feedbackEntries.length === 0
        ? h('p', { style: 'color: var(--pico-muted-color)' }, 'No feedback yet.')
        : feedbackEntries.map((f, i) =>
            h('div', { key: i, class: `feedback-entry ${f.author}` },
              h('div', { class: 'feedback-meta' },
                h('strong', null, f.author), ' ', f.timestamp,
                f.status && h('span', null, ' ', h(Badge, { status: f.status })),
              ),
              h('p', null, f.message),
            )
          )
    ),
    h('form', { onSubmit: addFeedbackHandler, style: 'margin-top:1rem' },
      h('textarea', {
        rows: 2, placeholder: 'Add feedback...', value: feedback,
        onInput: (e) => setFeedback(e.target.value), required: true,
      }),
      h('button', { type: 'submit' }, 'Send Feedback'),
    ),
  );
}

// --- Helpers ---
function extractSection(content, heading) {
  const regex = new RegExp(`## ${heading}\\n([\\s\\S]*?)(?=\\n## |$)`);
  const match = content.match(regex);
  return match ? match[1].trim() : '';
}

function extractBeforeFeedback(content) {
  const idx = content.indexOf('## Feedback');
  return idx !== -1 ? content.substring(0, idx).trim() : content;
}

function parseFeedback(content) {
  const idx = content.indexOf('## Feedback');
  if (idx === -1) return [];
  const section = content.substring(idx + '## Feedback'.length);
  const entries = [];
  const regex = /### \[(.+?)\] (\w+)(?:\s+\((\w+)\))?\n([\s\S]*?)(?=\n### \[|$)/g;
  let match;
  while ((match = regex.exec(section)) !== null) {
    entries.push({
      timestamp: match[1],
      author: match[2].toLowerCase(),
      status: match[3]?.toLowerCase(),
      message: match[4].trim(),
    });
  }
  return entries;
}

function simpleMarkdown(text) {
  if (!text) return '';
  return text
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

  let page;
  if (route === '#/' || route === '') {
    page = h(Dashboard, null);
  } else if (route === '#/project') {
    page = h(ProjectPage, null);
  } else if (route === '#/tasks') {
    page = h(TasksPage, null);
  } else if (route.startsWith('#/tasks/')) {
    const id = route.replace('#/tasks/', '');
    page = h(TaskDetail, { id, key: id });
  } else if (route === '#/tests') {
    page = h(TestsPage, null);
  } else if (route.startsWith('#/tests/')) {
    const id = route.replace('#/tests/', '');
    page = h(TestDetail, { id, key: id });
  } else {
    page = h('h1', null, '404 — Not Found');
  }

  return h('div', { class: 'app-layout' },
    h(Sidebar, { route }),
    h('main', { class: 'main-content' }, page),
  );
}

render(h(App, null), document.getElementById('app'));
