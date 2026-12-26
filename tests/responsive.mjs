import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

// Offline browser regression test: the real API, map tiles and CDNs are
// intercepted. No real credentials or orders are sent over the network.
const root = new URL('../', import.meta.url);
const origin = 'http://linguanova.test';
const courses = Array.from({ length: 150 }, (_, i) => ({
  id: i + 1,
  name: i === 0 ? 'English — Длинноеназваниекурсабезпробелов' : `English — Курс ${i + 1}`,
  description: 'Описание курса',
  teacher: 'Преподаватель с длинным именем',
  level: 'Beginner',
  total_length: 4,
  week_length: 3,
  course_fee_per_hour: 1000,
  start_dates: ['2027-01-15T10:00:00']
}));
const tutors = [{
  id: 1,
  name: 'Преподаватель с длинным именем',
  language_level: 'Beginner',
  languages_spoken: ['Russian', 'English'],
  languages_offered: ['English'],
  work_experience: 4,
  price_per_hour: 1000
}];
const orders = courses.map(({ id }) => ({
  id, course_id: 1, date_start: '2027-01-15', time_start: '10:00',
  price: 1000, duration: 3, persons: 1
}));

async function intercept(route) {
  const url = new URL(route.request().url());
  if (url.origin === origin) {
    if (url.pathname === '/js/config.js') {
      // Preserve app settings, but use an isolated test API and dummy key.
      const config = await readFile(new URL('js/config.js', root), 'utf8');
      return route.fulfill({
        contentType: 'application/javascript',
        body: config.replace(/apiBaseUrl:\s*'[^']*'/, "apiBaseUrl: 'https://api.test'")
          .replace(/apiKey:\s*'[^']*'/, "apiKey: 'test-only'")
      });
    }
    return route.fulfill({ path: fileURLToPath(new URL(url.pathname.slice(1), root)) });
  }
  if (url.hostname === 'cdn.jsdelivr.net' || url.hostname === 'unpkg.com') {
    const library = url.hostname === 'cdn.jsdelivr.net' ? 'bootstrap' : 'leaflet';
    const file = url.pathname.split('/dist/')[1];
    return route.fulfill({ path: fileURLToPath(new URL(`node_modules/${library}/dist/${file}`, root)) });
  }
  if (url.hostname === 'api.test') {
    const data = { courses, tutors, orders };
    const parts = url.pathname.split('/').filter(Boolean);
    const collection = data[parts[0]];
    const json = parts.length === 2 ? collection?.find((item) => item.id === Number(parts[1])) : collection;
    return route.fulfill({
      json: json ?? null,
      headers: { 'Access-Control-Allow-Origin': '*' }
    });
  }
  return route.fulfill({ status: 204 });
}

async function assertNoOverflow(locator, label) {
  const { clientWidth, scrollWidth } = await locator.evaluate((node) => ({
    clientWidth: node.clientWidth, scrollWidth: node.scrollWidth
  }));
  assert.ok(scrollWidth <= clientWidth + 1, `${label}: ${scrollWidth}px > ${clientWidth}px`);
}

const browser = await chromium.launch({
  executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined,
  args: ['--no-sandbox']
});
try {
  for (const width of [320, 375, 768, 1024, 1440]) {
    for (const file of ['index.html', 'profile.html']) {
      const page = await browser.newPage({ viewport: { width, height: 900 } });
      const errors = [];
      page.on('pageerror', (error) => errors.push(error.message));
      await page.route('**/*', intercept);
      try {
        await page.goto(`${origin}/${file}`);
        const isHome = file === 'index.html';
        await page.locator(isHome ? '.course-card' : '.details-btn').first().waitFor();
        const pagination = page.locator('.pagination');
        assert.equal(await pagination.locator('.page-link').count(), 30);
        await assertNoOverflow(page.locator('html'), `${file} document`);
        await assertNoOverflow(pagination, `${file} pagination`);
        // Tables may scroll locally, but the page itself must not scroll sideways.
        const table = page.locator('.table-responsive');
        assert.ok(await table.evaluate((node) => getComputedStyle(node).overflowX === 'auto'));
        if (width < 992) {
          await page.locator('.navbar-toggler').click();
          await page.locator('.navbar-collapse.show').waitFor();
        }
        await pagination.getByRole('button', { name: '2', exact: true }).click();
        assert.equal(await pagination.locator('.active').innerText(), '2');
        if (isHome) {
          await page.locator('#resource-filter').selectOption('library');
          assert.match(await page.locator('#resource-details').innerText(), /Рудомино/);
          await page.locator('.apply-course-btn').first().click();
          await page.locator('#orderModal.show').waitFor();
          await assertNoOverflow(page.locator('#orderModal .modal-body'), 'Order modal');
        } else {
          await page.locator('.details-btn').first().click();
          await page.locator('#detailsModal.show').waitFor();
          await assertNoOverflow(page.locator('#detailsModal .modal-body'), 'Details modal');
        }
        assert.equal(errors.length, 0, 'Unexpected JavaScript errors');
        console.log(`OK ${width}px ${file}`);
      } finally {
        await page.close();
      }
    }
  }
} finally {
  await browser.close();
}
