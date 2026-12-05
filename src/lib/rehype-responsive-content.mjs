// Responsive content transform for markdown pages (2026-12-05).
// 1) Any markdown table gets the header text copied onto each cell as data-label,
//    so narrow screens can show the table as labelled cards without side-scrolling.
//    Tables with 4+ columns get class "stack" (cards from 640px down); narrower
//    tables stay real tables with a fixed layout.
// 2) A paragraph that holds only one image becomes <figure><img><figcaption>
//    (caption from the image title, or the alt text).
// No dependencies; works in Astro's markdown pipeline and in plain Node tests.

const textOf = (node) => {
  if (!node) return '';
  if (node.type === 'text') return node.value;
  if (node.type === 'raw') return node.value || '';
  return (node.children || []).map(textOf).join('');
};
const clean = (value) => String(value || '').replace(/\s+/g, ' ').trim();

function rowsOf(table) {
  const rows = [];
  const visit = (node) => {
    if (!node || !node.children) return;
    for (const child of node.children) {
      if (child.type === 'element' && child.tagName === 'tr') rows.push(child);
      else if (child.type === 'element' && (child.tagName === 'thead' || child.tagName === 'tbody' || child.tagName === 'tfoot')) visit(child);
    }
  };
  visit(table);
  return rows;
}
const cellsOf = (row) => (row.children || []).filter((c) => c.type === 'element' && (c.tagName === 'td' || c.tagName === 'th'));

function applyTable(table) {
  const rows = rowsOf(table);
  if (!rows.length) return;
  const headerRow = rows.find((row) => cellsOf(row).some((cell) => cell.tagName === 'th')) || rows[0];
  const labels = cellsOf(headerRow).map((cell) => clean(textOf(cell)));
  const columns = labels.length;
  if (columns < 2) return;
  table.properties = table.properties || {};
  const className = Array.isArray(table.properties.className) ? table.properties.className : [];
  if (columns >= 4 && !className.includes('stack')) className.push('stack');
  if (className.length) table.properties.className = className; else delete table.properties.className;
  table.properties.dataCols = String(columns);
  for (const row of rows) {
    if (row === headerRow) continue;
    const cells = cellsOf(row);
    cells.forEach((cell, index) => {
      cell.properties = cell.properties || {};
      if (labels[index]) cell.properties.dataLabel = labels[index];
    });
  }
}

function imageOnly(paragraph) {
  const elements = paragraph.children.filter((c) => c.type === 'element');
  const meaningfulText = paragraph.children.filter((c) => c.type === 'text' && c.value.trim());
  if (elements.length !== 1 || meaningfulText.length || elements[0].tagName !== 'img') return null;
  return elements[0];
}

function toFigure(img) {
  const alt = clean(img.properties?.alt);
  const title = clean(img.properties?.title);
  const caption = title || alt;
  const props = { ...(img.properties || {}) };
  delete props.title;
  if (!props.loading) props.loading = 'lazy';
  if (!props.decoding) props.decoding = 'async';
  const image = { type: 'element', tagName: 'img', properties: props, children: [] };
  const children = [image];
  if (caption) {
    children.push({
      type: 'element', tagName: 'figcaption', properties: {}, children: [{ type: 'text', value: caption }],
    });
    if (!image.properties.alt) image.properties.alt = caption;
  }
  return { type: 'element', tagName: 'figure', properties: { className: ['article-figure'] }, children };
}

function walk(node) {
  if (!node || !Array.isArray(node.children)) return;
  for (let index = 0; index < node.children.length; index += 1) {
    const child = node.children[index];
    if (child.type === 'element' && child.tagName === 'table') applyTable(child);
    if (child.type === 'element' && child.tagName === 'p') {
      const img = imageOnly(child);
      if (img) {
        node.children[index] = toFigure(img);
        continue;
      }
    }
    walk(child);
  }
}

export default function rehypeResponsiveContent() {
  return (tree) => walk(tree);
}
