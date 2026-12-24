// The baked menu pictures (see README.md). pic('sedan') -> an <img> tag, or '' when there is no such picture, so a caller
// can fall back to an icon: pic(id) || ICON[key].
const files = import.meta.glob('./*.webp', { eager: true, query: '?url', import: 'default' });
const URLS = {};
for (const k in files) URLS[k.slice(2, -5)] = files[k];

export const picUrl = (id) => URLS[id] || '';
export const pic = (id, cls = '') => (URLS[id] ? `<img class="pic ${cls}" src="${URLS[id]}" alt="" draggable="false" decoding="async">` : '');

// Things the game names by an icon that several share: the picture goes by the name on the card.
const BY_NAME = { 'Prep tech': 'preptech', Host: 'host', Detailer: 'detailer', 'Master tech': 'tech' };
/** Picture of something for sale, from what the game says about it ({ icon, name }), or ''. */
export const picOf = (info) => pic(BY_NAME[info.name] || info.icon);
