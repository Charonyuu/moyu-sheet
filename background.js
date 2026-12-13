chrome.commands.onCommand.addListener((name) => {
  if (name === 'open-sheet') chrome.tabs.create({ url: chrome.runtime.getURL('sheet.html') });
});
