// 앱인토스(토스 앱) 연결: 저장소 · 안드로이드 뒤로가기 · 확대 막기 · 파일 저장
import { Storage, graniteEvent, closeView, saveBase64Data } from '@apps-in-toss/web-framework';

const BLOB_KEY = 'filnote_store_v1'; // 기록 전체를 한 덩어리로 저장(시작할 때 한 번만 읽어요)
const cache = new Map();
let dirty = false;
let timer = 0;
let failures = 0;
let chain = Promise.resolve();

function mirror(key, value) {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch (e) { /* 무시 */ }
}

function withTimeout(promise, ms) {
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error('timeout')), ms);
    Promise.resolve(promise).then((v) => { clearTimeout(t); resolve(v); }, (e) => { clearTimeout(t); reject(e); });
  });
}

function flushNow() {
  clearTimeout(timer);
  if (!dirty) return chain;
  dirty = false;
  const text = JSON.stringify(Object.fromEntries(cache));
  chain = chain
    .then(() => Storage.setItem(BLOB_KEY, text))
    .then(() => { failures = 0; })
    .catch(() => {
      // 실패하면 최대 3번까지, 간격을 늘려 다시 시도해요
      dirty = true;
      failures += 1;
      if (failures <= 3) timer = setTimeout(flushNow, 1000 * failures);
    });
  return chain;
}

function scheduleSave() {
  dirty = true;
  clearTimeout(timer);
  timer = setTimeout(flushNow, 400); // 연속 입력은 모아서 한 번에 저장
}

const store = {
  getItem(key) { return cache.has(key) ? cache.get(key) : null; },
  setItem(key, value) {
    const v = String(value);
    if (cache.get(key) === v) return;
    cache.set(key, v);
    mirror(key, v);
    scheduleSave();
  },
  removeItem(key) {
    if (!cache.delete(key)) return;
    mirror(key, null);
    scheduleSave();
  },
  key(i) { const k = Array.from(cache.keys())[i]; return k === undefined ? null : k; },
  get length() { return cache.size; },
  flush() { return flushNow(); },
};

async function hydrate() {
  let raw = null;
  let sdkOk = true;
  try { raw = await withTimeout(Storage.getItem(BLOB_KEY), 1500); } catch (e) { sdkOk = false; }
  if (typeof raw === 'string' && raw) {
    try {
      const obj = JSON.parse(raw);
      Object.keys(obj).forEach((k) => { if (typeof obj[k] === 'string') cache.set(k, obj[k]); });
      return;
    } catch (e) { /* 아래로 */ }
  }
  // 첫 실행이거나 토스 밖(브라우저 미리보기): 이 기기의 localStorage에서 가져와요
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k) cache.set(k, localStorage.getItem(k));
    }
  } catch (e) { /* 무시 */ }
  if (sdkOk && cache.size) scheduleSave();
}

function blockZoom() {
  const stop = (e) => e.preventDefault();
  document.addEventListener('gesturestart', stop, { passive: false });
  document.addEventListener('gesturechange', stop, { passive: false });
  document.addEventListener('touchmove', (e) => { if (e.touches && e.touches.length > 1) e.preventDefault(); }, { passive: false });
}

function setupBack() {
  try {
    graniteEvent.addEventListener('backEvent', {
      onEvent: () => {
        const handled = typeof window.__appBack === 'function' && window.__appBack();
        if (handled) return;
        // 처리할 게 없으면(최초 화면) 저장을 마치고 미니앱을 닫아요
        flushNow().finally(() => { closeView().catch(() => {}); });
      },
      onError: () => {},
    });
  } catch (e) { /* 토스 밖에서는 무시 */ }
}

window.__aitSaveFile = (fileName, base64, mimeType) => saveBase64Data({ data: base64, fileName, mimeType });

document.addEventListener('visibilitychange', () => { if (document.hidden) flushNow(); });
window.addEventListener('pagehide', () => { flushNow(); });

(async () => {
  window.__aitStore = store;
  blockZoom();
  await hydrate();
  setupBack();
  if (typeof window.__appMain === 'function') window.__appMain();
})();
