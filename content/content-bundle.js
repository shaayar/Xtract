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

// CSS Extractor (Advanced - Synchronous for reliable extraction)
function extractCSS(rootElement, wrapperClass) {
  const cssRules = [];
  const processedElements = new Set();
  const styleCache = new Map();
  
  // Important CSS properties to extract
  const importantProps = [
    'display', 'position', 'top', 'left', 'right', 'bottom',
    'width', 'height', 'max-width', 'max-height', 'min-width', 'min-height',
    'margin', 'margin-top', 'margin-right', 'margin-bottom', 'margin-left',
    'padding', 'padding-top', 'padding-right', 'padding-bottom', 'padding-left',
    'background', 'background-color', 'background-image', 'background-size', 'background-position',
    'color', 'font-size', 'font-weight', 'font-family', 'line-height', 'letter-spacing',
    'text-align', 'text-decoration', 'text-transform',
    'border', 'border-width', 'border-style', 'border-color', 'border-radius',
    'box-shadow', 'z-index', 'overflow', 'overflow-x', 'overflow-y',
    'flex', 'flex-direction', 'flex-wrap', 'justify-content', 'align-items', 'align-content', 'gap',
    'grid-template-columns', 'grid-template-rows', 'grid-gap',
    'transform', 'opacity', 'visibility', 'cursor', 'transition'
  ];
  
  // Default values to skip
  const defaultValues = new Set([
    'initial', 'auto', 'normal', 'none', 'transparent', 'inherit', 'unset',
    'rgba(0, 0, 0, 0)', '0px', 'start', 'baseline'
  ]);
  
  // Get computed styles for an element
  function getElementStyles(element) {
    if (styleCache.has(element)) {
      return styleCache.get(element);
    }
    
    const styles = getComputedStyle(element);
    const cssText = [];
    
    for (const prop of importantProps) {
      const value = styles.getPropertyValue(prop);
      if (value && !defaultValues.has(value) && value !== '') {
        // Skip browser-specific properties
        if (!prop.startsWith('-webkit-') && !prop.startsWith('-moz-') && !prop.startsWith('-ms-')) {
          cssText.push(`  ${prop}: ${value};`);
        }
      }
    }
    
    const result = cssText.join('\n');
    styleCache.set(element, result);
    return result;
  }
  
  // Generate a unique selector for an element
  function generateSelector(element) {
    if (element.id) {
      return `#${element.id}`;
    }
    
    const path = [];
    let current = element;
    
    while (current && current !== document.body && path.length < 4) {
      let selector = current.tagName.toLowerCase();
      
      if (current.className && typeof current.className === 'string') {
        const classes = current.className.split(' ').filter(c => c.trim() && !c.startsWith('sc-'));
        if (classes.length > 0) {
          selector += '.' + classes.slice(0, 2).join('.');
        }
      }
      
      // Add nth-child for disambiguation
      if (current.parentElement) {
        const siblings = Array.from(current.parentElement.children).filter(
          child => child.tagName === current.tagName
        );
        if (siblings.length > 1) {
          const index = siblings.indexOf(current) + 1;
          selector += `:nth-of-type(${index})`;
        }
      }
      
      path.unshift(selector);
      current = current.parentElement;
    }
    
    return path.join(' > ');
  }
  
  // Process element and its children synchronously
  function processElement(element, depth = 0) {
    // Limit depth to prevent performance issues on deeply nested DOMs
    if (depth > 10 || processedElements.has(element)) return;
    processedElements.add(element);
    
    const selector = generateSelector(element);
    const styles = getElementStyles(element);
    
    if (styles) {
      cssRules.push(`/* ${selector} */`);
      cssRules.push(`.${wrapperClass} ${selector} {`);
      cssRules.push(styles);
      cssRules.push('}');
      cssRules.push('');
    }
    
    // Process children synchronously (limit to prevent huge DOMs from freezing)
    const children = element.children;
    const maxChildren = 100; // Limit for performance
    const childCount = Math.min(children.length, maxChildren);
    
    for (let i = 0; i < childCount; i++) {
      processElement(children[i], depth + 1);
    }
  }
  
  // Add wrapper styles first
  cssRules.push(`/* Xtract - Scoped Styles */`);
  cssRules.push(`.${wrapperClass} {`);
  cssRules.push(`  position: relative;`);
  cssRules.push(`  display: block;`);
  cssRules.push(`}`);
  cssRules.push('');
  
  // Process the root element and children
  processElement(rootElement);
  
  return cssRules.join('\n');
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
  tooltip.innerHTML = `
    <div class="sc-tooltip-header">
      <div class="sc-tooltip-title">Xtract Element Info</div>
      <button class="sc-tooltip-close" title="Close (ESC)">×</button>
    </div>
    <div class="sc-tooltip-content">
      <div class="sc-tooltip-loading">
        <div class="sc-tooltip-spinner"></div>
        Loading...
      </div>
    </div>
    <div class="sc-tooltip-shortcuts" style="position: absolute; bottom: 4px; right: 8px; font-size: 9px; color: #6b7280; opacity: 0.7;">
      ESC: Close • 1: Copy HTML • 2: Copy CSS • 3: Copy Both
    </div>
  `;
  
  // Add close button functionality
  const closeBtn = tooltip.querySelector('.sc-tooltip-close');
  closeBtn.addEventListener('click', () => {
    hideTooltip();
  });
  
  // Add keyboard shortcuts
  tooltip.addEventListener('keydown', (e) => {
    handleTooltipKeyboard(e, tooltip);
  });
  
  // Make tooltip focusable for keyboard events
  tooltip.setAttribute('tabindex', '-1');
  
  return tooltip;
}

function handleTooltipKeyboard(event, tooltip) {
  // Only handle shortcuts when not typing in inputs
  if (event.target.tagName === 'INPUT' || event.target.tagName === 'TEXTAREA') {
    return;
  }
  
  const key = event.key.toLowerCase();
  
  switch (key) {
    case 'escape':
      event.preventDefault();
      hideTooltip();
      break;
    case '1':
      event.preventDefault();
      // Try to copy HTML if available
      const htmlBtn = tooltip.querySelector('[data-action="copy-html"]');
      if (htmlBtn && !htmlBtn.disabled) {
        htmlBtn.click();
      }
      break;
    case '2':
      event.preventDefault();
      // Try to copy CSS if available
      const cssBtn = tooltip.querySelector('[data-action="copy-css"]');
      if (cssBtn && !cssBtn.disabled) {
        cssBtn.click();
      }
      break;
    case '3':
      event.preventDefault();
      // Try to copy both if available
      const bothBtn = tooltip.querySelector('[data-action="copy-both"]');
      if (bothBtn && !bothBtn.disabled) {
        bothBtn.click();
      }
      break;
    case 'enter':
      event.preventDefault();
      // Trigger primary action (extract or open popup)
      const primaryBtn = tooltip.querySelector('.sc-tooltip-extract-btn, [data-action="open-popup-full"]');
      if (primaryBtn && !primaryBtn.disabled) {
        primaryBtn.click();
      }
      break;
    case 'arrowup':
    case 'arrowdown':
      event.preventDefault();
      // Navigate between buttons
      const buttons = Array.from(tooltip.querySelectorAll('.sc-tooltip-btn:not([disabled])'));
      const currentIndex = buttons.indexOf(document.activeElement);
      let nextIndex;
      
      if (key === 'arrowdown') {
        nextIndex = (currentIndex + 1) % buttons.length;
      } else {
        nextIndex = currentIndex <= 0 ? buttons.length - 1 : currentIndex - 1;
      }
      
      buttons[nextIndex]?.focus();
      break;
  }
}

function updateTooltipBasic(tooltip, element, mouseX, mouseY) {
  const info = getElementInfo(element);
  if (!info) return;
  
  const content = tooltip.querySelector('.sc-tooltip-content');
  content.innerHTML = `
    <div class="sc-tooltip-section">
      <div class="sc-tooltip-section-title">Element Information</div>
      <div class="sc-tooltip-info-grid">
        <div class="sc-tooltip-info-row">
          <span class="sc-tooltip-info-label">Tag:</span>
          <span class="sc-tooltip-info-value">${info.tag}</span>
        </div>
        <div class="sc-tooltip-info-row">
          <span class="sc-tooltip-info-label">Class:</span>
          <span class="sc-tooltip-info-value">${info.class || '(none)'}</span>
        </div>
        <div class="sc-tooltip-info-row">
          <span class="sc-tooltip-info-label">Selector:</span>
          <span class="sc-tooltip-info-value">${info.selector}</span>
        </div>
      </div>
    </div>
    
    <div class="sc-tooltip-section">
      <div class="sc-tooltip-section-title">Quick Actions</div>
      <button class="sc-tooltip-btn sc-tooltip-extract-btn" data-action="extract">
        🎯 Click to Extract HTML/CSS
      </button>
      <div class="sc-tooltip-actions">
        <button class="sc-tooltip-btn secondary" data-action="open-popup">🔧 Advanced</button>
        <button class="sc-tooltip-btn secondary" data-action="detect-tech">🔍 Tech Stack</button>
      </div>
    </div>
  `;
  
  // Add event listeners for actions
  const extractBtn = content.querySelector('[data-action="extract"]');
  const popupBtn = content.querySelector('[data-action="open-popup"]');
  const techBtn = content.querySelector('[data-action="detect-tech"]');
  
  extractBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    showExtractedContent(tooltip, element);
  });
  
  popupBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    chrome.runtime.sendMessage({ type: 'OPEN_POPUP' });
  });
  
  techBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    detectAndShowTech(tooltip);
  });
}

function showExtractedContent(tooltip, element) {
  const content = tooltip.querySelector('.sc-tooltip-content');
  content.innerHTML = `
    <div class="sc-tooltip-loading">
      <div class="sc-tooltip-spinner"></div>
      <div>Extracting HTML/CSS...</div>
      <div style="font-size: 9px; color: #6b7280; margin-top: 4px;">This may take a moment for large elements</div>
    </div>
  `;
  
  // Create cache key for this element
  const elementKey = `${element.tagName}-${element.className}-${element.id}-${element.offsetWidth}x${element.offsetHeight}`;
  
  // Check cache first
  const cachedResult = extractionCache.get(elementKey);
  if (cachedResult) {
    // Use cached result
    displayExtractionResult(content, tooltip, cachedResult.html, cachedResult.css);
    return;
  }
  
  // Extract content asynchronously with timeout and debouncing
  extractionDebouncer.debounce(`extract-${elementKey}`, () => {
    const extractionTimeout = setTimeout(() => {
      content.innerHTML = `
        <div class="sc-tooltip-section">
          <div class="sc-tooltip-section-title">⚠️ Extraction Timeout</div>
          <div style="color: #f59e0b; padding: 8px; font-size: 10px;">
            This element is too large or complex to extract quickly. Try:
            <ul style="margin: 8px 0; padding-left: 16px;">
              <li>Selecting a smaller element</li>
              <li>Using the popup for advanced extraction</li>
              <li>Double-clicking for full features</li>
            </ul>
          </div>
          <div class="sc-tooltip-actions">
            <button class="sc-tooltip-btn secondary" data-action="open-popup-full">🔧 Open in Popup</button>
            <button class="sc-tooltip-btn secondary" data-action="cancel">✖ Cancel</button>
          </div>
        </div>
      `;
      
      // Add cancel handler
      content.querySelector('[data-action="cancel"]')?.addEventListener('click', () => {
        hideTooltip();
      });
    }, 5000); // 5 second timeout
    
    // Perform extraction
    setTimeout(() => {
      try {
        clearTimeout(extractionTimeout);
        
        const uniqueId = generateUniqueId();
        const wrapperClass = `sc-section-${uniqueId}`;
        const html = serializeCleanHTML(element, wrapperClass);
        const css = extractCSS(element, wrapperClass);
        
        // Validate extraction results
        if (!html || html.trim().length === 0) {
          throw new Error('No HTML content could be extracted from this element');
        }
        
        if (!css || css.trim().length === 0) {
          throw new Error('No CSS styles could be extracted from this element');
        }
        
        // Cache the result
        const result = { html, css, wrapperClass };
        extractionCache.set(elementKey, result);
        
        // Display the result
        displayExtractionResult(content, tooltip, html, css);
        
      } catch (error) {
        clearTimeout(extractionTimeout);
        content.innerHTML = `
          <div class="sc-tooltip-section">
            <div class="sc-tooltip-section-title">❌ Extraction Failed</div>
            <div style="color: #ef4444; padding: 8px; font-size: 10px;">
              ${error.message}
            </div>
            <div style="color: #9ca3af; font-size: 9px; margin-top: 8px;">
              This might happen with:
              <ul style="margin: 4px 0; padding-left: 16px;">
                <li>Very complex nested elements</li>
                <li>Elements with dynamic content</li>
                <li>Protected or sandboxed content</li>
              </ul>
            </div>
            <div class="sc-tooltip-actions">
              <button class="sc-tooltip-btn secondary" data-action="open-popup-full">🔧 Try in Popup</button>
              <button class="sc-tooltip-btn secondary" data-action="cancel">✖ Close</button>
            </div>
          </div>
        `;
        
        // Add handlers
        content.querySelector('[data-action="cancel"]')?.addEventListener('click', () => {
          hideTooltip();
        });
        content.querySelector('[data-action="open-popup-full"]')?.addEventListener('click', () => {
          chrome.runtime.sendMessage({ type: 'OPEN_POPUP' });
        });
      }
    }, 100);
  });
}

function displayExtractionResult(content, tooltip, html, css) {
  // Truncate for preview if too long
  const maxPreviewLength = 500;
  const htmlPreview = html.length > maxPreviewLength ? 
    html.substring(0, maxPreviewLength) + '\n\n... (truncated)' : html;
  const cssPreview = css.length > maxPreviewLength ? 
    css.substring(0, maxPreviewLength) + '\n\n... (truncated)' : css;
  
  content.innerHTML = `
    <div class="sc-tooltip-section">
      <div class="sc-tooltip-section-title">✅ Extraction Complete</div>
      <div style="display: flex; gap: 8px; margin-bottom: 8px; font-size: 10px; color: #10b981;">
        <span>📄 HTML: ${formatFileSize(html.length)}</span>
        <span>🎨 CSS: ${formatFileSize(css.length)}</span>
      </div>
    </div>
    
    <div class="sc-tooltip-section">
      <div class="sc-tooltip-section-title">HTML Preview</div>
      <div class="sc-tooltip-code">${escapeHtml(htmlPreview)}</div>
      ${html.length > maxPreviewLength ? `<div style="color: #9ca3af; font-size: 10px; margin-top: 4px;">Showing first ${maxPreviewLength} of ${html.length} characters</div>` : ''}
    </div>
    
    <div class="sc-tooltip-section">
      <div class="sc-tooltip-section-title">CSS Preview</div>
      <div class="sc-tooltip-code">${escapeHtml(cssPreview)}</div>
      ${css.length > maxPreviewLength ? `<div style="color: #9ca3af; font-size: 10px; margin-top: 4px;">Showing first ${maxPreviewLength} of ${css.length} characters</div>` : ''}
    </div>
    
    <div class="sc-tooltip-section">
      <div class="sc-tooltip-section-title">Copy Actions</div>
      <div class="sc-tooltip-actions">
        <button class="sc-tooltip-btn success" data-action="copy-html" data-copy-type="html">📋 Copy HTML</button>
        <button class="sc-tooltip-btn success" data-action="copy-css" data-copy-type="css">📋 Copy CSS</button>
        <button class="sc-tooltip-btn" data-action="copy-both" data-copy-type="both">📋 Copy Both</button>
      </div>
      <div class="sc-tooltip-actions">
        <button class="sc-tooltip-btn secondary" data-action="open-popup-full">🔧 Open in Popup</button>
      </div>
    </div>
  `;
  
  // Store full content for copying
  tooltip._fullHtml = html;
  tooltip._fullCss = css;
  
  // Add copy functionality with better feedback
  addCopyHandlers(content, tooltip);
}

function addCopyHandlers(content, tooltip) {
  const copyHtmlBtn = content.querySelector('[data-action="copy-html"]');
  const copyCssBtn = content.querySelector('[data-action="copy-css"]');
  const copyBothBtn = content.querySelector('[data-action="copy-both"]');
  const popupFullBtn = content.querySelector('[data-action="open-popup-full"]');
  
  const showCopyFeedback = (button, success, message) => {
    const originalText = button.textContent;
    const originalBg = button.style.background;
    
    if (success) {
      button.textContent = '✓ Copied!';
      button.style.background = '#10b981';
    } else {
      button.textContent = '✗ Failed';
      button.style.background = '#ef4444';
    }
    
    setTimeout(() => {
      button.textContent = originalText;
      button.style.background = originalBg;
    }, 2000);
  };
  
  copyHtmlBtn?.addEventListener('click', async (e) => {
    e.stopPropagation();
    try {
      await copyToClipboard(tooltip._fullHtml);
      showCopyFeedback(copyHtmlBtn, true, 'HTML copied to clipboard!');
      showToast('📋 HTML copied to clipboard!');
    } catch (error) {
      showCopyFeedback(copyHtmlBtn, false, 'Failed to copy HTML');
      showToast('❌ Failed to copy HTML');
    }
  });
  
  copyCssBtn?.addEventListener('click', async (e) => {
    e.stopPropagation();
    try {
      await copyToClipboard(tooltip._fullCss);
      showCopyFeedback(copyCssBtn, true, 'CSS copied to clipboard!');
      showToast('📋 CSS copied to clipboard!');
    } catch (error) {
      showCopyFeedback(copyCssBtn, false, 'Failed to copy CSS');
      showToast('❌ Failed to copy CSS');
    }
  });
  
  copyBothBtn?.addEventListener('click', async (e) => {
    e.stopPropagation();
    try {
      const combined = `${tooltip._fullHtml}\n\n/* CSS */\n${tooltip._fullCss}`;
      await copyToClipboard(combined);
      showCopyFeedback(copyBothBtn, true, 'HTML + CSS copied to clipboard!');
      showToast('📋 HTML + CSS copied to clipboard!');
    } catch (error) {
      showCopyFeedback(copyBothBtn, false, 'Failed to copy both');
      showToast('❌ Failed to copy both');
    }
  });
  
  popupFullBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    // Store selection for popup
    chrome.runtime.sendMessage({
      type: 'SELECTION_COMPLETE',
      payload: { html: tooltip._fullHtml, css: tooltip._fullCss, wrapperClass: tooltip._wrapperClass }
    });
    chrome.runtime.sendMessage({ type: 'OPEN_POPUP' });
  });
}

function formatFileSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function detectAndShowTech(tooltip) {
  const content = tooltip.querySelector('.sc-tooltip-content');
  content.innerHTML = `
    <div class="sc-tooltip-loading">
      <div class="sc-tooltip-spinner"></div>
      Detecting technologies...
    </div>
  `;
  
  setTimeout(() => {
    try {
      const tech = detectTechStack();
      const techItems = [];
      
      Object.entries(tech).forEach(([category, technologies]) => {
        if (technologies.length > 0) {
          techItems.push(`
            <div class="sc-tooltip-section">
              <div class="sc-tooltip-section-title">${category.charAt(0).toUpperCase() + category.slice(1)}</div>
              <div style="display: flex; flex-wrap: wrap; gap: 4px;">
                ${technologies.map(t => `<span style="background: #374151; padding: 2px 6px; border-radius: 4px; font-size: 9px;">${t}</span>`).join('')}
              </div>
            </div>
          `);
        }
      });
      
      if (techItems.length === 0) {
        techItems.push('<div style="color: #9ca3af; padding: 8px;">No specific technologies detected.</div>');
      }
      
      content.innerHTML = techItems.join('');
      
    } catch (error) {
      content.innerHTML = `
        <div class="sc-tooltip-section">
          <div class="sc-tooltip-section-title">Error</div>
          <div style="color: #ef4444; padding: 8px;">Failed to detect tech stack: ${error.message}</div>
        </div>
      `;
    }
  }, 100);
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

async function copyToClipboard(text) {
  try {
    await navigator.clipboard.writeText(text);
  } catch (error) {
    // Fallback for older browsers
    const textArea = document.createElement('textarea');
    textArea.value = text;
    document.body.appendChild(textArea);
    textArea.select();
    document.execCommand('copy');
    document.body.removeChild(textArea);
  }
}

function positionTooltip(tooltip, mouseX, mouseY) {
  // Force tooltip to be visible for measurement
  tooltip.style.visibility = 'hidden';
  tooltip.style.display = 'block';
  
  const tooltipRect = tooltip.getBoundingClientRect();
  const viewportWidth = window.innerWidth;
  const viewportHeight = window.innerHeight;
  const scrollX = window.scrollX || window.pageXOffset;
  const scrollY = window.scrollY || window.pageYOffset;
  
  // Reset positioning
  tooltip.style.position = 'fixed';
  tooltip.style.left = '';
  tooltip.style.top = '';
  tooltip.style.right = '';
  tooltip.style.bottom = '';
  
  // Default positioning (bottom-right of cursor)
  let left = mouseX + 15;
  let top = mouseY + 15;
  
  // Calculate available space
  const spaceRight = viewportWidth - mouseX - 15;
  const spaceLeft = mouseX - 15;
  const spaceBottom = viewportHeight - mouseY - 15;
  const spaceTop = mouseY - 15;
  
  // Horizontal positioning
  if (spaceRight >= tooltipRect.width + 20) {
    // Position to the right (default)
    left = mouseX + 15;
  } else if (spaceLeft >= tooltipRect.width + 20) {
    // Position to the left
    left = mouseX - tooltipRect.width - 15;
  } else {
    // Not enough space on either side, position at left edge
    left = 10;
    // If still too wide, constrain to viewport
    if (tooltipRect.width > viewportWidth - 20) {
      left = 10;
      // Apply max-width constraint
      tooltip.style.maxWidth = `${viewportWidth - 20}px`;
    }
  }
  
  // Vertical positioning
  if (spaceBottom >= tooltipRect.height + 20) {
    // Position below (default)
    top = mouseY + 15;
  } else if (spaceTop >= tooltipRect.height + 20) {
    // Position above
    top = mouseY - tooltipRect.height - 15;
  } else {
    // Not enough vertical space, position at top edge
    top = 10;
    // If still too tall, constrain to viewport
    if (tooltipRect.height > viewportHeight - 20) {
      top = 10;
      tooltip.style.maxHeight = `${viewportHeight - 40}px`;
      tooltip.querySelector('.sc-tooltip-content').style.maxHeight = `${viewportHeight - 120}px`;
    }
  }
  
  // Apply final positioning with bounds checking
  left = Math.max(10, Math.min(left, viewportWidth - tooltipRect.width - 10));
  top = Math.max(10, Math.min(top, viewportHeight - tooltipRect.height - 10));
  
  tooltip.style.left = `${left}px`;
  tooltip.style.top = `${top}px`;
  
  // Make visible
  tooltip.style.visibility = '';
  tooltip.style.display = '';
  
  // Store position for potential repositioning
  tooltip._lastPosition = { left, top, mouseX, mouseY };
}

function repositionTooltip(tooltip) {
  if (!tooltip || !tooltip._lastPosition) return;
  
  const { mouseX, mouseY } = tooltip._lastPosition;
  
  // Check if mouse moved significantly
  const currentMouseX = window.xtractLastMouseX || mouseX;
  const currentMouseY = window.xtractLastMouseY || mouseY;
  
  if (Math.abs(currentMouseX - mouseX) > 50 || Math.abs(currentMouseY - mouseY) > 50) {
    // Mouse moved significantly, reposition
    positionTooltip(tooltip, currentMouseX, currentMouseY);
  }
}

function showTooltip(element, mouseX, mouseY) {
  if (!window.xtractTooltip) {
    window.xtractTooltip = createTooltip();
    document.body.appendChild(window.xtractTooltip);
  }
  
  updateTooltipBasic(window.xtractTooltip, element, mouseX, mouseY);
  positionTooltip(window.xtractTooltip, mouseX, mouseY);
  
  // Show with animation
  setTimeout(() => {
    window.xtractTooltip.classList.add('visible');
  }, 10);
}

function hideTooltip() {
  if (window.xtractTooltip) {
    window.xtractTooltip.classList.remove('visible');
    setTimeout(() => {
      if (window.xtractTooltip && !window.xtractTooltip.classList.contains('visible')) {
        window.xtractTooltip.remove();
        window.xtractTooltip = null;
      }
    }, 200);
  }
}
class SectionPicker {
  constructor({ onSelect, onCancel, onError }) {
    this.onSelect = onSelect;
    this.onCancel = onCancel;
    this.onError = onError;

    this.active = false;
    this.currentTarget = null;
    this.rafId = null;
    this.tooltipTimeout = null;
    this.isInTooltipMode = false;

    this.overlay = document.createElement('div');
    this.overlay.className = 'sc-overlay';
    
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
    this.isInTooltipMode = false;

    document.body.appendChild(this.overlay);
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
    
    showToast('🎯 Hover to explore • Click to extract & copy • Double-click for advanced options');
  }

  cancel() {
    if (!this.active) return;
    this.active = false;
    this.isInTooltipMode = false;

    // Clear tooltip timeout
    if (this.tooltipTimeout) {
      clearTimeout(this.tooltipTimeout);
      this.tooltipTimeout = null;
    }

    // Hide tooltip
    hideTooltip();

    this.overlay.remove();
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
    window.xtractLastMouseX = event.clientX;
    window.xtractLastMouseY = event.clientY;
    
    const target = event.target;
    if (!(target instanceof Element)) return;

    if (target.tagName === 'IFRAME') {
      if (this.onError) this.onError('Cannot select inside iframes.');
      return;
    }

    // Create cache key for element
    const elementKey = `${target.tagName}-${target.className}-${target.id}`;
    
    // Debounce tooltip updates with caching
    tooltipDebouncer.debounce('tooltip-update', () => {
      if (this.rafId) cancelAnimationFrame(this.rafId);
      this.rafId = requestAnimationFrame(() => {
        const best = findBestSection(target);
        this.currentTarget = best;
        this.updateOverlay(best, false);
        
        // Check cache for element info
        let elementInfo = elementCache.get(elementKey);
        if (!elementInfo) {
          elementInfo = getElementInfo(target);
          elementCache.set(elementKey, elementInfo);
        }
        
        // Show tooltip with cached info
        showTooltip(target, this.lastMouseX, this.lastMouseY);
      });
    });
  }

  handleClick(event) {
    if (!this.active) return;

    // Check if click is inside tooltip
    if (window.xtractTooltip && window.xtractTooltip.contains(event.target)) {
      return; // Let tooltip handle its own clicks
    }

    event.preventDefault();
    event.stopPropagation();
    event.stopImmediatePropagation();

    if (!this.currentTarget) return;

    // Check if this is a double-click
    if (event.detail === 2) {
      // Double-click - open popup with advanced features
      this.handleDoubleClick();
      return;
    }

    // Single click - extract and show in tooltip
    this.handleSingleClick();
  }

  handleSingleClick() {
    // Hide tooltip first
    hideTooltip();

    // Show loading state in overlay
    this.updateOverlay(this.currentTarget, true);
    this.active = false;
    
    document.removeEventListener('mousemove', this.handleMouseMove, true);
    document.removeEventListener('click', this.handleClick, true);
    document.removeEventListener('keydown', this.handleKeyDown, true);
    
    // Remove scroll and resize listeners
    if (this.handleScroll) {
      window.removeEventListener('scroll', this.handleScroll, true);
      window.removeEventListener('resize', this.handleScroll, true);
    }

    // Extract and store selection
    try {
      const uniqueId = generateUniqueId();
      const wrapperClass = `sc-section-${uniqueId}`;
      const html = serializeCleanHTML(this.currentTarget, wrapperClass);
      const css = extractCSS(this.currentTarget, wrapperClass);

      const selection = { html, css, wrapperClass };
      
      // Store for popup access
      lastSelection = selection;
      
      if (this.onSelect) this.onSelect(this.currentTarget);
      
      // Show success message
      showToast('✅ Section extracted! Check tooltip for copy options.');
      
      // Show tooltip with extracted content
      setTimeout(() => {
        showExtractedContent(window.xtractTooltip || createTooltip(), this.currentTarget);
        if (!window.xtractTooltip) {
          window.xtractTooltip = createTooltip();
          document.body.appendChild(window.xtractTooltip);
        }
        positionTooltip(window.xtractTooltip, this.lastMouseX, this.lastMouseY);
        setTimeout(() => {
          window.xtractTooltip.classList.add('visible');
        }, 10);
      }, 100);
      
    } catch (error) {
      chrome.runtime.sendMessage({
        type: 'SELECTION_ERROR',
        payload: error.message
      });
      showToast(`❌ Error: ${error.message}`);
    }
  }

  handleDoubleClick() {
    // Hide tooltip first
    hideTooltip();

    // Extract and store selection for popup
    try {
      const uniqueId = generateUniqueId();
      const wrapperClass = `sc-section-${uniqueId}`;
      const html = serializeCleanHTML(this.currentTarget, wrapperClass);
      const css = extractCSS(this.currentTarget, wrapperClass);

      const selection = { html, css, wrapperClass };
      
      // Store for popup access
      lastSelection = selection;
      
      if (this.onSelect) this.onSelect(this.currentTarget);
      
      // Send selection to popup and open it
      chrome.runtime.sendMessage({
        type: 'SELECTION_COMPLETE',
        payload: selection
      });
      
      chrome.runtime.sendMessage({ type: 'OPEN_POPUP' });
      
      // Show success message
      showToast('🔧 Opening advanced options in popup...');
      
    } catch (error) {
      chrome.runtime.sendMessage({
        type: 'SELECTION_ERROR',
        payload: error.message
      });
      showToast(`❌ Error: ${error.message}`);
    }

    // Clean up picker
    this.active = false;
    this.overlay.remove();
    document.removeEventListener('mousemove', this.handleMouseMove, true);
    document.removeEventListener('click', this.handleClick, true);
    document.removeEventListener('keydown', this.handleKeyDown, true);
    
    // Remove scroll and resize listeners
    if (this.handleScroll) {
      window.removeEventListener('scroll', this.handleScroll, true);
      window.removeEventListener('resize', this.handleScroll, true);
    }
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
      
      // Use fixed positioning relative to viewport (no scroll offsets needed)
      this.overlay.style.position = 'fixed';
      this.overlay.style.left = `${rect.left}px`;
      this.overlay.style.top = `${rect.top}px`;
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

// Enhanced debouncing utilities
class Debouncer {
  constructor(delay = 100) {
    this.delay = delay;
    this.timeouts = new Map();
  }
  
  debounce(key, callback) {
    if (this.timeouts.has(key)) {
      clearTimeout(this.timeouts.get(key));
    }
    
    const timeout = setTimeout(() => {
      callback();
      this.timeouts.delete(key);
    }, this.delay);
    
    this.timeouts.set(key, timeout);
  }
  
  cancel(key) {
    if (this.timeouts.has(key)) {
      clearTimeout(this.timeouts.get(key));
      this.timeouts.delete(key);
    }
  }
  
  cancelAll() {
    this.timeouts.forEach(timeout => clearTimeout(timeout));
    this.timeouts.clear();
  }
}

// Cache for expensive operations
class OperationCache {
  constructor(maxSize = 50) {
    this.cache = new Map();
    this.maxSize = maxSize;
    this.accessOrder = [];
  }
  
  get(key) {
    if (this.cache.has(key)) {
      // Move to end (LRU)
      const index = this.accessOrder.indexOf(key);
      if (index > -1) {
        this.accessOrder.splice(index, 1);
        this.accessOrder.push(key);
      }
      return this.cache.get(key);
    }
    return null;
  }
  
  set(key, value) {
    // Remove oldest if at capacity
    if (this.cache.size >= this.maxSize && !this.cache.has(key)) {
      const oldestKey = this.accessOrder.shift();
      this.cache.delete(oldestKey);
    }
    
    this.cache.set(key, value);
    
    // Update access order
    const index = this.accessOrder.indexOf(key);
    if (index > -1) {
      this.accessOrder.splice(index, 1);
    }
    this.accessOrder.push(key);
  }
  
  clear() {
    this.cache.clear();
    this.accessOrder = [];
  }
}

// Global instances
const tooltipDebouncer = new Debouncer(50); // Fast for tooltip updates
const extractionDebouncer = new Debouncer(200); // Slower for heavy operations
const elementCache = new OperationCache(30); // Cache element info
const extractionCache = new OperationCache(10); // Cache extraction results
let picker = null;
let lastSelection = null;
let lastTech = null;
let toastTimer = null;

// Initialize content script with better error handling
function initializeContentScript() {
  try {
    // Add a global flag to indicate the script is loaded
    window.xtractContentScriptLoaded = true;
    
    // Log successful initialization
    console.log('[Xtract] Content script loaded successfully');
    
    // Set up message listener
    setupMessageListener();
    
    // Send ready message to background
    chrome.runtime.sendMessage({ 
      type: 'CONTENT_SCRIPT_READY',
      timestamp: Date.now()
    }).catch(() => {
      // Ignore errors - background might not be ready yet
    });
  } catch (error) {
    console.error('[Xtract] Failed to initialize content script:', error);
  }
}

function setupMessageListener() {
  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    const startTime = performance.now();
    
    if (!message || !message.type) return;

    try {
      if (message.type === 'START_PICKER') {
        ensurePicker().start();
        sendResponse({ ok: true, performance: `${(performance.now() - startTime).toFixed(2)}ms` });
      }

      if (message.type === 'CANCEL_PICKER') {
        if (picker) picker.cancel();
        sendResponse({ ok: true, performance: `${(performance.now() - startTime).toFixed(2)}ms` });
      }

      if (message.type === 'GET_STATUS') {
        sendResponse({
          lastSelection,
          lastTech,
          performance: `${(performance.now() - startTime).toFixed(2)}ms`
        });
      }

      if (message.type === 'CLEAR_SELECTION') {
        lastSelection = null;
        sendResponse({ ok: true, performance: `${(performance.now() - startTime).toFixed(2)}ms` });
      }

      if (message.type === 'DETECT_TECH') {
        const tech = detectTechStack();
        lastTech = tech;
        sendResponse({ tech, performance: `${(performance.now() - startTime).toFixed(2)}ms` });
      }

      if (message.type === 'GET_PAGE_INFO') {
        const pageInfo = {
          title: document.title || '',
          url: window.location.href || ''
        };
        sendResponse(pageInfo);
      }

      if (message.type === 'CONVERT_CSS') {
        if (!lastSelection) {
          sendResponse({ error: 'No selection available' });
          return;
        }
        
        const convertStartTime = performance.now();
        const convertedCSS = convertCSS(lastSelection.css, message.framework);
        const convertTime = (performance.now() - convertStartTime).toFixed(2);
        
        sendResponse({ 
          css: convertedCSS, 
          performance: `${convertTime}ms`,
          originalSize: lastSelection.css.length,
          convertedSize: convertedCSS.length
        });
      }
    } catch (error) {
      console.error('[Xtract] Error in message handler:', error);
      sendResponse({ 
        error: error.message, 
        performance: `${(performance.now() - startTime).toFixed(2)}ms` 
      });
    }
  });
}

// Initialize when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initializeContentScript);
} else {
  initializeContentScript();
}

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

