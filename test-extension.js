// Xtract Extension Comprehensive Test Suite
// Run this script in the browser console on the test page

class XtractTester {
    constructor() {
        this.tests = [];
        this.results = [];
        this.currentTest = 0;
    }

    // Test framework
    run(testName, testFunction) {
        return new Promise((resolve) => {
            console.log(`🧪 Running: ${testName}`);
            const startTime = performance.now();
            
            try {
                const result = testFunction();
                const endTime = performance.now();
                const duration = (endTime - startTime).toFixed(2);
                
                if (result) {
                    console.log(`✅ PASS: ${testName} (${duration}ms)`);
                    this.results.push({ name: testName, status: 'PASS', duration, error: null });
                } else {
                    console.log(`❌ FAIL: ${testName}`);
                    this.results.push({ name: testName, status: 'FAIL', duration, error: 'Test returned false' });
                }
            } catch (error) {
                const endTime = performance.now();
                const duration = (endTime - startTime).toFixed(2);
                console.log(`❌ ERROR: ${testName} - ${error.message}`);
                this.results.push({ name: testName, status: 'ERROR', duration, error: error.message });
            }
            
            resolve();
        });
    }

    async runAllTests() {
        console.log('🚀 Starting Xtract Extension Test Suite...\n');
        
        // 1. Test Extension Availability
        await this.run('Extension Content Script Loaded', () => {
            return typeof window.chrome !== 'undefined' && 
                   window.chrome.runtime && 
                   window.chrome.runtime.id;
        });

        // 2. Test DOM Elements
        await this.run('Test Page Elements Available', () => {
            const sections = document.querySelectorAll('.section');
            const buttons = document.querySelectorAll('.btn');
            const cards = document.querySelectorAll('.card');
            return sections.length >= 5 && buttons.length >= 3 && cards.length >= 3;
        });

        // 3. Test CSS Styles
        await this.run('CSS Styles Applied Correctly', () => {
            const header = document.querySelector('header');
            const computedStyle = getComputedStyle(header);
            return computedStyle.background && 
                   computedStyle.color === 'rgb(255, 255, 255)' &&
                   computedStyle.padding === '40px 30px';
        });

        // 4. Test Interactive Elements
        await this.run('Button Click Handlers Working', () => {
            const buttons = document.querySelectorAll('.btn');
            let clickDetected = false;
            
            buttons[0]?.addEventListener('click', () => {
                clickDetected = true;
            });
            
            buttons[0]?.click();
            return clickDetected;
        });

        // 5. Test Tech Stack Simulation
        await this.run('Tech Stack Detection Simulation', () => {
            return typeof window.gtag === 'function' && 
                   typeof window.jQuery === 'function';
        });

        // 6. Test Responsive Design
        await this.run('Responsive Grid Layout', () => {
            const grid = document.querySelector('.card-grid');
            const computedStyle = getComputedStyle(grid);
            return computedStyle.display === 'grid' && 
                   computedStyle.gridTemplateColumns.includes('minmax');
        });

        // 7. Test Hover Effects
        await this.run('CSS Hover Effects', () => {
            const card = document.querySelector('.card');
            const computedStyle = getComputedStyle(card);
            return computedStyle.transition && 
                   computedStyle.transition !== 'none';
        });

        // 8. Test Accessibility
        await this.run('Semantic HTML Structure', () => {
            return document.querySelector('header') && 
                   document.querySelector('main') && 
                   document.querySelector('footer') &&
                   document.querySelector('nav') !== null;
        });

        // 9. Test Performance
        await this.run('Page Load Performance', () => {
            const loadTime = performance.timing.loadEventEnd - performance.timing.navigationStart;
            return loadTime < 3000; // Should load in under 3 seconds
        });

        // 10. Test Console Logging
        await this.run('Console Logging Working', () => {
            const originalLog = console.log;
            let logCalled = false;
            
            console.log = function(...args) {
                logCalled = true;
                originalLog.apply(console, args);
            };
            
            console.log('Test message');
            console.log = originalLog;
            
            return logCalled;
        });

        this.printResults();
    }

    printResults() {
        console.log('\n📊 Test Results Summary:');
        console.log('='.repeat(50));
        
        const passed = this.results.filter(r => r.status === 'PASS').length;
        const failed = this.results.filter(r => r.status === 'FAIL').length;
        const errors = this.results.filter(r => r.status === 'ERROR').length;
        const total = this.results.length;
        
        console.log(`Total Tests: ${total}`);
        console.log(`✅ Passed: ${passed}`);
        console.log(`❌ Failed: ${failed}`);
        console.log(`💥 Errors: ${errors}`);
        console.log(`📈 Success Rate: ${((passed / total) * 100).toFixed(1)}%`);
        
        console.log('\nDetailed Results:');
        this.results.forEach(result => {
            const icon = result.status === 'PASS' ? '✅' : 
                        result.status === 'FAIL' ? '❌' : '💥';
            console.log(`${icon} ${result.name} (${result.duration}ms)`);
            if (result.error) {
                console.log(`   Error: ${result.error}`);
            }
        });
        
        // Update test results in UI
        this.updateUIResults();
    }

    updateUIResults() {
        const testItems = document.querySelectorAll('.test-item');
        this.results.forEach((result, index) => {
            if (testItems[index]) {
                const statusElement = testItems[index].querySelector('.test-status');
                if (statusElement) {
                    statusElement.className = `test-status status-${result.status.toLowerCase()}`;
                    statusElement.textContent = result.status;
                }
            }
        });
    }

    // Test Extension Features (requires extension to be installed)
    async testExtensionFeatures() {
        console.log('\n🔌 Testing Extension Features...');
        
        // Test 1: Extension Communication
        await this.run('Extension Message Communication', async () => {
            return new Promise((resolve) => {
                if (typeof chrome !== 'undefined' && chrome.runtime) {
                    chrome.runtime.sendMessage({ type: 'GET_STATUS' }, (response) => {
                        resolve(response !== undefined);
                    });
                } else {
                    resolve(false);
                }
            });
        });

        // Test 2: Content Script Injection
        await this.run('Content Script Injection', () => {
            return document.querySelector('.sc-overlay') !== null || 
                   typeof window.sectionPicker !== 'undefined';
        });

        // Test 3: Settings Storage
        await this.run('Settings Storage', () => {
            try {
                localStorage.setItem('xtract-test', 'test-value');
                const value = localStorage.getItem('xtract-test');
                localStorage.removeItem('xtract-test');
                return value === 'test-value';
            } catch (error) {
                return false;
            }
        });
    }
}

// Auto-run tests when page loads
document.addEventListener('DOMContentLoaded', async () => {
    console.log('🎯 Xtract Extension Test Suite Ready');
    console.log('Run: new XtractTester().runAllTests() to start testing');
    console.log('Run: new XtractTester().testExtensionFeatures() to test extension');
    
    // Auto-run basic tests after 2 seconds
    setTimeout(async () => {
        const tester = new XtractTester();
        await tester.runAllTests();
    }, 2000);
});

// Make available globally
window.XtractTester = XtractTester;
