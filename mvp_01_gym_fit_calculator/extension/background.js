/**
 * Chrome Extension Background Service Worker
 * Handles context menus, storage, and communication
 */

// Default user space dimensions (stored in sync storage)
const DEFAULT_SPACE = {
  width: 240,
  depth: 240,
  ceilingHeight: 96
};

// Initialize context menu on install
chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: 'check-gym-fit',
    title: 'Check if this fits my gym space',
    contexts: ['link', 'selection', 'page'],
    documentUrlPatterns: [
      '*://*.roguefitness.com/*',
      '*://*.titan.fitness/*',
      '*://*.repfitness.com/*',
      '*://prxperformance.com/*',
      '*://sorinex.com/*',
      '*://*.lifefitness.com/*'
    ]
  });

  // Set default space if not set
  chrome.storage.sync.get(['gymSpace'], (result) => {
    if (!result.gymSpace) {
      chrome.storage.sync.set({ gymSpace: DEFAULT_SPACE });
    }
  });
});

// Handle context menu clicks
chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === 'check-gym-fit') {
    // Get the URL from link or current page
    const url = info.linkUrl || info.pageUrl || tab.url;

    // Open popup with the URL as parameter
    chrome.action.openPopup().catch(() => {
      // If popup can't open, create a tab with the calculator
      chrome.tabs.create({
        url: chrome.runtime.getURL('popup.html') + '?check=' + encodeURIComponent(url)
      });
    });
  }
});

// Handle messages from popup/content script
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  switch (message.type) {
    case 'GET_SPACE':
      chrome.storage.sync.get(['gymSpace'], (result) => {
        sendResponse({ space: result.gymSpace || DEFAULT_SPACE });
      });
      return true; // Async response

    case 'SET_SPACE':
      chrome.storage.sync.set({ gymSpace: message.space }, () => {
        sendResponse({ success: true });
      });
      return true;

    case 'EXTRACT_PRODUCT':
      // Forward to content script
      chrome.tabs.sendMessage(sender.tab.id, { type: 'EXTRACT_PRODUCT' }, (response) => {
        sendResponse(response);
      });
      return true;

    default:
      sendResponse({ error: 'Unknown message type' });
  }
});

// Keyboard shortcut to open popup
chrome.commands.onCommand.addListener((command) => {
  if (command === 'open-calculator') {
    chrome.action.openPopup().catch(() => {
      chrome.tabs.create({ url: chrome.runtime.getURL('popup.html') });
    });
  }
});