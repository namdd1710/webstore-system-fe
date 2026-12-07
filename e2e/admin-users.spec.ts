import { expect, test, type Page } from '@playwright/test';
import {
  ACCESS_TOKEN_COOKIE,
  ACCESS_TOKEN_STORAGE_KEY,
} from '../src/features/admin/application/auth-config';

const accessToken = `test.${Buffer.from(JSON.stringify({ exp: Math.floor(Date.now() / 1000) + 900 })).toString('base64url')}.signature`;
const editorId = '674000000000000000000001';
const supportId = '674000000000000000000002';
const userId = '674000000000000000000003';
const createdId = '674000000000000000000004';
const roleFixtures = [
  { _id: editorId, name: 'Biên tập viên', slug: 'editor', permissionIds: [] },
  { _id: supportId, name: 'Hỗ trợ', slug: 'support', permissionIds: [] },
];
type UserFixture = {
  _id?: string;
  id?: string;
  email: string;
  name: string;
  status: 'active' | 'banned';
  roleIds: (string | { _id?: string; id?: string; name: string })[];
};
const userFixture: UserFixture = {
  _id: userId,
  email: 'editor@example.com',
  name: 'Existing Editor',
  status: 'active',
  roleIds: [editorId],
};

async function mockUsers(page: Page) {
  const api = {
    me: {
      id: '674000000000000000000099',
      email: 'admin@example.com',
      name: 'Admin',
      roles: ['admin'],
      permissions: ['user:read', 'user:create', 'user:update', 'user:delete', 'role:manage'],
    },
    users: [{ ...userFixture }],
    roles: [...roleFixtures],
    listStatus: 200,
    rolesStatus: 200,
    saveStatus: 200,
    deleteStatus: 204,
    listGate: undefined as Promise<void> | undefined,
    rolesGate: undefined as Promise<void> | undefined,
    writeGate: undefined as Promise<void> | undefined,
    requests: [] as {
      path: string;
      method: string;
      body: Record<string, unknown> | undefined;
      authorization: string | undefined;
    }[],
  };
  await page.route('**/api/v1/**', async (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname.replace('/api/v1', '');
    const method = request.method();
    const body = request.postData() ? request.postDataJSON() : undefined;
    api.requests.push({ path, method, body, authorization: request.headers().authorization });
    const respond = (data: unknown, status = 200) =>
      route.fulfill({ status, json: status >= 400 ? { message: data } : { data } });

    if (path === '/admin/me') return respond(api.me);
    if (path === '/admin/roles') {
      await api.rolesGate;
      return api.rolesStatus >= 400
        ? respond('Không tải được danh sách vai trò.', api.rolesStatus)
        : respond(api.roles);
    }
    if (path === '/admin/users' && method === 'GET') {
      await api.listGate;
      return api.listStatus >= 400
        ? respond('Máy chủ tạm thời không sẵn sàng.', api.listStatus)
        : respond(api.users);
    }
    if (path.startsWith('/admin/users') && ['POST', 'PATCH', 'DELETE'].includes(method)) {
      await api.writeGate;
      if (method === 'DELETE') {
        if (api.deleteStatus >= 400) return respond('Không thể xóa tài khoản.', api.deleteStatus);
        api.users = api.users.filter((user) => path !== `/admin/users/${user._id || user.id}`);
        return route.fulfill({ status: 204 });
      }
      if (api.saveStatus >= 400) return respond('Email đã tồn tại.', api.saveStatus);
      const fields = { ...body };
      delete fields.password;
      if (method === 'POST') {
        const created = { ...fields, _id: createdId } as UserFixture;
        api.users.push(created);
        return respond(created, 201);
      }
      const user = api.users.find((item) => path === `/admin/users/${item._id || item.id}`)!;
      Object.assign(user, fields);
      return respond(user);
    }
    return respond('Unexpected test endpoint', 404);
  });
  await page
    .context()
    .addCookies([
      { name: ACCESS_TOKEN_COOKIE, value: accessToken, url: 'http://localhost', sameSite: 'Lax' },
    ]);
  await page.addInitScript(({ key, token }) => localStorage.setItem(key, token), {
    key: ACCESS_TOKEN_STORAGE_KEY,
    token: accessToken,
  });
  return api;
}

test('users validate, create, edit with optional passwords, retain errors, and confirm deletion', async ({
  page,
}) => {
  const api = await mockUsers(page);
  await page.goto('/quan-tri/users');
  await expect(page.getByRole('row', { name: /Existing Editor/ })).toContainText('Biên tập viên');
  await page.getByRole('button', { name: 'Tạo người dùng', exact: true }).click();
  const dialog = page.getByRole('dialog');
  const save = dialog.getByRole('button', { name: 'Lưu người dùng' });
  await save.click();
  await expect(dialog.getByText('Vui lòng nhập tên người dùng.')).toBeVisible();
  await expect(dialog.getByText('Mật khẩu phải có ít nhất 12 ký tự.')).toBeVisible();
  await expect(dialog.getByRole('combobox', { name: /^Vai trò/ })).toHaveAttribute(
    'aria-invalid',
    'true',
  );
  await dialog.getByLabel(/^Tên người dùng/).fill('  New User  ');
  await dialog.getByLabel(/^Email/).fill('invalid-email');
  await dialog.getByLabel(/^Mật khẩu/).fill('12345678901');
  await save.click();
  await expect(dialog.getByText('Email không hợp lệ.')).toBeVisible();
  expect(api.requests.filter((request) => request.method === 'POST')).toHaveLength(0);
  await dialog.getByLabel(/^Email/).fill('  NEW@example.com  ');
  await dialog.getByLabel(/^Mật khẩu/).fill('  new-user-password  ');
  await dialog.getByRole('combobox', { name: /^Vai trò/ }).click();
  for (const role of roleFixtures) await page.getByRole('option', { name: role.name }).click();
  await page.keyboard.press('Escape');
  await dialog.getByRole('combobox', { name: /^Trạng thái/ }).click();
  await page.getByRole('option', { name: 'Bị khóa', exact: true }).click();
  await save.click();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByRole('row', { name: /New User/ })).toContainText('Bị khóa');
  expect(api.requests.find((request) => request.method === 'POST')?.body).toEqual({
    name: 'New User',
    email: 'new@example.com',
    password: '  new-user-password  ',
    roleIds: [editorId, supportId],
    status: 'banned',
  });

  await page.getByRole('button', { name: 'Sửa người dùng New User', exact: true }).click();
  await expect(dialog.getByLabel('Mật khẩu mới')).toHaveValue('');
  await expect(dialog.getByRole('combobox', { name: /^Vai trò/ })).toContainText('Biên tập viên');
  await dialog.getByLabel(/^Tên người dùng/).fill('Changed User');
  await dialog.getByRole('combobox', { name: /^Trạng thái/ }).click();
  await page.getByRole('option', { name: 'Hoạt động', exact: true }).click();
  api.saveStatus = 409;
  await save.click();
  await expect(dialog.getByRole('alert')).toHaveText('Email đã tồn tại.');
  await expect(dialog.getByLabel(/^Tên người dùng/)).toHaveValue('Changed User');
  api.saveStatus = 200;
  await save.click();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByRole('row', { name: /Changed User/ })).toContainText('Hoạt động');
  const patches = api.requests.filter((request) => request.method === 'PATCH');
  expect(patches).toHaveLength(2);
  expect(patches[1]).toMatchObject({
    path: `/admin/users/${createdId}`,
    body: {
      name: 'Changed User',
      email: 'new@example.com',
      roleIds: [editorId, supportId],
      status: 'active',
    },
  });
  expect(patches.every((request) => !('password' in request.body!))).toBe(true);

  await page.getByRole('button', { name: 'Sửa người dùng Changed User', exact: true }).click();
  await dialog.getByLabel('Mật khẩu mới').fill('12345678901');
  await save.click();
  await expect(dialog.getByText('Mật khẩu phải có ít nhất 12 ký tự.')).toBeVisible();
  expect(api.requests.filter((request) => request.method === 'PATCH')).toHaveLength(2);
  await dialog.getByLabel('Mật khẩu mới').fill('changed-user-password');
  let release!: () => void;
  api.writeGate = new Promise<void>((resolve) => {
    release = resolve;
  });
  await save.click();
  await expect(dialog.getByRole('button', { name: 'Đang lưu…' })).toBeDisabled();
  await expect(dialog.getByRole('button', { name: 'Hủy', exact: true })).toBeDisabled();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeVisible();
  release();
  await expect(dialog).toHaveCount(0);
  expect(api.requests.filter((request) => request.method === 'PATCH').at(-1)?.body?.password).toBe(
    'changed-user-password',
  );
  await page.getByRole('button', { name: 'Xóa người dùng Changed User', exact: true }).click();
  await dialog.getByRole('button', { name: 'Hủy', exact: true }).click();
  expect(api.requests.filter((request) => request.method === 'DELETE')).toHaveLength(0);
  await page.getByRole('button', { name: 'Xóa người dùng Changed User', exact: true }).click();
  api.deleteStatus = 409;
  await dialog.getByRole('button', { name: 'Xác nhận xóa' }).click();
  await expect(dialog.getByRole('alert')).toHaveText('Không thể xóa tài khoản.');
  await expect(page.getByText('Changed User', { exact: true })).toBeVisible();
  api.deleteStatus = 204;
  await dialog.getByRole('button', { name: 'Xác nhận xóa' }).click();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByRole('row', { name: /Changed User/ })).toHaveCount(0);
  expect(api.requests.every((request) => request.authorization === `Bearer ${accessToken}`)).toBe(
    true,
  );
});

for (const permission of ['', 'user:create', 'user:update', 'user:delete']) {
  test(`user actions require their own permission (${permission || 'read only'})`, async ({
    page,
  }) => {
    const api = await mockUsers(page);
    api.me.permissions = ['user:read', ...(permission ? [permission] : [])];
    await page.goto('/quan-tri/users');
    await expect(page.getByRole('table', { name: 'Danh sách người dùng quản trị' })).toBeVisible();
    for (const [required, label] of [
      ['user:create', 'Tạo người dùng'],
      ['user:update', 'Sửa người dùng Existing Editor'],
      ['user:delete', 'Xóa người dùng Existing Editor'],
    ]) {
      await expect(page.getByRole('button', { name: label, exact: true })).toHaveCount(
        required === permission ? 1 : 0,
      );
    }
    expect(api.requests.some((request) => request.path === '/admin/roles')).toBe(false);
    expect(api.requests.some((request) => request.method !== 'GET')).toBe(false);
  });
}

test('users without read access do not load users or roles', async ({ page }) => {
  const api = await mockUsers(page);
  api.me.permissions = ['user:create', 'user:update', 'user:delete', 'role:manage'];
  await page.goto('/quan-tri/users');
  await expect(page.getByRole('main').getByRole('alert')).toContainText('Bạn cần quyền user:read');
  await expect(page.getByRole('table')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Tạo người dùng', exact: true })).toHaveCount(0);
  expect(api.requests.filter((request) => request.path !== '/admin/me')).toHaveLength(0);
});

test('users show loading, empty, and retryable list errors', async ({ page }) => {
  const api = await mockUsers(page);
  api.users = [];
  let release!: () => void;
  api.listGate = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.goto('/quan-tri/users');
  await expect(page.getByRole('status')).toContainText('Đang tải danh sách người dùng');
  release();
  await expect(page.getByRole('heading', { name: 'Chưa có người dùng' })).toBeVisible();
  api.listStatus = 500;
  await page.reload();
  await expect(page.getByRole('main').getByRole('alert')).toContainText(
    'Không tải được người dùng',
  );
  api.listStatus = 200;
  api.users = [{ ...userFixture }];
  await page.getByRole('button', { name: 'Thử lại' }).click();
  await expect(page.getByRole('row', { name: /Existing Editor/ })).toBeVisible();
});

test('role loading, errors, retry, and empty roles keep creation disabled on mobile', async ({
  page,
}) => {
  const api = await mockUsers(page);
  api.me.roles = ['super_admin'];
  api.me.permissions = [];
  api.rolesStatus = 500;
  let release!: () => void;
  api.rolesGate = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/quan-tri/users');
  await page.getByRole('button', { name: 'Tạo người dùng', exact: true }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('status')).toContainText('Đang tải danh sách vai trò');
  await expect(dialog.getByRole('button', { name: 'Lưu người dùng' })).toBeDisabled();
  release();
  await expect(dialog.getByRole('alert')).toContainText('Không tải được vai trò');
  await expect(dialog.getByRole('combobox', { name: /^Vai trò/ })).toBeDisabled();
  api.rolesStatus = 200;
  api.roles = [];
  await dialog.getByRole('button', { name: 'Thử lại' }).click();
  await expect(dialog.getByRole('heading', { name: 'Chưa có vai trò' })).toBeVisible();
  await expect(dialog.getByRole('button', { name: 'Lưu người dùng' })).toBeDisabled();
  await dialog.getByRole('button', { name: 'Hủy', exact: true }).click();
  api.roles = [...roleFixtures];
  await page.reload();
  await page.getByRole('button', { name: 'Tạo người dùng', exact: true }).click();
  await expect(dialog.getByRole('combobox', { name: /^Vai trò/ })).toBeEnabled();
  await expect(dialog.getByRole('button', { name: 'Lưu người dùng' })).toBeInViewport();
  await dialog.getByRole('button', { name: 'Hủy', exact: true }).click();
  expect(api.requests.some((request) => request.method !== 'GET')).toBe(false);
});

test('role authorization errors explain creation dependency and preserve assignments during edits', async ({
  page,
}) => {
  const api = await mockUsers(page);
  api.me.permissions = ['user:read', 'user:create', 'user:update'];
  api.rolesStatus = 403;
  await page.goto('/quan-tri/users');
  await page.getByRole('button', { name: 'Tạo người dùng', exact: true }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('alert')).toContainText('Bạn cần quyền role:manage');
  await expect(dialog.getByRole('button', { name: 'Lưu người dùng' })).toBeDisabled();
  await dialog.getByRole('button', { name: 'Hủy', exact: true }).click();
  await page.getByRole('button', { name: 'Sửa người dùng Existing Editor', exact: true }).click();
  await expect(dialog.getByRole('alert')).toContainText('Bạn cần quyền role:manage');
  await expect(dialog.getByRole('combobox', { name: /^Vai trò/ })).toBeDisabled();
  await dialog.getByLabel(/^Tên người dùng/).fill('Updated Editor');
  await dialog.getByRole('button', { name: 'Lưu người dùng' }).click();
  await expect(dialog).toHaveCount(0);
  expect(api.requests.find((request) => request.method === 'PATCH')?.body).toEqual({
    email: userFixture.email,
    name: 'Updated Editor',
    roleIds: [editorId],
    status: 'active',
  });
});

test('id fields and populated role assignments missing from role options are preserved', async ({
  page,
}) => {
  const api = await mockUsers(page);
  const missingRoleId = '674000000000000000000088';
  api.users = [
    {
      ...userFixture,
      _id: undefined,
      id: userId,
      roleIds: [{ id: missingRoleId, name: 'Custom Role' }],
    },
  ];
  await page.goto('/quan-tri/users');
  await expect(page.getByRole('row', { name: /Existing Editor/ })).toContainText('Custom Role');
  await page.getByRole('button', { name: 'Sửa người dùng Existing Editor', exact: true }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('combobox', { name: /^Vai trò/ })).toContainText('Custom Role');
  await dialog.getByRole('button', { name: 'Lưu người dùng' }).click();
  await expect(dialog).toHaveCount(0);
  expect(api.requests.find((request) => request.method === 'PATCH')).toMatchObject({
    path: `/admin/users/${userId}`,
    body: { roleIds: [missingRoleId] },
  });
});
