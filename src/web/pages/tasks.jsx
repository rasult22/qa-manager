import { h, Fragment } from 'preact';
import { useState, useEffect, useCallback } from 'preact/hooks';
import { api } from '../api.js';
import { navigate } from '../router.js';
import { icons } from '../icons.js';
import { Badge, Priority, KanbanBoard } from '../components.jsx';

const TASK_COLUMNS = {
  status: [
    { key: 'todo', label: 'Todo' },
    { key: 'in-progress', label: 'In Progress' },
    { key: 'done', label: 'Done' },
    { key: 'blocked', label: 'Blocked' },
  ],
  priority: [
    { key: 'critical', label: 'Critical' },
    { key: 'high', label: 'High' },
    { key: 'medium', label: 'Medium' },
    { key: 'low', label: 'Low' },
  ],
  module: 'auto',
};

function renderTaskCard(t) {
  return h(Fragment, null,
    h('div', { class: 'kanban-card-id' }, t.id),
    h('div', { class: 'kanban-card-title' }, t.title),
    h('div', { class: 'kanban-card-meta' },
      h(Badge, { status: t.status }),
      h(Priority, { level: t.priority }),
      t.module && h('span', { class: 'module-tag' }, t.module),
    ),
  );
}

export function TasksPage({ params }) {
  const [tasks, setTasks] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [moduleFilter, setModuleFilter] = useState(params.module || '');
  const [form, setForm] = useState({ title: '', description: '', acceptanceCriteria: '', priority: 'medium', module: '' });
  const [viewMode, setViewMode] = useState(localStorage.getItem('tasks-view') || 'list');
  const [groupBy, setGroupBy] = useState(localStorage.getItem('tasks-group') || 'status');

  const load = useCallback(() => { api.get('/tasks').then(setTasks); }, []);
  useEffect(load, []);

  const modules = [...new Set(tasks.map(t => t.module).filter(Boolean))].sort();
  const filtered = moduleFilter ? tasks.filter(t => t.module === moduleFilter) : tasks;

  function onModuleChange(value) {
    setModuleFilter(value);
    navigate('#/tasks', value ? { module: value } : {});
  }

  function onViewChange(mode) {
    setViewMode(mode);
    localStorage.setItem('tasks-view', mode);
  }

  function onGroupChange(value) {
    setGroupBy(value);
    localStorage.setItem('tasks-group', value);
  }

  async function handleDelete(taskId, e) {
    e.stopPropagation();
    if (!window.confirm(`Delete task ${taskId}? This cannot be undone.`)) return;
    await api.del(`/tasks/${taskId}`);
    load();
  }

  async function create(e) {
    e.preventDefault();
    await api.post('/tasks', form);
    setForm({ title: '', description: '', acceptanceCriteria: '', priority: 'medium', module: '' });
    setShowForm(false);
    load();
  }

  return h(Fragment, null,
    h('div', { class: 'page-header' },
      h('div', null, h('h1', null, 'Tasks')),
      h('div', { class: 'page-header-actions' },
        h('div', { class: 'view-toggle' },
          h('button', { class: viewMode === 'list' ? 'active' : '', onClick: () => onViewChange('list'), title: 'List view' }, icons.listView),
          h('button', { class: viewMode === 'board' ? 'active' : '', onClick: () => onViewChange('board'), title: 'Board view' }, icons.boardView),
        ),
        viewMode === 'board' && h('select', {
          class: 'form-select group-select',
          value: groupBy,
          onChange: (e) => onGroupChange(e.target.value),
        },
          h('option', { value: 'status' }, 'By status'),
          h('option', { value: 'priority' }, 'By priority'),
          h('option', { value: 'module' }, 'By module'),
        ),
        modules.length > 0 && h('select', {
          class: 'form-select filter-select',
          value: moduleFilter,
          onChange: (e) => onModuleChange(e.target.value),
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
        h('label', { class: 'form-label' }, 'Acceptance Criteria'),
        h('textarea', { class: 'form-textarea', rows: 3, value: form.acceptanceCriteria, onInput: (e) => setForm({ ...form, acceptanceCriteria: e.target.value }), placeholder: '- [ ] Criterion 1\n- [ ] Criterion 2' }),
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
      : viewMode === 'board'
        ? h(KanbanBoard, {
            items: filtered,
            groupBy: groupBy,
            columns: TASK_COLUMNS[groupBy],
            renderCard: renderTaskCard,
            onCardClick: (t) => navigate(`#/tasks/${t.id}`),
          })
        : h('div', { class: 'table-wrap' },
            h('table', { class: 'data-table' },
              h('thead', null,
                h('tr', null, h('th', null, 'ID'), h('th', null, 'Title'), h('th', null, 'Module'), h('th', null, 'Status'), h('th', null, 'Priority'), h('th', null, 'Tests'), h('th', null, '')),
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
                    h('td', { class: 'actions-col' },
                      h('button', { class: 'btn btn-sm btn-icon btn-danger', onClick: (e) => handleDelete(t.id, e), title: 'Delete' }, icons.trash),
                    ),
                  ),
                ),
              ),
            ),
          ),
  );
}
