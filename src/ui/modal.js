// Shared modal factory: a dimmed backdrop with one panel in it, a printed cardback (theme.css .kit-panel). tone is the colour of the
// print: go, gold, hot or shell. sticky: no close key, and a tap beside it does nothing (the panel has its own way out).
import { html } from './format.js';
import { ICON } from './icons.js';
import { TAB, keyHtml } from './kit.js';

const modals = [];
export function makeModal({ title, icon, cls = '', sticky = false, tone = 'go', sub = '', extra = '' }) {
  const el = html(`
    <div class="backdrop ${cls}" data-ui>
      <div class="kit-panel" data-ui data-tone="${tone}">
        ${TAB}
        <div class="kit-head"><span class="art">${icon || ''}</span><h2>${title}${sub ? `<small>${sub}</small>` : ''}</h2>${extra}
          ${sticky ? '' : keyHtml(ICON.x, { tone: 'hot', size: 'i', cls: 'x', attr: 'aria-label="Close" style="--ico:#fffaf0"' })}</div>
        <div class="kit-body panel-body"></div>
      </div>
    </div>`);
  const m = {
    el, body: el.querySelector('.panel-body'), sticky,
    onOpen: null, onClose: null,
    get isOpen() { return el.classList.contains('open'); },
    open() {
      modals.forEach((o) => { if (o !== m && o.isOpen && !o.keep) o.close(); });
      el.classList.add('open'); m.onOpen && m.onOpen();
    },
    close() { if (!m.isOpen) return; el.classList.remove('open'); m.onClose && m.onClose(); },
  };
  el.querySelector('.kit-head .x')?.addEventListener('click', () => m.close());
  if (!sticky) el.addEventListener('click', (e) => { if (e.target === el) m.close(); });
  modals.push(m);
  document.getElementById('ui').appendChild(el);
  return m;
}


/** Is any panel (modal) open right now? */
export const anyModalOpen = () => modals.some((m) => m.isOpen);

/** Close the open panel the player could close themselves (Esc key). Returns true if one was open. */
export function closeOpenModal() {
  const m = modals.find((o) => o.isOpen && !o.sticky);
  if (!m) return false;
  m.close();
  return true;
}
