import { expect, test, type Page, type Request } from '@playwright/test';
import {
  ACCESS_TOKEN_COOKIE,
  ACCESS_TOKEN_STORAGE_KEY,
} from '../src/features/admin/application/auth-config';
import type { MediaReference } from '../src/shared/domain/media';

const token = `media.${Buffer.from(JSON.stringify({ exp: Math.floor(Date.now() / 1000) + 900 })).toString('base64url')}.signature`;
const image = {
  _id: '674000000000000000000010',
  url: 'https://cdn.example.test/media-existing.png',
  type: 'image' as const,
  mimeType: 'image/png',
  size: 0,
};
const png = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aRZkAAAAASUVORK5CYII=',
  'base64',
);
const theme = {
  _id: '674000000000000000000001',
  name: 'Media Store',
  slug: 'media-store',
  status: 'published',
  price: 1000000,
  categoryIds: [],
  thumbnail: image as MediaReference | null,
  gallery: [
    { ...image, _id: '674000000000000000000011', url: '/media-gallery.png' },
  ] as MediaReference[],
  seo: { title: 'Share this store', ogImage: image as MediaReference | null },
};

async function images(page: Page) {
  await page.route('**/media-*.png', (route) =>
    route.fulfill({ contentType: 'image/png', body: png }),
  );
}

async function adminApi(
  page: Page,
  permissions = ['theme:read', 'theme:create', 'theme:update', 'media:manage'],
) {
  await images(page);
  const api = {
    theme: structuredClone(theme),
    uploadStatus: 201,
    saveStatus: 200,
    uploadGate: undefined as Promise<void> | undefined,
    uploads: [] as Request[],
    uploaded: [] as (typeof image)[],
    saves: [] as { method: string; body: Record<string, unknown> }[],
  };
  await page
    .context()
    .addCookies([
      { name: ACCESS_TOKEN_COOKIE, value: token, domain: 'localhost', path: '/', sameSite: 'Lax' },
    ]);
  await page.addInitScript(({ key, value }) => localStorage.setItem(key, value), {
    key: ACCESS_TOKEN_STORAGE_KEY,
    value: token,
  });
  await page.route('**/api/v1/**', async (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname.replace('/api/v1', '');
    const respond = (data: unknown, status = 200) => route.fulfill({ status, json: { data } });
    if (path === '/admin/me')
      return respond({ email: 'media@example.test', roles: ['admin'], permissions });
    if (path === '/categories') return respond([]);
    if (path === '/admin/media/upload') {
      api.uploads.push(request);
      await api.uploadGate;
      if (api.uploadStatus >= 400)
        return route.fulfill({
          status: api.uploadStatus,
          json: { message: 'File uploads require R2 configuration; send JSON metadata' },
        });
      const uploaded = {
        ...image,
        _id: String(100 + api.uploads.length).padStart(24, '0'),
        url: `https://cdn.example.test/media-upload-${api.uploads.length}.png`,
      };
      api.uploaded.push(uploaded);
      return respond(uploaded, 201);
    }
    if (path === '/admin/themes' && request.method() === 'GET')
      return respond({
        items: [api.theme],
        pagination: { page: 1, limit: 10, total: 1, totalPages: 1 },
      });
    if (path.startsWith('/admin/themes') && ['POST', 'PATCH'].includes(request.method())) {
      const body = request.postDataJSON() as Record<string, unknown>;
      api.saves.push({ method: request.method(), body });
      if (api.saveStatus >= 400)
        return route.fulfill({ status: api.saveStatus, json: { message: 'Slug đã tồn tại.' } });
      Object.assign(api.theme, body);
      return respond(api.theme);
    }
    return route.fulfill({ status: 404, json: { message: `Unexpected endpoint: ${path}` } });
  });
  return api;
}

test('published cards and detail render resolved media, legacy URLs, and missing image fallbacks', async ({
  page,
}) => {
  await images(page);
  const items = [
    theme,
    {
      ...theme,
      _id: '674000000000000000000002',
      slug: 'missing-image',
      name: 'Missing image',
      thumbnail: image._id,
    },
  ];
  await page.route('**/api/v1/**', (route) => {
    const path = new URL(route.request().url()).pathname.replace('/api/v1', '');
    const data =
      path === '/themes'
        ? { items, pagination: { page: 1, limit: 9, total: 2, totalPages: 1 } }
        : path === '/themes/media-store'
          ? { ...theme, gallery: [...theme.gallery, '/media-legacy.png'], seo: { ogImage: image } }
          : path === '/settings/public'
            ? { siteName: 'Media Shop' }
            : [];
    return route.fulfill({ json: data });
  });
  await page.goto('/kho-giao-dien');
  await expect(page.getByRole('img', { name: 'Giao diện Media Store' })).toHaveAttribute(
    'src',
    image.url,
  );
  await expect(
    page
      .getByRole('article')
      .filter({ hasText: 'Missing image' })
      .getByText('Ảnh giao diện đang được cập nhật'),
  ).toBeVisible();
  await page.goto('/kho-giao-dien/media-store');
  await expect(page.getByRole('img', { name: 'Media Store — ảnh 1', exact: true })).toHaveAttribute(
    'src',
    image.url,
  );
  await page.getByRole('button', { name: 'Xem ảnh 2', exact: true }).click();
  await expect(page.getByRole('img', { name: 'Media Store — ảnh 2', exact: true })).toHaveAttribute(
    'src',
    /\/media-gallery\.png$/,
  );
  await page.getByRole('button', { name: 'Xem ảnh 3', exact: true }).click();
  await expect(page.getByRole('img', { name: 'Media Store — ảnh 3', exact: true })).toHaveAttribute(
    'src',
    /\/media-legacy\.png$/,
  );
});

test('create uploads a multipart thumbnail and URL gallery/share images, then saves only IDs', async ({
  page,
}) => {
  const api = await adminApi(page);
  await page.goto('/quan-tri/themes');
  await page.getByRole('button', { name: 'Tạo giao diện', exact: true }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel(/^Tên giao diện/).fill('New Media Store');
  await dialog.getByLabel(/^Slug/).fill('new-media-store');
  let release!: () => void;
  api.uploadGate = new Promise<void>((resolve) => {
    release = resolve;
  });
  await dialog
    .getByLabel('Chọn tệp ảnh')
    .setInputFiles({ name: 'store.png', mimeType: 'image/png', buffer: png });
  await expect(dialog.getByRole('status')).toHaveText('Đang tải ảnh…');
  await expect(dialog.getByRole('button', { name: 'Đang tải ảnh…' })).toBeDisabled();
  release();
  await expect(dialog.getByRole('img', { name: 'Ảnh đại diện 1' })).toHaveAttribute(
    'src',
    'https://cdn.example.test/media-upload-1.png',
  );
  const upload = api.uploads[0];
  expect(upload.headers().authorization).toBe(`Bearer ${token}`);
  expect(upload.headers()['content-type']).toMatch(/^multipart\/form-data; boundary=/);
  expect(upload.postDataBuffer()?.toString()).toContain('name="file"; filename="store.png"');
  expect(upload.postDataBuffer()?.toString()).toContain('name="type"\r\n\r\nimage');

  await dialog.getByRole('tab', { name: 'Dùng URL ảnh' }).click();
  await dialog.getByLabel('URL ảnh').fill('https://cdn.example.test/media-source.png');
  await dialog.getByLabel('Tên tệp ảnh').fill('source.png');
  for (const target of ['Bộ sưu tập ảnh', 'Ảnh chia sẻ']) {
    await dialog.getByRole('combobox', { name: 'Dùng ảnh cho' }).click();
    await page.getByRole('option', { name: target, exact: true }).click();
    await dialog.getByRole('button', { name: 'Thêm ảnh từ URL' }).click();
    await expect(dialog.getByRole('img', { name: `${target} 1` })).toBeVisible();
  }
  await dialog.getByRole('button', { name: 'Lưu giao diện' }).click();
  await expect(dialog).toHaveCount(0);
  expect(api.saves[0]).toMatchObject({
    method: 'POST',
    body: {
      thumbnail: api.uploaded[0]._id,
      gallery: [api.uploaded[1]._id],
      seo: { ogImage: api.uploaded[2]._id },
    },
  });
  expect(api.uploads[1].postDataJSON()).toEqual({
    type: 'image',
    url: 'https://cdn.example.test/media-source.png',
    filename: 'source.png',
    originalName: 'source.png',
    mimeType: 'image/jpeg',
    size: 0,
  });
});

test('edit retains existing media through file failures and validates the JSON fallback before retry', async ({
  page,
}) => {
  const api = await adminApi(page);
  await page.goto('/quan-tri/themes');
  await page.getByRole('button', { name: 'Sửa giao diện Media Store' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('img', { name: 'Ảnh đại diện 1' })).toHaveAttribute(
    'src',
    image.url,
  );
  await dialog
    .getByLabel('Chọn tệp ảnh')
    .setInputFiles({ name: 'bad.svg', mimeType: 'image/svg+xml', buffer: Buffer.from('<svg/>') });
  await expect(dialog.getByRole('alert')).toContainText('Chọn ảnh JPEG');
  expect(api.uploads).toHaveLength(0);
  api.uploadStatus = 400;
  await dialog
    .getByLabel('Chọn tệp ảnh')
    .setInputFiles({ name: 'store.png', mimeType: 'image/png', buffer: png });
  await expect(dialog.getByRole('alert')).toContainText('File uploads require R2');
  await expect(dialog.getByRole('img', { name: 'Ảnh đại diện 1' })).toHaveAttribute(
    'src',
    image.url,
  );
  await dialog.getByRole('tab', { name: 'Dùng URL ảnh' }).click();
  await dialog.getByLabel('URL ảnh').fill('javascript:alert(1)');
  await dialog.getByLabel('Tên tệp ảnh').fill('store.jpg');
  await dialog.getByRole('button', { name: 'Thêm ảnh từ URL' }).click();
  await expect(dialog.getByText('Nhập URL http(s) hoặc đường dẫn bắt đầu bằng /.')).toBeVisible();
  expect(api.uploads).toHaveLength(1);
  api.uploadStatus = 201;
  await dialog.getByLabel('URL ảnh').fill('/media-external.png');
  await dialog.getByLabel('URL ảnh').press('Enter');
  await expect(dialog.getByRole('img', { name: 'Ảnh đại diện 1' })).toHaveAttribute(
    'src',
    'https://cdn.example.test/media-upload-2.png',
  );
  expect(api.saves).toHaveLength(0);
  await dialog.getByRole('button', { name: 'Lưu giao diện' }).click();
  await expect(dialog).toHaveCount(0);
  expect(api.saves[0]).toMatchObject({ method: 'PATCH', body: { thumbnail: api.uploaded[0]._id } });
  expect(api.saves[0].body).not.toHaveProperty('gallery');
  expect(api.saves[0].body).not.toHaveProperty('seo');
});

test('users without media:manage keep previews and save unrelated edits without rewriting legacy media', async ({
  page,
}) => {
  const api = await adminApi(page, ['theme:read', 'theme:update']);
  api.theme.gallery = ['/media-legacy.png', image._id];
  api.theme.seo.ogImage = '/media-legacy.png';
  await page.goto('/quan-tri/themes');
  await page.getByRole('button', { name: 'Sửa giao diện Media Store' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('img', { name: 'Ảnh đại diện 1' })).toBeVisible();
  await expect(dialog.getByRole('tab', { name: 'Tải tệp ảnh' })).toHaveCount(0);
  await expect(dialog.getByRole('button', { name: 'Thêm ảnh từ URL' })).toHaveCount(0);
  await dialog.getByLabel('Mô tả ngắn').fill('Updated description');
  await dialog.getByRole('button', { name: 'Lưu giao diện' }).click();
  await expect(dialog).toHaveCount(0);
  expect(api.uploads).toHaveLength(0);
  for (const key of ['thumbnail', 'gallery', 'seo'])
    expect(api.saves[0].body).not.toHaveProperty(key);
});

test('gallery edits retain existing IDs and require explicit removal of legacy URLs', async ({
  page,
}) => {
  const api = await adminApi(page);
  api.theme.gallery = ['/media-legacy.png', image, '674000000000000000000012'];
  await page.goto('/quan-tri/themes');
  await page.getByRole('button', { name: 'Sửa giao diện Media Store' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('combobox', { name: 'Dùng ảnh cho' }).click();
  await page.getByRole('option', { name: 'Bộ sưu tập ảnh', exact: true }).click();
  await dialog
    .getByLabel('Chọn tệp ảnh')
    .setInputFiles({ name: 'store.png', mimeType: 'image/png', buffer: png });
  await expect(
    dialog.getByText('Xóa hoặc thay thế ảnh URL cũ trước khi lưu bộ sưu tập.'),
  ).toBeVisible();
  await dialog.getByRole('button', { name: 'Lưu giao diện' }).click();
  expect(api.saves).toHaveLength(0);
  await dialog.getByRole('button', { name: 'Xóa Bộ sưu tập ảnh 1' }).click();
  await dialog.getByRole('combobox', { name: 'Dùng ảnh cho' }).click();
  await page.getByRole('option', { name: 'Ảnh chia sẻ', exact: true }).click();
  await dialog
    .getByLabel('Chọn tệp ảnh')
    .setInputFiles({ name: 'share.png', mimeType: 'image/png', buffer: png });
  await expect(dialog.getByRole('img', { name: 'Ảnh chia sẻ 1' })).toHaveAttribute(
    'src',
    'https://cdn.example.test/media-upload-2.png',
  );
  await dialog.getByRole('button', { name: 'Lưu giao diện' }).click();
  await expect(dialog).toHaveCount(0);
  expect(api.saves[0].body.gallery).toEqual([
    image._id,
    '674000000000000000000012',
    api.uploaded[0]._id,
  ]);
  expect(api.saves[0].body.seo).toEqual({
    title: 'Share this store',
    ogImage: api.uploaded[1]._id,
  });
});

test('removing media clears references and preserves SEO text', async ({ page }) => {
  const api = await adminApi(page);
  await page.goto('/quan-tri/themes');
  await page.getByRole('button', { name: 'Sửa giao diện Media Store' }).click();
  const dialog = page.getByRole('dialog');
  for (const label of ['Ảnh đại diện', 'Bộ sưu tập ảnh', 'Ảnh chia sẻ']) {
    await dialog.getByRole('button', { name: `Xóa ${label} 1`, exact: true }).click();
  }
  await dialog.getByRole('button', { name: 'Lưu giao diện' }).click();
  await expect(dialog).toHaveCount(0);
  expect(api.saves[0].body).toMatchObject({
    thumbnail: null,
    gallery: [],
    seo: { title: 'Share this store', ogImage: null },
  });
  expect(api.uploads).toHaveLength(0);
});

test('failed theme saves retain uploaded previews and IDs for retry', async ({ page }) => {
  const api = await adminApi(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/quan-tri/themes');
  await page.getByRole('button', { name: 'Sửa giao diện Media Store' }).click();
  const dialog = page.getByRole('dialog');
  await dialog
    .getByLabel('Chọn tệp ảnh')
    .setInputFiles({ name: 'store.png', mimeType: 'image/png', buffer: png });
  const thumbnail = dialog.getByRole('img', { name: 'Ảnh đại diện 1', exact: true });
  await expect(thumbnail).toHaveAttribute('src', 'https://cdn.example.test/media-upload-1.png');
  await expect(thumbnail).toHaveJSProperty('naturalWidth', 1);
  api.saveStatus = 409;
  await dialog.getByRole('button', { name: 'Lưu giao diện' }).click();
  await expect(dialog.getByRole('alert')).toHaveText('Slug đã tồn tại.');
  await expect(thumbnail).toHaveAttribute('src', 'https://cdn.example.test/media-upload-1.png');
  api.saveStatus = 200;
  await dialog.getByRole('button', { name: 'Lưu giao diện' }).click();
  await expect(dialog).toHaveCount(0);
  expect(api.saves).toHaveLength(2);
  expect(api.saves[1].body.thumbnail).toBe(api.uploaded[0]._id);
  expect(api.uploads).toHaveLength(1);
});
