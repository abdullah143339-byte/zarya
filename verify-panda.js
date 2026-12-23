const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: true, channel: 'chrome', args: ['--enable-webgl', '--use-gl=angle', '--use-angle=swiftshader'] });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });

  await page.route('**/api/v1/auth/login', async (route) => {
    const body = route.request().postDataJSON();
    if (body?.password === 'Zarya@12345!') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          data: {
            accessToken: 'mock-token',
            user: { id: '1', username: 'mina', firstName: 'Mina', lastName: 'Test', email: 'mina@example.com', role: 'USER' },
          },
        }),
      });
    } else {
      await route.fulfill({ status: 401, contentType: 'application/json', body: JSON.stringify({ message: 'Invalid credentials' }) });
    }
  });

  const base = process.env.SITE_URL || 'http://localhost:3000';
  page.setDefaultTimeout(60000);
  const shot = (n) => 'C:\\Users\\ABDULLAH FUJI\\AppData\\Local\\Temp\\opencode\\' + n;
  await page.goto(base + '/login', { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForFunction(() => {
    const c = document.querySelector('canvas');
    return !!c && c.width > 100 && c.width === c.parentElement?.clientWidth;
  }, null, { timeout: 60000 });
  await page.waitForTimeout(1200);

  const canvasInfo = await page.evaluate(() => {
    const el = document.querySelector('canvas');
    const r = el.getBoundingClientRect();
    return { w: el.width, h: el.height, top: Math.round(r.top), bottom: Math.round(r.bottom), gl: !!el.getContext('webgl2') || !!el.getContext('webgl') };
  });
  const cardBox = await page.locator('.zarya-lux-card').boundingBox();
  console.log('3D canvas', JSON.stringify(canvasInfo), '| card top', Math.round(cardBox.y));
  console.log('initial caption', await page.locator('text=Watching over your sign-in').count());
  console.log('GitHub buttons', await page.getByRole('button', { name: /GitHub/i }).count(), '| Google buttons', await page.getByRole('button', { name: /Google/i }).count());

  const pass = page.getByPlaceholder('Enter your password');
  await pass.fill('Zarya@12345!');
  await page.screenshot({ path: shot('panda-v2-watch.png') });

  await page.getByRole('button', { name: 'Show password' }).click();
  await page.locator('text=Looking away').waitFor({ timeout: 15000 }).catch(() => {});
  console.log('aside caption', await page.locator('text=Looking away').count(), '| password type now', await pass.getAttribute('type'));
  await page.screenshot({ path: shot('panda-v2-aside.png') });

  await page.getByRole('button', { name: 'Hide password' }).click();
  await page.locator('text=Watching over your sign-in').waitFor({ timeout: 15000 }).catch(() => {});

  // Wrong password -> angry + sad
  await page.getByPlaceholder('you@example.com or username').fill('mina@example.com');
  await pass.fill('WrongPass123!');
  await page.getByRole('button', { name: /sign in/i }).click();
  await page.locator('text=not happy with that').waitFor({ timeout: 15000 }).catch(() => {});
  console.log('angry+sad caption', await page.locator('text=not happy with that').count());
  await page.screenshot({ path: shot('panda-v2-wrong.png') });

  // Correct password -> happy
  await pass.fill('Zarya@12345!');
  await page.getByRole('button', { name: /sign in/i }).click();
  await page.locator('text=so happy').waitFor({ timeout: 15000 }).catch(() => {});
  console.log('happy caption', await page.locator('text=so happy').count(), '| success banner', await page.locator('text=Signed in successfully').count());
  await page.screenshot({ path: shot('panda-v2-success.png') });
  console.log('page errors', errors.length ? errors : 'none');

  await page.goto(base + '/signup', { waitUntil: 'domcontentloaded', timeout: 60000 });
  console.log('signup GitHub buttons', await page.getByRole('button', { name: /GitHub/i }).count(), '| Google buttons', await page.getByRole('button', { name: /Google/i }).count());
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
