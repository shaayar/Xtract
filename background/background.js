// Background script for Xtract extension
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'OPEN_POPUP') {
    // Open the extension popup programmatically
    chrome.action.openPopup();
    sendResponse({ ok: true });
  }
  
  if (message.type === 'CONTENT_SCRIPT_READY') {
    console.log('[Xtract] Content script ready in tab:', sender.tab?.id);
    sendResponse({ ok: true });
  }
  
  return true;
});
