const cache = new Map();

export async function loadJson(path) {
  if (cache.has(path)) return cache.get(path);
  const promise = fetch(path).then((res) => {
    if (!res.ok) throw new Error(`Failed to load ${path}: HTTP ${res.status}`);
    return res.json();
  });
  cache.set(path, promise);
  try {
    return await promise;
  } catch (err) {
    cache.delete(path);
    showError(`Could not load ${path}. See browser console.`);
    console.error(err);
    throw err;
  }
}

function showError(message) {
  let banner = document.querySelector('.error-banner');
  if (!banner) {
    banner = document.createElement('div');
    banner.className = 'error-banner';
    document.body.prepend(banner);
  }
  banner.textContent = message;
  banner.classList.add('visible');
}

export function clearCacheForTests() {
  cache.clear();
}
