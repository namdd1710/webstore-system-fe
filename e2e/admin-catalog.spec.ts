import { expect, test, type Page } from '@playwright/test';
import {
  ACCESS_TOKEN_COOKIE,
  ACCESS_TOKEN_STORAGE_KEY,
} from '../src/features/admin/application/auth-config';

const accessToken = `catalog.${Buffer.from(JSON.stringify({ exp: Math.floor(Date.now() / 1000) + 900 })).toString('base64url')}.signature`;
const categoryId = '674000000000000000000001';
const themeId = '674000000000000000000002';
const themePermissions = [
  'theme:read',
  'theme:create',
  'theme:update',
  'theme:delete',
  'theme:publish',
];
const category = {
  _id: categoryId,
  name: 'Thương mại điện tử',
  slug: 'thuong-mai-dien-tu',
  description: 'Danh mục cửa hàng',
  order: 3,
  status: 'active',
  themeCount: 1,
};
const theme = {
  _id: themeId,
  name: 'Minimal Store',
  slug: 'minimal-store',
  shortDescription: 'Cửa hàng tối giản',
  price: 1200000,
  currency: 'VND',
  status: 'draft',
  categoryIds: [categoryId] as (string | { _id: string; name: string })[],
  demoUrl: '/demo/store',
  demoType: 'internal',
};

async function installSession(page: Page) {
  await page.context().addCookies([
    {
      name: ACCESS_TOKEN_COOKIE,
      value: accessToken,
      domain: 'localhost',
      path: '/',
      sameSite: 'Lax',
    },
  ]);
  await page.addInitScript(({ key, token }) => localStorage.setItem(key, token), {
    key: ACCESS_TOKEN_STORAGE_KEY,
    token: accessToken,
  });
}

async function mockCatalog(page: Page) {
  const api = {
    me: {
      email: 'catalog@example.com',
      roles: ['admin'],
      permissions: [...themePermissions, 'category:manage'],
    },
    themes: [{ ...theme }],
    categories: [{ ...category }],
    themeListStatus: 200,
    categoryListStatus: 200,
    saveStatus: 200,
    publishStatus: 200,
    deleteStatus: 204,
    themeGate: undefined as Promise<void> | undefined,
    requests: [] as {
      path: string;
      method: string;
      authorization?: string;
      body?: Record<string, unknown>;
    }[],
  };
  await page.route('**/api/v1/**', async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const path = url.pathname.replace('/api/v1', '');
    const method = request.method();
    const body = request.postData()
      ? (request.postDataJSON() as Record<string, unknown>)
      : undefined;
    api.requests.push({ path, method, body, authorization: request.headers().authorization });
    const respond = (data: unknown, status = 200) =>
      route.fulfill({ status, json: status >= 400 ? { message: data } : { data } });

    if (path === '/admin/me') return respond(api.me);
    if (path === '/admin/themes' && method === 'GET') {
      await api.themeGate;
      if (api.themeListStatus >= 400)
        return respond('Không tải được dữ liệu.', api.themeListStatus);
      const pageNumber = Number(url.searchParams.get('page') ?? 1);
      const limit = Number(url.searchParams.get('limit') ?? 10);
      return respond({
        items: api.themes.slice((pageNumber - 1) * limit, pageNumber * limit),
        pagination: {
          page: pageNumber,
          limit,
          total: api.themes.length,
          totalPages: Math.ceil(api.themes.length / limit),
        },
      });
    }
    if ((path === '/admin/categories' || path === '/categories') && method === 'GET') {
      if (api.categoryListStatus >= 400)
        return respond('Không tải được dữ liệu.', api.categoryListStatus);
      return respond(
        path === '/categories'
          ? api.categories.filter((item) => item.status === 'active')
          : api.categories,
      );
    }
    if (path.endsWith('/publish')) {
      if (api.publishStatus >= 400) return respond('Không thể xuất bản.', api.publishStatus);
      const item = api.themes.find((item) => path === `/admin/themes/${item._id}/publish`)!;
      item.status = 'published';
      return respond(item);
    }
    if (path.startsWith('/admin/themes') || path.startsWith('/admin/categories')) {
      if (method === 'DELETE' && api.deleteStatus >= 400)
        return respond('Không thể xóa mục đang được sử dụng.', api.deleteStatus);
      if (['POST', 'PATCH'].includes(method) && api.saveStatus >= 400)
        return respond('Slug đã tồn tại.', api.saveStatus);
      if (path.startsWith('/admin/themes')) {
        if (method === 'POST') {
          const created = { ...theme, ...body, _id: '674000000000000000000003' };
          api.themes.unshift(created);
          return respond(created, 201);
        }
        const index = api.themes.findIndex((item) => path === `/admin/themes/${item._id}`);
        if (method === 'PATCH') {
          Object.assign(api.themes[index], body);
          return respond(api.themes[index]);
        }
        if (method === 'DELETE') api.themes.splice(index, 1);
      } else {
        if (method === 'POST') {
          const created = { ...category, ...body, _id: '674000000000000000000004', themeCount: 0 };
          api.categories.push(created);
          return respond(created, 201);
        }
        const index = api.categories.findIndex((item) => path === `/admin/categories/${item._id}`);
        if (method === 'PATCH') {
          Object.assign(api.categories[index], body);
          return respond(api.categories[index]);
        }
        if (method === 'DELETE') api.categories.splice(index, 1);
      }
      if (method === 'DELETE') return route.fulfill({ status: 204 });
    }
    return respond('Unexpected test endpoint', 404);
  });
  await installSession(page);
  return api;
}

test('themes validate, create, publish, edit published content, retain failed saves and delete', async ({
  page,
}) => {
  const api = await mockCatalog(page);
  await page.goto('/quan-tri/themes');
  await expect(page.getByRole('row', { name: /Minimal Store/ })).toBeVisible();
  await page.getByRole('button', { name: 'Tạo giao diện', exact: true }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('button', { name: 'Lưu giao diện' }).click();
  await expect(dialog.getByText('Vui lòng nhập tên giao diện.')).toBeVisible();
  await dialog.getByLabel(/^Tên giao diện/).fill('  Modern Shop  ');
  await dialog.getByLabel(/^Slug/).fill('MODERN-SHOP');
  await dialog.getByLabel('Mô tả ngắn').fill('Giao diện mới');
  await dialog.getByLabel(/^Giá/).fill('-1');
  await dialog.getByLabel('URL demo').fill('javascript:alert(1)');
  await dialog.getByRole('button', { name: 'Lưu giao diện' }).click();
  await expect(dialog.getByText('Giá không được âm.')).toBeVisible();
  await expect(dialog.getByText(/Nhập đường dẫn bắt đầu/)).toBeVisible();
  expect(api.requests.filter((item) => item.method === 'POST')).toHaveLength(0);
  await dialog.getByLabel(/^Giá/).fill('1500000.5');
  await dialog.getByLabel('URL demo').fill('https://demo.example.com/shop');
  await dialog.getByRole('combobox', { name: 'Danh mục' }).click();
  await page.getByRole('option', { name: category.name }).click();
  await page.keyboard.press('Escape');
  await dialog.getByRole('button', { name: 'Lưu giao diện' }).click();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByRole('row', { name: /Modern Shop/ })).toBeVisible();
  expect(
    api.requests.find((item) => item.path === '/admin/themes' && item.method === 'POST')?.body,
  ).toEqual({
    name: 'Modern Shop',
    slug: 'modern-shop',
    shortDescription: 'Giao diện mới',
    price: 1500000.5,
    categoryIds: [categoryId],
    demoUrl: 'https://demo.example.com/shop',
    demoType: 'external',
    status: 'draft',
  });

  await page.getByRole('button', { name: 'Xuất bản giao diện Modern Shop', exact: true }).click();
  await expect(page.getByRole('row', { name: /Modern Shop/ })).toContainText('Đã xuất bản');
  expect(
    api.requests.filter((item) => item.path.endsWith('/publish')).map((item) => item.method),
  ).toEqual(['POST']);
  await page.getByRole('button', { name: 'Sửa giao diện Modern Shop', exact: true }).click();
  await expect(dialog.getByRole('combobox', { name: /Trạng thái/ })).toContainText('Đã xuất bản');
  await dialog.getByLabel(/^Giá/).fill('1800000');
  api.saveStatus = 409;
  await dialog.getByRole('button', { name: 'Lưu giao diện' }).click();
  await expect(dialog.getByRole('alert')).toHaveText('Slug đã tồn tại.');
  await expect(dialog.getByLabel(/^Giá/)).toHaveValue('1800000');
  api.saveStatus = 200;
  await dialog.getByRole('button', { name: 'Lưu giao diện' }).click();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByRole('row', { name: /Modern Shop/ })).toContainText('1.800.000');
  const patches = api.requests.filter((item) => item.method === 'PATCH');
  expect(patches).toHaveLength(2);
  expect(patches[1].body).not.toHaveProperty('status');
  expect(patches[1].body?.categoryIds).toEqual([categoryId]);
  await expect(page.getByRole('row', { name: /Modern Shop/ })).toContainText('Đã xuất bản');

  await page.getByRole('button', { name: 'Xóa giao diện Modern Shop', exact: true }).click();
  await dialog.getByRole('button', { name: 'Hủy', exact: true }).click();
  expect(api.requests.filter((item) => item.method === 'DELETE')).toHaveLength(0);
  await page.getByRole('button', { name: 'Xóa giao diện Modern Shop', exact: true }).click();
  await dialog.getByRole('button', { name: 'Xác nhận xóa' }).click();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByRole('row', { name: /Modern Shop/ })).toHaveCount(0);
  expect(
    api.requests
      .filter((item) => item.path.startsWith('/admin/'))
      .every((item) => item.authorization === `Bearer ${accessToken}`),
  ).toBe(true);
});

test('categories validate order, create, edit, and keep deletion errors retryable', async ({
  page,
}) => {
  const api = await mockCatalog(page);
  api.me.permissions = ['category:manage'];
  await page.goto('/quan-tri/danh-muc');
  await page.getByRole('button', { name: 'Tạo danh mục', exact: true }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('button', { name: 'Lưu danh mục' }).click();
  await expect(dialog.getByText('Vui lòng nhập tên danh mục.')).toBeVisible();
  await dialog.getByLabel(/^Tên danh mục/).fill('Landing Page');
  await dialog.getByLabel(/^Slug/).fill('landing-page');
  await dialog.getByLabel('Mô tả', { exact: true }).fill('Dành cho chiến dịch');
  await dialog.getByLabel(/^Thứ tự/).fill('1.5');
  await dialog.getByRole('button', { name: 'Lưu danh mục' }).click();
  await expect(dialog.getByText('Thứ tự phải là số nguyên.')).toBeVisible();
  await dialog.getByLabel(/^Thứ tự/).fill('1');
  await dialog.getByRole('button', { name: 'Lưu danh mục' }).click();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByRole('row', { name: /Landing Page/ })).toBeVisible();
  expect(api.requests.find((item) => item.method === 'POST')?.body).toEqual({
    name: 'Landing Page',
    slug: 'landing-page',
    description: 'Dành cho chiến dịch',
    order: 1,
  });
  await expect(page.getByRole('table').getByRole('row').nth(1)).toContainText('Landing Page');
  await page.getByRole('button', { name: 'Sửa danh mục Landing Page', exact: true }).click();
  await expect(dialog.getByLabel(/^Thứ tự/)).toHaveValue('1');
  await dialog.getByLabel('Mô tả', { exact: true }).fill('Nội dung cập nhật');
  await dialog.getByLabel(/^Thứ tự/).fill('8');
  await dialog.getByRole('button', { name: 'Lưu danh mục' }).click();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByRole('row', { name: /Landing Page/ })).toContainText('Nội dung cập nhật');
  expect(api.requests.find((item) => item.method === 'PATCH')?.body?.order).toBe(8);
  await page.getByRole('button', { name: 'Xóa danh mục Landing Page', exact: true }).click();
  api.deleteStatus = 409;
  await dialog.getByRole('button', { name: 'Xác nhận xóa' }).click();
  await expect(dialog.getByRole('alert')).toHaveText('Không thể xóa mục đang được sử dụng.');
  api.deleteStatus = 204;
  await dialog.getByRole('button', { name: 'Xác nhận xóa' }).click();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByRole('row', { name: /Landing Page/ })).toHaveCount(0);
});

for (const permission of ['', 'theme:create', 'theme:update', 'theme:delete', 'theme:publish']) {
  test(`theme actions require their own permission (${permission || 'read only'})`, async ({
    page,
  }) => {
    const api = await mockCatalog(page);
    api.me.permissions = ['theme:read', ...(permission ? [permission] : [])];
    await page.goto('/quan-tri/themes');
    await expect(page.getByRole('table')).toBeVisible();
    for (const [required, label] of [
      ['theme:create', 'Tạo giao diện'],
      ['theme:update', 'Sửa giao diện Minimal Store'],
      ['theme:delete', 'Xóa giao diện Minimal Store'],
      ['theme:publish', 'Xuất bản giao diện Minimal Store'],
    ]) {
      await expect(page.getByRole('button', { name: label, exact: true })).toHaveCount(
        permission === required ? 1 : 0,
      );
    }
    if (permission === 'theme:create') {
      await page.getByRole('button', { name: 'Tạo giao diện', exact: true }).click();
      await expect(page.getByRole('combobox', { name: 'Danh mục' })).toBeEnabled();
      expect(api.requests.some((item) => item.path === '/categories')).toBe(true);
    }
    expect(api.requests.some((item) => item.path === '/admin/categories')).toBe(false);
  });
}

test('editing without category management preserves populated and inactive category references', async ({
  page,
}) => {
  const api = await mockCatalog(page);
  api.me.permissions = ['theme:read', 'theme:update'];
  api.categories[0].status = 'inactive';
  api.themes[0].categoryIds = [{ _id: categoryId, name: category.name }];
  await page.goto('/quan-tri/themes');
  await page.getByRole('button', { name: 'Sửa giao diện Minimal Store', exact: true }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('combobox', { name: 'Danh mục' })).toBeEnabled();
  await expect(dialog.getByRole('combobox', { name: 'Danh mục' })).toContainText(category.name);
  await dialog.getByLabel('Mô tả ngắn').fill('Nội dung mới');
  await dialog.getByRole('button', { name: 'Lưu giao diện' }).click();
  await expect(dialog).toHaveCount(0);
  expect(api.requests.find((item) => item.method === 'PATCH')?.body?.categoryIds).toEqual([
    categoryId,
  ]);
  expect(api.requests.some((item) => item.path === '/admin/categories')).toBe(false);
});

test('failed publishing can retry and status edits use the regular update endpoint', async ({
  page,
}) => {
  const api = await mockCatalog(page);
  api.publishStatus = 403;
  await page.goto('/quan-tri/themes');
  await page.getByRole('button', { name: 'Xuất bản giao diện Minimal Store', exact: true }).click();
  await expect(page.getByRole('main').getByRole('alert')).toHaveText('Không thể xuất bản.');
  await expect(page.getByRole('row', { name: /Minimal Store/ })).toContainText('Bản nháp');
  api.publishStatus = 200;
  await page.getByRole('button', { name: 'Xuất bản giao diện Minimal Store', exact: true }).click();
  await expect(page.getByRole('row', { name: /Minimal Store/ })).toContainText('Đã xuất bản');
  await page.getByRole('button', { name: 'Sửa giao diện Minimal Store', exact: true }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('combobox', { name: /Trạng thái/ }).click();
  await page.getByRole('option', { name: 'Lưu trữ', exact: true }).click();
  await dialog.getByRole('combobox', { name: 'Danh mục' }).click();
  await page.getByRole('option', { name: category.name }).click();
  await page.keyboard.press('Escape');
  await dialog.getByRole('button', { name: 'Lưu giao diện' }).click();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByRole('row', { name: /Minimal Store/ })).toContainText('Lưu trữ');
  expect(api.requests.find((item) => item.method === 'PATCH')?.body).toMatchObject({
    status: 'archived',
    categoryIds: [],
    demoUrl: '/demo/store',
    demoType: 'internal',
  });
});

test('direct routes without read/manage permissions do not request catalog data', async ({
  page,
}) => {
  const api = await mockCatalog(page);
  api.me.permissions = [];
  for (const [route, permission] of [
    ['themes', 'theme:read'],
    ['danh-muc', 'category:manage'],
  ]) {
    await page.goto(`/quan-tri/${route}`);
    await expect(page.getByRole('main').getByRole('alert')).toContainText(
      `Bạn cần quyền ${permission}`,
    );
    await expect(page.getByRole('table')).toHaveCount(0);
    await expect(page.getByRole('button', { name: /^Tạo / })).toHaveCount(0);
  }
  expect(api.requests.filter((item) => item.path !== '/admin/me')).toHaveLength(0);
});

test('theme list handles loading, empty, errors, retry and server pagination', async ({ page }) => {
  const api = await mockCatalog(page);
  let release!: () => void;
  api.themeGate = new Promise<void>((resolve) => {
    release = resolve;
  });
  api.themes = [];
  await page.goto('/quan-tri/themes');
  await expect(page.getByRole('status')).toContainText('Đang tải danh sách giao diện');
  release();
  await expect(page.getByRole('heading', { name: 'Chưa có giao diện' })).toBeVisible();
  api.themeListStatus = 500;
  await page.reload();
  await expect(page.getByRole('main').getByRole('alert')).toContainText('Không tải được giao diện');
  api.themeListStatus = 200;
  api.themes = Array.from({ length: 11 }, (_, index) => ({
    ...theme,
    _id: String(index).padStart(24, '0'),
    name: `Theme ${index + 1}`,
  }));
  await page.getByRole('button', { name: 'Thử lại' }).click();
  await expect(page.getByRole('row', { name: /Theme 1 / })).toBeVisible();
  await expect(page.getByRole('row', { name: /Theme 11 / })).toHaveCount(0);
  await page.getByRole('button', { name: 'Go to page 2', exact: true }).click();
  await expect(page.getByRole('row', { name: /Theme 11 / })).toBeVisible();
  await page.getByRole('button', { name: 'Xóa giao diện Theme 11', exact: true }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Xác nhận xóa' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.getByRole('row', { name: /Theme 1 / })).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Phân trang giao diện' })).toHaveCount(0);
});

test('super admin can manage empty categories, retry errors and use the form on mobile', async ({
  page,
}) => {
  const api = await mockCatalog(page);
  api.me.roles = ['super_admin'];
  api.me.permissions = [];
  api.categoryListStatus = 500;
  api.categories = [];
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/quan-tri/danh-muc');
  await expect(page.getByRole('main').getByRole('alert')).toContainText('Không tải được danh mục');
  api.categoryListStatus = 200;
  await page.getByRole('button', { name: 'Thử lại' }).click();
  await expect(page.getByRole('heading', { name: 'Chưa có danh mục' })).toBeVisible();
  await page.getByRole('button', { name: 'Tạo danh mục', exact: true }).click();
  await expect(page.getByRole('dialog').getByLabel(/^Tên danh mục/)).toBeVisible();
  await expect(
    page.getByRole('dialog').getByRole('button', { name: 'Lưu danh mục' }),
  ).toBeInViewport();
  await page.getByRole('dialog').getByRole('button', { name: 'Hủy', exact: true }).click();
  expect(api.requests.filter((item) => item.method !== 'GET')).toHaveLength(0);
});
