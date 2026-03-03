# Xtract - Section Extractor & Tech Detector

A powerful Chrome Extension (Manifest V3) that lets you visually select page sections, extract clean HTML + scoped CSS, convert between frameworks, and detect website tech stacks.

## ✨ Features

- **🎯 Smart Element Selection** - Intelligent scoring algorithm for precise element selection
- **🎨 CSS Framework Conversion** - Convert extracted CSS to Tailwind, Bootstrap, or SASS/SCSS
- **🔍 Comprehensive Tech Detection** - Detects frameworks, libraries, platforms, and languages
- **💡 Advanced Tooltip System** - Real-time element inspection with all CSS properties
- **📱 Responsive Overlay** - Highlight follows scroll and resize perfectly
- **⚡ Fast Workflow** - Copy, preview, and download extracted code instantly

## 🚀 Installation

1. Open `chrome://extensions`
2. Enable **Developer mode**
3. Click **Load unpacked** and select this folder: `Xtract` (the project root)
4. Pin the extension for quick access

## 📖 Usage

### Basic Workflow:
1. Navigate to any webpage
2. Click the Xtract extension icon
3. Click **Pick Section** to activate the selector
4. **Hover** over elements to see details in tooltip
5. **Click** to capture your desired section
6. **Choose framework** conversion (Tailwind, Bootstrap, SASS)
7. **Copy/Download** your extracted code

### Advanced Features:
- **Framework Conversion**: Select CSS framework and click "Convert"
- **Tech Stack Detection**: Click "Detect Tech Stack" for site analysis
- **Preview Panel**: View HTML, CSS, or both before copying
- **Bundle Downloads**: Save linked HTML + CSS files
- **Element Inspection**: Tooltip shows HTML tag, class, selector, CSS properties, and XPath

## ⌨️ Keyboard Shortcuts

- `ESC`: Cancel section picker
- `Click`: Select element
- `Hover`: View element details

## 🛠️ Troubleshooting

- **No highlight appears**: Refresh the page and try again (some pages block content scripts until reload)
- **Iframes**: Selection inside iframes is not supported due to browser security
- **Large sections**: Very large DOM trees can take longer to extract styles
- **Clipboard issues**: Ensure the popup is focused when clicking copy buttons
- **Connection errors**: Refresh page if you see "Could not establish connection"

## 🧪 Test Results

Tested on various websites for compatibility:

1. **GitHub** (React + complex DOM) ✅
2. **Stripe** (Next.js + gradients) ✅  
3. **Wikipedia** (static content) ✅
4. **WordPress blog** (mixed content) ✅
5. **Shopify storefront** (platform detection) ✅

### Verification Checklist:
- ✅ Section selection accuracy
- ✅ HTML cleanliness (no scripts/inline styles)
- ✅ CSS scoping correctness  
- ✅ Tech stack detection output
- ✅ Framework conversion functionality
- ✅ Tooltip element inspection
- ✅ Responsive overlay behavior

## 📁 Project Structure

```
Xtract/
├── manifest.json               # Extension configuration
├── icons/                      # Extension icons (16, 48, 128px)
├── popup/                      # Extension popup UI
│   ├── popup.html              # Popup structure
│   ├── popup.js                # Popup logic & framework conversion
│   └── popup.css               # Popup styling
├── content/                    # Content scripts
│   ├── content-bundle.js       # Main functionality (bundled)
│   └── highlighter.css         # Selection overlay styles
├── background/                 # Background service worker
│   └── background.js           # Background script for popup management
├── test.html                   # Test page for development
├── plan.md                     # Development roadmap
├── CONTRIBUTING.md             # Contributors guide
└── README.md                   # This file
```

## 🔧 Technical Details

### Framework Conversion:
- **Tailwind CSS**: Converts CSS properties to utility classes
- **Bootstrap**: Maps CSS to Bootstrap classes and utilities  
- **SASS/SCSS**: Restructures CSS with nesting and variables
- **Original CSS**: Keeps extracted CSS unchanged

### Tech Detection Categories:
- **Languages**: HTML, HTML5
- **Frameworks**: React, Vue.js, Angular, Svelte, Next.js
- **Styling**: Tailwind CSS, Bootstrap, Material-UI
- **Analytics**: Google Analytics, GTM, Hotjar, Segment
- **Platforms**: WordPress, Shopify, Webflow, Squarespace
- **Infrastructure**: Cloudflare, Vercel, Netlify, AWS

### Element Inspection:
- **HTML Tag**: Element type (DIV, SECTION, BUTTON, etc.)
- **CSS Classes**: Applied class names
- **CSS Selector**: Full selector path
- **CSS Properties**: All computed styles with values
- **XPath**: XPath expression for element location

## 🚧 Development Status

### Completed Features:
- ✅ Smart element selection with improved scoring
- ✅ CSS framework conversion (Tailwind, Bootstrap, SASS)
- ✅ HTML language detection
- ✅ Responsive overlay positioning
- ✅ Comprehensive tooltip system
- ✅ Enhanced tech stack detection
- ✅ Clean project structure

### In Progress:
- 🔄 Auto-open popup after element selection

### Planned Features:
- 📋 Advanced CSS extraction (real computed styles)
- 📋 Multiple element selection
- 📋 Component code generation (React, Vue)
- 📋 Enhanced tech detection
- 📋 Element history and shortcuts

## 📄 License

MIT License - Feel free to use, modify, and distribute

## 🤝 Contributing

We welcome contributions! Please see our [Contributors Guide](CONTRIBUTING.md) for detailed information on:

- Development setup and getting started
- Code style and project structure
- Testing guidelines and best practices
- Feature ideas and roadmap
- Community guidelines and code of conduct

### Quick Start:
1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a Pull Request

---

**Xtract** - Extract, Convert, and Inspect Web Elements with Precision 🎯
