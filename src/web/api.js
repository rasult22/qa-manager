export const api = {
  async get(p) { const r = await fetch(`/api${p}`); if (!r.ok) throw new Error(await r.text()); return r.json(); },
  async post(p, b) { const r = await fetch(`/api${p}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) }); if (!r.ok) throw new Error(await r.text()); return r.json(); },
  async put(p, b) { const r = await fetch(`/api${p}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) }); if (!r.ok) throw new Error(await r.text()); return r.json(); },
  async del(p) { const r = await fetch(`/api${p}`, { method: 'DELETE' }); if (!r.ok) throw new Error(await r.text()); return r.json(); },
};
