import { expect, test, type Page } from '@playwright/test';
import {
  ACCESS_TOKEN_COOKIE,
  ACCESS_TOKEN_STORAGE_KEY,
} from '../src/features/admin/application/auth-config';

const accessToken = `test.${Buffer.from(JSON.stringify({ exp: Math.floor(Date.now() / 1000) + 900 })).toString('base64url')}.signature`;
const permissions = [
  { _id: 'p-read', name: 'Xem giao diện', slug: 'theme:read', group: 'theme', order: 1 },
  { _id: 'p-update', name: 'Sửa giao diện', slug: 'theme:update', group: 'theme', order: 2 },
  { _id: 'p-dashboard', name: 'Xem tổng quan', slug: 'dashboard:read', group: 'system', order: 1 },
  { _id: 'p-extra', name: 'Xuất báo cáo', slug: 'report:export', group: 'reports', order: 1 },
];
const editor = {
  _id: 'role-editor',
  name: 'Editor',
  slug: 'editor',
  description: 'Biên tập nội dung',
  permissionIds: ['p-read'],
  isSystem: false,
  userCount: 2,
};

async function mockApi(page: Page) {
  const api = {
    me: {
      id: 'admin-1',
      email: 'admin@example.com',
      name: 'Admin',
      roles: ['admin'],
      permissions: ['role:manage', 'theme:read'],
    },
    roles: [editor],
    role: { ...editor, permissionIds: [permissions[0]] } as unknown,
    permissions: permissions as unknown,
    loginStatus: 200,
    meStatus: 200,
    rolesStatus: 200,
    roleStatus: 200,
    permissionsStatus: 200,
    saveStatus: 200,
    rolesGate: undefined as Promise<void> | undefined,
    patches: [] as { permissionIds: string[] }[],
    logins: [] as { email: string; password: string }[],
    adminHeaders: [] as (string | undefined)[],
    adminPaths: [] as string[],
    logoutCount: 0,
  };

  await page.route('**/api/v1/**', async (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname.replace('/api/v1', '');
    const respond = (status: number, body: unknown) =>
      route.fulfill({
        status,
        json: status >= 400 ? { message: 'Máy chủ tạm thời không sẵn sàng.' } : body,
      });

    if (path.startsWith('/admin/')) {
      api.adminPaths.push(path);
      api.adminHeaders.push(request.headers().authorization);
    }
    if (path === '/auth/login') {
      api.logins.push(request.postDataJSON());
      return respond(api.loginStatus, { data: { accessToken } });
    }
    if (path === '/auth/logout') {
      api.logoutCount++;
      return route.fulfill({ status: 204 });
    }
    if (path === '/admin/me') return respond(api.meStatus, { data: api.me });
    if (path === '/admin/roles') {
      await api.rolesGate;
      return respond(api.rolesStatus, { data: api.roles });
    }
    if (path === '/admin/permissions') return respond(api.permissionsStatus, api.permissions);
    if (path.startsWith('/admin/roles/')) {
      if (request.method() === 'PATCH') {
        api.patches.push(request.postDataJSON());
        return api.saveStatus === 204
          ? route.fulfill({ status: 204 })
          : respond(api.saveStatus, api.role);
      }
      return respond(api.roleStatus, api.role);
    }
    return route.fulfill({ status: 404, json: { message: 'Unexpected test endpoint' } });
  });

  return api;
}

async function installSession(page: Page) {
  await page.context().addCookies([
    {
      name: ACCESS_TOKEN_COOKIE,
      value: accessToken,
      url: 'http://localhost:3000',
      sameSite: 'Lax',
    },
  ]);
  await page.addInitScript(({ key, token }) => localStorage.setItem(key, token), {
    key: ACCESS_TOKEN_STORAGE_KEY,
    token: accessToken,
  });
}

async function submitLogin(page: Page) {
  await page.getByLabel(/^Email/).fill('admin@example.com');
  await page.getByLabel(/^Mật khẩu/).fill('test-password');
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
}

test('middleware redirects nested admin routes and preserves the return query', async ({
  page,
}) => {
  await page.goto('/quan-tri/roles/role-editor?tab=permissions');
  await expect(page.getByRole('heading', { name: 'Đăng nhập quản trị' })).toBeVisible();
  await expect(page).toHaveTitle('Đăng nhập quản trị | Kho Giao Diện');
  expect(new URL(page.url()).pathname).toBe('/dang-nhap');
  expect(new URL(page.url()).searchParams.get('next')).toBe(
    '/quan-tri/roles/role-editor?tab=permissions',
  );
});

test('login reports invalid credentials without storing a session', async ({ page }) => {
  const api = await mockApi(page);
  api.loginStatus = 401;
  await page.goto('/dang-nhap');
  await submitLogin(page);
  await expect(page.getByRole('main').getByRole('alert')).toHaveText(
    'Email hoặc mật khẩu không đúng.',
  );
  await expect(page.getByRole('button', { name: 'Đăng nhập', exact: true })).toBeEnabled();
  expect(api.logins).toEqual([{ email: 'admin@example.com', password: 'test-password' }]);
  expect(
    await page.evaluate((key) => localStorage.getItem(key), ACCESS_TOKEN_STORAGE_KEY),
  ).toBeNull();
  expect(
    (await page.context().cookies()).some((cookie) => cookie.name === ACCESS_TOKEN_COOKIE),
  ).toBe(false);
});

test('login returns to roles, persists across reload, filters navigation and logs out', async ({
  page,
}) => {
  const api = await mockApi(page);
  await page.goto('/quan-tri/roles?source=menu');
  await expect(page.getByRole('heading', { name: 'Đăng nhập quản trị' })).toBeVisible();
  await submitLogin(page);
  await expect(page).toHaveURL(/\/quan-tri\/roles\?source=menu$/);
  await expect(page.getByRole('table', { name: 'Danh sách vai trò quản trị' })).toBeVisible();
  const nav = page.getByRole('navigation', { name: 'Điều hướng quản trị' });
  await expect(nav.getByRole('link', { name: 'Giao diện', exact: true })).toBeVisible();
  await expect(nav.getByRole('link', { name: 'Cài đặt', exact: true })).toHaveCount(0);
  expect(await page.evaluate((key) => localStorage.getItem(key), ACCESS_TOKEN_STORAGE_KEY)).toBe(
    accessToken,
  );
  expect(
    (await page.context().cookies()).find((cookie) => cookie.name === ACCESS_TOKEN_COOKIE)?.value,
  ).toBe(accessToken);

  await page.reload();
  await expect(page.getByRole('table', { name: 'Danh sách vai trò quản trị' })).toBeVisible();
  expect(api.adminHeaders.length).toBeGreaterThan(1);
  expect(api.adminHeaders.every((header) => header === `Bearer ${accessToken}`)).toBe(true);
  await page.getByRole('button', { name: 'Đăng xuất', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Đăng nhập quản trị' })).toBeVisible();
  expect(api.logoutCount).toBe(1);
  expect(
    await page.evaluate((key) => localStorage.getItem(key), ACCESS_TOKEN_STORAGE_KEY),
  ).toBeNull();
  expect(
    (await page.context().cookies()).some((cookie) => cookie.name === ACCESS_TOKEN_COOKIE),
  ).toBe(false);
});

test('login rejects an external return URL', async ({ page }) => {
  const api = await mockApi(page);
  api.me.permissions = ['dashboard:read'];
  await page.goto('/dang-nhap?next=%2F%2Fevil.example%2Fquan-tri');
  await submitLogin(page);
  await expect(page).toHaveURL(/\/quan-tri\/dashboard$/);
  await expect(page.getByRole('heading', { name: 'Tổng quan', exact: true })).toBeVisible();
  await expect(page).toHaveTitle('Quản trị | Kho Giao Diện');
});

test('roles list shows loading, empty and error states and can retry', async ({ page }) => {
  const api = await mockApi(page);
  await installSession(page);
  let release!: () => void;
  api.rolesGate = new Promise<void>((resolve) => {
    release = resolve;
  });
  api.roles = [];
  await page.goto('/quan-tri/roles');
  await expect(page.getByRole('status')).toContainText('Đang tải danh sách vai trò');
  release();
  await expect(page.getByRole('heading', { name: 'Chưa có vai trò' })).toBeVisible();

  api.rolesStatus = 500;
  await page.reload();
  await expect(page.getByRole('main').getByRole('alert')).toContainText('Không tải được vai trò');
  api.rolesStatus = 200;
  api.roles = [editor];
  await page.getByRole('button', { name: 'Thử lại' }).click();
  await expect(page.getByRole('row', { name: /Editor/ })).toBeVisible();
  await page.getByRole('link', { name: 'Phân quyền', exact: true }).click();
  await expect(page).toHaveURL(/\/quan-tri\/roles\/role-editor$/);
});

test('permission matrix handles populated IDs, DB groups, failed saves, ID payloads and cancel', async ({
  page,
}) => {
  const api = await mockApi(page);
  api.permissions = {
    data: { theme: permissions.slice(0, 2), system: [permissions[2]], reports: [permissions[3]] },
  };
  api.saveStatus = 500;
  await installSession(page);
  await page.goto('/quan-tri/roles/role-editor');
  const read = page.getByRole('checkbox', { name: /Xem giao diện theme:read/ });
  const update = page.getByRole('checkbox', { name: /Sửa giao diện theme:update/ });
  await expect(read).toBeChecked();
  await expect(update).not.toBeChecked();
  await expect(page.getByRole('button', { name: 'Lưu thay đổi' })).toBeDisabled();
  await page
    .getByRole('checkbox', { name: 'Chọn tất cả quyền nhóm Giao diện', exact: true })
    .check();
  await expect(update).toBeChecked();
  await page.getByRole('checkbox', { name: 'Chọn tất cả quyền nhóm reports', exact: true }).check();
  await page.getByRole('button', { name: 'Lưu thay đổi' }).click();
  await expect(page.getByRole('main').getByRole('alert')).toContainText(
    'Máy chủ tạm thời không sẵn sàng.',
  );
  await expect(update).toBeChecked();
  api.saveStatus = 204;
  await page.getByRole('button', { name: 'Lưu thay đổi' }).click();
  await expect(page.getByRole('status')).toHaveText('Đã cập nhật quyền cho vai trò.');
  expect(api.patches).toEqual([
    { permissionIds: ['p-read', 'p-update', 'p-extra'] },
    { permissionIds: ['p-read', 'p-update', 'p-extra'] },
  ]);
  await update.uncheck();
  await page.getByRole('button', { name: 'Hủy thay đổi' }).click();
  await expect(update).toBeChecked();
  await expect(page.getByRole('button', { name: 'Lưu thay đổi' })).toBeDisabled();
});

test('super_admin bypasses navigation checks and its permission matrix is read-only', async ({
  page,
}) => {
  const api = await mockApi(page);
  api.me.roles = ['super_admin'];
  api.me.permissions = [];
  api.role = {
    ...editor,
    slug: 'super_admin',
    name: 'Super Admin',
    isSystem: true,
    permissionIds: permissions.map((permission) => permission._id),
  };
  await installSession(page);
  await page.goto('/quan-tri/roles/role-editor');
  await expect(page.getByRole('main').getByRole('alert')).toContainText('không thể chỉnh sửa');
  await expect(page.getByRole('navigation').getByRole('link', { name: 'Cài đặt' })).toBeVisible();
  await expect(page.getByRole('checkbox', { name: /Xem giao diện theme:read/ })).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Lưu thay đổi' })).toBeDisabled();
  expect(api.patches).toHaveLength(0);
});

test('permission errors can retry into an empty matrix without enabling saves', async ({
  page,
}) => {
  const api = await mockApi(page);
  api.permissionsStatus = 500;
  await installSession(page);
  await page.goto('/quan-tri/roles/role-editor');
  await expect(page.getByRole('main').getByRole('alert')).toContainText(
    'Không tải được phân quyền',
  );
  api.permissionsStatus = 200;
  api.permissions = [];
  await page.getByRole('button', { name: 'Thử lại' }).click();
  await expect(page.getByRole('heading', { name: 'Chưa có quyền' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Lưu thay đổi' })).toBeDisabled();
});

test('direct role access without role:manage displays the permission hint without calling roles API', async ({
  page,
}) => {
  const api = await mockApi(page);
  api.me.permissions = ['theme:read'];
  await installSession(page);
  await page.goto('/quan-tri/roles');
  await expect(page.getByRole('main').getByRole('alert')).toHaveText(
    'Bạn cần quyền role:manage để truy cập khu vực này.',
  );
  await expect(
    page.getByRole('navigation').getByRole('link', { name: 'Vai trò & phân quyền' }),
  ).toHaveCount(0);
  expect(api.adminPaths).not.toContain('/admin/roles');
});

test('an unauthorized me response clears the stale browser session', async ({ page }) => {
  const api = await mockApi(page);
  api.meStatus = 401;
  await installSession(page);
  await page.goto('/quan-tri/roles');
  await expect(page.getByRole('heading', { name: 'Đăng nhập quản trị' })).toBeVisible();
  expect(
    await page.evaluate((key) => localStorage.getItem(key), ACCESS_TOKEN_STORAGE_KEY),
  ).toBeNull();
  expect(
    (await page.context().cookies()).some((cookie) => cookie.name === ACCESS_TOKEN_COOKIE),
  ).toBe(false);
});

test('all placeholders expose their permission hint and the mobile menu works', async ({
  page,
}) => {
  const api = await mockApi(page);
  api.me.roles = ['super_admin'];
  api.me.permissions = [];
  await installSession(page);
  for (const [route, title, permission] of [
    ['dashboard', 'Tổng quan', 'dashboard:read'],
    ['themes', 'Giao diện', 'theme:read'],
    ['danh-muc', 'Danh mục', 'category:manage'],
    ['don-dat-mua', 'Đơn đặt mua', 'order_request:read'],
    ['lien-he', 'Liên hệ', 'contact_request:read'],
    ['users', 'Người dùng', 'user:read'],
    ['settings', 'Cài đặt', 'setting:manage'],
  ]) {
    await page.goto(`/quan-tri/${route}`);
    await expect(page.getByRole('heading', { name: title, exact: true })).toBeVisible();
    await expect(page.getByText(`Quyền: ${permission}`, { exact: true })).toBeVisible();
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole('button', { name: 'Mở menu quản trị' }).click();
  await page
    .getByRole('navigation', { name: 'Điều hướng quản trị' })
    .getByRole('link', { name: 'Giao diện', exact: true })
    .click();
  await expect(page.getByRole('heading', { name: 'Giao diện', exact: true })).toBeVisible();
});
