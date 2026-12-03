/* Nebula Search — browser-style launchpad + server-side HTML viewer (/api/browse) */
(function () {
  'use strict';

  const proxyForm = document.getElementById('proxyForm');
  const proxyUrl = document.getElementById('proxyUrl');
  const proxyFrame = document.getElementById('proxyFrame');
  const proxyMessage = document.getElementById('proxyMessage');
  const nebulaResults = document.getElementById('nebulaResults');
  const nebulaViewerTitle = document.getElementById('nebulaViewerTitle');

  function normalizeProxyUrl(value) {
    let parsed;
    try { parsed = new URL(value.trim()); } catch { return null; }
    return parsed.protocol === 'http:' || parsed.protocol === 'https:' ? parsed.href : null;
  }

  function openProxyUrl(value, title) {
    const url = normalizeProxyUrl(value);
    if (!url) {
      proxyMessage.textContent = 'Enter a complete website address beginning with http:// or https://.';
      return false;
    }
    proxyUrl.value = url;
    nebulaViewerTitle.textContent = title || new URL(url).hostname;
    proxyMessage.textContent = 'Loading ' + new URL(url).hostname + ' through Nebula’s backend…';
    proxyFrame.src = '/api/browse?url=' + encodeURIComponent(url);
    return true;
  }

  function renderNebulaResults(items, sourceLabel) {
    nebulaResults.replaceChildren();
    if (!items.length) {
      nebulaResults.innerHTML = '<div class="nebula-empty">No results found. Try a different search.</div>';
      return;
    }
    items.forEach(item => {
      const card = document.createElement('article');
      card.className = 'nebula-result';
      const heading = document.createElement('h3');
      const link = document.createElement('a');
      link.href = item.url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.textContent = item.title || 'Untitled result';
      heading.appendChild(link);
      const url = document.createElement('div');
      url.className = 'nebula-result-url';
      url.textContent = item.url || '';
      const desc = document.createElement('p');
      desc.textContent = item.description || 'No summary available.';
      const actions = document.createElement('div');
      actions.className = 'nebula-result-actions';
      const view = document.createElement('button');
      view.type = 'button';
      view.textContent = 'Open in viewer';
      view.onclick = () => openProxyUrl(item.url, item.title);
      const tab = document.createElement('button');
      tab.type = 'button';
      tab.textContent = 'Open new tab ↗';
      tab.onclick = () => window.open(item.url, '_blank', 'noopener,noreferrer');
      actions.append(view, tab);
      card.append(heading, url, desc, actions);
      nebulaResults.appendChild(card);
    });
    proxyMessage.textContent = items.length + ' results from ' + sourceLabel + '. Select “Open in viewer” to try viewing a page here.';
  }

  async function searchNebula(query) {
    const directUrl = normalizeProxyUrl(query);
    if (directUrl) {
      nebulaResults.replaceChildren();
      openProxyUrl(directUrl);
      return;
    }
    if (!query.trim()) return;
    nebulaResults.innerHTML = '<div class="nebula-empty">Searching the web…</div>';
    proxyMessage.textContent = 'Searching with Nebula…';
    try {
      const response = await fetch('/api/search?q=' + encodeURIComponent(query), { headers: { Accept: 'application/json' } });
      if (!response.ok) throw new Error('Search API is not configured or is unavailable.');
      const data = await response.json();
      if (Array.isArray(data.results) && data.results.length) {
        renderNebulaResults(data.results, 'Nebula web search');
        return;
      }
      nebulaResults.innerHTML = '<div class="nebula-empty">No web results found. Try a different search or enter a full website address.</div>';
      proxyMessage.textContent = 'No results found.';
    } catch (error) {
      nebulaResults.innerHTML = '<div class="nebula-empty">Web search is not configured yet. Enter a full website address to open it in the viewer, or use “Search whole web” to search in a new tab.</div>';
      proxyMessage.textContent = 'Configure BRAVE_SEARCH_API_KEY on the server to enable search results.';
    }
  }

  proxyForm.addEventListener('submit', e => { e.preventDefault(); searchNebula(proxyUrl.value); });

  document.getElementById('proxyNewTab').addEventListener('click', () => {
    const query = proxyUrl.value.trim();
    if (!query) { proxyMessage.textContent = 'Enter a search query first.'; return; }
    const url = normalizeProxyUrl(query) || ('https://duckduckgo.com/?q=' + encodeURIComponent(query));
    const tab = window.open(url, '_blank', 'noopener,noreferrer');
    proxyMessage.textContent = tab ? 'Opened the search in a separate tab.' : 'Pop-up blocked. Allow pop-ups or try again.';
  });

  document.getElementById('nebulaHome').addEventListener('click', () => {
    proxyFrame.src = 'about:blank';
    nebulaViewerTitle.textContent = 'Page viewer';
    proxyMessage.textContent = 'Viewer cleared. Search for another topic or URL.';
  });

  GH.onHome(() => { proxyFrame.src = 'about:blank'; });

  /* Quick links */
  document.querySelectorAll('[data-nebula-link]').forEach(el => {
    el.addEventListener('click', () => openProxyUrl(el.dataset.nebulaLink, el.dataset.nebulaTitle));
  });
})();
