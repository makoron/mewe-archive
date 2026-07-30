const { chromium } = require('playwright');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');

const TARGET_URL =
  'https://mewe.com/group/5be2c0a7a5f4e544d2d29120/members/profile/5c518dd1be19f763e8102a87';

const ARCHIVE_DIR = path.join(
  os.homedir(),
  'mewe-archive',
  'output'
);

const PROFILE_DIR = path.join(
  os.homedir(),
  'mewe-archive',
  'browser-profile'
);

const OUTPUT_FILE = path.join(
  ARCHIVE_DIR,
  'mewe-posts.json'
);

const sleep = (milliseconds) =>
  new Promise((resolve) => setTimeout(resolve, milliseconds));

fs.mkdirSync(ARCHIVE_DIR, {
  recursive: true,
});

(async () => {
  const context = await chromium.launchPersistentContext(PROFILE_DIR, {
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
    console.log('アーカイブ処理を開始します。');

    const posts = new Map();
    let previousHeight = 0;
    let unchangedCount = 0;
    let loopCount = 0;

    while (unchangedCount < 5) {
      loopCount += 1;

      const extractedPosts = await page.evaluate(() => {
        const bodyElements = Array.from(
          document.querySelectorAll(
            '.text-clamp_content.markdown-style'
          )
        );

        return bodyElements.map((element, index) => {
          const text = element.innerText.trim();

          const postContainer =
            element.closest('article') ||
            element.closest('[data-testid]') ||
            element.parentElement;

          return {
            key: `${text.slice(0, 100)}-${index}`,
            text,
            html: element.innerHTML,
            containerText:
              postContainer?.innerText?.trim() || '',
          };
        });
      });

      for (const post of extractedPosts) {
        if (!post.text) {
          continue;
        }

        posts.set(post.key, post);
      }

            fs.writeFileSync(
        OUTPUT_FILE,
        JSON.stringify(
          {
            savedAt: new Date().toISOString(),
            count: posts.size,
            posts: Array.from(posts.values()),
          },
          null,
          2
        ),
        'utf8'
      );

      const currentHeight = await page.evaluate(
        () => document.documentElement.scrollHeight
      );

      console.log(
        `${loopCount}回目: 保存件数=${posts.size}, 高さ=${currentHeight}`
      );

      await page.evaluate(() => {
        window.scrollTo(
          0,
          document.documentElement.scrollHeight
        );
      });

      await sleep(3000);

      const nextHeight = await page.evaluate(
        () => document.documentElement.scrollHeight
      );

      if (nextHeight === previousHeight) {
        unchangedCount += 1;
        console.log(
          `高さ変化なし ${unchangedCount}/5`
        );
      } else {
        unchangedCount = 0;
      }

      previousHeight = nextHeight;
    }

        fs.writeFileSync(
      OUTPUT_FILE,
      JSON.stringify(
        {
          savedAt: new Date().toISOString(),
          count: posts.size,
          posts: Array.from(posts.values()),
        },
        null,
        2
      ),
      'utf8'
    );

    console.log(`完了しました。保存件数: ${posts.size}`);
    console.log(`保存先: ${OUTPUT_FILE}`);
    console.log('Chromeは開いたままにします。');
  });
})();
