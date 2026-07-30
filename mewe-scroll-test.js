const { chromium } = require('playwright');
const path = require('node:path');
const os = require('node:os');

const TARGET_URL =
  'https://mewe.com/group/5be2c0a7a5f4e544d2d29120/members/profile/5c518dd1be19f763e8102a87';

const sleep = (milliseconds) =>
  new Promise((resolve) => setTimeout(resolve, milliseconds));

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
  console.log('投稿一覧が表示されたら、ターミナルでEnterを押してください。');

  process.stdin.resume();

  process.stdin.once('data', async () => {
    console.log('スクロールテストを開始します。');

    let previousHeight = 0;

    for (let i = 1; i <= 10; i += 1) {
      const currentCount = await page
        .locator('.text-clamp_content.markdown-style')
        .count();

      const currentHeight = await page.evaluate(
        () => document.documentElement.scrollHeight
      );

      console.log(
        `${i}回目: 本文候補数=${currentCount}, 高さ=${currentHeight}`
      );

      await page.evaluate(() => {
        window.scrollTo(0, document.documentElement.scrollHeight);
      });

      await sleep(3000);

      if (currentHeight === previousHeight) {
        console.log('高さが増えませんでした。');
      }

      previousHeight = currentHeight;
    }

        const finalCount = await page
      .locator('.text-clamp_content.markdown-style')
      .count();

    const finalHeight = await page.evaluate(
      () => document.documentElement.scrollHeight
    );

    console.log(
      `完了: 本文候補数=${finalCount}, 高さ=${finalHeight}`
    );
    console.log('Chromeは開いたままにします。');
  });
})();

