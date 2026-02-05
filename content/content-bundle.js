// Debug: Log when content script loads
console.log('[Xtract] Content script loading...');

// Inline all the code to avoid module import issues

// DOM Scorer
const SEMANTIC_TAGS = new Set([
  'section', 'article', 'main', 'header', 'footer', 'nav', 'aside'
]);

const CONTAINER_CLASS_HINTS = [
  'hero', 'section', 'container', 'wrapper', 'content', 'layout', 'grid', 'row'
];

function scoreElement(el) {
  if (!el || el.nodeType !== Node.ELEMENT_NODE) return -Infinity;
  if (el.tagName === 'HTML' || el.tagName === 'BODY') return -Infinity;

  let score = 0;
  const tag = el.tagName.toLowerCase();

  // Bonus for semantic tags
  if (SEMANTIC_TAGS.has(tag)) score += 50;

  // Bonus for container-like classes
  const className = (el.className || '').toString().toLowerCase();
  for (const hint of CONTAINER_CLASS_HINTS) {
    if (className.includes(hint)) {
      score += 30;
      break;
    }
  }

  const rect = el.getBoundingClientRect();
  const viewportArea = window.innerWidth * window.innerHeight;
  const elementArea = Math.max(0, rect.width) * Math.max(0, rect.height);
  const coverage = viewportArea > 0 ? elementArea / viewportArea : 0;

  // Prefer elements that are reasonably sized but not too large
  if (coverage >= 0.1 && coverage <= 0.6) score += 25;
  else if (coverage >= 0.05 && coverage <= 0.8) score += 15;
  else if (coverage > 0.8) score -= 10; // Penalize very large elements

  // Prefer elements with reasonable number of children
  const childCount = el.children ? el.children.length : 0;
  if (childCount >= 1 && childCount <= 10) score += 20;
  else if (childCount >= 11 && childCount <= 30) score += 10;
  else if (childCount > 50) score -= 15; // Penalize elements with too many children

  // Bonus for reasonable height
  const height = rect.height;
  if (height >= 50 && height <= 600) score += 15;
  else if (height >= 20 && height <= 800) score += 8;

  // Penalty for very small elements
  if (rect.width < 50 || rect.height < 30) score -= 25;

  // Bonus for having meaningful content (text length)
  const textContent = el.textContent?.trim() || '';
  if (textContent.length > 10 && textContent.length < 500) score += 10;
  else if (textContent.length > 500) score -= 5;

  // Bonus for having specific attributes that suggest good selection
  if (el.id) score += 5;
  if (className && className.split(/\s+/).length >= 1) score += 5;

  return score;
}

function findBestSection(clickedElement) {
  let candidates = [];
  let current = clickedElement;
  let depth = 0;

  // Collect candidates up to 5 levels deep
  while (current && depth <= 5) {
    const score = scoreElement(current);
    candidates.push({ element: current, score, depth });
    current = current.parentElement;
    depth += 1;
  }

  // Sort by score (highest first), then by depth (shallower preferred for same score)
  candidates.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.depth - b.depth;
  });

  // Return the highest scoring element
  return candidates[0]?.element || clickedElement;
}

// ID Generator
function generateUniqueId() {
  const rand = Math.random().toString(36).slice(2, 10);
  return `sc-${Date.now()}-${rand}`;
}

function generateScopedId(wrapperClass, counter) {
  return `${wrapperClass}-el-${counter}`;
}

// Tech Detector
const TECH_SIGNATURES = {
  languages: {
    'HTML': [
      () => true, // Always true since we're on a webpage
      () => document.doctype?.name === 'html',
      () => document.documentElement.tagName === 'HTML'
    ],
    'HTML5': [
      () => !!document.querySelector('meta[charset]'),
      () => !!document.querySelector('header, main, article, section, nav, aside, footer'),
      () => document.doctype?.publicId === '' || document.doctype?.systemId === ''
    ]
  },
  frameworks: {
    'React': [
      () => !!window.React,
      () => !!document.querySelector('[data-reactroot]'),
      () => !!document.querySelector('[data-react-id]'),
      () => /react/i.test(document.documentElement.innerHTML)
    ],
    'Vue.js': [
      () => !!window.Vue,
      () => !!document.querySelector('[data-v-]'),
      () => /vue/i.test(document.documentElement.outerHTML)
    ],
    'Angular': [
      () => !!window.ng,
      () => !!document.querySelector('[ng-version]'),
      () => !!document.querySelector('[ng-app]'),
      () => /ng-app/i.test(document.documentElement.innerHTML)
    ],
    'Svelte': [
      () => /svelte/i.test(document.documentElement.className)
    ],
    'Next.js': [
      () => !!document.querySelector('#__next'),
      () => !!window.__NEXT_DATA__
    ]
  },
  styling: {
    'Tailwind CSS': [
      () => /\b(bg|text|flex|grid|p|m|w|h)-\w+/.test(document.body?.className || '')
    ],
    'Bootstrap': [
      () => !!document.querySelector('link[href*="bootstrap"]'),
      () => /\b(container|row|col-|btn-)\w*/.test(document.body?.className || '')
    ]
  },
  analytics: {
    'Google Analytics': [
      () => !!window.ga || !!window.gtag
    ]
  },
  platforms: {
    'WordPress': [
      () => !!document.querySelector('link[href*="wp-content"]'),
      () => !!document.querySelector('link[href*="wp-includes"]'),
      () => /wp-content|wp-includes/i.test(document.documentElement.innerHTML)
    ]
  }
};

function detectTechStack() {
  const detected = {
    languages: [],
    frameworks: [],
    styling: [],
    analytics: [],
    platforms: [],
    infrastructure: []
  };

  for (const [category, technologies] of Object.entries(TECH_SIGNATURES)) {
    for (const [tech, checks] of Object.entries(technologies)) {
      const matched = checks.some((check) => {
        try {
          return check();
        } catch {
          return false;
        }
      });
      if (matched) detected[category].push(tech);
    }
  }

  return detected;
}

// HTML Serializer (simplified)
const CLEANUP_RULES = {
  remove: ['script', 'noscript', 'iframe', 'style'],
  stripAttrs: ['onclick', 'onload', 'onerror', 'data-analytics', 'data-track', 'style', 'id'],
  keepAttrs: ['class', 'href', 'src', 'alt', 'title', 'aria-*'],
  sanitizeImages: true,
  sanitizeLinks: true
};

function isAriaAttr(name) {
  return name.startsWith('aria-');
}

function isExternalUrl(url) {
  try {
    const resolved = new URL(url, window.location.href);
    return resolved.origin !== window.location.origin;
  } catch {
    return false;
  }
}

function cleanAttributes(el, wrapperClass, idCounter) {
  const hadId = el.hasAttribute('id');
  const attrs = Array.from(el.attributes || []);
  for (const attr of attrs) {
    const name = attr.name.toLowerCase();
    const shouldStrip = CLEANUP_RULES.stripAttrs.includes(name) || name.startsWith('on');
    const shouldKeep = CLEANUP_RULES.keepAttrs.includes(name) || isAriaAttr(name);

    if (shouldStrip || !shouldKeep) {
      el.removeAttribute(attr.name);
    }
  }

  if (el.hasAttribute('id')) {
    el.removeAttribute('id');
  }

  if (hadId) {
    el.setAttribute('id', generateScopedId(wrapperClass, idCounter.value++));
  }
}

function cleanNode(node, wrapperClass, idCounter) {
  if (node.nodeType !== Node.ELEMENT_NODE) return;

  const tagName = node.tagName.toLowerCase();
  if (CLEANUP_RULES.remove.includes(tagName)) {
    node.remove();
    return;
  }

  cleanAttributes(node, wrapperClass, idCounter);

  const children = Array.from(node.children || []);
  for (const child of children) {
    cleanNode(child, wrapperClass, idCounter);
  }
}

function serializeNode(node, indent = 0) {
  const pad = '  '.repeat(indent);

  if (node.nodeType === Node.TEXT_NODE) {
    const text = node.textContent.replace(/\s+/g, ' ').trim();
    if (!text) return '';
    return `${pad}${text}\n`;
  }

  if (node.nodeType !== Node.ELEMENT_NODE) {
    return '';
  }

  const tag = node.tagName.toLowerCase();
  const attrs = Array.from(node.attributes || [])
    .map(attr => ` ${attr.name}="${attr.value}"`)
    .join('');

  const children = Array.from(node.childNodes || []);
  if (children.length === 0) {
    return `${pad}<${tag}${attrs}></${tag}>\n`;
  }

  let output = `${pad}<${tag}${attrs}>\n`;
  for (const child of children) {
    output += serializeNode(child, indent + 1);
  }
  output += `${pad}</${tag}>\n`;
  return output;
}

function serializeCleanHTML(element, wrapperClass) {
  const clone = element.cloneNode(true);
  clone.classList.add('sc-root');

  const idCounter = { value: 1 };
  cleanNode(clone, wrapperClass, idCounter);

  const wrapper = document.createElement('div');
  wrapper.className = wrapperClass;
  wrapper.appendChild(clone);

  return serializeNode(wrapper).trim();
}

// CSS Extractor (simplified)
function extractCSS(rootElement, wrapperClass) {
  return `/* Scoped section styles */\n.${wrapperClass} .sc-root {
  /* Extracted styles would go here - this is a simplified version */
  display: block;
  padding: 16px;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  background: #ffffff;
}`;
}

// CSS Framework Converters
function convertToTailwind(css) {
  // Basic Tailwind conversion - this is a simplified version
  let tailwindCss = css;
  
  // Convert common CSS properties to Tailwind classes
  const conversions = [
    { pattern: /display:\s*flex;/gi, replacement: 'class="flex"' },
    { pattern: /display:\s*block;/gi, replacement: 'class="block"' },
    { pattern: /display:\s*grid;/gi, replacement: 'class="grid"' },
    { pattern: /text-align:\s*center;/gi, replacement: 'class="text-center"' },
    { pattern: /text-align:\s*left;/gi, replacement: 'class="text-left"' },
    { pattern: /text-align:\s*right;/gi, replacement: 'class="text-right"' },
    { pattern: /justify-content:\s*center;/gi, replacement: 'class="justify-center"' },
    { pattern: /align-items:\s*center;/gi, replacement: 'class="items-center"' },
    { pattern: /padding:\s*(\d+)px;/gi, replacement: (match, p1) => `class="p-${Math.round(p1/4)}"` },
    { pattern: /margin:\s*(\d+)px;/gi, replacement: (match, p1) => `class="m-${Math.round(p1/4)}"` }
  ];
  
  conversions.forEach(({ pattern, replacement }) => {
    tailwindCss = tailwindCss.replace(pattern, replacement);
  });
  
  return `/* Converted to Tailwind CSS */\n${tailwindCss}\n\n/* Note: This is a basic conversion. Manual refinement recommended. */`;
}

function convertToBootstrap(css) {
  // Basic Bootstrap conversion
  let bootstrapCss = css;
  
  const conversions = [
    { pattern: /display:\s*flex;/gi, replacement: 'class="d-flex"' },
    { pattern: /display:\s*block;/gi, replacement: 'class="d-block"' },
    { pattern: /text-align:\s*center;/gi, replacement: 'class="text-center"' },
    { pattern: /justify-content:\s*center;/gi, replacement: 'class="justify-content-center"' },
    { pattern: /align-items:\s*center;/gi, replacement: 'class="align-items-center"' },
    { pattern: /margin:\s*(\d+)px;/gi, replacement: (match, p1) => {
      const margin = parseInt(p1);
      if (margin === 0) return 'class="m-0"';
      if (margin <= 4) return 'class="m-1"';
      if (margin <= 8) return 'class="m-2"';
      if (margin <= 12) return 'class="m-3"';
      return 'class="m-4"';
    }}
  ];
  
  conversions.forEach(({ pattern, replacement }) => {
    bootstrapCss = bootstrapCss.replace(pattern, replacement);
  });
  
  return `/* Converted to Bootstrap CSS */\n${bootstrapCss}\n\n/* Note: This is a basic conversion. Manual refinement recommended. */`;
}

function convertToSASS(css) {
  // Convert to SASS/SCSS format with nesting
  let sassCss = css;
  
  // Add basic nesting structure
  sassCss = sassCss.replace(/(\.[^{]+)\s*{/g, '$1 {');
  sassCss = sassCss.replace(/}/g, '  }');
  
  return `/* Converted to SASS/SCSS */\n${sassCss}\n\n/* Note: This provides basic SASS syntax. Consider using variables and mixins for better SASS features. */`;
}

function convertCSS(css, framework) {
  switch (framework) {
    case 'tailwind':
      return convertToTailwind(css);
    case 'bootstrap':
      return convertToBootstrap(css);
    case 'sass':
      return convertToSASS(css);
    default:
      return css;
  }
}

// Element Tooltip
function getElementInfo(element) {
  if (!element || !(element instanceof Element)) return null;
  
  const computedStyles = getComputedStyle(element);
  const cssProperties = [];
  
  // Get most relevant CSS properties
  const importantProperties = [
    'display', 'position', 'top', 'left', 'right', 'bottom',
    'width', 'height', 'max-width', 'max-height', 'min-width', 'min-height',
    'margin', 'margin-top', 'margin-right', 'margin-bottom', 'margin-left',
    'padding', 'padding-top', 'padding-right', 'padding-bottom', 'padding-left',
    'background', 'background-color', 'color',
    'font-size', 'font-weight', 'font-family', 'line-height',
    'text-align', 'border', 'border-radius', 'box-shadow',
    'z-index', 'overflow', 'flex-direction', 'justify-content', 'align-items'
  ];
  
  importantProperties.forEach(prop => {
    const value = computedStyles.getPropertyValue(prop);
    if (value && value !== 'initial' && value !== 'auto') {
      cssProperties.push(`${prop}: ${value};`);
    }
  });
  
  // Generate CSS selector
  const tagName = element.tagName.toLowerCase();
  const id = element.id ? `#${element.id}` : '';
  const classes = element.className ? `.${element.className.split(' ').join('.')}` : '';
  const selector = `${tagName}${id}${classes}`;
  
  // Generate XPath
  function getXPath(element) {
    if (!element) return '';
    if (element.id) return `//*[@id="${element.id}"]`;
    
    const parts = [];
    while (element && element.nodeType === Node.ELEMENT_NODE) {
      let index = 0;
      let sibling = element.previousSibling;
      while (sibling) {
        if (sibling.nodeType === Node.ELEMENT_NODE && sibling.tagName === element.tagName) {
          index++;
        }
        sibling = sibling.previousSibling;
      }
      
      const tagName = element.tagName.toLowerCase();
      const pathIndex = index > 0 ? `[${index + 1}]` : '';
      parts.unshift(`${tagName}${pathIndex}`);
      element = element.parentNode;
    }
    
    return '/' + parts.join('/');
  }
  
  return {
    tag: tagName.toUpperCase(),
    class: element.className || '(none)',
    selector: selector,
    xpath: getXPath(element),
    css: cssProperties.join('\n')
  };
}

function createTooltip() {
  const tooltip = document.createElement('div');
  tooltip.className = 'sc-tooltip';
  tooltip.style.cssText = `
    position: fixed;
    z-index: 2147483647;
    background: #1f2937;
    color: #f3f4f6;
    padding: 12px;
    border-radius: 8px;
    font-family: 'SF Mono', 'Monaco', 'Inconsolata', 'Fira Code', monospace;
    font-size: 11px;
    line-height: 1.4;
    max-width: 400px;
    max-height: 300px;
    overflow-y: auto;
    box-shadow: 0 10px 25px rgba(0, 0, 0, 0.3);
    border: 1px solid #374151;
    pointer-events: none;
    opacity: 0;
    transition: opacity 0.2s ease;
  `;
  return tooltip;
}

function updateTooltip(tooltip, element, mouseX, mouseY) {
  const info = getElementInfo(element);
  if (!info) return;
  
  tooltip.innerHTML = `
    <div style="border-bottom: 1px solid #4b5563; margin-bottom: 8px; padding-bottom: 6px;">
      <div><strong>HTML Tag:</strong> ${info.tag}</div>
      <div><strong>Class:</strong> ${info.class}</div>
      <div><strong>Selector:</strong> <code style="background: #374151; padding: 2px 4px; border-radius: 3px;">${info.selector}</code></div>
    </div>
    <div style="margin-bottom: 6px;">
      <div><strong>CSS Properties:</strong></div>
      <pre style="margin: 4px 0; white-space: pre-wrap; font-size: 10px; background: #111827; padding: 6px; border-radius: 4px; overflow-x: auto;">${info.css}</pre>
    </div>
    <div style="font-size: 10px; color: #9ca3af;">
      <strong>XPath:</strong> <code style="background: #374151; padding: 1px 3px; border-radius: 2px; word-break: break-all;">${info.xpath}</code>
    </div>
  `;
  
  // Position tooltip
  const tooltipRect = tooltip.getBoundingClientRect();
  const viewportWidth = window.innerWidth;
  const viewportHeight = window.innerHeight;
  
  let left = mouseX + 15;
  let top = mouseY + 15;
  
  // Adjust if tooltip goes off screen
  if (left + tooltipRect.width > viewportWidth) {
    left = mouseX - tooltipRect.width - 15;
  }
  if (top + tooltipRect.height > viewportHeight) {
    top = mouseY - tooltipRect.height - 15;
  }
  
  tooltip.style.left = `${left}px`;
  tooltip.style.top = `${top}px`;
  tooltip.style.opacity = '1';
}
class SectionPicker {
  constructor({ onSelect, onCancel, onError }) {
    this.onSelect = onSelect;
    this.onCancel = onCancel;
    this.onError = onError;

    this.active = false;
    this.currentTarget = null;
    this.rafId = null;

    this.overlay = document.createElement('div');
    this.overlay.className = 'sc-overlay';
    
    this.tooltip = createTooltip();
    this.lastMouseX = 0;
    this.lastMouseY = 0;

    this.handleMouseMove = this.handleMouseMove.bind(this);
    this.handleClick = this.handleClick.bind(this);
    this.handleKeyDown = this.handleKeyDown.bind(this);
  }

  start() {
    if (this.active) return;
    this.active = true;
    this.currentTarget = null;

    document.body.appendChild(this.overlay);
    document.body.appendChild(this.tooltip);
    document.addEventListener('mousemove', this.handleMouseMove, true);
    document.addEventListener('click', this.handleClick, true);
    document.addEventListener('keydown', this.handleKeyDown, true);
    
    // Add scroll and resize listeners to keep overlay positioned
    this.handleScroll = () => {
      if (this.currentTarget && this._overlayUpdate) {
        this._overlayUpdate();
      }
    };
    
    window.addEventListener('scroll', this.handleScroll, true);
    window.addEventListener('resize', this.handleScroll, true);
  }

  cancel() {
    if (!this.active) return;
    this.active = false;

    this.overlay.remove();
    this.tooltip.remove();
    document.removeEventListener('mousemove', this.handleMouseMove, true);
    document.removeEventListener('click', this.handleClick, true);
    document.removeEventListener('keydown', this.handleKeyDown, true);
    
    // Remove scroll and resize listeners
    if (this.handleScroll) {
      window.removeEventListener('scroll', this.handleScroll, true);
      window.removeEventListener('resize', this.handleScroll, true);
    }
    
    if (this.onCancel) this.onCancel();
  }

  handleMouseMove(event) {
    if (!this.active) return;
    
    // Store mouse position for tooltip
    this.lastMouseX = event.clientX;
    this.lastMouseY = event.clientY;
    
    const target = event.target;
    if (!(target instanceof Element)) return;

    if (target.tagName === 'IFRAME') {
      if (this.onError) this.onError('Cannot select inside iframes.');
      return;
    }

    if (this.rafId) cancelAnimationFrame(this.rafId);
    this.rafId = requestAnimationFrame(() => {
      const best = findBestSection(target);
      this.currentTarget = best;
      this.updateOverlay(best, false);
      
      // Update tooltip with the hovered element (not the best section)
      updateTooltip(this.tooltip, target, this.lastMouseX, this.lastMouseY);
    });
  }

  handleClick(event) {
    if (!this.active) return;

    event.preventDefault();
    event.stopPropagation();
    event.stopImmediatePropagation();

    if (!this.currentTarget) return;

    this.updateOverlay(this.currentTarget, true);
    this.active = false;
    
    // Hide tooltip
    this.tooltip.style.opacity = '0';

    document.removeEventListener('mousemove', this.handleMouseMove, true);
    document.removeEventListener('click', this.handleClick, true);
    document.removeEventListener('keydown', this.handleKeyDown, true);
    
    // Remove scroll and resize listeners
    if (this.handleScroll) {
      window.removeEventListener('scroll', this.handleScroll, true);
      window.removeEventListener('resize', this.handleScroll, true);
    }

    if (this.onSelect) this.onSelect(this.currentTarget);
  }

  handleKeyDown(event) {
    if (event.key === 'Escape') {
      this.cancel();
    }
  }

  updateOverlay(target, selected) {
    if (!target || !this.overlay) return;
    
    const updatePosition = () => {
      const rect = target.getBoundingClientRect();
      
      // Use fixed positioning relative to viewport
      this.overlay.style.position = 'fixed';
      this.overlay.style.left = `${rect.left + window.scrollX}px`;
      this.overlay.style.top = `${rect.top + window.scrollY}px`;
      this.overlay.style.width = `${rect.width}px`;
      this.overlay.style.height = `${rect.height}px`;

      if (selected) this.overlay.classList.add('selected');
      else this.overlay.classList.remove('selected');
    };

    updatePosition();
    
    // Store update function for later use
    this._overlayUpdate = updatePosition;
  }
}

// Main content script logic
let picker = null;
let lastSelection = null;
let lastTech = null;
let toastTimer = null;

function showToast(message) {
  const existing = document.querySelector('.sc-toast');
  if (existing) existing.remove();

  const toast = document.createElement('div');
  toast.className = 'sc-toast';
  toast.textContent = message;
  document.body.appendChild(toast);

  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.remove();
  }, 2000);
}

function ensurePicker() {
  if (picker) return picker;
  picker = new SectionPicker({
    onSelect: (element) => {
      try {
        const uniqueId = generateUniqueId();
        const wrapperClass = `sc-section-${uniqueId}`;
        const html = serializeCleanHTML(element, wrapperClass);
        const css = extractCSS(element, wrapperClass);

        lastSelection = { html, css, wrapperClass };
        chrome.runtime.sendMessage({
          type: 'SELECTION_COMPLETE',
          payload: lastSelection
        });
      } catch (error) {
        chrome.runtime.sendMessage({
          type: 'SELECTION_ERROR',
          payload: error.message
        });
      }
    },
    onCancel: () => {
      chrome.runtime.sendMessage({ type: 'SELECTION_CANCELLED' });
    },
    onError: (message) => {
      showToast(message);
      chrome.runtime.sendMessage({ type: 'SELECTION_WARNING', payload: message });
    }
  });
  return picker;
}

// Set up message listener
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  console.log('[Xtract] Message received:', message.type);
  
  if (!message || !message.type) return;

  if (message.type === 'START_PICKER') {
    ensurePicker().start();
    sendResponse({ ok: true });
  }

  if (message.type === 'CANCEL_PICKER') {
    if (picker) picker.cancel();
    sendResponse({ ok: true });
  }

  if (message.type === 'GET_STATUS') {
    sendResponse({
      lastSelection,
      lastTech
    });
  }

  if (message.type === 'CLEAR_SELECTION') {
    lastSelection = null;
    sendResponse({ ok: true });
  }

  if (message.type === 'DETECT_TECH') {
    const tech = detectTechStack();
    lastTech = tech;
    sendResponse({ tech });
  }

  if (message.type === 'GET_PAGE_INFO') {
    sendResponse({
      title: document.title || '',
      url: window.location.href || ''
    });
  }

  if (message.type === 'CONVERT_CSS') {
    if (!lastSelection) {
      sendResponse({ error: 'No selection available' });
      return;
    }
    
    const convertedCSS = convertCSS(lastSelection.css, message.framework);
    sendResponse({ css: convertedCSS });
  }
});

console.log('[Xtract] Content script loaded and listening for messages');
