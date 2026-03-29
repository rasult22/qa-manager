import { h, Fragment } from 'preact';
import { useState, useEffect, useCallback } from 'preact/hooks';
import { api } from '../api.js';
import { Badge, Loading } from '../components.jsx';
import { extractSection, simpleMarkdown } from '../helpers.js';

export function ProjectPage({ onProjectUpdate }) {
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
