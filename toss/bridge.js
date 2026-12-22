// 앱인토스(토스 앱) 연결: 저장소 · 안드로이드 뒤로가기 · 확대 막기 · 파일 저장
import { Storage, graniteEvent, closeView, saveBase64Data } from '@apps-in-toss/web-framework';

const IN_TOSS = !!window.ReactNativeWebView; // 아니면 브라우저 미리보기예요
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

// 토스 저장소를 읽어요. 느리거나 실패하면 간격을 늘려 세 번까지 시도하고, 끝내 안 되면 오류를 던져요
async function readBlob() {
  let lastError;
  for (const wait of [0, 500, 1500]) {
    if (wait) await new Promise((r) => { setTimeout(r, wait); });
    try { return await withTimeout(Storage.getItem(BLOB_KEY), 5000); } catch (e) { lastError = e; }
  }
  throw lastError;
}

// 못 읽었는데 빈 화면으로 시작하면 그 상태가 기존 기록을 덮어써요. 그래서 읽기에 실패하면 false를 돌려주고 앱을 시작하지 않아요
async function hydrate() {
  let raw = null;
  if (IN_TOSS) {
    try { raw = await readBlob(); } catch (e) { return false; }
  }
  if (typeof raw === 'string' && raw) {
    try {
      const obj = JSON.parse(raw);
      Object.keys(obj).forEach((k) => { if (typeof obj[k] === 'string') cache.set(k, obj[k]); });
      return true;
    } catch (e) { /* 아래로 */ }
  }
  // 첫 실행이거나 토스 밖(브라우저 미리보기): 이 기기의 localStorage에서 가져와요
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k) cache.set(k, localStorage.getItem(k));
    }
  } catch (e) { /* 무시 */ }
  if (IN_TOSS && cache.size) scheduleSave();
  return true;
}

function showLoadError() {
  const p = document.createElement('p');
  p.textContent = '기록을 불러오지 못했어요. 닫았다가 다시 열어 주세요. 적어 둔 기록은 그대로 있어요.';
  p.style.cssText = 'padding:40vh 28px 0;text-align:center;word-break:keep-all';
  document.body.replaceChildren(p);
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
  setupBack(); // 불러오는 중이거나 실패한 화면에서도 뒤로가기로 닫을 수 있게 먼저 연결해요
  if (!(await hydrate())) { showLoadError(); return; }
  if (typeof window.__appMain === 'function') window.__appMain();
})();
