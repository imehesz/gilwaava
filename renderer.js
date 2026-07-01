const form = document.getElementById('search-form');
const input = document.getElementById('search-input');
const resultsEl = document.getElementById('results');
const statusEl = document.getElementById('status');

const settingsBtn = document.getElementById('settings-btn');
const settingsModal = document.getElementById('settings-modal');
const apiKeyInput = document.getElementById('api-key-input');
const settingsSaveBtn = document.getElementById('settings-save');
const settingsCancelBtn = document.getElementById('settings-cancel');

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  const query = input.value.trim();
  if (!query) return;

  statusEl.textContent = 'Searching...';
  resultsEl.innerHTML = '';

  try {
    const gifs = await window.gifAPI.search(query);
    statusEl.textContent = gifs.length ? '' : 'No results found.';
    renderResults(gifs);
  } catch (err) {
    statusEl.textContent = `Error: ${err.message}`;
  }
});

function renderResults(gifs) {
  for (const gif of gifs) {
    const card = document.createElement('div');
    card.className = 'gif-card';

    const img = document.createElement('img');
    img.src = gif.previewUrl;
    img.alt = gif.title;
    img.draggable = true;

    // Resolve the local cached path before the drag begins, so dragstart can
    // call startDrag() synchronously (any await there breaks native DnD).
    let cachedPath = null;
    img.addEventListener('mousedown', () => {
      window.gifAPI
        .cache(gif)
        .then((filePath) => {
          cachedPath = filePath;
        })
        .catch(() => {});
    });

    img.addEventListener('dragstart', (event) => {
      event.preventDefault();
      if (!cachedPath) return;
      window.gifAPI.startDrag(cachedPath);
    });

    card.appendChild(img);

    const downloadBtn = document.createElement('button');
    downloadBtn.className = 'download-btn';
    downloadBtn.textContent = 'Download';
    downloadBtn.addEventListener('click', () => downloadGif(gif, downloadBtn));
    card.appendChild(downloadBtn);

    resultsEl.appendChild(card);
  }
}

async function downloadGif(gif, button) {
  button.disabled = true;
  button.textContent = 'Saving...';
  try {
    const result = await window.gifAPI.download(gif);
    button.textContent = result.saved ? 'Saved!' : 'Download';
  } catch (err) {
    button.textContent = 'Failed';
    console.error(err);
  } finally {
    button.disabled = false;
  }
}

async function openSettings() {
  const { giphyApiKey } = await window.gifAPI.getSettings();
  apiKeyInput.value = giphyApiKey || '';
  settingsModal.classList.remove('hidden');
  apiKeyInput.focus();
}

function closeSettings() {
  settingsModal.classList.add('hidden');
}

settingsBtn.addEventListener('click', openSettings);
settingsCancelBtn.addEventListener('click', closeSettings);

settingsSaveBtn.addEventListener('click', async () => {
  await window.gifAPI.saveSettings({ giphyApiKey: apiKeyInput.value.trim() });
  closeSettings();
  statusEl.textContent = 'API key saved.';
});

// First launch (or key was cleared): prompt for a key right away instead of
// letting the user hit a confusing search error.
window.gifAPI.getSettings().then(({ giphyApiKey }) => {
  if (!giphyApiKey) openSettings();
});

window.gifAPI.getAppInfo().then(({ name, version, repoUrl }) => {
  document.title = `${name} v.${version}`;
  document.getElementById('about-version').textContent = `${name} v.${version}`;
  const repoLink = document.getElementById('about-repo-link');
  repoLink.href = repoUrl;
  repoLink.textContent = repoUrl;
});
