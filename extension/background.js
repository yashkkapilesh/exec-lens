// Service worker: opens the side panel from the toolbar icon and adds a
// "Read with exec-lens" item to the selection context menu. The selected text
// is kept in session storage (memory only, cleared when the browser closes).

const MENU_ID = 'exec-lens-read';
const MAX_CHARS = 200000;

chrome.runtime.onInstalled.addListener(() => {
  chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true }).catch(() => {});
  chrome.contextMenus.create({ id: MENU_ID, title: 'Read with exec-lens', contexts: ['selection'] });
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId !== MENU_ID || !tab) return;
  // Open first: sidePanel.open must run inside the user gesture.
  chrome.sidePanel.open({ tabId: tab.id }).catch(() => {});
  const text = String(info.selectionText || '').slice(0, MAX_CHARS);
  chrome.storage.session.set({ pending: { text, title: tab.title || '', tabId: tab.id, at: Date.now() } });
});
