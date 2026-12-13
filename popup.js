const open = (hash = '') => { chrome.tabs.create({ url: chrome.runtime.getURL('sheet.html' + hash) }); window.close(); };
document.getElementById('open').onclick = (e) => { e.preventDefault(); open(); };
document.getElementById('manage').onclick = (e) => { e.preventDefault(); open('#settings'); };
chrome.storage.local.get({ codes: ['2330', '2317', '2454', '2881', '2603', '6488', '0050', '00878', '00940'] }, ({ codes }) => {
  document.getElementById('count').textContent = `自選股 ${codes.length} 檔`;
});
chrome.commands.getAll((cmds) => {
  const c = cmds.find((x) => x.name === 'open-sheet');
  if (c && c.shortcut) document.getElementById('shortcut').textContent = c.shortcut;
});
