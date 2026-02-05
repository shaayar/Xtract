const statusMessage = document.getElementById('statusMessage');
const selectionPanel = document.getElementById('selectionPanel');
const previewPanel = document.getElementById('previewPanel');
const techPanel = document.getElementById('techPanel');
const techOutput = document.getElementById('techOutput');
const previewOutput = document.getElementById('previewOutput');

const pickButton = document.getElementById('pickSection');
const detectButton = document.getElementById('detectTech');
const copyHtmlBtn = document.getElementById('copyHtml');
const copyCssBtn = document.getElementById('copyCss');
const copyBothBtn = document.getElementById('copyBoth');
const newSelectionBtn = document.getElementById('newSelection');
const copyTechBtn = document.getElementById('copyTech');
const previewHtmlBtn = document.getElementById('previewHtml');
const previewCssBtn = document.getElementById('previewCss');
const previewBothBtn = document.getElementById('previewBoth');
const previewClearBtn = document.getElementById('previewClear');
const downloadBundleBtn = document.getElementById('downloadBundle');
const downloadSingleBtn = document.getElementById('downloadSingle');
const frameworkSelect = document.getElementById('frameworkSelect');
const convertBtn = document.getElementById('convertBtn');

let lastSelection = null;
let lastTech = null;
let previewMode = 'both';
let pageInfo = { title: '', url: '' };
let convertedCSS = null;

async function getActiveTabId() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  return tab?.id;
}

async function sendToActiveTab(message) {
  const tabId = await getActiveTabId();
  if (!tabId) throw new Error('No active tab found.');
  
  try {
    const response = await chrome.tabs.sendMessage(tabId, message);
    return response;
  } catch (error) {
    console.error('[Xtract Popup] Message sending failed:', error);
    if (error.message.includes('Could not establish connection')) {
      throw new Error('Content script not loaded. Refresh the page and try again.');
    }
    throw error;
  }
}

function setStatus(text) {
  statusMessage.textContent = text;
}

function renderSelection() {
  if (lastSelection) {
    selectionPanel.classList.remove('hidden');
    previewPanel.classList.remove('hidden');
    setStatus('Section captured. Ready to copy.');
    renderPreview(previewMode);
  } else {
    selectionPanel.classList.add('hidden');
    previewPanel.classList.add('hidden');
    previewOutput.textContent = '';
  }
}

function renderTech() {
  if (!lastTech) {
    techPanel.classList.add('hidden');
    return;
  }

  const lines = [];
  if (lastTech.languages.length) lines.push(`Languages: ${lastTech.languages.join(', ')}`);
  if (lastTech.frameworks.length) lines.push(`Frameworks: ${lastTech.frameworks.join(', ')}`);
  if (lastTech.styling.length) lines.push(`Styling: ${lastTech.styling.join(', ')}`);
  if (lastTech.analytics.length) lines.push(`Analytics: ${lastTech.analytics.join(', ')}`);
  if (lastTech.platforms.length) lines.push(`Platforms: ${lastTech.platforms.join(', ')}`);
  if (lastTech.infrastructure.length) lines.push(`Infrastructure: ${lastTech.infrastructure.join(', ')}`);

  techOutput.textContent = lines.join('\n') || 'No technologies detected.';
  techPanel.classList.remove('hidden');
}

async function copyText(text) {
  await navigator.clipboard.writeText(text);
  setStatus('Copied to clipboard.');
}

function slugify(text) {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
}

function buildHtmlDocumentInline(html, css) {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Section Export</title>
  <style>
${css}
  </style>
</head>
<body>
${html}
</body>
</html>`;
}

function buildHtmlDocumentLinked(html, cssFile) {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Section Export</title>
  <link rel="stylesheet" href="${cssFile}" />
</head>
<body>
${html}
</body>
</html>`;
}

function getFolderName() {
  const titleSlug = slugify(pageInfo.title || '');
  if (titleSlug) return titleSlug;
  try {
    const host = new URL(pageInfo.url || '').hostname;
    return slugify(host) || 'section-export';
  } catch {
    return 'section-export';
  }
}

async function downloadText(filename, text, mime) {
  const blob = new Blob([text], { type: mime });
  const url = URL.createObjectURL(blob);
  try {
    await chrome.downloads.download({ url, filename, saveAs: true });
    setStatus(`Downloaded ${filename}.`);
  } catch (error) {
    setStatus(`Download failed: ${error.message}`);
  } finally {
    URL.revokeObjectURL(url);
  }
}

function renderPreview(mode) {
  if (!lastSelection) return;

  if (mode === 'html') {
    previewOutput.textContent = lastSelection.html;
    return;
  }

  if (mode === 'css') {
    const cssToUse = convertedCSS || lastSelection.css;
    previewOutput.textContent = cssToUse;
    return;
  }

  const cssToUse = convertedCSS || lastSelection.css;
  previewOutput.textContent = `${lastSelection.html}\n\n${cssToUse}`;
}

pickButton.addEventListener('click', async () => {
  setStatus('Click a section to capture.');
  try {
    await sendToActiveTab({ type: 'START_PICKER' });
  } catch (error) {
    setStatus(`Error: ${error.message}`);
  }
});

detectButton.addEventListener('click', async () => {
  setStatus('Detecting tech stack...');
  try {
    const response = await sendToActiveTab({ type: 'DETECT_TECH' });
    lastTech = response.tech;
    renderTech();
    setStatus('Tech stack detected.');
  } catch (error) {
    setStatus(`Error: ${error.message}`);
  }
});

copyHtmlBtn.addEventListener('click', async () => {
  if (!lastSelection) return;
  await copyText(lastSelection.html);
});

copyCssBtn.addEventListener('click', async () => {
  if (!lastSelection) return;
  const cssToUse = convertedCSS || lastSelection.css;
  await copyText(cssToUse);
});

copyBothBtn.addEventListener('click', async () => {
  if (!lastSelection) return;
  const cssToUse = convertedCSS || lastSelection.css;
  const combined = `${lastSelection.html}\n\n${cssToUse}`;
  await copyText(combined);
});

newSelectionBtn.addEventListener('click', async () => {
  lastSelection = null;
  convertedCSS = null;
  frameworkSelect.value = 'none';
  renderSelection();
  setStatus('Ready for a new selection.');
  try {
    await sendToActiveTab({ type: 'CLEAR_SELECTION' });
  } catch (error) {
    setStatus(`Error: ${error.message}`);
  }
});

copyTechBtn.addEventListener('click', async () => {
  if (!lastTech) return;
  const lines = [];
  if (lastTech.languages.length) lines.push(`Languages: ${lastTech.languages.join(', ')}`);
  if (lastTech.frameworks.length) lines.push(`Frameworks: ${lastTech.frameworks.join(', ')}`);
  if (lastTech.styling.length) lines.push(`Styling: ${lastTech.styling.join(', ')}`);
  if (lastTech.analytics.length) lines.push(`Analytics: ${lastTech.analytics.join(', ')}`);
  if (lastTech.platforms.length) lines.push(`Platforms: ${lastTech.platforms.join(', ')}`);
  if (lastTech.infrastructure.length) lines.push(`Infrastructure: ${lastTech.infrastructure.join(', ')}`);
  await copyText(lines.join('\n') || 'No technologies detected.');
});

previewHtmlBtn.addEventListener('click', () => {
  previewMode = 'html';
  renderPreview(previewMode);
});

previewCssBtn.addEventListener('click', () => {
  previewMode = 'css';
  renderPreview(previewMode);
});

previewBothBtn.addEventListener('click', () => {
  previewMode = 'both';
  renderPreview(previewMode);
});

previewClearBtn.addEventListener('click', () => {
  previewOutput.textContent = '';
});

downloadBundleBtn.addEventListener('click', async () => {
  if (!lastSelection) return;
  const base = slugify(lastSelection.wrapperClass) || 'section';
  const folder = getFolderName();
  const cssFilename = `${base}.css`;
  const cssToUse = convertedCSS || lastSelection.css;
  const htmlDoc = buildHtmlDocumentLinked(lastSelection.html, cssFilename);
  await downloadText(`${folder}/${base}.html`, htmlDoc, 'text/html');
  await downloadText(`${folder}/${cssFilename}`, cssToUse, 'text/css');
});

downloadSingleBtn.addEventListener('click', async () => {
  if (!lastSelection) return;
  const base = slugify(lastSelection.wrapperClass) || 'section';
  const folder = getFolderName();
  const cssToUse = convertedCSS || lastSelection.css;
  const htmlDoc = buildHtmlDocumentInline(lastSelection.html, cssToUse);
  await downloadText(`${folder}/${base}.html`, htmlDoc, 'text/html');
});

convertBtn.addEventListener('click', async () => {
  if (!lastSelection) return;
  
  const framework = frameworkSelect.value;
  if (framework === 'none') {
    convertedCSS = null;
    setStatus('Using original CSS.');
    return;
  }
  
  setStatus('Converting CSS...');
  try {
    const response = await sendToActiveTab({ 
      type: 'CONVERT_CSS', 
      framework: framework 
    });
    
    if (response.error) {
      setStatus(`Error: ${response.error}`);
      return;
    }
    
    convertedCSS = response.css;
    setStatus(`Converted to ${framework} successfully.`);
  } catch (error) {
    setStatus(`Conversion failed: ${error.message}`);
  }
});

chrome.runtime.onMessage.addListener((message) => {
  if (!message || !message.type) return;

  if (message.type === 'SELECTION_COMPLETE') {
    lastSelection = message.payload;
    renderSelection();
  }

  if (message.type === 'SELECTION_ERROR') {
    setStatus(`Error: ${message.payload}`);
  }

  if (message.type === 'SELECTION_CANCELLED') {
    setStatus('Selection cancelled.');
  }

  if (message.type === 'SELECTION_WARNING') {
    setStatus(message.payload);
  }
});

(async function init() {
  try {
    const response = await sendToActiveTab({ type: 'GET_STATUS' });
    lastSelection = response.lastSelection;
    lastTech = response.lastTech;
    renderSelection();
    renderTech();
    if (!lastSelection) setStatus('Idle');
    const info = await sendToActiveTab({ type: 'GET_PAGE_INFO' });
    pageInfo = info || pageInfo;
  } catch (error) {
    setStatus('Ready. Open a page and try again.');
  }
})();
