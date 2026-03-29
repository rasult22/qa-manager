import { h, Fragment } from 'preact';
import { useState, useEffect, useCallback } from 'preact/hooks';
import { api } from '../api.js';
import { icons } from '../icons.js';
import { goBack, navigate } from '../router.js';
import { Badge, Loading } from '../components.jsx';
import { parseFeedback, extractBeforeFeedback, simpleMarkdown } from '../helpers.js';

export function TestDetail({ id }) {
  const [tc, setTc] = useState(null);
  const [feedback, setFeedback] = useState('');

  const load = useCallback(() => { api.get(`/tests/${id}`).then(setTc); }, [id]);
  useEffect(load, [id]);

  if (!tc) return h(Loading);

  async function handleDelete() {
    if (!window.confirm(`Delete test ${id}? This cannot be undone.`)) return;
    await api.del(`/tests/${id}`);
    navigate('#/tests');
  }
  async function updateStatus(s) { await api.put(`/tests/${id}`, { status: s }); load(); }
  async function addFb(e) { e.preventDefault(); await api.post('/feedback', { target: id, message: feedback, author: 'human' }); setFeedback(''); load(); }

  const feedbackEntries = parseFeedback(tc.content);

  return h(Fragment, null,
    h('a', { class: 'back-link', href: `#/tasks/${tc.taskId}`, onClick: (e) => { e.preventDefault(); goBack(); } }, icons.arrow, ' Back'),
    h('div', { class: 'detail-title' },
      h('span', { class: 'id-tag' }, tc.id),
      tc.title,
      h('button', { class: 'btn btn-sm btn-danger', onClick: handleDelete, style: 'margin-left: auto' }, icons.trash, ' Delete'),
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
