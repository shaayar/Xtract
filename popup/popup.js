// Wait for DOM to be ready before accessing elements
document.addEventListener('DOMContentLoaded', () => {
  // DOM Elements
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

  // Settings elements
  const autoDetectTechCheckbox = document.getElementById('autoDetectTech');
  const showTooltipCheckbox = document.getElementById('showTooltip');
  const autoOpenPopupCheckbox = document.getElementById('autoOpenPopup');
  const compactModeCheckbox = document.getElementById('compactMode');

  let lastSelection = null;
  let lastTech = null;
  let previewMode = 'both';
  let pageInfo = { title: '', url: '' };
  let convertedCSS = null;

  // Settings management
  function loadSettings() {
    const settings = {
      autoDetectTech: localStorage.getItem('autoDetectTech') !== 'false',
      showTooltip: localStorage.getItem('showTooltip') !== 'false',
      autoOpenPopup: localStorage.getItem('autoOpenPopup') !== 'false',
      compactMode: localStorage.getItem('compactMode') === 'true'
    };
    
    if (autoDetectTechCheckbox) autoDetectTechCheckbox.checked = settings.autoDetectTech;
    if (showTooltipCheckbox) showTooltipCheckbox.checked = settings.showTooltip;
    if (autoOpenPopupCheckbox) autoOpenPopupCheckbox.checked = settings.autoOpenPopup;
    if (compactModeCheckbox) compactModeCheckbox.checked = settings.compactMode;
    
    // Apply compact mode
    if (settings.compactMode) {
      document.body.classList.add('compact-mode');
    }
    
    return settings;
  }

  function saveSettings() {
    if (autoDetectTechCheckbox) localStorage.setItem('autoDetectTech', autoDetectTechCheckbox.checked);
    if (showTooltipCheckbox) localStorage.setItem('showTooltip', showTooltipCheckbox.checked);
    if (autoOpenPopupCheckbox) localStorage.setItem('autoOpenPopup', autoOpenPopupCheckbox.checked);
    if (compactModeCheckbox) localStorage.setItem('compactMode', compactModeCheckbox.checked);
  }

  // Load settings on startup
  const settings = loadSettings();

  // Keyboard shortcuts
  const shortcuts = {
    'p': () => pickButton?.click(),
    'd': () => detectButton?.click(),
    'c': () => copyHtmlBtn?.click(),
    's': () => copyCssBtn?.click(),
    'a': () => copyBothBtn?.click(),
    'n': () => newSelectionBtn?.click(),
    't': () => detectButton?.click(),
    'v': () => previewBothBtn?.click(),
    'x': () => previewClearBtn?.click(),
    'b': () => downloadBundleBtn?.click(),
    '1': () => previewHtmlBtn?.click(),
    '2': () => previewCssBtn?.click(),
    '3': () => previewBothBtn?.click(),
    'Escape': () => window.close(),
  };

  // Handle keyboard shortcuts
  document.addEventListener('keydown', (event) => {
    // Only handle shortcuts when not typing in input fields
    if (event.target.tagName === 'INPUT' || event.target.tagName === 'TEXTAREA') {
      return;
    }
    
    const key = event.key;
    
    if (shortcuts[key]) {
      event.preventDefault();
      shortcuts[key]();
    }
  });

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
      if (error.message.includes('Could not establish connection')) {
        // Try to inject the content script dynamically
        try {
          await chrome.scripting.executeScript({
            target: { tabId: tabId },
            files: ['content/content-bundle.js']
          });
          
          // Also inject the CSS
          await chrome.scripting.insertCSS({
            target: { tabId: tabId },
            files: ['content/highlighter.css']
          });
          
          // Wait a bit for the script to initialize
          await new Promise(resolve => setTimeout(resolve, 100));
          
          // Retry the message
          const response = await chrome.tabs.sendMessage(tabId, message);
          return response;
        } catch (injectError) {
          throw new Error('Content script not loaded. Refresh the page and try again.');
        }
      }
      throw error;
    }
  }

  function setStatus(message) {
    if (statusMessage) statusMessage.textContent = message;
  }

  function renderSelection() {
    if (!lastSelection) {
      if (selectionPanel) selectionPanel.classList.add('hidden');
      if (previewPanel) previewPanel.classList.add('hidden');
      return;
    }

    if (selectionPanel) selectionPanel.classList.remove('hidden');
    if (previewPanel) previewPanel.classList.remove('hidden');
    renderPreview();
  }

  function renderTech() {
    // lastTech is an object like { languages: [], frameworks: [], styling: [], analytics: [], platforms: [], infrastructure: [] }
    if (!lastTech || typeof lastTech !== 'object') {
      if (techPanel) techPanel.classList.add('hidden');
      return;
    }

    // Check if any category has detected technologies
    const hasAnyTech = Object.values(lastTech).some(arr => Array.isArray(arr) && arr.length > 0);
    if (!hasAnyTech) {
      if (techPanel) techPanel.classList.add('hidden');
      return;
    }

    if (techPanel) techPanel.classList.remove('hidden');
    if (techOutput) {
      const categoryLabels = {
        languages: 'Languages',
        frameworks: 'Frameworks',
        styling: 'Styling',
        analytics: 'Analytics',
        platforms: 'Platforms',
        infrastructure: 'Infrastructure'
      };

      const sections = Object.entries(lastTech)
        .filter(([_, technologies]) => Array.isArray(technologies) && technologies.length > 0)
        .map(([category, technologies]) => {
          const label = categoryLabels[category] || category;
          const techTags = technologies.map(tech => 
            `<span class="tech-tag">${tech}</span>`
          ).join('');
          return `<div class="tech-category">
            <div class="tech-category-title">${label}</div>
            <div class="tech-tags">${techTags}</div>
          </div>`;
        }).join('');

      techOutput.innerHTML = sections || '<div class="tech-empty">No technologies detected</div>';
    }
  }

  function renderPreview() {
    const mode = previewMode;
    if (!lastSelection) return;

    let content = '';
    if (mode === 'html') {
      content = `<h4>HTML Preview</h4><pre>${lastSelection.html}</pre>`;
    } else if (mode === 'css') {
      const css = convertedCSS || lastSelection.css;
      content = `<h4>CSS Preview</h4><pre>${css}</pre>`;
    } else {
      const css = convertedCSS || lastSelection.css;
      content = `<h4>HTML + CSS Preview</h4><pre>${lastSelection.html}\n\n/* CSS */\n${css}</pre>`;
    }

    if (previewOutput) previewOutput.innerHTML = content;
  }

  function showCopyFeedback(button) {
    const originalText = button.textContent;
    button.textContent = 'Copied!';
    button.style.background = '#10b981';
    setTimeout(() => {
      button.textContent = originalText;
      button.style.background = '';
    }, 1500);
  }

  async function downloadText(filename, content, mimeType = 'text/plain') {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  // Event Listeners
  if (pickButton) {
    pickButton.addEventListener('click', async () => {
      try {
        await sendToActiveTab({ type: 'START_PICKER' });
        setStatus('Click on any element to extract...');
      } catch (error) {
        setStatus(`Error: ${error.message}`);
      }
    });
  }

  if (detectButton) {
    detectButton.addEventListener('click', async () => {
      try {
        setStatus('Detecting tech stack...');
        const response = await sendToActiveTab({ type: 'DETECT_TECH' });
        lastTech = response.tech;
        renderTech();
        // Count total detected technologies
        const totalTech = Object.values(response.tech || {})
          .filter(Array.isArray)
          .reduce((sum, arr) => sum + arr.length, 0);
        setStatus(`Detected ${totalTech} technologies`);
      } catch (error) {
        setStatus(`Error: ${error.message}`);
      }
    });
  }

  if (copyHtmlBtn) {
    copyHtmlBtn.addEventListener('click', async () => {
      if (!lastSelection) return;
      try {
        await navigator.clipboard.writeText(lastSelection.html);
        showCopyFeedback(copyHtmlBtn);
      } catch (error) {
        setStatus('Failed to copy HTML');
      }
    });
  }

  if (copyCssBtn) {
    copyCssBtn.addEventListener('click', async () => {
      if (!lastSelection) return;
      try {
        const css = convertedCSS || lastSelection.css;
        await navigator.clipboard.writeText(css);
        showCopyFeedback(copyCssBtn);
      } catch (error) {
        setStatus('Failed to copy CSS');
      }
    });
  }

  if (copyBothBtn) {
    copyBothBtn.addEventListener('click', async () => {
      if (!lastSelection) return;
      try {
        const css = convertedCSS || lastSelection.css;
        const combined = `${lastSelection.html}\n\n/* CSS */\n${css}`;
        await navigator.clipboard.writeText(combined);
        showCopyFeedback(copyBothBtn);
      } catch (error) {
        setStatus('Failed to copy both');
      }
    });
  }

  if (newSelectionBtn) {
    newSelectionBtn.addEventListener('click', async () => {
      try {
        await sendToActiveTab({ type: 'CLEAR_SELECTION' });
        lastSelection = null;
        convertedCSS = null;
        if (frameworkSelect) frameworkSelect.value = 'none';
        renderSelection();
        setStatus('Ready for new selection');
      } catch (error) {
        setStatus(`Error: ${error.message}`);
      }
    });
  }

  if (copyTechBtn) {
    copyTechBtn.addEventListener('click', async () => {
      if (!lastTech || typeof lastTech !== 'object') return;
      try {
        const categoryLabels = {
          languages: 'Languages',
          frameworks: 'Frameworks',
          styling: 'Styling',
          analytics: 'Analytics',
          platforms: 'Platforms',
          infrastructure: 'Infrastructure'
        };
        
        const techText = Object.entries(lastTech)
          .filter(([_, technologies]) => Array.isArray(technologies) && technologies.length > 0)
          .map(([category, technologies]) => {
            const label = categoryLabels[category] || category;
            return `${label}: ${technologies.join(', ')}`;
          }).join('\n');
        
        if (!techText) {
          setStatus('No tech stack to copy');
          return;
        }
        
        await navigator.clipboard.writeText(techText);
        showCopyFeedback(copyTechBtn);
      } catch (error) {
        setStatus('Failed to copy tech info');
      }
    });
  }

  if (previewHtmlBtn) {
    previewHtmlBtn.addEventListener('click', () => {
      previewMode = 'html';
      renderPreview();
    });
  }

  if (previewCssBtn) {
    previewCssBtn.addEventListener('click', () => {
      previewMode = 'css';
      renderPreview();
    });
  }

  if (previewBothBtn) {
    previewBothBtn.addEventListener('click', () => {
      previewMode = 'both';
      renderPreview();
    });
  }

  if (previewClearBtn) {
    previewClearBtn.addEventListener('click', () => {
      if (previewOutput) previewOutput.innerHTML = '';
      previewMode = 'both';
    });
  }

  if (downloadBundleBtn) {
    downloadBundleBtn.addEventListener('click', async () => {
      if (!lastSelection) return;
      try {
        const base = pageInfo.title?.replace(/\W+/g, '_').toLowerCase() || 'extracted_section';
        const folder = `${base}_${Date.now()}`;
        
        const htmlDoc = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${pageInfo.title || 'Extracted Section'}</title>
  <style>
    ${convertedCSS || lastSelection.css}
  </style>
</head>
<body>
  ${lastSelection.html}
</body>
</html>`;
        
        await downloadText(`${folder}/${base}.html`, htmlDoc, 'text/html');
        setStatus('Bundle downloaded successfully');
      } catch (error) {
        setStatus(`Error: ${error.message}`);
      }
    });
  }

  if (downloadSingleBtn) {
    downloadSingleBtn.addEventListener('click', async () => {
      if (!lastSelection) return;
      try {
        const base = pageInfo.title?.replace(/\W+/g, '_').toLowerCase() || 'extracted_section';
        await downloadText(`${base}.html`, lastSelection.html, 'text/html');
        setStatus('HTML downloaded successfully');
      } catch (error) {
        setStatus(`Error: ${error.message}`);
      }
    });
  }

  if (convertBtn) {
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
        setStatus(`Error: ${error.message}`);
      }
    });
  }

  // Settings event listeners
  if (autoDetectTechCheckbox) {
    autoDetectTechCheckbox.addEventListener('change', saveSettings);
  }
  if (showTooltipCheckbox) {
    showTooltipCheckbox.addEventListener('change', saveSettings);
  }
  if (autoOpenPopupCheckbox) {
    autoOpenPopupCheckbox.addEventListener('change', saveSettings);
  }
  if (compactModeCheckbox) {
    compactModeCheckbox.addEventListener('change', () => {
      saveSettings();
      document.body.classList.toggle('compact-mode', compactModeCheckbox.checked);
    });
  }

  // Message listener
  chrome.runtime.onMessage.addListener((message) => {
    if (!message || !message.type) return;

    if (message.type === 'SELECTION_COMPLETE') {
      lastSelection = message.payload;
      renderSelection();
      
      // Auto-detect tech stack if enabled
      if (settings.autoDetectTech && detectButton) {
        detectButton.click();
      }
    }

    if (message.type === 'SELECTION_CANCELLED') {
      setStatus('Selection cancelled.');
    }

    if (message.type === 'SELECTION_WARNING') {
      setStatus(message.payload);
    }
  });

  // Initialize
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
      setStatus('Ready to extract sections.');
    }
  })();
});
