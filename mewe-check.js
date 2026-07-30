const { chromium } = require('playwright');
const path = require('node:path');
const os = require('node:os');

const TARGET_URL =
  'https://mewe.com/group/5be2c0a7a5f4e544d2d29120/members/profile/5c518dd1be19f763e8102a87';

(async () => {
  const profileDir = path.join(
    os.homedir(),
    'mewe-archive',
    'browser-profile'
  );

const context = await chromium.launchPersistentContext(profileDir, {
  executablePath:
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: false,
  viewport: {
    width: 1280,
    height: 900,
  },
});

  const pages = context.pages();
  const page = pages[0] || await context.newPage();

  await page.goto(TARGET_URL, {
    waitUntil: 'domcontentloaded',
    timeout: 60000,
  });

  console.log('MeWeを開きました。');
  console.log('必要ならChrome上で手動ログインしてください。');
  console.log('投稿一覧が表示されたら、ターミナルでEnterを押してください。');
    process.stdin.resume();

    process.stdin.resume();

  process.stdin.once('data', async () => {
    try {
      console.log('現在のURL:', page.url());
      console.log('ページタイトル:', await page.title());

      const count = await page
        .locator('.text-clamp_content.markdown-style')
        .count();

      console.log('本文候補数:', count);
    } catch (error) {
      console.error('エラー:', error);
    } finally {
      console.log('確認完了。Chromeは開いたままにします。');
    }
  });
})();