// Ngân sách tải lần đầu trong trình duyệt thật: mỗi trang ≤ 2 MB ở 390×780 (GAME_URL để đo server khác).
const { launchChrome, startServer } = require('./helpers/cdp.cjs');
const BUDGET = 2097152;
const PAGES = [['Chương 1', 'index.html'], ['Chương 2', 'chapter02.html'], ['Chương 3', 'chapter03.html'], ['Chương 4', 'chapter04.html'], ['Chương 5', 'chapter05.html'], ['Sau cơn mưa', 'sau-con-mua.html']];
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
let chrome, server, failed = false;
const watchdog = setTimeout(() => { console.error('Hết thời gian chờ đo ngân sách'); process.exitCode = 1; chrome?.close(); server?.close(); process.exit(1); }, 240000);

async function measure(page, baseURL) {
  const { send, on } = chrome;
  let total = 0;
  const onFinished = params => { total += params.encodedDataLength || 0; };
  on('Network.loadingFinished', onFinished);
  const loaded = new Promise(resolve => on('Page.loadEventFired', resolve));
  await send('Page.navigate', { url: `${baseURL}/web/${page}` });
  await Promise.race([loaded, wait(30000)]);
  await wait(3000);
  await send('Runtime.evaluate', { expression: "(()=>{const b=document.querySelector('#start')||document.querySelector('#btn-skip-intro');if(b&&!b.disabled)b.click();return !!b;})()", returnByValue: true });
  await wait(3000);
  return total;
}

(async () => {
  const baseURL = process.env.GAME_URL ? process.env.GAME_URL.replace(/\/$/, '') : (server = await startServer()).url;
  const rows = [];
  for (const [name, page] of PAGES) {
    chrome = await launchChrome();
    try {
      const { send } = chrome;
      await send('Page.enable'); await send('Network.enable');
      await send('Network.setBypassServiceWorker', { bypass: true });
      await send('Network.clearBrowserCache'); await send('Network.setCacheDisabled', { cacheDisabled: true });
      await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 780, deviceScaleFactor: 2, mobile: true });
      await send('Emulation.setTouchEmulationEnabled', { enabled: true });
      rows.push({ name, page, bytes: await measure(page, baseURL) });
    } finally { await chrome.close(); chrome = null; }
  }
  console.log('Ghi chú: precache của service worker không nằm trong số đo (bypassServiceWorker); đây là tải lần đầu thuần mạng.');
  console.log('Trang                      Byte        KB  Kết quả');
  for (const row of rows) {
    const ok = row.bytes <= BUDGET; if (!ok) failed = true;
    console.log(`${(row.name + ' (' + row.page + ')').padEnd(34)}${String(row.bytes).padStart(9)} ${(row.bytes / 1024).toFixed(0).padStart(6)}  ${ok ? 'đạt' : 'VƯỢT NGÂN SÁCH'}`);
  }
  console.log(`Ngân sách mỗi trang: ${BUDGET} byte (2 MB)`);
  if (failed) { console.error('Có trang vượt ngân sách tải.'); process.exitCode = 1; }
})().catch(error => { console.error(error); process.exitCode = 1; }).finally(async () => { clearTimeout(watchdog); await chrome?.close(); await server?.close(); });
