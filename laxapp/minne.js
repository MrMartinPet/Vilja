/* Each subject keeps its own history. All values stay on this device. */
window.Laxapp = (() => {
  const temp = new Map();
  const profileStorageKey = 'laxapp-profil-v1';
  const isProfile = value => value === 'vilja' || value === 'elma';
  function read(key, fallback) {
    if (temp.has(key)) return temp.get(key);
    try { return JSON.parse(localStorage.getItem(key)) ?? fallback; }
    catch { return fallback; }
  }
  function save(key, value) {
    try { localStorage.setItem(key,JSON.stringify(value)); temp.delete(key); return true; }
    catch { temp.set(key, value); return false; }
  }
  // Keep the learner fixed in this page, even if another tab changes its learner.
  const savedProfile = read(profileStorageKey, 'vilja');
  let profile = isProfile(savedProfile) ? savedProfile : 'vilja';
  const requestedProfile = new URLSearchParams(location.search).get('profil');
  if (isProfile(requestedProfile)) setProfile(requestedProfile);
  function getProfile() { return profile; }
  function setProfile(value) {
    if (!isProfile(value)) return false;
    profile = value;
    return save(profileStorageKey, value);
  }
  function profileKey(legacyKey, learner = profile) {
    // Vilja's existing results remain at their original keys, without migration.
    if (learner !== 'elma') return legacyKey;
    return legacyKey.startsWith('vilja-') ? 'elma-' + legacyKey.slice(6) : 'elma-' + legacyKey;
  }
  const entryProfile = profile;
  function updateHomeLinks() {
    document.querySelectorAll('a[data-profile-home]').forEach(link => {
      const url = new URL(link.getAttribute('href'), location.href);
      url.searchParams.set('profil', entryProfile);
      if (!url.hash) url.hash = 'gemensamt';
      link.href = url.href;
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', updateHomeLinks, {once:true});
  else updateHomeLinks();
  return {read,save,getProfile,setProfile,profileKey};
})();
if ('serviceWorker' in navigator) {
  const worker = new URL('../sw.js',document.currentScript.src);
  window.addEventListener('load',() => navigator.serviceWorker.register(worker).catch(()=>{}));
}
