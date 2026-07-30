const { chromium } = require('playwright');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');

const TARGET_URL =
  'https://mewe.com/group/5be2c0a7a5f4e544d2d29120/members/profile/5c518dd1be19f763e8102a87';

const BASE_DIR = path.join(
  os.homedir(),
  'mewe-archive'
);

const PROFILE_DIR = path.join(
  BASE_DIR,
  'browser-profile'
);

const OUTPUT_DIR = path.join(
  BASE_DIR,
  'output'
);

const OUTPUT_FILE = path.join(
  OUTPUT_DIR,
  'mewe-structure-sample.json'
);

fs.mkdirSync(OUTPUT_DIR, {
  recursive: true,
});

function waitForEnter() {
  return new Promise((resolve) => {
    process.stdin.resume();
    process.stdin.once('data', resolve);
  });
}

(async () => {
  const context = await chromium.launchPersistentContext(
    PROFILE_DIR,
    {
      executablePath:
        '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
      headless: false,
      viewport: {
        width: 1280,
        height: 900,
      },
    }
  );

  const pages = context.pages();
  const page = pages[0] || await context.newPage();

  await page.goto(TARGET_URL, {
    waitUntil: 'domcontentloaded',
    timeout: 60000,
  });

  console.log('MeWeを開きました。');
  console.log(
    '投稿一覧が表示されたら、ターミナルでEnterを押してください。'
  );

  await waitForEnter();

  console.log('HTML構造を調査しています。');

  const result = await page.evaluate(() => {
    const bodyElements = Array.from(
      document.querySelectorAll(
        '.text-clamp_content.markdown-style'
      )
    ).slice(0, 12);

        function describeElement(element) {
      if (!element) {
        return null;
      }

      const attributes = {};

      for (const attribute of element.attributes || []) {
        if (
          attribute.name === 'class' ||
          attribute.name === 'id' ||
          attribute.name === 'role' ||
          attribute.name.startsWith('data-')
        ) {
          attributes[attribute.name] = attribute.value;
        }
      }

      return {
        tagName: element.tagName,
        attributes,
        textPreview:
          (element.innerText || '')
            .trim()
            .slice(0, 500),
      };
    }

    const samples = bodyElements.map((body, index) => {
      const ancestors = [];
      let current = body;

      for (
        let depth = 0;
        current && depth < 9;
        depth += 1
      ) {
        ancestors.push({
          depth,
          ...describeElement(current),
          childElementCount:
            current.childElementCount,
          outerHTMLLength:
            current.outerHTML.length,
        });

        current = current.parentElement;
      }

      const likelyContainer =
        body.closest('article') ||
        body.closest('[role="article"]') ||
        body.closest('[data-testid*="post"]') ||
        body.closest('[class*="post"]') ||
        body.parentElement?.parentElement?.parentElement ||
        body.parentElement;

              const links = Array.from(
        likelyContainer?.querySelectorAll('a[href]') || []
      )
        .slice(0, 30)
        .map((link) => ({
          text:
            (link.innerText || '')
              .trim()
              .slice(0, 200),
          href: link.href,
          ariaLabel:
            link.getAttribute('aria-label'),
          title:
            link.getAttribute('title'),
        }));

      const images = Array.from(
        likelyContainer?.querySelectorAll('img') || []
      )
        .slice(0, 30)
        .map((image) => ({
          src:
            image.currentSrc || image.src,
          alt:
            image.alt,
          width:
            image.naturalWidth,
          height:
            image.naturalHeight,
          className:
            image.className,
        }));

      const times = Array.from(
        likelyContainer?.querySelectorAll('time') || []
      ).map((time) => ({
        text:
          (time.innerText || '').trim(),
        datetime:
          time.getAttribute('datetime'),
        title:
          time.getAttribute('title'),
      }));

      return {
        index,
        bodyText:
          (body.innerText || '').trim(),
        ancestors,
        likelyContainer:
          describeElement(likelyContainer),
        likelyContainerHTML:
          likelyContainer?.outerHTML || '',
        links,
        images,
        times,
      };
    });

        const selectorCounts = {
      bodyCandidates:
        document.querySelectorAll(
          '.text-clamp_content.markdown-style'
        ).length,
      articles:
        document.querySelectorAll('article').length,
      roleArticles:
        document.querySelectorAll(
          '[role="article"]'
        ).length,
      dataTestIds:
        document.querySelectorAll(
          '[data-testid]'
        ).length,
    };

    return {
      url: location.href,
      title: document.title,
      selectorCounts,
      samples,
    };
  });

  fs.writeFileSync(
    OUTPUT_FILE,
    JSON.stringify(
      {
        savedAt: new Date().toISOString(),
        ...result,
      },
      null,
      2
    ),
    'utf8'
  );

  console.log('調査完了です。');
  console.log(`保存先: ${OUTPUT_FILE}`);
  console.log(
    `サンプル数: ${result.samples.length}`
  );
  console.log('Chromeは開いたままにします。');
})();

