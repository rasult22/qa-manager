import { h, Fragment } from 'preact';
import { useState, useEffect, useCallback } from 'preact/hooks';
import { api } from '../api.js';
import { icons } from '../icons.js';
import { goBack, navigate } from '../router.js';
import { Badge, Priority, Loading, TestRowWithFeedback } from '../components.jsx';
import { extractSection, parseFeedback, extractBeforeFeedback, simpleMarkdown } from '../helpers.js';

export function TaskDetail({ id }) {
  const [task, setTask] = useState(null);
  const [tests, setTests] = useState([]);
  const [feedback, setFeedback] = useState('');
  const [showTestForm, setShowTestForm] = useState(false);
  const [testForm, setTestForm] = useState({ title: '', steps: '', expected: '', module: '', path: '' });
  const [editing, setEditing] = useState(false);
  const [editForm, setEditForm] = useState({ title: '', description: '', acceptanceCriteria: '', priority: '', module: '' });

  const load = useCallback(() => {
    api.get(`/tasks/${id}`).then((t) => { setTask(t); setTests(t.testCaseDetails || []); });
  }, [id]);
  useEffect(load, [id]);

  if (!task) return h(Loading);

  async function handleDelete() {
    if (!window.confirm(`Delete task ${id}? This cannot be undone.`)) return;
    await api.del(`/tasks/${id}`);
    navigate('#/tasks');
  }
  function startEdit() {
    const c = task.content || '';
    setEditForm({
      title: task.title,
      description: extractSection(c, 'Description'),
      acceptanceCriteria: extractSection(c, 'Acceptance Criteria'),
      priority: task.priority,
      module: task.module || '',
    });
    setEditing(true);
  }
  async function saveEdit() {
    const feedbackSection = task.content.indexOf('## Feedback') !== -1
      ? task.content.substring(task.content.indexOf('## Feedback'))
      : '## Feedback';
    const content = `## Description\n${editForm.description}\n\n## Acceptance Criteria\n${editForm.acceptanceCriteria}\n\n${feedbackSection}`;
    await api.put(`/tasks/${id}`, {
      title: editForm.title,
      priority: editForm.priority,
      module: editForm.module,
      content,
    });
    setEditing(false);
    load();
  }
  async function updateStatus(s) { await api.put(`/tasks/${id}`, { status: s }); load(); }
  async function addFb(e) { e.preventDefault(); await api.post('/feedback', { target: id, message: feedback, author: 'human' }); setFeedback(''); load(); }
  async function createTest(e) {
    e.preventDefault();
    await api.post('/tests', { title: testForm.title, taskId: id, steps: testForm.steps, expectedResult: testForm.expected, module: testForm.module || task.module, path: testForm.path });
    setTestForm({ title: '', steps: '', expected: '', module: '', path: '' }); setShowTestForm(false); load();
  }

  const feedbackEntries = parseFeedback(task.content);

  return h(Fragment, null,
    h('a', { class: 'back-link', href: '#/tasks', onClick: (e) => { e.preventDefault(); goBack(); } }, icons.arrow, ' Back'),
    h('div', { class: 'detail-title' },
      h('span', { class: 'id-tag' }, task.id),
      task.title,
      h('div', { style: 'margin-left: auto; display: flex; gap: 8px' },
        h('button', { class: 'btn btn-sm', onClick: editing ? () => setEditing(false) : startEdit }, editing ? 'Cancel' : 'Edit'),
        h('button', { class: 'btn btn-sm btn-danger', onClick: handleDelete }, icons.trash, ' Delete'),
      ),
    ),
    editing
      ? h('div', { class: 'form-card' },
          h('div', { class: 'form-row' },
            h('div', { class: 'form-group form-group-grow' },
              h('label', { class: 'form-label' }, 'Title'),
              h('input', { class: 'form-input', type: 'text', value: editForm.title, onInput: (e) => setEditForm({ ...editForm, title: e.target.value }) }),
            ),
            h('div', { class: 'form-group' },
              h('label', { class: 'form-label' }, 'Module'),
              h('input', { class: 'form-input', type: 'text', value: editForm.module, onInput: (e) => setEditForm({ ...editForm, module: e.target.value }), placeholder: 'e.g. CLI, Web UI' }),
            ),
            h('div', { class: 'form-group' },
              h('label', { class: 'form-label' }, 'Priority'),
              h('select', { class: 'form-select', value: editForm.priority, onChange: (e) => setEditForm({ ...editForm, priority: e.target.value }) },
                h('option', { value: 'low' }, 'Low'),
                h('option', { value: 'medium' }, 'Medium'),
                h('option', { value: 'high' }, 'High'),
                h('option', { value: 'critical' }, 'Critical'),
              ),
            ),
          ),
          h('div', { class: 'form-group' },
            h('label', { class: 'form-label' }, 'Description'),
            h('textarea', { class: 'form-textarea', rows: 5, value: editForm.description, onInput: (e) => setEditForm({ ...editForm, description: e.target.value }) }),
          ),
          h('div', { class: 'form-group' },
            h('label', { class: 'form-label' }, 'Acceptance Criteria'),
            h('textarea', { class: 'form-textarea', rows: 4, value: editForm.acceptanceCriteria, onInput: (e) => setEditForm({ ...editForm, acceptanceCriteria: e.target.value }), placeholder: '- [ ] Criterion 1\n- [ ] Criterion 2' }),
          ),
          h('div', { class: 'form-actions' },
            h('button', { class: 'btn btn-primary', onClick: saveEdit }, 'Save Changes'),
            h('button', { class: 'btn', onClick: () => setEditing(false) }, 'Cancel'),
          ),
        )
      : h(Fragment, null,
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
        ),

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
