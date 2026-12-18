chrome.runtime.onInstalled.addListener(() => {
    chrome.contextMenus.create({
        id: "replaceCreatedDates",
        title: "Replace JQL Dates",
        contexts: ["all"],
        documentUrlPatterns: [
            "*://*.atlassian.net/*"
        ],
    });
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
    if (info.menuItemId !== "replaceCreatedDates") {
        return;
    }

    if (!tab?.id) {
        return;
    }

    if (!tab.url?.includes(".atlassian.net")) {
        return;
    }

    chrome.scripting.executeScript({
        target: { tabId: tab.id },
        files: ["content.js"]
    });
});