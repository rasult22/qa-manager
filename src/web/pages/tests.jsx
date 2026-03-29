import { h, Fragment } from 'preact';
import { useState, useEffect, useCallback } from 'preact/hooks';
import { api } from '../api.js';
import { navigate } from '../router.js';
import { icons } from '../icons.js';
import { Badge, TestRowWithFeedback, KanbanBoard } from '../components.jsx';

const TEST_COLUMNS = {
  status: [
    { key: 'pending', label: 'Pending' },
    { key: 'pass', label: 'Pass' },
    { key: 'fail', label: 'Fail' },
    { key: 'skip', label: 'Skip' },
    { key: 'neutral', label: 'Neutral' },
  ],
  module: 'auto',
};

function renderTestCard(tc) {
  return h(Fragment, null,
    h('div', { class: 'kanban-card-id' }, tc.id),
    h('div', { class: 'kanban-card-title' }, tc.title),
    h('div', { class: 'kanban-card-meta' },
      h(Badge, { status: tc.status }),
      tc.taskId && h('span', { class: 'kanban-card-id' }, tc.taskId),
      tc.module && h('span', { class: 'module-tag' }, tc.module),
    ),
  );
}

export function TestsPage({ params }) {
  const [tests, setTests] = useState([]);
  const [moduleFilter, setModuleFilter] = useState(params.module || '');
  const [viewMode, setViewMode] = useState(localStorage.getItem('tests-view') || 'list');
  const [groupBy, setGroupBy] = useState(localStorage.getItem('tests-group') || 'status');

  const load = useCallback(() => { api.get('/tests').then(setTests); }, []);
  useEffect(load, []);

  const modules = [...new Set(tests.map(t => t.module).filter(Boolean))].sort();
  const filtered = moduleFilter ? tests.filter(t => t.module === moduleFilter) : tests;

  function onModuleChange(value) {
    setModuleFilter(value);
    navigate('#/tests', value ? { module: value } : {});
  }

  function onViewChange(mode) {
    setViewMode(mode);
    localStorage.setItem('tests-view', mode);
  }

  function onGroupChange(value) {
    setGroupBy(value);
    localStorage.setItem('tests-group', value);
  }

  async function handleDelete(testId) {
    if (!window.confirm(`Delete test ${testId}? This cannot be undone.`)) return;
    await api.del(`/tests/${testId}`);
    load();
  }

  return h(Fragment, null,
    h('div', { class: 'page-header' },
      h('div', null, h('h1', null, 'Test Cases')),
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
      ),
    ),
    filtered.length === 0
      ? h('div', { class: 'empty-state' }, h('p', null, moduleFilter ? 'No tests in this module.' : 'No test cases yet. Create them from a task page.'))
      : viewMode === 'board'
        ? h(KanbanBoard, {
            items: filtered,
            groupBy: groupBy,
            columns: TEST_COLUMNS[groupBy],
            renderCard: renderTestCard,
            onCardClick: (tc) => navigate(`#/tests/${tc.id}`),
          })
        : h('div', { class: 'table-wrap' },
            h('table', { class: 'data-table' },
              h('thead', null,
                h('tr', null, h('th', null, 'ID'), h('th', null, 'Title'), h('th', null, 'Task'), h('th', null, 'Status'), h('th', null, 'Feedback'), h('th', null, 'Actions')),
              ),
              h('tbody', null,
                filtered.map(tc => h(TestRowWithFeedback, { key: tc.id, tc: { ...tc, showTask: true }, onUpdate: load, onDelete: handleDelete })),
              ),
            ),
          ),
  );
}
