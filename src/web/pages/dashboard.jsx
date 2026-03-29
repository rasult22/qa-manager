import { h, Fragment } from 'preact';
import { useState, useEffect } from 'preact/hooks';
import { api } from '../api.js';
import { navigate } from '../router.js';
import { Badge, Priority, Loading } from '../components.jsx';

export function Dashboard() {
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
