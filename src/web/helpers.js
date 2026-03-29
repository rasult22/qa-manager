export function extractSection(c, h) {
  const m = c.match(new RegExp(`## ${h}\\n([\\s\\S]*?)(?=\\n## |$)`));
  return m ? m[1].trim() : '';
}

export function extractBeforeFeedback(c) {
  const i = c.indexOf('## Feedback');
  return i !== -1 ? c.substring(0, i).trim() : c;
}

export function parseFeedback(c) {
  const i = c.indexOf('## Feedback');
  if (i === -1) return [];
  const s = c.substring(i + 11);
  const entries = [];
  const re = /### \[(.+?)\] (\w+)(?:\s+\((\w+)\))?\n([\s\S]*?)(?=\n### \[|$)/g;
  let m;
  while ((m = re.exec(s)) !== null) {
    entries.push({ timestamp: m[1], author: m[2].toLowerCase(), status: m[3]?.toLowerCase(), message: m[4].trim() });
  }
  return entries;
}

export function getLastFeedback(content) {
  const entries = parseFeedback(content);
  return entries.length > 0 ? entries[entries.length - 1] : null;
}

export function truncate(str, max) {
  if (!str) return '';
  return str.length > max ? str.substring(0, max) + '\u2026' : str;
}

export function simpleMarkdown(t) {
  if (!t) return '';
  return t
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
