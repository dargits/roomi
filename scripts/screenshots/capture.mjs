import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import sharp from 'sharp';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..', '..');
const OUTPUT_DIR = path.join(ROOT_DIR, 'docs', 'screenshots');

const MAX_RETRIES = 2;
const MAX_PNG_BYTES = 600 * 1024;
const DISABLE_ANIMATIONS_CSS = `
  *, *::before, *::after {
    animation: none !important;
    transition: none !important;
    caret-color: transparent !important;
  }
`;

// ---------------------------------------------------------------------------
// 1. Validate required environment variables (never print their values)
// ---------------------------------------------------------------------------
const requiredEnv = ['ROOMI_URL', 'ROOMI_USER', 'ROOMI_PASS'];
const missingEnv = requiredEnv.filter((key) => !process.env[key] || !process.env[key].trim());

if (missingEnv.length > 0) {
  console.error(`Missing required environment variable(s): ${missingEnv.join(', ')}`);
  console.error('Example (PowerShell):');
  console.error('  $env:ROOMI_URL="https://stay.shyit.id.vn"; $env:ROOMI_USER="..."; $env:ROOMI_PASS="..."');
  console.error('  npm run screenshots');
  process.exit(1);
}

const BASE_URL = process.env.ROOMI_URL.trim().replace(/\/+$/, '');
const MAIN_USER = process.env.ROOMI_USER.trim();
const MAIN_PASS = process.env.ROOMI_PASS;
const LOW_USER = process.env.ROOMI_LOW_USER?.trim() || '';
const LOW_PASS = process.env.ROOMI_LOW_PASS || '';

const captured = new Set();
const skipped = [];

function recordSkip(fileName, reason) {
  if (!captured.has(fileName)) {
    skipped.push({ fileName, reason });
  }
}

// ---------------------------------------------------------------------------
// 2. Helpers: read-only network guard, animation killer, settle & retry
// ---------------------------------------------------------------------------
async function installReadOnlyGuard(page) {
  await page.route('**/*', (route) => {
    const req = route.request();
    const method = req.method().toUpperCase();
    const url = req.url();

    if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') {
      return route.continue();
    }

    // Only allow authentication login/logout POSTs; abort all mutating writes
    if (
      method === 'POST' &&
      (url.includes('/api/v1/auth/login') || url.includes('/api/v1/auth/logout'))
    ) {
      return route.continue();
    }

    console.warn(`[READ-ONLY GUARD] Blocked ${method} request to ${new URL(url).pathname}`);
    return route.abort('blockedbyclient');
  });
}

async function disableAnimations(page) {
  await page.addStyleTag({ content: DISABLE_ANIMATIONS_CSS }).catch(() => {});
}

async function waitForPageReady(page, selectorOrCheck) {
  await page.waitForLoadState('networkidle', { timeout: 20000 }).catch(() => {});
  await disableAnimations(page);

  // Wait for loading indicators to disappear if present
  const loadingText = page.getByText(/Đang tải/i).first();
  if (await loadingText.isVisible().catch(() => false)) {
    await loadingText.waitFor({ state: 'hidden', timeout: 15000 }).catch(() => {});
  }

  if (typeof selectorOrCheck === 'string') {
    await page.locator(selectorOrCheck).first().waitFor({ state: 'visible', timeout: 15000 });
  } else if (typeof selectorOrCheck === 'function') {
    await selectorOrCheck();
  }

  await page.waitForLoadState('networkidle', { timeout: 10000 }).catch(() => {});
  await disableAnimations(page);
}

async function withRetry(label, fn) {
  let lastError;
  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    try {
      return await fn(attempt);
    } catch (err) {
      lastError = err;
      if (attempt < MAX_RETRIES) {
        console.warn(`[RETRY ${attempt}/${MAX_RETRIES}] ${label}: ${err.message}`);
      }
    }
  }
  throw lastError;
}

async function isAccessDeniedOrRedirected(page, expectedPathPrefix) {
  const urlPath = new URL(page.url()).pathname;
  if (expectedPathPrefix && !urlPath.startsWith(expectedPathPrefix)) {
    return `Redirected to ${urlPath} (role lacks access to ${expectedPathPrefix})`;
  }
  const denied = page.getByText(/Bạn không có quyền truy cập/i).first();
  if (await denied.isVisible().catch(() => false)) {
    return 'Access denied message displayed for current role';
  }
  return null;
}

async function saveScreenshot(page, fileName) {
  const targetPath = path.join(OUTPUT_DIR, fileName);
  await page.screenshot({ path: targetPath, fullPage: false });
  captured.add(fileName);
  console.log(`[CAPTURED] ${fileName}`);
}

// ---------------------------------------------------------------------------
// 3. Authentication helpers (never log credentials)
// ---------------------------------------------------------------------------
async function login(page, username, password) {
  await page.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle', timeout: 25000 });
  await disableAnimations(page);

  const userInput = page.getByPlaceholder(/Nhập tài khoản/i);
  const passInput = page.getByPlaceholder(/Nhập mật khẩu/i);
  const submitBtn = page.getByRole('button', { name: /^Đăng nhập$/i });

  await userInput.waitFor({ state: 'visible', timeout: 15000 });
  await userInput.fill(username);
  await passInput.fill(password);

  await Promise.all([
    page.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 20000 }),
    submitBtn.click(),
  ]);

  await page.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {});
  await disableAnimations(page);
}

async function logout(page) {
  const logoutBtn = page.locator('button[title="Đăng xuất khỏi hệ thống"]').first();
  if (await logoutBtn.isVisible().catch(() => false)) {
    await Promise.all([
      page.waitForURL((url) => url.pathname.startsWith('/login') || url.pathname === '/', { timeout: 15000 }).catch(() => {}),
      logoutBtn.click(),
    ]);
    await page.waitForLoadState('networkidle', { timeout: 10000 }).catch(() => {});
  }
}

// ---------------------------------------------------------------------------
// 4. Individual page capture routines (all strictly read-only)
// ---------------------------------------------------------------------------
async function captureLogin(page) {
  await withRetry('01-login.png', async () => {
    await page.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle', timeout: 25000 });
    await waitForPageReady(page, () =>
      page.getByRole('button', { name: /^Đăng nhập$/i }).waitFor({ state: 'visible', timeout: 15000 })
    );
    await saveScreenshot(page, '01-login.png');
  });
}

async function captureDashboard(page) {
  if (captured.has('02-dashboard.png')) return;
  await withRetry('02-dashboard.png', async () => {
    await page.goto(`${BASE_URL}/manage/dashboard`, { waitUntil: 'networkidle', timeout: 25000 });
    const blocked = await isAccessDeniedOrRedirected(page, '/manage/dashboard');
    if (blocked) {
      recordSkip('02-dashboard.png', blocked);
      return;
    }
    await waitForPageReady(page, 'main');
    await saveScreenshot(page, '02-dashboard.png');
  });
}

async function captureRoomMap(page) {
  if (captured.has('03-room-map.png')) return;
  await withRetry('03-room-map.png', async () => {
    await page.goto(`${BASE_URL}/manage/rooms`, { waitUntil: 'networkidle', timeout: 25000 });
    const blocked = await isAccessDeniedOrRedirected(page, '/manage/rooms');
    if (blocked) {
      recordSkip('03-room-map.png', blocked);
      return;
    }
    await waitForPageReady(page, () =>
      page.getByText(/Tầng/i).first().waitFor({ state: 'visible', timeout: 15000 })
    );
    await saveScreenshot(page, '03-room-map.png');
  });
}

async function captureBookingCalendar(page) {
  if (captured.has('04-booking-calendar.png')) return;
  await withRetry('04-booking-calendar.png', async () => {
    await page.goto(`${BASE_URL}/manage/bookings?tab=calendar`, { waitUntil: 'networkidle', timeout: 25000 });
    const blocked = await isAccessDeniedOrRedirected(page, '/manage/bookings');
    if (blocked) {
      recordSkip('04-booking-calendar.png', blocked);
      return;
    }
    await waitForPageReady(page, 'main table, main [class*="grid"]');
    await saveScreenshot(page, '04-booking-calendar.png');
  });
}

async function captureBookingConflict(page) {
  if (captured.has('05-booking-conflict.png')) return;
  await withRetry('05-booking-conflict.png', async () => {
    await page.goto(`${BASE_URL}/manage/bookings?tab=list`, { waitUntil: 'networkidle', timeout: 25000 });
    const blocked = await isAccessDeniedOrRedirected(page, '/manage/bookings');
    if (blocked) {
      recordSkip('05-booking-conflict.png', blocked);
      return;
    }
    await waitForPageReady(page, 'main');

    const createBtn = page.getByRole('button', { name: /Tạo đặt phòng/i }).first();
    if (!(await createBtn.isVisible().catch(() => false))) {
      recordSkip('05-booking-conflict.png', 'Current role cannot open Create Booking form');
      return;
    }

    await createBtn.click();
    const form = page.locator('form#bookingForm');
    await form.waitFor({ state: 'visible', timeout: 10000 });
    await disableAnimations(page);

    // Fill read-only availability check fields: try room types with overlapping date ranges until "Không còn phòng trống" appears
    const roomTypeSelect = form.locator('select[name="roomTypeId"]');
    const checkInInput = form.locator('input[name="checkInDate"]');
    const checkOutInput = form.locator('input[name="checkOutDate"]');

    const options = await roomTypeSelect.locator('option').evaluateAll((els) =>
      els.map((el) => el.value).filter((v) => v && v.trim() !== '')
    );

    const today = new Date();
    const fmt = (d) => d.toISOString().slice(0, 10);
    const addDays = (base, n) => {
      const d = new Date(base);
      d.setDate(d.getDate() + n);
      return fmt(d);
    };

    // Candidate date windows to trigger zero availability without submitting
    const dateRanges = [
      [addDays(today, 0), addDays(today, 2)],
      [addDays(today, 0), addDays(today, 14)],
      [addDays(today, -1), addDays(today, 30)],
      [addDays(today, -5), addDays(today, 90)],
    ];

    let foundConflict = false;
    for (const [ci, co] of dateRanges) {
      if (foundConflict) break;
      await checkInInput.fill(ci);
      await checkOutInput.fill(co);

      for (const rtVal of options) {
        await roomTypeSelect.selectOption(rtVal);
        await page.waitForLoadState('networkidle', { timeout: 8000 }).catch(() => {});

        const noRoomBadge = form.getByText(/Không còn phòng trống/i).first();
        if (await noRoomBadge.isVisible().catch(() => false)) {
          foundConflict = true;
          break;
        }
      }
    }

    if (foundConflict) {
      await disableAnimations(page);
      await saveScreenshot(page, '05-booking-conflict.png');
    } else {
      recordSkip(
        '05-booking-conflict.png',
        'No room type had 0 available rooms in tested date ranges (read-only check; form not submitted)'
      );
    }

    // Always close form without submitting (scoped inside #modal-root)
    const modalRoot = page.locator('#modal-root');
    const cancelBtn = modalRoot.getByRole('button', { name: /^Hủy$/i }).first();
    if (await cancelBtn.isVisible().catch(() => false)) {
      await cancelBtn.click();
    } else {
      await page.keyboard.press('Escape');
    }
  });
}

async function captureCheckinModal(page) {
  if (captured.has('06-checkin.png')) return;
  await withRetry('06-checkin.png', async () => {
    await page.goto(`${BASE_URL}/manage/bookings?tab=list`, { waitUntil: 'networkidle', timeout: 25000 });
    const blocked = await isAccessDeniedOrRedirected(page, '/manage/bookings');
    if (blocked) {
      recordSkip('06-checkin.png', blocked);
      return;
    }
    await waitForPageReady(page, 'main');

    const checkInBtn = page.locator('button[title="Thực hiện nhận phòng (Check-in)"]').first();
    const checkOutBtn = page.locator('button[title="Thực hiện trả phòng (Check-out)"]').first();

    let actionBtn = null;
    if (await checkInBtn.isVisible().catch(() => false)) {
      actionBtn = checkInBtn;
    } else if (await checkOutBtn.isVisible().catch(() => false)) {
      actionBtn = checkOutBtn;
    }

    if (!actionBtn) {
      recordSkip('06-checkin.png', 'No CONFIRMED (assigned) or CHECKED_IN booking available on first page to open check-in/out modal');
      return;
    }

    await actionBtn.click();
    // Wait for modal dialog to render
    await page.locator('[role="dialog"], .fixed.inset-0').first().waitFor({ state: 'visible', timeout: 10000 });
    await page.waitForLoadState('networkidle', { timeout: 8000 }).catch(() => {});
    await disableAnimations(page);
    await saveScreenshot(page, '06-checkin.png');

    // Close modal without confirming (scoped inside #modal-root so we don't hit navbar menu toggle)
    const modalRoot = page.locator('#modal-root');
    const closeBtn = modalRoot.getByRole('button', { name: /Hủy|Đóng/i }).first();
    if (await closeBtn.isVisible().catch(() => false)) {
      await closeBtn.click();
    } else {
      await page.keyboard.press('Escape');
    }
  });
}

async function captureInvoice(page) {
  if (captured.has('07-invoice.png')) return;
  await withRetry('07-invoice.png', async () => {
    await page.goto(`${BASE_URL}/manage/bookings?tab=list`, { waitUntil: 'networkidle', timeout: 25000 });
    const blocked = await isAccessDeniedOrRedirected(page, '/manage/bookings');
    if (blocked) {
      recordSkip('07-invoice.png', blocked);
      return;
    }
    await waitForPageReady(page, 'main');

    // Filter to CHECKED_OUT bookings so we capture an actual issued/paid invoice
    const statusSelect = page.locator('select').filter({ has: page.locator('option[value="CHECKED_OUT"]') }).first();
    if (await statusSelect.isVisible().catch(() => false)) {
      await statusSelect.selectOption('CHECKED_OUT');
      await page.waitForLoadState('networkidle', { timeout: 10000 }).catch(() => {});
    }

    const detailLinks = page.locator('a[title="Mở hồ sơ chi tiết đặt phòng & Hóa đơn"]');
    const count = await detailLinks.count();
    if (count === 0) {
      recordSkip('07-invoice.png', 'No booking rows found to inspect invoice');
      return;
    }

    // Try up to 5 bookings to find one with an existing generated invoice
    const limit = Math.min(count, 5);
    const hrefs = [];
    for (let i = 0; i < limit; i++) {
      const href = await detailLinks.nth(i).getAttribute('href');
      if (href) hrefs.push(href);
    }

    let capturedInvoice = false;
    for (const href of hrefs) {
      const bookingPath = href.split('?')[0];
      await page.goto(`${BASE_URL}${bookingPath}?tab=invoice`, { waitUntil: 'networkidle', timeout: 25000 });
      await waitForPageReady(page, 'main');

      const noInvoiceYet = await page.getByText(/Chưa lập hóa đơn/i).first().isVisible().catch(() => false);
      const hasInvoiceDetails = await page.getByText(/Tổng cộng|Thành tiền|Hóa đơn|Thanh toán/i).first().isVisible().catch(() => false);
      if (hasInvoiceDetails && !noInvoiceYet) {
        await saveScreenshot(page, '07-invoice.png');
        capturedInvoice = true;
        break;
      }
    }

    if (!capturedInvoice) {
      recordSkip('07-invoice.png', 'Could not locate an existing booking with invoice tab content');
    }
  });
}

async function captureHousekeeping(page) {
  if (captured.has('08-housekeeping.png')) return;
  await withRetry('08-housekeeping.png', async () => {
    await page.goto(`${BASE_URL}/manage/housekeeping`, { waitUntil: 'networkidle', timeout: 25000 });
    const blocked = await isAccessDeniedOrRedirected(page, '/manage/housekeeping');
    if (blocked) {
      recordSkip('08-housekeeping.png', blocked);
      return;
    }
    await waitForPageReady(page, () =>
      page.getByText(/Buồng phòng/i).first().waitFor({ state: 'visible', timeout: 15000 })
    );
    await saveScreenshot(page, '08-housekeeping.png');
  });
}

async function captureReports(page) {
  if (captured.has('09-reports.png')) return;
  await withRetry('09-reports.png', async () => {
    await page.goto(`${BASE_URL}/manage/reports`, { waitUntil: 'networkidle', timeout: 25000 });
    const blocked = await isAccessDeniedOrRedirected(page, '/manage/reports');
    if (blocked) {
      recordSkip('09-reports.png', blocked);
      return;
    }
    await waitForPageReady(page, () =>
      page.getByText(/Biểu đồ Doanh thu/i).first().waitFor({ state: 'visible', timeout: 15000 })
    );
    // Scroll main container so both summary breakdown and full revenue bar chart are clearly visible
    await page.locator('main').evaluate((el) => {
      el.scrollTop = 660;
    }).catch(() => {});
    await disableAnimations(page);
    await saveScreenshot(page, '09-reports.png');
  });
}

async function captureRoles(page) {
  if (captured.has('10-roles.png')) return;
  await withRetry('10-roles.png', async () => {
    await page.goto(`${BASE_URL}/manage/staff`, { waitUntil: 'networkidle', timeout: 25000 });
    const blocked = await isAccessDeniedOrRedirected(page, '/manage/staff');
    if (blocked) {
      recordSkip('10-roles.png', blocked);
      return;
    }
    await waitForPageReady(page, () =>
      page.locator('table, main').first().waitFor({ state: 'visible', timeout: 15000 })
    );
    await saveScreenshot(page, '10-roles.png');
  });
}

// ---------------------------------------------------------------------------
// 5. Image optimization (PNG <= 600 KB, WebP quality 82, cover.png 1600x1000)
// ---------------------------------------------------------------------------
async function optimizePng(filePath) {
  let stat = await fs.stat(filePath);
  if (stat.size <= MAX_PNG_BYTES) {
    // Still run lossless compression pass to keep repo lean
    const buf = await sharp(filePath)
      .png({ compressionLevel: 9, adaptiveFiltering: true })
      .toBuffer();
    if (buf.length < stat.size) {
      await fs.writeFile(filePath, buf);
      stat = await fs.stat(filePath);
    }
    return stat.size;
  }

  // Palette quantization keeps UI text sharp while cutting file size drastically
  const qualities = [92, 85, 78, 70];
  for (const q of qualities) {
    const buf = await sharp(filePath)
      .png({ compressionLevel: 9, palette: true, quality: q, effort: 10 })
      .toBuffer();
    if (buf.length <= MAX_PNG_BYTES || q === qualities[qualities.length - 1]) {
      await fs.writeFile(filePath, buf);
      return buf.length;
    }
  }
  return (await fs.stat(filePath)).size;
}

async function generateCoverAndWebp() {
  // Build cover.png (1600x1000, 16:10) prioritizing room map, then dashboard
  const coverSource = captured.has('03-room-map.png')
    ? '03-room-map.png'
    : captured.has('02-dashboard.png')
      ? '02-dashboard.png'
      : null;

  if (coverSource) {
    const srcPath = path.join(OUTPUT_DIR, coverSource);
    const coverPath = path.join(OUTPUT_DIR, 'cover.png');
    await sharp(srcPath)
      .resize(1600, 1000, { fit: 'cover', position: 'top' })
      .png({ compressionLevel: 9 })
      .toFile(coverPath);
    captured.add('cover.png');
    console.log(`[GENERATED] cover.png (1600x1000) from ${coverSource}`);
  }

  // Optimize all captured PNGs and generate matching .webp (quality 82)
  const files = (await fs.readdir(OUTPUT_DIR)).filter((f) => f.endsWith('.png')).sort();
  for (const file of files) {
    const pngPath = path.join(OUTPUT_DIR, file);
    const webpPath = pngPath.replace(/\.png$/i, '.webp');

    const finalPngSize = await optimizePng(pngPath);
    await sharp(pngPath).webp({ quality: 82 }).toFile(webpPath);
    const webpStat = await fs.stat(webpPath);

    console.log(
      `[OPTIMIZED] ${file}: ${(finalPngSize / 1024).toFixed(1)} KB | ${path.basename(webpPath)}: ${(webpStat.size / 1024).toFixed(1)} KB`
    );
  }
}

// ---------------------------------------------------------------------------
// 6. Main runner
// ---------------------------------------------------------------------------
async function main() {
  await fs.mkdir(OUTPUT_DIR, { recursive: true });

  const browser = await chromium.launch({ headless: true });
  try {
    const context = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      deviceScaleFactor: 2,
      locale: 'vi-VN',
      timezoneId: 'Asia/Ho_Chi_Minh',
    });

    const page = await context.newPage();
    await installReadOnlyGuard(page);

    // 1. Capture unauthenticated login screen
    await captureLogin(page);

    // 2. Session 1: Main management account (ROOMI_USER)
    console.log('[AUTH] Logging in with ROOMI_USER...');
    await login(page, MAIN_USER, MAIN_PASS);

    await captureDashboard(page);
    await captureRoomMap(page);
    await captureReports(page);
    await captureRoles(page);

    // If no secondary account is provided, also attempt operational routes with main account
    if (!LOW_USER || !LOW_PASS) {
      await captureBookingCalendar(page);
      await captureBookingConflict(page);
      await captureCheckinModal(page);
      await captureInvoice(page);
      await captureHousekeeping(page);
    }

    await logout(page);
    console.log('[AUTH] Logged out ROOMI_USER.');

    // 3. Session 2: Operational / lower-role account (ROOMI_LOW_USER), if provided
    if (LOW_USER && LOW_PASS) {
      console.log('[AUTH] Logging in with ROOMI_LOW_USER...');
      await login(page, LOW_USER, LOW_PASS);

      await captureBookingCalendar(page);
      await captureBookingConflict(page);
      await captureCheckinModal(page);
      await captureInvoice(page);
      await captureHousekeeping(page);

      // Fallback captures if main account lacked any of these
      await captureDashboard(page);
      await captureRoomMap(page);

      await logout(page);
      console.log('[AUTH] Logged out ROOMI_LOW_USER.');
    }

    await context.close();
  } finally {
    await browser.close();
  }

  // 4. Generate cover.png, optimize PNGs, and create .webp versions
  await generateCoverAndWebp();

  // 5. Summary
  console.log('\n=== SCREENSHOT SUMMARY ===');
  console.log(`Captured (${captured.size}): ${Array.from(captured).sort().join(', ')}`);
  if (skipped.length > 0) {
    console.log('Skipped:');
    for (const item of skipped) {
      console.log(`  - ${item.fileName}: ${item.reason}`);
    }
  }
}

main().catch((err) => {
  console.error('[ERROR] Screenshot capture failed:', err.message);
  process.exit(1);
});
