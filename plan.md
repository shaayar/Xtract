# Section Copier – Chrome Extension Plan

## 1. Overview

**Section Copier** is a Chrome extension designed to help developers visually select, extract, and reuse sections from any website.

The goal is to eliminate manual DOM inspection, reduce errors while copying complex layouts, and provide clean, reusable HTML and CSS output suitable for client work and production codebases.

This extension is currently intended for **personal developer use**, with the architecture designed to support future public release if desired.

---

## 2. Problem Statement

Developers often need to:

- Copy full sections (hero blocks, feature sections, pricing tables, footers)
- Extract both HTML structure and corresponding CSS
- Avoid missing wrapper elements, background styles, or layout containers
- Rebuild UI sections under time pressure for clients

Current workflows using DevTools are:

- Error-prone
- Time-consuming
- Unfriendly for non-trivial layouts

---

## 3. Core Objectives

- Enable **visual section selection** directly on webpages
- Automatically detect the most relevant parent container
- Extract **clean HTML**
- Extract **separate, reusable CSS**
- Scope styles safely to avoid collisions
- Require **no backend, no setup, no dependencies**

---

## 4. Key Design Principles

- Zero installation dependencies
- Fast, keyboard-free interaction
- Minimal UI
- Developer-first output
- Clean separation of concerns (HTML vs CSS)
- Safe reuse across projects

---

## 5. Target Use Cases

### Primary

- Copying hero sections for landing pages
- Rebuilding UI sections for clients
- Studying layout structures from live websites

### Secondary

- Prototyping layouts
- Rapid UI reconstruction
- Design-to-code workflows

---

## 6. Extension Architecture

### 6.1 Technology Stack

- Chrome Extension (Manifest V3)
- Vanilla JavaScript
- Content Scripts
- Popup UI
- No framework (initially)

### 6.2 Folder Structure

```text

section-copier/
│
├── manifest.json
│
├── content/
│   ├── content.js        # Content entry & messaging
│   ├── picker.js          # Hover, click, auto-selection logic
│   ├── highlighter.css   # Visual feedback styles
│   ├── techDetector.js   # Tech stack detection
│
├── popup/
│   ├── popup.html        # Extension UI
│   ├── popup.js          # UI logic & copy actions
│   └── popup.css
│
├── utils/
│   ├── domScorer.js      # Smart parent detection
│   ├── htmlSerializer.js # Clean HTML output
│   ├── cssExtractor.js   # CSS extraction engine
│   ├── idGenerator.js    # Unique IDs
│
├── icons/
│
└── plan.md

```

---

## 7. Core Features (v1)

### 7.1 Visual Section Picker

- Hover highlights candidate sections
- Click locks the best-matching section
- Smooth transitions
- Clear visual feedback

### 7.2 Smart Parent Detection

- Scores DOM ancestors based on:
  - Semantic tags (`section`, `main`, `article`)
  - Class names (`container`, `wrapper`, `hero`)
  - Size relative to viewport
  - Child density
- Automatically selects the most logical section container

### 7.3 Scoped Wrapper Injection

- Wraps extracted section in a generated class:

```html

.sc-section-xyz123

```

- Ensures CSS safety and isolation
- Prevents style leakage into host projects

### 7.4 HTML Extraction

- Clones selected DOM subtree
- Removes:
- Scripts
- Inline event handlers
- Tracking attributes
- Preserves structure and semantics
- Outputs formatted HTML

### 7.5 CSS Extraction

- Uses `getComputedStyle` on all elements
- Filters out browser-default values
- Generates CSS rules scoped to wrapper class
- Outputs clean, readable CSS

### 7.6 Tech Stack Detection

- Detects JS frameworks, styling systems, analytics, platforms, and hosting
- Categorized display in the popup
- Copyable tech stack summary

### 7.7 Preview + Downloads

- Preview captured HTML/CSS inside the popup
- Download HTML + CSS bundle
- Folder naming based on page title or hostname
- Linked CSS export for bundle

---

## 8. User Flow

1. User clicks extension icon
2. Clicks **Start Section Picker**
3. Hovers over page elements
4. Extension highlights suggested section
5. User clicks to confirm
6. Popup displays:
     - Copy HTML
     - Copy CSS
     - Reselect
7. User pastes output into project

---

## 9. Permissions Required

- `activeTab`
- `scripting`
- `downloads`

No tracking. No storage. No network calls.

---

## 10. Performance Considerations

- CSS extraction runs only on selection
- No continuous observers
- Lightweight DOM traversal
- Minimal injected styles

---

## 11. Limitations (Known)

- Pseudo-elements (`::before`, `::after`) require special handling
- Fonts and external assets are referenced, not embedded
- Dynamic JS-driven layouts are captured statically
- Iframes are not selectable due to browser security
- External images are sanitized to placeholders
- Very large sections can be slow to extract

---

## 12. Future Enhancements (Planned)

### Phase 2

- Keyboard navigation to expand/shrink selection
- Manual override of auto-selected parent
- Screenshot export of section

### Phase 3

- Export formats:
- React JSX
- Tailwind (best-effort)
- HTML email-safe markup
- Ignore media queries toggle
- Copy with assets bundled

### Phase 4

- Figma / CodePen direct export
- Multi-section selection
- History of copied sections
- Preset templates

### Phase 5 (Product-level)

- Configurable output rules
- Theme detection
- Collaboration features
- Public Chrome Web Store release

---

## 13. Non-Goals (Explicit)

- No WYSIWYG editor
- No page builder
- No design tool replacement
- No analytics or tracking

---

## 14. Success Criteria

- Section can be copied in under 5 seconds
- Output works without manual fixes
- CSS does not conflict in host project
- Developer trusts the tool enough to use it daily

---

## 15. Current Status

- Planning: ✅ Complete
- Visual picker: ✅ Complete
- HTML extraction: ✅ Complete
- CSS extraction: ✅ Complete
- Tech stack detection: ✅ Complete
- Preview + downloads: ✅ Complete
- Public release: ❌ Not planned yet

---

## 16. Current Changes to be done & Comparision

- ~~selector tool doesnt select any single element, it selects parent elements only~~ ✅ **FIXED** - Now selects single elements with improved scoring
- ~~other extensions have an option to convert current code into tailwind, bootstrap or SASS, but Xtract doesn't have this option~~ ✅ **ADDED** - Framework conversion options implemented
- ~~Xtract doesnt detect HTML as a language~~ ✅ **FIXED** - Now detects HTML and HTML5 in tech stack
- ~~on locking/ element, pop-up should open automatically~~ 🔄 **IN PROGRESS** - Next priority
- ~~div which highlights to selected div, doesnt float along the page, it stays fixed at the co-ordinates it was set on~~ ✅ **FIXED** - Overlay now follows scroll and resize
- ~~others have a tool-tip like div floating around the cursor when user triggers the extension, Xtract should have this feature~~ ✅ **ADDED** - Comprehensive tooltip with element details and CSS properties
- once user locks/ element, pop-up should open automatically and user should be able to select language and framework from the pop-up ✅ **PARTIALLY DONE** - Framework selection added, auto-popup remaining

### Recent Updates:
- **Enhanced Element Selection**: Improved scoring algorithm for better single element detection
- **Framework Conversion**: Added Tailwind CSS, Bootstrap, and SASS/SCSS conversion options
- **HTML Language Detection**: Added detection for HTML and HTML5 markup
- **Overlay Positioning**: Fixed highlight overlay to follow page scroll and resize
- **Element Tooltip**: Added comprehensive cursor tooltip showing HTML tag, class, selector, CSS properties, and XPath
- **Clean Project Structure**: Removed unused files and consolidated functionality into bundled content script

---

## 17. Future Enhancements

### Immediate (Next Sprint):
- **Auto-open Popup**: Automatically open extension popup after element selection for faster workflow

### High Priority:
- **Advanced CSS Extraction**: Extract actual computed styles instead of simplified placeholder
- **Multiple Element Selection**: Allow selecting multiple elements at once
- **Copy as Component**: Generate reusable component code (React, Vue, etc.)

### Medium Priority:
- **Enhanced Tech Detection**: More comprehensive framework and library detection
- **CSS Optimization**: Minify and optimize extracted CSS
- **Element History**: Remember recent selections for quick access
- **Keyboard Shortcuts**: Global hotkeys for common actions

### Low Priority:
- **Dark/Light Theme Toggle**: Theme switching for popup and tooltip
- **Export Formats**: Additional export formats (JSON, XML, etc.)
- **Settings Panel**: User preferences and customization options
- **Performance Metrics**: Show extraction time and file sizes
- **Integration**: GitHub/GitLab integration for pasting code
- **Responsive Testing**: Preview extracted sections at different screen sizes
- **Accessibility Check**: WCAG compliance analysis for extracted sections
- **Animation Support**: Extract CSS animations and transitions
- **Custom Selectors**: User-defined element selection patterns

### Stretch Goals:
- **AI-Powered Conversion**: Smart CSS-to-framework conversion using ML
- **Live Collaboration**: Real-time sharing of selections
- **Component Library**: Built-in component templates
- **Browser Extension Store**: Publish to Chrome Web Store
- **Mobile Support**: Firefox and Safari versions

### Innovative Ideas (Future):
- **Element Inspector Mode**: Live CSS editing, box model visualization, computed styles panel, DOM tree, style inheritance tracing
- **Component Library Builder**: Save and reuse extracted components with tagging and search
- **Style Guide Generator**: Automatically create design system documentation from extracted elements
- **Responsive Breakpoints**: Test extracted elements at different screen sizes with live preview
- **Animation Recorder**: Capture CSS animations and transitions with timeline editor
- **Performance Profiler**: Analyze rendering performance of extracted elements
- **Accessibility Scanner**: WCAG compliance analysis with suggestions
- **Color Palette Extractor**: Extract and generate color schemes from selected elements