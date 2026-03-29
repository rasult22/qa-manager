import { h, render } from 'preact';
import { useState, useEffect, useCallback } from 'preact/hooks';
import { api } from './api.js';
import { useRouter } from './router.js';
import { Sidebar } from './components.jsx';
import { Dashboard } from './pages/dashboard.jsx';
import { ProjectPage } from './pages/project.jsx';
import { TasksPage } from './pages/tasks.jsx';
import { TaskDetail } from './pages/task-detail.jsx';
import { TestsPage } from './pages/tests.jsx';
import { TestDetail } from './pages/test-detail.jsx';

function App() {
  const { route, params, raw } = useRouter();
  const [projectName, setProjectName] = useState('');
  const [logoUrl, setLogoUrl] = useState(null);

  const loadProjectInfo = useCallback(() => {
    api.get('/project').then((p) => {
      const name = p.name || '';
      setProjectName(name);
      document.title = name ? `${name} — QA Manager` : 'QA Manager';
    }).catch(() => {});
    fetch('/api/logo').then((r) => {
      if (r.ok) setLogoUrl('/api/logo?' + Date.now());
      else setLogoUrl(null);
    }).catch(() => setLogoUrl(null));
  }, []);
  useEffect(loadProjectInfo, []);

  let page;
  if (route === '#/' || route === '') page = h(Dashboard);
  else if (route === '#/project') page = h(ProjectPage, { onProjectUpdate: loadProjectInfo });
  else if (route === '#/tasks') page = h(TasksPage, { params, key: raw });
  else if (route.startsWith('#/tasks/')) page = h(TaskDetail, { id: route.replace('#/tasks/', ''), key: route });
  else if (route === '#/tests') page = h(TestsPage, { params, key: raw });
  else if (route.startsWith('#/tests/')) page = h(TestDetail, { id: route.replace('#/tests/', ''), key: route });
  else page = h('div', { class: 'empty-state' }, h('p', null, '404 \u2014 Not Found'));

  return h('div', { class: 'app-layout' },
    h(Sidebar, { route, projectName, logoUrl }),
    h('main', { class: 'main-content' }, page),
  );
}

render(h(App), document.getElementById('app'));
