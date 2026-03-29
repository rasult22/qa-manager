import { h, Fragment } from 'preact';
import { useState } from 'preact/hooks';
import { api } from './api.js';
import { icons } from './icons.js';
import { getLastFeedback, truncate } from './helpers.js';

export function Badge({ status }) {
  return h('span', { class: `badge badge-${status}` }, status.replace('-', ' '));
}

export function Priority({ level }) {
  return h('span', { class: `priority priority-${level}` }, level);
}

export function Loading() {
  return h('div', { class: 'loading' }, 'Loading');
}

export function Sidebar({ route, projectName, logoUrl }) {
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

export function KanbanBoard({ items, groupBy, columns, renderCard, onCardClick }) {
  let cols;
  if (columns === 'auto') {
    const values = [...new Set(items.map(i => i[groupBy]).filter(Boolean))].sort();
    const hasEmpty = items.some(i => !i[groupBy]);
    cols = values.map(v => ({ key: v, label: v }));
    if (hasEmpty) cols.push({ key: '_none', label: 'No module' });
  } else {
    cols = columns;
  }

  const grouped = {};
  cols.forEach(c => { grouped[c.key] = []; });
  items.forEach(item => {
    const val = item[groupBy] || '_none';
    if (grouped[val]) grouped[val].push(item);
  });

  return h('div', { class: 'kanban-board' },
    cols.map(col =>
      h('div', { class: 'kanban-column', key: col.key },
        h('div', { class: 'kanban-column-header' },
          h('span', null, col.label),
          h('span', { class: 'count' }, grouped[col.key].length),
        ),
        h('div', { class: 'kanban-column-body' },
          grouped[col.key].length === 0
            ? h('div', { class: 'kanban-column-empty' }, 'No items')
            : grouped[col.key].map(item =>
                h('div', { class: 'kanban-card', key: item.id, onClick: () => onCardClick(item) },
                  renderCard(item),
                ),
              ),
        ),
      ),
    ),
  );
}

export function TestRowWithFeedback({ tc, onUpdate, onDelete }) {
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
    await api.put(`/tests/${tc.id}`, { status: pendingStatus });
    if (fbText.trim()) {
      await api.post('/feedback', {
        target: tc.id,
        message: fbText.trim(),
        author: 'human',
        status: pendingStatus,
      });
    }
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
          onDelete && h('button', {
            class: 'btn btn-sm btn-icon btn-danger',
            onClick: (e) => { e.stopPropagation(); onDelete(tc.id); },
            title: 'Delete',
          }, icons.trash),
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
