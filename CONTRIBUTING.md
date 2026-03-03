# Contributors Guide

Thank you for your interest in contributing to Xtract! This guide will help you get started with contributing to this Chrome extension project.

## 🚀 Getting Started

### Prerequisites
- Basic understanding of JavaScript, HTML, and CSS
- Familiarity with Chrome Extension development (Manifest V3)
- Git and GitHub knowledge
- Text editor (VS Code recommended)

### Development Setup
1. **Fork and Clone**
   ```bash
   git clone https://github.com/shaayar/Xtract.git
   cd Xtract
   ```

2. **Load Extension in Chrome**
   - Open `chrome://extensions`
   - Enable Developer Mode
   - Click "Load unpacked" and select the project folder
   - Pin the extension for easy access

3. **Test the Extension**
   - Open any webpage
   - Click the Xtract icon
   - Try the basic functionality to ensure everything works

## 📁 Project Structure

```
Xtract/
├── manifest.json           # Extension configuration
├── icons/                 # Extension icons
├── popup/                 # Extension popup UI
│   ├── popup.html        # Popup structure
│   ├── popup.js          # Popup logic & framework conversion
│   └── popup.css         # Popup styling
├── content/              # Content scripts
│   ├── content-bundle.js # Main functionality (bundled)
│   └── highlighter.css   # Selection overlay styles
├── test.html             # Test page for development
├── plan.md               # Development roadmap
├── CONTRIBUTING.md       # This file
└── README.md            # Project documentation
```

## 🛠️ Development Guidelines

### Code Style
- Use **ES6+** JavaScript features
- Follow **camelCase** for variables and functions
- Use **PascalCase** for classes
- Add **JSDoc comments** for complex functions
- Keep functions small and focused

### File Organization
- **content-bundle.js**: All content script functionality (bundled to avoid import issues)
- **popup.js**: Extension popup logic and user interactions
- **popup.css**: Popup styling only
- **highlighter.css**: Overlay and tooltip styling

### Key Components

#### 1. Element Selection (`content-bundle.js`)
- `findBestSection()`: Intelligent element selection algorithm
- `scoreElement()`: Scoring logic for element selection
- `SectionPicker`: Main picker class with overlay and tooltip

#### 2. Tech Detection (`content-bundle.js`)
- `detectTechStack()`: Main detection function
- Framework signatures organized by category
- Regex patterns and DOM queries for detection

#### 3. CSS Framework Conversion (`content-bundle.js`)
- `convertCSS()`: Main conversion dispatcher
- `convertToTailwind()`, `convertToBootstrap()`, `convertToSASS()`: Individual converters
- Pattern-based CSS property conversion

#### 4. Popup Logic (`popup.js`)
- UI event handlers
- Message passing with content script
- Framework conversion UI
- Copy/download functionality

## 🐛 Testing

### Manual Testing
Test on various websites:
- **GitHub** (React + complex DOM)
- **Stripe** (Next.js + gradients)
- **Wikipedia** (static content)
- **WordPress blog** (mixed content)
- **Shopify storefront** (platform detection)

### Test Checklist
- [ ] Element selection accuracy
- [ ] HTML cleanliness (no scripts/inline styles)
- [ ] CSS scoping correctness
- [ ] Tech stack detection output
- [ ] Framework conversion functionality
- [ ] Tooltip element inspection
- [ ] Responsive overlay behavior
- [ ] Copy/paste functionality
- [ ] Download functionality

### Debugging
- Use Chrome DevTools for debugging
- Check content script console for errors
- Test popup functionality separately
- Verify message passing between components

## 📝 Contributing Process

### 1. Create an Issue
- Describe the feature or bug clearly
- Include screenshots if applicable
- Mention testing scenarios

### 2. Fork and Branch
```bash
git checkout -b feature/your-feature-name
# or
git checkout -b fix/your-bug-fix
```

### 3. Make Changes
- Follow the code style guidelines
- Test thoroughly
- Update documentation if needed

### 4. Commit Changes
```bash
git add .
git commit -m "feat: add your feature description"
# or
git commit -m "fix: resolve your bug description"
```

### 5. Push and Create PR
```bash
git push origin feature/your-feature-name
```
- Create a Pull Request
- Describe your changes clearly
- Include testing results
- Wait for review

## 🎯 Feature Ideas

### High Priority
- Advanced CSS extraction (real computed styles)
- Multiple element selection
- Component code generation (React, Vue)
- Enhanced tech detection
- Element history and shortcuts

### Medium Priority
- CSS optimization and minification
- Dark/light theme toggle
- Settings panel
- Additional export formats
- Keyboard shortcuts

### Low Priority
- Performance metrics
- GitHub/GitLab integration
- Responsive testing
- Accessibility checks
- Animation support

## 📋 Development Best Practices

### Security
- Never expose sensitive data
- Validate user inputs
- Use secure messaging patterns
- Follow Chrome Extension security guidelines

### Performance
- Optimize DOM queries
- Use efficient event listeners
- Minimize bundle size
- Test on various devices

### Accessibility
- Use semantic HTML
- Add ARIA labels where needed
- Ensure keyboard navigation
- Test with screen readers

### Compatibility
- Test on different Chrome versions
- Consider other browsers (Firefox, Safari)
- Handle edge cases gracefully
- Provide fallbacks when needed

## 🤝 Community Guidelines

### Code of Conduct
- Be respectful and inclusive
- Provide constructive feedback
- Help others learn and grow
- Follow professional communication standards

### Getting Help
- Check existing issues and documentation
- Ask questions in GitHub Discussions
- Join our community channels (if available)
- Be patient with responses

## 📧 Contact

- **Issues**: [GitHub Issues](https://github.com/shaayar/Xtract/issues)
- **Discussions**: [GitHub Discussions](https://github.com/shaayar/Xtract/discussions)
- **Maintainer**: [@shaayar](https://github.com/shaayar)

## 📄 License

By contributing to Xtract, you agree that your contributions will be licensed under the MIT License.

---

Thank you for contributing to Xtract! Your help makes this extension better for everyone. 🎯
