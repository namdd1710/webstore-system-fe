import { expect, test, type Page } from '@playwright/test';
import {
  ACCESS_TOKEN_COOKIE,
  ACCESS_TOKEN_STORAGE_KEY,
} from '../src/features/admin/application/auth-config';

test.use({ timezoneId: 'Asia/Ho_Chi_Minh' });

const accessToken = `test.${Buffer.from(JSON.stringify({ exp: Math.floor(Date.now() / 1000) + 900 })).toString('base64url')}.signature`;
const auditLog = {
  _id: 'audit-1',
  userId: 'actor-123',
  action: 'theme:update',
  resource: 'themes',
  resourceId: 'theme-123',
  changes: { name: { from: 'Old theme', to: 'Updated theme' } },
  ipAddress: '203.0.113.42',
  createdAt: '2026-12-07T02:03:04.000Z',
};

async function installSession(page: Page) {
  await page
    .context()
    .addCookies([
      { name: ACCESS_TOKEN_COOKIE, value: accessToken, domain: 'localhost', path: '/' },
    ]);
  await page.addInitScript(({ key, token }) => localStorage.setItem(key, token), {
    key: ACCESS_TOKEN_STORAGE_KEY,
    token: accessToken,
  });
}

async function mockApi(page: Page) {
  const api = {
    permissions: ['audit:read'] as (string | { slug: string })[],
    roles: ['admin'],
    response: {
      items: [auditLog],
      pagination: { page: 1, limit: 20, total: 21, totalPages: 2 },
    } as unknown,
    secondPage: {
      items: [
        {
          ...auditLog,
          _id: 'audit-2',
          action: 'theme:publish',
          resourceId: 'theme-456',
          userId: { _id: 'actor-456', name: 'Nguyễn An', email: 'an@example.test' },
          ipAddress: '2001:db8::1234',
        },
      ],
      pagination: { page: 2, limit: 20, total: 21, totalPages: 2 },
    },
    status: 200,
    networkDown: false,
    gate: undefined as Promise<void> | undefined,
    requests: [] as {
      page: string | null;
      limit: string | null;
      method: string;
      authorization: string | undefined;
    }[],
  };

  await page.route('**/api/v1/**', async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const path = url.pathname.replace('/api/v1', '');
    if (path === '/admin/me') {
      return route.fulfill({
        json: {
          data: { email: 'admin@example.test', roles: api.roles, permissions: api.permissions },
        },
      });
    }
    if (path === '/admin/audit-logs') {
      api.requests.push({
        page: url.searchParams.get('page'),
        limit: url.searchParams.get('limit'),
        method: request.method(),
        authorization: request.headers().authorization,
      });
      await api.gate;
      if (api.networkDown) return route.abort('connectionrefused');
      if (api.status >= 400) {
        return route.fulfill({
          status: api.status,
          json: { message: 'Máy chủ nhật ký tạm thời không sẵn sàng.' },
        });
      }
      return route.fulfill({
        json: { data: url.searchParams.get('page') === '2' ? api.secondPage : api.response },
      });
    }
    return route.fulfill({ status: 404, json: { message: 'Unexpected test endpoint' } });
  });

  return api;
}

test('shows audit columns, authenticates requests and navigates server pages', async ({ page }) => {
  const api = await mockApi(page);
  api.permissions = [{ slug: 'audit:read' }];
  await installSession(page);
  await page.goto('/quan-tri/audit');

  const table = page.getByRole('table', { name: 'Nhật ký hoạt động quản trị' });
  await expect(table).toBeVisible();
  await expect(table.getByRole('columnheader')).toHaveText([
    'Thời gian',
    'Hành động',
    'Tài nguyên',
    'Người thực hiện',
    'Địa chỉ IP',
  ]);
  const firstRow = table.getByRole('row', { name: /theme:update/ });
  await expect(firstRow).toContainText('theme-123');
  await expect(firstRow).toContainText('actor-123');
  await expect(firstRow).toContainText('203.0.113.42');
  await expect(firstRow.locator('time')).toHaveAttribute('datetime', auditLog.createdAt);
  await expect(firstRow.locator('time')).toContainText('09:03:04');
  await expect(page.getByText('21 bản ghi', { exact: true })).toBeVisible();
  await expect(
    page.getByRole('navigation').getByRole('link', { name: 'Nhật ký hoạt động', exact: true }),
  ).toHaveAttribute('aria-current', 'page');
  expect(api.requests.length).toBeGreaterThan(0);
  for (const request of api.requests) {
    expect(request).toEqual({
      page: '1',
      limit: '20',
      method: 'GET',
      authorization: `Bearer ${accessToken}`,
    });
  }

  await page.getByRole('button', { name: 'Đi đến trang 2', exact: true }).click();
  const secondRow = table.getByRole('row', { name: /theme:publish/ });
  await expect(secondRow).toBeVisible();
  await expect(secondRow).toContainText('theme-456');
  await expect(secondRow).toContainText('Nguyễn An');
  await expect(secondRow).toContainText('an@example.test');
  await expect(secondRow).toContainText('actor-456');
  await expect(secondRow).toContainText('2001:db8::1234');
  expect(api.requests.at(-1)?.page).toBe('2');

  await page.getByRole('button', { name: 'Trang trước', exact: true }).click();
  await expect(firstRow).toBeVisible();
});

for (const shape of ['array', 'items']) {
  test(`accepts an unpaginated ${shape} list with missing actor, IP and record ID`, async ({
    page,
  }) => {
    const api = await mockApi(page);
    const items = [
      { ...auditLog, _id: undefined, userId: null, ipAddress: null, resourceId: null },
    ];
    api.response = shape === 'array' ? items : { items };
    await installSession(page);
    await page.goto('/quan-tri/audit');
    const row = page.getByRole('row', { name: /theme:update/ });
    await expect(row).toBeVisible();
    await expect(row.getByRole('cell', { name: '—', exact: true })).toHaveCount(2);
    await expect(
      page.getByRole('navigation', { name: 'Phân trang nhật ký hoạt động' }),
    ).toHaveCount(0);
  });
}

test('derives the page count when pagination omits totalPages', async ({ page }) => {
  const api = await mockApi(page);
  api.response = {
    items: [auditLog],
    pagination: { page: 1, limit: 20, total: 21 },
  };
  await installSession(page);
  await page.goto('/quan-tri/audit');
  await expect(page.getByRole('button', { name: 'Đi đến trang 2', exact: true })).toBeVisible();
});

test('shows loading and empty states, then retries a failed refresh', async ({ page }) => {
  const api = await mockApi(page);
  let release!: () => void;
  api.gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  api.response = { items: [] };
  await installSession(page);
  await page.goto('/quan-tri/audit');
  await expect(page.getByRole('status')).toContainText('Đang tải nhật ký hoạt động');
  await expect(page.getByRole('button', { name: 'Làm mới', exact: true })).toBeDisabled();
  release();
  await expect(page.getByRole('heading', { name: 'Chưa có nhật ký hoạt động' })).toBeVisible();

  api.status = 503;
  await page.getByRole('button', { name: 'Làm mới', exact: true }).click();
  await expect(page.getByRole('main').getByRole('alert')).toContainText(
    'Không tải được nhật ký hoạt động',
  );
  await expect(page.getByRole('heading', { name: 'Chưa có nhật ký hoạt động' })).toHaveCount(0);
  api.status = 200;
  api.response = { items: [auditLog] };
  await page.getByRole('button', { name: 'Thử lại', exact: true }).click();
  await expect(page.getByRole('row', { name: /theme:update/ })).toBeVisible();
  await expect(page.getByRole('main').getByRole('alert')).toHaveCount(0);
});

test('reports an offline API and removes stale rows when a refresh fails', async ({ page }) => {
  const api = await mockApi(page);
  api.networkDown = true;
  await installSession(page);
  await page.goto('/quan-tri/audit');
  await expect(page.getByRole('main').getByRole('alert')).toContainText(
    'Không kết nối được máy chủ',
  );
  await expect(page.getByRole('table')).toHaveCount(0);
  api.networkDown = false;
  await page.getByRole('button', { name: 'Thử lại', exact: true }).click();
  await expect(page.getByRole('row', { name: /theme:update/ })).toBeVisible();
  api.networkDown = true;
  await page.getByRole('button', { name: 'Làm mới', exact: true }).click();
  await expect(page.getByRole('main').getByRole('alert')).toContainText(
    'Không kết nối được máy chủ',
  );
  await expect(page.getByRole('table')).toHaveCount(0);
});

test('rejects invalid log responses and handles server permission denial', async ({ page }) => {
  const api = await mockApi(page);
  api.response = { items: [{ ...auditLog, createdAt: 'invalid date' }] };
  await installSession(page);
  await page.goto('/quan-tri/audit');
  await expect(page.getByRole('main').getByRole('alert')).toContainText(
    'Dữ liệu nhật ký không hợp lệ',
  );
  await expect(page.getByRole('table')).toHaveCount(0);
  const requestsBeforeRetry = api.requests.length;
  api.status = 403;
  await page.getByRole('button', { name: 'Thử lại', exact: true }).click();
  await expect(page.getByRole('main').getByRole('alert')).toContainText(
    'Máy chủ nhật ký tạm thời không sẵn sàng.',
  );
  await expect(page.getByRole('table')).toHaveCount(0);
  expect(api.requests).toHaveLength(requestsBeforeRetry + 1);
});

test('hides the sidebar link and never requests logs without audit:read', async ({ page }) => {
  const api = await mockApi(page);
  api.permissions = ['theme:read'];
  await installSession(page);
  await page.goto('/quan-tri/audit');
  await expect(page.getByRole('main').getByRole('alert')).toHaveText(
    'Bạn cần quyền audit:read để truy cập khu vực này.',
  );
  await expect(
    page.getByRole('navigation').getByRole('link', { name: 'Nhật ký hoạt động', exact: true }),
  ).toHaveCount(0);
  expect(api.requests).toHaveLength(0);
});

test('uses existing super_admin access rules and keeps the table scrollable on mobile', async ({
  page,
}) => {
  const api = await mockApi(page);
  api.roles = ['super_admin'];
  api.permissions = [];
  await page.setViewportSize({ width: 390, height: 844 });
  await installSession(page);
  await page.goto('/quan-tri/audit');
  const table = page.getByRole('table', { name: 'Nhật ký hoạt động quản trị' });
  await expect(table).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
  expect(
    await table.evaluate((element) => {
      const container = element.parentElement!;
      return container.scrollWidth > container.clientWidth;
    }),
  ).toBe(true);
  await page.getByRole('button', { name: 'Mở menu quản trị' }).click();
  await expect(
    page.getByRole('navigation').getByRole('link', { name: 'Nhật ký hoạt động', exact: true }),
  ).toBeVisible();
});
