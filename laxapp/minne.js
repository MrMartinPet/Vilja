/* Each subject keeps its own history. All values stay on this device. */
window.Laxapp = (() => {
  const temp = new Map();
  function read(key, fallback) {
    if (temp.has(key)) return temp.get(key);
    try { return JSON.parse(localStorage.getItem(key)) ?? fallback; }
    catch { return fallback; }
  }
  function save(key, value) {
    try { localStorage.setItem(key,JSON.stringify(value)); temp.delete(key); return true; }
    catch { temp.set(key, value); return false; }
  }
  return {read,save};
})();
if ('serviceWorker' in navigator) {
  const worker = new URL('../sw.js',document.currentScript.src);
  window.addEventListener('load',() => navigator.serviceWorker.register(worker).catch(()=>{}));
}
