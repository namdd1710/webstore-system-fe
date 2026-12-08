import { expect, test, type Page } from '@playwright/test';

const category = {
  _id: '507f1f77bcf86cd799439011',
  name: 'Thời trang',
  slug: 'thoi-trang',
  themeCount: 12,
};
const theme = {
  _id: '507f1f77bcf86cd799439012',
  name: 'Linen Studio',
  slug: 'linen-studio',
  shortDescription: 'Giao diện thời trang tối giản.',
  description: '<p>Thiết kế thanh lịch cho cửa hàng của bạn.</p>',
  categoryIds: [category._id],
  thumbnail: {
    _id: '507f1f77bcf86cd799439021',
    url: '/test-thumbnail.svg',
    type: 'image',
    mimeType: 'image/jpeg',
    size: 0,
  },
  gallery: [
    {
      _id: '507f1f77bcf86cd799439022',
      url: '/test-gallery.svg',
      type: 'image',
      mimeType: 'image/jpeg',
      size: 0,
    },
  ],
  seo: { ogImage: { _id: '507f1f77bcf86cd799439021', url: '/test-thumbnail.svg' } },
  price: 3_000_000,
  salePrice: 2_500_000,
  currency: 'VND',
  isFeatured: true,
  demoUrl: '/test-demo.html',
  demoType: 'internal',
  techStack: ['Next.js'],
  currentVersion: '1.0.0',
};
const collection = {
  items: [theme],
  pagination: { page: 1, limit: 9, total: 12, totalPages: 2 },
};

async function publicApi(page: Page) {
  await page.route('**/test-*.svg', (route) =>
    route.fulfill({
      contentType: 'image/svg+xml',
      body: '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="500"><rect width="800" height="500" fill="#dce2c8" /></svg>',
    }),
  );
  await page.route('**/test-demo.html', (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: '<html lang="vi"><body><h1>Demo Linen</h1><a href="#collections">Bộ sưu tập</a><section id="collections">Thời trang</section></body></html>',
    }),
  );
  await page.route('**/settings/public', (route) =>
    route.fulfill({
      json: {
        siteName: 'Kho Giao Diện',
        hotline: '0901234567',
        email: 'hello@example.test',
        workingHours: 'Thứ 2–6',
      },
    }),
  );
  await page.route('**/categories', (route) => route.fulfill({ json: [category] }));
  await page.route('**/themes?*', (route) => route.fulfill({ json: collection }));
  await page.route('**/themes/linen-studio', (route) => route.fulfill({ json: theme }));
  await page.route('**/themes/linen-studio/related', (route) => route.fulfill({ json: [] }));
}

test.beforeEach(async ({ page }) => {
  await publicApi(page);
});

test('catalog filters, search and pagination use the URL and API', async ({ page }) => {
  await page.goto('/kho-giao-dien');
  await expect(page.getByRole('heading', { name: 'Linen Studio' })).toBeVisible();
  await expect(page.getByRole('img', { name: 'Giao diện Linen Studio' })).toHaveAttribute(
    'src',
    /\/test-thumbnail\.svg$/,
  );
  await expect(page.getByRole('img', { name: 'Giao diện Linen Studio' })).toHaveJSProperty(
    'naturalWidth',
    800,
  );
  await expect(page).toHaveTitle('Kho giao diện website | Kho Giao Diện');
  await page.getByRole('textbox', { name: 'Tìm giao diện' }).fill('linen');
  const searchRequest = page.waitForRequest(
    (request) =>
      new URL(request.url()).pathname.endsWith('/themes') &&
      new URL(request.url()).searchParams.get('search') === 'linen',
  );
  await page.getByRole('button', { name: 'Tìm kiếm', exact: true }).click();
  await searchRequest;
  await expect(page).toHaveURL(/search=linen/);
  await page.getByRole('combobox', { name: 'Danh mục' }).click();
  const categoryRequest = page.waitForRequest(
    (request) => new URL(request.url()).searchParams.get('categoryId') === category._id,
  );
  await page.getByRole('option', { name: 'Thời trang' }).click();
  await categoryRequest;
  await page.getByRole('combobox', { name: 'Khoảng giá' }).click();
  const priceRequest = page.waitForRequest(
    (request) => new URL(request.url()).searchParams.get('maxPrice') === '5000000',
  );
  await page.getByRole('option', { name: 'Từ 2 đến 5 triệu' }).click();
  await priceRequest;
  await page.getByRole('combobox', { name: 'Sắp xếp' }).click();
  const sortRequest = page.waitForRequest(
    (request) =>
      new URL(request.url()).pathname.endsWith('/themes') &&
      new URL(request.url()).searchParams.get('sort') === 'price_asc',
  );
  await page.getByRole('option', { name: 'Giá tăng dần' }).click();
  await sortRequest;
  await page.getByRole('button', { name: /go to page 2/i }).click();
  await expect(page).toHaveURL(/page=2/);
  await page.getByRole('button', { name: 'Xóa bộ lọc' }).click();
  await expect(page).toHaveURL('/kho-giao-dien');
});

test('category route resolves the slug to an ID and handles missing categories', async ({
  page,
}) => {
  const request = page.waitForRequest(
    (request) => new URL(request.url()).searchParams.get('categoryId') === category._id,
  );
  await page.goto('/danh-muc/thoi-trang');
  await request;
  await expect(page.getByRole('heading', { name: 'Thời trang', exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Linen Studio' })).toBeVisible();
  await expect(page.getByRole('combobox', { name: 'Danh mục' })).toHaveCount(0);
  await page.goto('/danh-muc/khong-ton-tai');
  await expect(page.getByRole('heading', { name: 'Không tìm thấy danh mục' })).toBeVisible();
});

test('bare media URLs still render and unresolved IDs keep the image fallback', async ({
  page,
}) => {
  await page.route('**/themes?*', (route) =>
    route.fulfill({
      json: {
        ...collection,
        items: [
          {
            ...theme,
            thumbnail: '/test-thumbnail.svg',
            gallery: ['/test-gallery.svg'],
            seo: { ogImage: '/test-thumbnail.svg' },
          },
        ],
      },
    }),
  );
  await page.goto('/kho-giao-dien');
  await expect(page.getByRole('img', { name: 'Giao diện Linen Studio' })).toHaveAttribute(
    'src',
    /\/test-thumbnail\.svg$/,
  );
  await page.route('**/themes/linen-studio', (route) =>
    route.fulfill({
      json: {
        ...theme,
        thumbnail: null,
        gallery: ['507f1f77bcf86cd799439022'],
        seo: { ogImage: null },
      },
    }),
  );
  await page.goto('/kho-giao-dien/linen-studio');
  await expect(page.getByText('Ảnh giao diện đang được cập nhật', { exact: true })).toBeVisible();
  await expect(page.getByRole('img', { name: /^Linen Studio — ảnh/ })).toHaveCount(0);
});

test('catalog shows loading, empty and unavailable states with retry', async ({ page }) => {
  let finishLoading: (() => void) | undefined;
  const loading = new Promise<void>((resolve) => {
    finishLoading = resolve;
  });
  await page.route('**/themes?*', async (route) => {
    await loading;
    await route.fulfill({
      json: { items: [], pagination: { total: 0, page: 1, limit: 9, totalPages: 0 } },
    });
  });
  await page.goto('/kho-giao-dien');
  await expect(page.getByRole('status', { name: 'Đang tải giao diện' })).toBeVisible();
  finishLoading?.();
  await expect(
    page.getByRole('heading', { name: 'Chưa có giao diện được xuất bản' }),
  ).toBeVisible();
  await page.route('**/themes?*', (route) =>
    route.fulfill({ status: 503, json: { message: 'Unavailable' } }),
  );
  await page.reload();
  await expect(page.getByText('Chưa thể tải giao diện', { exact: true })).toBeVisible();
  await page.route('**/themes?*', (route) => route.fulfill({ json: collection }));
  await page.getByRole('button', { name: 'Thử lại' }).click();
  await expect(page.getByRole('heading', { name: 'Linen Studio' })).toBeVisible();
});

test('detail gallery, order validation, failed submit and receipt work together', async ({
  page,
}) => {
  await page.goto('/kho-giao-dien/linen-studio');
  await expect(page.getByRole('heading', { name: 'Linen Studio', exact: true })).toBeVisible();
  await expect(
    page.getByRole('img', { name: 'Linen Studio — ảnh 1', exact: true }),
  ).toHaveAttribute('src', /\/test-thumbnail\.svg$/);
  await page.getByRole('button', { name: 'Xem ảnh 2' }).click();
  await expect(
    page.getByRole('img', { name: 'Linen Studio — ảnh 2', exact: true }),
  ).toHaveAttribute('src', /\/test-gallery\.svg$/);
  await expect(page.getByRole('button', { name: 'Xem ảnh 2' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await page.getByRole('button', { name: 'Đặt mua giao diện' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('button', { name: 'Gửi yêu cầu đặt mua' }).click();
  await expect(dialog.getByText('Email chưa đúng định dạng.')).toBeVisible();
  await dialog.getByRole('textbox', { name: 'Họ và tên' }).fill('Nguyễn An');
  await dialog.getByRole('textbox', { name: 'Email', exact: true }).fill('an@example.test');
  await dialog.getByRole('textbox', { name: 'Số điện thoại' }).fill('0901234567');
  await dialog.getByRole('textbox', { name: 'Công ty' }).fill('  Linen  ');
  await dialog.getByRole('textbox', { name: 'Ngân sách dự kiến' }).fill('5000000');
  await dialog.getByRole('combobox', { name: 'Thời gian triển khai' }).click();
  await page.getByRole('option', { name: 'Trong 2–4 tuần' }).click();
  await dialog
    .getByRole('textbox', { name: 'Chia sẻ thêm về nhu cầu' })
    .fill('  Tôi cần tùy chỉnh trang sản phẩm.  ');
  await page.route('**/order-requests', (route) =>
    route.fulfill({ status: 503, json: { message: 'Unavailable' } }),
  );
  await dialog.getByRole('button', { name: 'Gửi yêu cầu đặt mua' }).click();
  await expect(dialog.getByRole('alert')).toContainText('Thông tin của bạn vẫn được giữ lại');
  await expect(dialog.getByRole('textbox', { name: 'Họ và tên' })).toHaveValue('Nguyễn An');

  // An accepted response without a reference code must not show an order confirmation.
  await page.route('**/order-requests', (route) =>
    route.fulfill({ status: 201, json: { _id: '507f1f77bcf86cd799439013', status: 'new' } }),
  );
  await dialog.getByRole('button', { name: 'Gửi yêu cầu đặt mua' }).click();
  await expect(dialog.getByRole('alert')).toBeVisible();
  await expect(dialog.getByRole('heading', { name: 'Yêu cầu đã được gửi' })).toHaveCount(0);
  await expect(dialog.getByRole('textbox', { name: 'Họ và tên' })).toHaveValue('Nguyễn An');

  let finishSubmission!: () => void;
  const submission = new Promise<void>((resolve) => {
    finishSubmission = resolve;
  });
  let submitted = 0;
  await page.route('**/order-requests', async (route) => {
    submitted += 1;
    expect(route.request().method()).toBe('POST');
    expect(route.request().headers()['content-type']).toContain('application/json');
    expect(route.request().postDataJSON()).toEqual({
      customer: {
        name: 'Nguyễn An',
        email: 'an@example.test',
        phone: '0901234567',
        company: 'Linen',
      },
      themeId: theme._id,
      budget: 5000000,
      timeline: '2-4-weeks',
      message: 'Tôi cần tùy chỉnh trang sản phẩm.',
      source: 'theme_detail',
    });
    await submission;
    await route.fulfill({
      status: 201,
      json: {
        _id: '507f1f77bcf86cd799439013',
        code: 'REQ-20261207-0001',
        status: 'new',
        createdAt: '2026-12-07T00:00:00.000Z',
      },
    });
  });
  await dialog.getByRole('button', { name: 'Gửi yêu cầu đặt mua' }).click();
  try {
    await expect(dialog.getByRole('form')).toHaveAttribute('aria-busy', 'true');
    await expect(dialog.getByRole('button', { name: 'Đang gửi yêu cầu...' })).toBeDisabled();
    await expect(dialog.getByRole('textbox', { name: 'Email', exact: true })).toBeDisabled();
    expect(submitted).toBe(1);
  } finally {
    finishSubmission();
  }
  await expect(dialog.getByRole('heading', { name: 'Yêu cầu đã được gửi' })).toBeVisible();
  await expect(dialog.getByText('REQ-20261207-0001')).toBeVisible();
  expect(submitted).toBe(1);
  await dialog.getByRole('button', { name: 'Gửi yêu cầu khác' }).click();
  await expect(dialog.getByRole('textbox', { name: 'Họ và tên' })).toHaveValue('');
  await expect(dialog.getByRole('textbox', { name: 'Chia sẻ thêm về nhu cầu' })).toHaveValue('');
});

test('contact keeps input after rate limits and clears after confirmed success', async ({
  page,
}) => {
  await page.goto('/lien-he');
  const form = page.getByRole('form', { name: 'Liên hệ tư vấn' });
  await form.getByRole('button', { name: 'Gửi yêu cầu tư vấn' }).click();
  await expect(form.getByText('Email chưa đúng định dạng.')).toBeVisible();
  await form.getByRole('textbox', { name: 'Họ và tên' }).fill('Nguyễn An');
  await form.getByRole('textbox', { name: 'Email', exact: true }).fill('an@example.test');
  await form.getByRole('textbox', { name: 'Số điện thoại' }).fill('0901234567');
  await form.getByRole('textbox', { name: 'Chủ đề' }).fill('Tư vấn website');
  let rateLimited = 0;
  await page.route('**/contact-requests', (route) => {
    rateLimited += 1;
    return route.fulfill({ status: 429, json: {} });
  });
  await form.getByRole('textbox', { name: 'Nội dung' }).fill('a'.repeat(4001));
  await form.getByRole('button', { name: 'Gửi yêu cầu tư vấn' }).click();
  await expect(form.getByText('Tối đa 4.000 ký tự.')).toBeVisible();
  expect(rateLimited).toBe(0);
  await form
    .getByRole('textbox', { name: 'Nội dung' })
    .fill('Tôi muốn triển khai website cho cửa hàng thời trang.');
  await form.getByRole('button', { name: 'Gửi yêu cầu tư vấn' }).click();
  await expect(form.getByRole('alert')).toContainText('Bạn đã gửi quá nhiều yêu cầu');
  await expect(form.getByRole('textbox', { name: 'Nội dung' })).not.toHaveValue('');
  expect(rateLimited).toBe(1);

  let finishSubmission!: () => void;
  const submission = new Promise<void>((resolve) => {
    finishSubmission = resolve;
  });
  let submitted = 0;
  await page.route('**/contact-requests', async (route) => {
    submitted += 1;
    expect(route.request().method()).toBe('POST');
    expect(route.request().postDataJSON()).toEqual({
      name: 'Nguyễn An',
      email: 'an@example.test',
      phone: '0901234567',
      subject: 'Tư vấn website',
      message: 'Tôi muốn triển khai website cho cửa hàng thời trang.',
    });
    await submission;
    await route.fulfill({
      status: 201,
      json: {
        _id: '507f1f77bcf86cd799439014',
        status: 'new',
        createdAt: '2026-12-07T00:00:00.000Z',
      },
    });
  });
  await form.getByRole('button', { name: 'Gửi yêu cầu tư vấn' }).click();
  try {
    await expect(form).toHaveAttribute('aria-busy', 'true');
    await expect(form.getByRole('button', { name: 'Đang gửi yêu cầu...' })).toBeDisabled();
    await expect(form.getByRole('textbox', { name: 'Email', exact: true })).toBeDisabled();
    expect(submitted).toBe(1);
  } finally {
    finishSubmission();
  }
  await expect(page.getByRole('heading', { name: 'Yêu cầu đã được gửi' })).toBeVisible();
  expect(submitted).toBe(1);
  await page.getByRole('button', { name: 'Gửi yêu cầu khác' }).click();
  await expect(page.getByRole('textbox', { name: 'Họ và tên' })).toHaveValue('');
});

test('preview has no shop chrome, uses real iframe widths and keeps navigation inside the iframe', async ({
  page,
}) => {
  await page.goto('/xem-truoc/linen-studio');
  await expect(page.getByRole('heading', { name: 'Linen Studio', exact: true })).toBeVisible();
  await expect(page.getByRole('banner')).toHaveCount(0);
  await expect(page.getByRole('contentinfo')).toHaveCount(0);
  const frame = page.locator('iframe');
  await expect(frame).toHaveAttribute('width', '1440');
  await expect
    .poll(() =>
      page
        .frameLocator('iframe')
        .locator('html')
        .evaluate(() => window.innerWidth),
    )
    .toBe(1440);
  await page.getByRole('button', { name: 'Máy tính bảng 768px' }).click();
  await expect(frame).toHaveAttribute('width', '768');
  await expect
    .poll(() =>
      page
        .frameLocator('iframe')
        .locator('html')
        .evaluate(() => window.innerWidth),
    )
    .toBe(768);
  await page.getByRole('button', { name: 'Điện thoại 390px' }).click();
  await expect(frame).toHaveAttribute('width', '390');
  await expect
    .poll(() =>
      page
        .frameLocator('iframe')
        .locator('html')
        .evaluate(() => window.innerWidth),
    )
    .toBe(390);
  await page.frameLocator('iframe').getByRole('link', { name: 'Bộ sưu tập' }).click();
  await expect(page).toHaveURL('/xem-truoc/linen-studio');
  await expect(page.getByRole('link', { name: 'Mở demo' })).toHaveAttribute('target', '_blank');
});

test('missing or recursive demos show an unavailable state without nested iframes', async ({
  page,
}) => {
  await page.route('**/themes/linen-studio', (route) =>
    route.fulfill({ json: { ...theme, demoUrl: '/xem-truoc/linen-studio' } }),
  );
  await page.goto('/xem-truoc/linen-studio');
  await expect(page.getByRole('heading', { name: 'Bản demo đang được cập nhật' })).toBeVisible();
  await expect(page.locator('iframe')).toHaveCount(0);
});

test('unavailable settings and details still render useful public pages', async ({ page }) => {
  await page.route('**/settings/public', (route) => route.fulfill({ status: 503, json: {} }));
  await page.goto('/lien-he');
  await expect(page.getByRole('form', { name: 'Liên hệ tư vấn' })).toBeVisible();
  await expect(page.getByText('Thông tin liên hệ đang tạm gián đoạn')).toBeVisible();
  await page.route('**/themes/missing', (route) => route.fulfill({ status: 404, json: {} }));
  await page.goto('/kho-giao-dien/missing');
  await expect(page.getByRole('heading', { name: 'Không tìm thấy giao diện' })).toBeVisible();
});

test('mobile navigation, catalog and contact form fit a phone viewport', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await expect(page.getByRole('heading', { name: /tìm giao diện phù hợp/i })).toBeVisible();
  await page.getByRole('button', { name: 'Mở menu' }).click();
  await page
    .getByRole('navigation', { name: 'Điều hướng di động' })
    .getByRole('link', { name: 'Kho giao diện' })
    .click();
  await expect(page.getByRole('heading', { name: 'Linen Studio' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
  await page.goto('/lien-he');
  await expect(page.getByRole('textbox', { name: 'Họ và tên' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
});
