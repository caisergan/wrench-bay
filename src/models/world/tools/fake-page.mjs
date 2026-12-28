// Enough of a page for the model files to load in node (no browser, nothing is drawn).
globalThis.location ??= { search: '', href: 'http://localhost/', origin: 'http://localhost', pathname: '/', hash: '' };
globalThis.window ??= globalThis; globalThis.addEventListener ??= () => {};
globalThis.Image ??= class { addEventListener() {} };
globalThis.matchMedia ??= () => ({ matches: false, addEventListener() {} });
globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
// a page where every element swallows everything; canvases only have to report a text width and pixels
const any = new Proxy(function () {}, { get: (o, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'width' || k === 'height' ? 10 : k === 'data' ? new Uint8ClampedArray(65536) : k === Symbol.iterator ? undefined : any), apply: () => any, set: () => true });
globalThis.document ??= { documentElement: any, body: any, createElement: () => ({ width: 1, height: 1, style: {}, classList: any, getContext: () => any, addEventListener() {}, append() {}, appendChild() {} }), createElementNS: () => any, getElementById: () => any, querySelector: () => any, addEventListener() {} };
