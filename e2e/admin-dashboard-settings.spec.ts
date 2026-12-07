import { expect, test, type Page } from '@playwright/test';
import {
  ACCESS_TOKEN_COOKIE,
  ACCESS_TOKEN_STORAGE_KEY,
} from '../src/features/admin/application/auth-config';

const accessToken = `test.${Buffer.from(JSON.stringify({ exp: Math.floor(Date.now() / 1000) + 900 })).toString('base64url')}.signature`;
type Setting = { key: string; value: unknown; group: string };

async function installSession(page: Page) {
  await page
    .context()
    .addCookies([{ name: ACCESS_TOKEN_COOKIE, value: accessToken, url: 'http://localhost:3000' }]);
  await page.addInitScript(({ key, token }) => localStorage.setItem(key, token), {
    key: ACCESS_TOKEN_STORAGE_KEY,
    token: accessToken,
  });
}

async function mockApi(page: Page) {
  const api = {
    me: {
      email: 'admin@example.test',
      roles: ['admin'],
      permissions: ['dashboard:read', 'setting:manage'],
    },
    stats: { themes: 28, newLeads: 7, contacts: 19 } as unknown,
    statsStatus: 200,
    statsGate: undefined as Promise<void> | undefined,
    settings: [
      { key: 'siteName', value: 'Cửa hàng thử nghiệm', group: 'public' },
      { key: 'hotline', value: '+84 900 123 456', group: 'public' },
      { key: 'email', value: 'hello@example.test', group: 'public' },
      { key: 'internalSetting', value: { enabled: true }, group: 'private' },
    ] as Setting[],
    settingsStatus: 200,
    settingsGate: undefined as Promise<void> | undefined,
    saveStatus: 200,
    saveGate: undefined as Promise<void> | undefined,
    patches: [] as { settings: Setting[] }[],
    adminRequests: [] as { path: string; authorization: string | undefined }[],
    publicAuthorizations: [] as (string | undefined)[],
  };

  await page.route('**/api/v1/**', async (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname.replace('/api/v1', '');
    if (path.startsWith('/admin/')) {
      api.adminRequests.push({ path, authorization: request.headers().authorization });
    }
    const respond = (status: number, data: unknown) =>
      route.fulfill({
        status,
        json: status >= 400 ? { message: 'Máy chủ tạm thời không sẵn sàng.' } : { data },
      });

    if (path === '/admin/me') return respond(200, api.me);
    if (path === '/admin/dashboard/stats') {
      await api.statsGate;
      return respond(api.statsStatus, api.stats);
    }
    if (path === '/admin/settings') {
      if (request.method() === 'PATCH') {
        const patch: { settings: Setting[] } = request.postDataJSON();
        api.patches.push(patch);
        await api.saveGate;
        if (api.saveStatus >= 400) return respond(api.saveStatus, null);
        for (const setting of patch.settings) {
          const index = api.settings.findIndex(({ key }) => key === setting.key);
          if (index < 0) api.settings.push(setting);
          else api.settings[index] = setting;
        }
        return api.saveStatus === 204
          ? route.fulfill({ status: 204 })
          : respond(200, patch.settings);
      }
      await api.settingsGate;
      return respond(api.settingsStatus, api.settings);
    }
    if (path === '/settings/public') {
      api.publicAuthorizations.push(request.headers().authorization);
      return route.fulfill({
        json: Object.fromEntries(
          api.settings
            .filter(({ group }) => group === 'public')
            .map(({ key, value }) => [key, value]),
        ),
      });
    }
    if (path === '/categories') return route.fulfill({ json: [] });
    if (path === '/themes') {
      return route.fulfill({
        json: { items: [], pagination: { page: 1, limit: 9, total: 0, totalPages: 0 } },
      });
    }
    return route.fulfill({ status: 404, json: {} });
  });

  return api;
}

test('dashboard loads real counts, defaults missing counts to zero and refreshes', async ({
  page,
}) => {
  const api = await mockApi(page);
  await installSession(page);
  let release!: () => void;
  api.statsGate = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.goto('/quan-tri/dashboard');
  await expect(page.getByRole('status')).toContainText('Đang tải số liệu tổng quan');
  release();
  await expect(page.getByRole('region', { name: 'Giao diện', exact: true })).toContainText('28');
  await expect(page.getByRole('region', { name: 'Đơn đặt mua mới', exact: true })).toContainText(
    '7',
  );
  await expect(page.getByRole('region', { name: 'Liên hệ', exact: true })).toContainText('19');
  api.stats = { newLeads: 5, contacts: null };
  await page.getByRole('button', { name: 'Làm mới', exact: true }).click();
  await expect(page.getByRole('region', { name: 'Giao diện', exact: true })).toContainText('0');
  await expect(page.getByRole('region', { name: 'Đơn đặt mua mới', exact: true })).toContainText(
    '5',
  );
  await expect(page.getByRole('region', { name: 'Liên hệ', exact: true })).toContainText('0');
  expect(
    api.adminRequests.every(({ authorization }) => authorization === `Bearer ${accessToken}`),
  ).toBe(true);
});

test('dashboard handles API errors and all missing counts without fake data', async ({ page }) => {
  const api = await mockApi(page);
  api.statsStatus = 503;
  await installSession(page);
  await page.goto('/quan-tri/dashboard');
  await expect(page.getByRole('main').getByRole('alert')).toContainText(
    'Không tải được số liệu tổng quan',
  );
  await expect(page.getByRole('region', { name: 'Giao diện', exact: true })).toHaveCount(0);
  api.statsStatus = 200;
  api.stats = {};
  await page.getByRole('button', { name: 'Thử lại', exact: true }).click();
  for (const name of ['Giao diện', 'Đơn đặt mua mới', 'Liên hệ']) {
    await expect(page.getByRole('region', { name, exact: true })).toContainText('0');
  }
});

test('dashboard and settings enforce permissions before making requests', async ({ page }) => {
  const api = await mockApi(page);
  api.me.permissions = [];
  await installSession(page);
  for (const [path, permission] of [
    ['dashboard', 'dashboard:read'],
    ['settings', 'setting:manage'],
  ]) {
    await page.goto(`/quan-tri/${path}`);
    await expect(page.getByRole('main').getByRole('alert')).toContainText(
      `Bạn cần quyền ${permission}`,
    );
  }
  expect(api.adminRequests.filter(({ path }) => path !== '/admin/me')).toEqual([]);
  await expect(page.getByRole('button', { name: 'Lưu thay đổi', exact: true })).toHaveCount(0);
});

test('settings load, validate, save the API payload and update existing public chrome', async ({
  page,
}) => {
  const api = await mockApi(page);
  await installSession(page);
  // Load public settings into the shared query cache before editing them.
  await page.goto('/quan-tri/settings');
  await expect(page.getByLabel('Tên website')).toHaveValue('Cửa hàng thử nghiệm');
  await page.getByRole('link', { name: 'Xem cửa hàng', exact: true }).click();
  await expect(page.getByRole('banner')).toContainText('Cửa hàng thử nghiệm');
  await page.goBack();
  await expect(page.getByLabel('Tên website')).toHaveValue('Cửa hàng thử nghiệm');
  await expect(page.getByLabel('Hotline')).toHaveValue('+84 900 123 456');
  await expect(page.getByLabel('Email liên hệ')).toHaveValue('hello@example.test');
  await page.getByLabel('Email liên hệ').fill('invalid-email');
  await page.getByRole('button', { name: 'Lưu thay đổi', exact: true }).click();
  await expect(page.getByText('Email chưa đúng định dạng.', { exact: true })).toBeVisible();
  expect(api.patches).toHaveLength(0);

  await page.getByLabel('Tên website').fill('  Cửa hàng mới  ');
  await page.getByLabel('Hotline').fill('0909 888 777');
  await page.getByLabel('Email liên hệ').fill('contact@example.test');
  await page.getByRole('button', { name: 'Lưu thay đổi', exact: true }).click();
  await expect(page.getByRole('status')).toContainText('Đã lưu cài đặt cửa hàng.');
  expect(api.patches).toEqual([
    {
      settings: [
        { key: 'siteName', value: 'Cửa hàng mới', group: 'public' },
        { key: 'hotline', value: '0909 888 777', group: 'public' },
        { key: 'email', value: 'contact@example.test', group: 'public' },
      ],
    },
  ]);
  expect(api.settings.find(({ key }) => key === 'internalSetting')?.value).toEqual({
    enabled: true,
  });
  await expect(page.getByRole('button', { name: 'Lưu thay đổi', exact: true })).toBeDisabled();

  await page.getByRole('link', { name: 'Xem cửa hàng', exact: true }).click();
  await expect(
    page.getByRole('banner').getByRole('link', { name: 'Cửa hàng mới', exact: true }),
  ).toBeVisible();
  const footer = page.getByRole('contentinfo');
  await expect(footer.getByRole('link', { name: '0909 888 777', exact: true })).toHaveAttribute(
    'href',
    'tel:0909888777',
  );
  await expect(
    footer.getByRole('link', { name: 'contact@example.test', exact: true }),
  ).toHaveAttribute('href', 'mailto:contact@example.test');
  await expect(footer).toContainText('Cửa hàng mới · Tư vấn và triển khai website');
  expect(api.publicAuthorizations.every((authorization) => authorization === undefined)).toBe(true);
  expect(
    api.adminRequests.every(({ authorization }) => authorization === `Bearer ${accessToken}`),
  ).toBe(true);
  await page.goto('/quan-tri/settings');
  await expect(page.getByLabel('Tên website')).toHaveValue('Cửa hàng mới');
});

test('settings show load errors, retry and handle an empty settings list', async ({ page }) => {
  const api = await mockApi(page);
  api.settingsStatus = 503;
  await installSession(page);
  await page.goto('/quan-tri/settings');
  await expect(page.getByRole('main').getByRole('alert')).toContainText('Không tải được cài đặt');
  api.settingsStatus = 200;
  api.settings = [];
  let release!: () => void;
  api.settingsGate = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.getByRole('button', { name: 'Thử lại', exact: true }).click();
  await expect(page.getByRole('status')).toContainText('Đang tải cài đặt');
  release();
  await expect(page.getByLabel('Tên website')).toHaveValue('');
  await expect(page.getByLabel('Hotline')).toHaveValue('');
  await expect(page.getByLabel('Email liên hệ')).toHaveValue('');
  await page.getByLabel('Hotline').fill('abc');
  await page.getByRole('button', { name: 'Lưu thay đổi', exact: true }).click();
  await expect(page.getByText('Vui lòng nhập tên website.', { exact: true })).toBeVisible();
  await expect(page.getByText('Vui lòng nhập số hotline hợp lệ.', { exact: true })).toBeVisible();
  expect(api.patches).toHaveLength(0);
});

test('settings keep edits after rejected saves and can retry a no-content response', async ({
  page,
}) => {
  const api = await mockApi(page);
  api.saveStatus = 403;
  await installSession(page);
  await page.goto('/quan-tri/settings');
  await page.getByLabel('Tên website').fill('Tên chưa lưu');
  await page.getByRole('button', { name: 'Lưu thay đổi', exact: true }).click();
  await expect(page.getByRole('main').getByRole('alert')).toContainText(
    'Máy chủ tạm thời không sẵn sàng.',
  );
  await expect(page.getByRole('status')).toHaveCount(0);
  await expect(page.getByLabel('Tên website')).toHaveValue('Tên chưa lưu');
  api.saveStatus = 204;
  await page.getByRole('button', { name: 'Lưu thay đổi', exact: true }).click();
  await expect(page.getByRole('status')).toContainText('Đã lưu cài đặt cửa hàng.');
  expect(api.patches).toHaveLength(2);
  await page.getByLabel('Tên website').fill('Bản nháp khác');
  await page.getByRole('button', { name: 'Hủy thay đổi', exact: true }).click();
  await expect(page.getByLabel('Tên website')).toHaveValue('Tên chưa lưu');
  expect(api.patches).toHaveLength(2);
});

test('settings prevent duplicate saves and allow clearing optional contact fields on mobile', async ({
  page,
}) => {
  const api = await mockApi(page);
  await installSession(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/quan-tri/settings');
  await page.getByLabel('Hotline').fill('');
  await page.getByLabel('Email liên hệ').fill('');
  let release!: () => void;
  api.saveGate = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.getByRole('button', { name: 'Lưu thay đổi', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Đang lưu…', exact: true })).toBeDisabled();
  await expect(page.getByLabel('Tên website')).toBeDisabled();
  await expect.poll(() => api.patches.length).toBe(1);
  release();
  await expect(page.getByRole('status')).toContainText('Đã lưu cài đặt cửa hàng.');
  await expect(page.getByLabel('Hotline')).toHaveValue('');
  await expect(page.getByLabel('Email liên hệ')).toHaveValue('');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
});
