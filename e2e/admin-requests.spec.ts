import { expect, test, type Page } from '@playwright/test';
import {
  ACCESS_TOKEN_COOKIE,
  ACCESS_TOKEN_STORAGE_KEY,
} from '../src/features/admin/application/auth-config';
import { API_URL } from '../src/shared/infrastructure/http/api-client';

const accessToken = `leads.${Buffer.from(JSON.stringify({ exp: Math.floor(Date.now() / 1000) + 900 })).toString('base64url')}.signature`;
const order = {
  _id: '674000000000000000000001',
  code: 'REQ-20261207-0001',
  customer: {
    name: 'Nguyễn An',
    email: 'an@example.test',
    phone: '0901234567',
    company: 'An Studio',
    address: 'TP. Hồ Chí Minh',
    note: 'Liên hệ sau 14 giờ.',
  },
  themeId: null,
  themeName: 'Giao diện đã gỡ',
  themeSlug: 'giao-dien-da-go',
  budget: 0,
  timeline: 'Tháng 12',
  message: 'Cần tư vấn triển khai cửa hàng.',
  status: 'new',
  adminNote: 'Chờ xử lý',
  assignedToId: null as string | null,
  contactedAt: null,
  quotedAt: null,
  convertedAt: null,
  rejectedAt: null,
  source: 'theme_detail',
  createdAt: '2026-12-07T03:00:00.000Z',
  updatedAt: '2026-12-07T03:00:00.000Z',
};
const contact = {
  _id: '674000000000000000000002',
  name: 'Trần Bình',
  email: 'binh@example.test',
  phone: '',
  subject: 'Tư vấn website',
  message: 'Tôi cần website cho công ty.\n<b>Nội dung khách gửi</b>',
  status: 'new',
  adminNote: 'Kiểm tra nhu cầu',
  createdAt: '2026-12-07T02:00:00.000Z',
  updatedAt: '2026-12-07T02:00:00.000Z',
};
const admins = [
  {
    _id: '674000000000000000000010',
    name: 'Nguyễn Quản Trị',
    email: 'admin@example.test',
    status: 'active',
    roleIds: [],
  },
  {
    id: '674000000000000000000011',
    name: '',
    email: 'support@example.test',
    status: 'active',
    roleIds: [],
  },
  {
    _id: '674000000000000000000012',
    name: 'Admin đã khóa',
    email: 'banned@example.test',
    status: 'banned',
    roleIds: [],
  },
];

async function mockRequests(page: Page) {
  const api = {
    me: {
      id: '674000000000000000000098',
      name: 'Lead Admin',
      email: 'leads@example.test',
      roles: ['admin'],
      permissions: [
        'order_request:read',
        'order_request:update',
        'order_request:delete',
        'contact_request:read',
        'contact_request:update',
      ],
    },
    orders: [structuredClone(order)],
    contacts: [{ ...contact }],
    users: structuredClone(admins),
    listStatus: 200,
    usersStatus: 200,
    detailStatus: 200,
    saveStatus: 200,
    deleteStatus: 204,
    listGate: undefined as Promise<void> | undefined,
    usersGate: undefined as Promise<void> | undefined,
    saveGate: undefined as Promise<void> | undefined,
    requests: [] as {
      path: string;
      method: string;
      statusFilter: string | null;
      page: string | null;
      search: string | null;
      authorization?: string;
      body?: Record<string, unknown>;
    }[],
  };
  const apiPrefix = new URL(API_URL).pathname;
  await page.route(
    (url) => url.href.startsWith(`${API_URL}/`),
    async (route) => {
      const request = route.request();
      const url = new URL(request.url());
      const path = url.pathname.slice(apiPrefix.length);
      const method = request.method();
      const body = request.postData()
        ? (request.postDataJSON() as Record<string, unknown>)
        : undefined;
      api.requests.push({
        path,
        method,
        body,
        statusFilter: url.searchParams.get('status'),
        page: url.searchParams.get('page'),
        search: url.searchParams.get('search'),
        authorization: request.headers().authorization,
      });
      const respond = (data: unknown, status = 200) =>
        route.fulfill({ status, json: status >= 400 ? { message: data } : { data } });
      if (path === '/admin/me') return respond(api.me);
      if (path === '/admin/users' && method === 'GET') {
        await api.usersGate;
        return api.usersStatus >= 400
          ? respond('Danh sách quản trị viên tạm thời không sẵn sàng.', api.usersStatus)
          : respond({ items: api.users });
      }
      if (path === '/admin/order-requests' || path === '/admin/contact-requests') {
        if (method !== 'GET') return respond('Unexpected collection mutation', 405);
        await api.listGate;
        if (api.listStatus >= 400)
          return respond('Danh sách tạm thời không sẵn sàng.', api.listStatus);
        const items = path === '/admin/order-requests' ? api.orders : api.contacts;
        const status = url.searchParams.get('status');
        const search = url.searchParams.get('search')?.toLocaleLowerCase('vi');
        const filtered = items.filter((item) => {
          const searchable =
            'customer' in item
              ? [
                  item.code,
                  item.customer.name,
                  item.customer.email,
                  item.customer.phone,
                  item.themeName,
                ]
              : [item.name, item.email, item.phone, item.subject];
          return (
            (!status || item.status === status) &&
            (!search || searchable.some((value) => value.toLocaleLowerCase('vi').includes(search)))
          );
        });
        const pageNumber = Number(url.searchParams.get('page') || 1);
        const limit = Number(url.searchParams.get('limit') || 10);
        return respond({
          items: filtered.slice((pageNumber - 1) * limit, pageNumber * limit),
          pagination: {
            page: pageNumber,
            limit,
            total: filtered.length,
            totalPages: Math.ceil(filtered.length / limit),
          },
        });
      }
      if (
        path.startsWith('/admin/order-requests/') ||
        path.startsWith('/admin/contact-requests/')
      ) {
        const isOrder = path.startsWith('/admin/order-requests/');
        const items = isOrder ? api.orders : api.contacts;
        const id = decodeURIComponent(path.slice(path.lastIndexOf('/') + 1));
        const index = items.findIndex((item) => item._id === id);
        if (index < 0) return respond('Không tìm thấy yêu cầu.', 404);
        if (method === 'GET') {
          // Contacts use their complete list record; only orders require a detail GET.
          if (!isOrder) return respond('Unexpected contact detail request', 405);
          if (api.detailStatus >= 400) return respond('Không tải được chi tiết.', api.detailStatus);
          return respond(items[index]);
        }
        if (method === 'PATCH') {
          await api.saveGate;
          if (api.saveStatus >= 400) return respond('Chưa lưu được thay đổi.', api.saveStatus);
          Object.assign(items[index], body, { updatedAt: '2026-12-07T04:00:00.000Z' });
          return api.saveStatus === 204 ? route.fulfill({ status: 204 }) : respond(items[index]);
        }
        if (method === 'DELETE' && isOrder) {
          if (api.deleteStatus >= 400) return respond('Chưa xóa được đơn.', api.deleteStatus);
          items.splice(index, 1);
          return route.fulfill({ status: 204 });
        }
      }
      return respond('Unexpected test endpoint', 404);
    },
  );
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
  return api;
}

test('orders load fresh details, validate notes, retain failed saves and refresh a status filter', async ({
  page,
}) => {
  const api = await mockRequests(page);
  await page.goto('/quan-tri/don-dat-mua');
  await expect(page.getByRole('row', { name: new RegExp(order.code) })).toBeVisible();
  await page.getByRole('combobox', { name: 'Lọc theo trạng thái' }).click();
  await expect(page.getByRole('option')).toHaveText([
    'Tất cả trạng thái',
    'Mới',
    'Đã liên hệ',
    'Đã báo giá',
    'Đã chốt',
    'Từ chối',
    'Spam',
  ]);
  await page.getByRole('option', { name: 'Mới', exact: true }).click();
  await expect.poll(() => api.requests.at(-1)?.statusFilter).toBe('new');
  await expect(page.getByRole('row', { name: new RegExp(order.code) })).toBeVisible();
  api.orders[0].adminNote = 'Ghi chú mới từ máy chủ';
  await page.getByRole('button', { name: `Xem chi tiết ${order.code}` }).click();
  const panel = page.getByRole('dialog');
  await expect(panel.getByLabel('Ghi chú nội bộ')).toHaveValue('Ghi chú mới từ máy chủ');
  await expect(panel.getByText(order.themeName, { exact: true })).toBeVisible();
  await expect(panel.getByText(order.customer.note, { exact: true })).toBeVisible();
  await expect(panel.getByText('0 VND', { exact: true })).toBeVisible();
  await expect(panel.getByRole('button', { name: 'Lưu thay đổi' })).toBeDisabled();
  await panel.getByLabel('Ghi chú nội bộ').fill('x'.repeat(4001));
  await panel.getByRole('button', { name: 'Lưu thay đổi' }).click();
  await expect(panel.getByText('Ghi chú không được vượt quá 4.000 ký tự.')).toBeVisible();
  expect(api.requests.filter((item) => item.method === 'PATCH')).toHaveLength(0);
  await panel.getByLabel('Ghi chú nội bộ').fill('Đã gọi khách, chờ xác nhận nhu cầu.');
  await panel.getByRole('combobox', { name: 'Trạng thái xử lý' }).click();
  await expect(page.getByRole('option')).toHaveText(['Mới', 'Đã liên hệ', 'Từ chối', 'Spam']);
  await page.getByRole('option', { name: 'Đã liên hệ', exact: true }).click();
  api.saveStatus = 422;
  await panel.getByRole('button', { name: 'Lưu thay đổi' }).click();
  await expect(panel.getByRole('alert')).toHaveText('Chưa lưu được thay đổi.');
  await expect(panel.getByLabel('Ghi chú nội bộ')).toHaveValue(
    'Đã gọi khách, chờ xác nhận nhu cầu.',
  );
  await expect(panel.getByRole('combobox', { name: 'Trạng thái xử lý' })).toContainText(
    'Đã liên hệ',
  );
  api.saveStatus = 200;
  await panel.getByRole('button', { name: 'Lưu thay đổi' }).click();
  await expect(panel).toHaveCount(0);
  await expect(page.getByRole('status')).toHaveText('Đã cập nhật đơn đặt mua.');
  await expect(page.getByRole('heading', { name: 'Không có yêu cầu phù hợp' })).toBeVisible();
  expect(api.requests.filter((item) => item.method === 'PATCH').map((item) => item.body)).toEqual([
    { status: 'contacted', adminNote: 'Đã gọi khách, chờ xác nhận nhu cầu.' },
    { status: 'contacted', adminNote: 'Đã gọi khách, chờ xác nhận nhu cầu.' },
  ]);
  await page.getByRole('button', { name: 'Xóa bộ lọc' }).click();
  await expect(page.getByRole('row', { name: new RegExp(order.code) })).toContainText('Đã liên hệ');
  expect(api.requests.every((item) => item.authorization === `Bearer ${accessToken}`)).toBe(true);
});

test('contacts filter and update from list details on mobile without deletion or a detail endpoint', async ({
  page,
}) => {
  const api = await mockRequests(page);
  api.me.permissions.push('user:read');
  api.saveStatus = 204;
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/quan-tri/lien-he');
  await page.getByRole('textbox', { name: 'Tìm liên hệ' }).fill('  Bình  ');
  await page.getByRole('button', { name: 'Tìm', exact: true }).click();
  await expect.poll(() => api.requests.at(-1)?.search).toBe('Bình');
  await expect(page.getByRole('row', { name: /Trần Bình/ })).toBeVisible();
  await page.getByRole('combobox', { name: 'Lọc theo trạng thái' }).click();
  await expect(page.getByRole('option')).toHaveText([
    'Tất cả trạng thái',
    'Mới',
    'Đã phản hồi',
    'Đã đóng',
    'Spam',
  ]);
  await page.getByRole('option', { name: 'Mới', exact: true }).click();
  await expect(page.getByRole('row', { name: /Trần Bình/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /^Xóa đơn/ })).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
  await page.getByRole('button', { name: `Xem chi tiết ${contact.subject}` }).click();
  const panel = page.getByRole('dialog');
  await expect(panel.getByText(contact.message, { exact: true })).toBeVisible();
  await expect(panel.getByRole('combobox', { name: 'Người phụ trách' })).toHaveCount(0);
  await expect(panel.getByLabel('Ghi chú nội bộ')).toHaveValue(contact.adminNote);
  await panel.getByRole('combobox', { name: 'Trạng thái xử lý' }).click();
  await page.getByRole('option', { name: 'Đã phản hồi', exact: true }).click();
  await panel.getByLabel('Ghi chú nội bộ').fill('Đã gửi thông tin tư vấn.');
  await expect(panel.getByRole('button', { name: 'Lưu thay đổi' })).toBeInViewport();
  await panel.getByRole('button', { name: 'Lưu thay đổi' }).click();
  await expect(panel).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Không có yêu cầu phù hợp' })).toBeVisible();
  await page.getByRole('button', { name: 'Xóa bộ lọc' }).click();
  await expect(page.getByRole('row', { name: /Trần Bình/ })).toContainText('Đã phản hồi');
  expect(
    api.requests.filter((item) => item.method === 'PATCH').map((item) => [item.path, item.body]),
  ).toEqual([
    [
      `/admin/contact-requests/${contact._id}`,
      { status: 'replied', adminNote: 'Đã gửi thông tin tư vấn.' },
    ],
  ]);
  expect(
    api.requests.some((item) => item.method === 'GET' && item.path.endsWith(`/${contact._id}`)),
  ).toBe(false);
  expect(api.requests.some((item) => item.path === '/admin/users')).toBe(false);
});

test('orders assign, reassign and clear active admins, retaining failed input and blocking duplicate saves', async ({
  page,
}) => {
  const api = await mockRequests(page);
  api.me.permissions.push('user:read');
  await page.goto('/quan-tri/don-dat-mua');
  const open = page.getByRole('button', { name: `Xem chi tiết ${order.code}` });
  await open.click();
  const panel = page.getByRole('dialog');
  const assignee = panel.getByRole('combobox', { name: 'Người phụ trách' });
  const adminLabel = `${admins[0].name} (${admins[0].email})`;
  await expect(assignee).toBeEnabled();
  await expect(assignee).toContainText('Chưa phân công');
  await assignee.click();
  await expect(page.getByRole('option')).toHaveText([
    'Chưa phân công',
    adminLabel,
    admins[1].email,
  ]);
  await page.getByRole('option', { name: adminLabel, exact: true }).click();
  api.saveStatus = 422;
  await panel.getByRole('button', { name: 'Lưu thay đổi' }).click();
  await expect(panel.getByRole('alert')).toHaveText('Chưa lưu được thay đổi.');
  await expect(assignee).toContainText(adminLabel);
  api.saveStatus = 204;
  let release!: () => void;
  api.saveGate = new Promise<void>((resolve) => {
    release = resolve;
  });
  await panel.getByRole('button', { name: 'Lưu thay đổi' }).click();
  await expect(assignee).toBeDisabled();
  await expect(panel.getByRole('button', { name: 'Đang lưu…' })).toBeDisabled();
  await expect(panel.getByRole('button', { name: 'Hủy', exact: true })).toBeDisabled();
  await page.keyboard.press('Escape');
  await expect(panel).toBeVisible();
  release();
  await expect(panel).toHaveCount(0);
  await open.click();
  await expect(panel.locator('dd').filter({ hasText: adminLabel })).toBeVisible();
  await expect(assignee).toContainText(adminLabel);
  await assignee.click();
  await page.getByRole('option', { name: admins[1].email, exact: true }).click();
  await panel.getByRole('button', { name: 'Lưu thay đổi' }).click();
  await expect(panel).toHaveCount(0);
  await open.click();
  await expect(panel.locator('dd').filter({ hasText: admins[1].email })).toBeVisible();
  await assignee.click();
  await page.getByRole('option', { name: 'Chưa phân công', exact: true }).click();
  await panel.getByRole('button', { name: 'Lưu thay đổi' }).click();
  await expect(panel).toHaveCount(0);
  expect(api.orders[0].assignedToId).toBeNull();
  expect(
    api.requests.filter((item) => item.method === 'PATCH').map((item) => [item.path, item.body]),
  ).toEqual(
    [admins[0]._id, admins[0]._id, admins[1].id, null].map((assignedToId) => [
      `/admin/order-requests/${order._id}`,
      { status: order.status, adminNote: order.adminNote, assignedToId },
    ]),
  );
  expect(api.requests.every((item) => item.authorization === `Bearer ${accessToken}`)).toBe(true);
});

test('assignment requires user read access while note updates preserve the existing assignee', async ({
  page,
}) => {
  const api = await mockRequests(page);
  api.orders[0].assignedToId = api.me.id;
  await page.goto('/quan-tri/don-dat-mua');
  await page.getByRole('button', { name: `Xem chi tiết ${order.code}` }).click();
  const panel = page.getByRole('dialog');
  await expect(panel.getByRole('combobox', { name: 'Người phụ trách' })).toBeDisabled();
  await expect(panel.locator('dd').filter({ hasText: api.me.email })).toHaveText(
    `${api.me.name} (${api.me.email})`,
  );
  await expect(panel.getByText('Bạn cần quyền user:read để chọn người phụ trách.')).toBeVisible();
  await panel.getByLabel('Ghi chú nội bộ').fill('Ghi chú không đổi người phụ trách.');
  await panel.getByRole('button', { name: 'Lưu thay đổi' }).click();
  await expect(panel).toHaveCount(0);
  expect(api.orders[0].assignedToId).toBe(api.me.id);
  expect(api.requests.find((item) => item.method === 'PATCH')?.body).toEqual({
    status: order.status,
    adminNote: 'Ghi chú không đổi người phụ trách.',
  });
  expect(api.requests.some((item) => item.path === '/admin/users')).toBe(false);
});

test('read-only orders resolve assignee names without exposing assignment controls', async ({
  page,
}) => {
  const api = await mockRequests(page);
  api.me.permissions = ['order_request:read', 'user:read'];
  api.orders[0].assignedToId = admins[0]._id!;
  await page.goto('/quan-tri/don-dat-mua');
  await page.getByRole('button', { name: `Xem chi tiết ${order.code}` }).click();
  const panel = page.getByRole('dialog');
  await expect(panel.locator('dd').filter({ hasText: admins[0].email })).toHaveText(
    `${admins[0].name} (${admins[0].email})`,
  );
  await expect(panel.getByRole('combobox', { name: 'Người phụ trách' })).toHaveCount(0);
  await expect(panel.getByRole('button', { name: 'Lưu thay đổi' })).toHaveCount(0);
  expect(api.requests.filter((item) => item.method !== 'GET')).toHaveLength(0);
});

for (const [label, assignedToId, expectedName] of [
  ['inactive', admins[2]._id!, `${admins[2].name} (${admins[2].email})`],
  ['missing', '674000000000000000000099', 'ID: 674000000000000000000099'],
]) {
  test(`${label} assignees remain visible and are preserved by unrelated updates`, async ({
    page,
  }) => {
    const api = await mockRequests(page);
    api.me.permissions.push('user:read');
    api.orders[0].assignedToId = assignedToId;
    await page.goto('/quan-tri/don-dat-mua');
    await page.getByRole('button', { name: `Xem chi tiết ${order.code}` }).click();
    const panel = page.getByRole('dialog');
    const assignee = panel.getByRole('combobox', { name: 'Người phụ trách' });
    await expect(assignee).toContainText(expectedName);
    await expect(panel.locator('dd').filter({ hasText: expectedName })).toBeVisible();
    await assignee.click();
    await expect(page.getByRole('option', { name: expectedName, exact: true })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
    await page.keyboard.press('Escape');
    await panel.getByLabel('Ghi chú nội bộ').fill('Giữ phân công hiện tại.');
    await panel.getByRole('button', { name: 'Lưu thay đổi' }).click();
    await expect(panel).toHaveCount(0);
    expect(api.orders[0].assignedToId).toBe(assignedToId);
    expect(api.requests.find((item) => item.method === 'PATCH')?.body).toEqual({
      status: order.status,
      adminNote: 'Giữ phân công hiện tại.',
    });
  });
}

test('assignee loading and retryable errors preserve edits, and empty options still allow clearing', async ({
  page,
}) => {
  const api = await mockRequests(page);
  api.me.permissions.push('user:read');
  api.orders[0].assignedToId = admins[0]._id!;
  api.usersStatus = 503;
  let release!: () => void;
  api.usersGate = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/quan-tri/don-dat-mua');
  await page.getByRole('button', { name: `Xem chi tiết ${order.code}` }).click();
  const panel = page.getByRole('dialog');
  const assignee = panel.getByRole('combobox', { name: 'Người phụ trách' });
  await expect(panel.getByRole('status')).toContainText('Đang tải danh sách người phụ trách');
  await expect(assignee).toBeDisabled();
  await panel.getByLabel('Ghi chú nội bộ').fill('Lưu được khi danh sách lỗi.');
  release();
  await expect(panel.getByRole('alert')).toContainText('Không tải được người phụ trách');
  await expect(assignee).toBeDisabled();
  await expect(panel.getByLabel('Ghi chú nội bộ')).toHaveValue('Lưu được khi danh sách lỗi.');
  await panel.getByRole('button', { name: 'Lưu thay đổi' }).click();
  await expect(panel).toHaveCount(0);
  expect(api.requests.find((item) => item.method === 'PATCH')?.body).toEqual({
    status: order.status,
    adminNote: 'Lưu được khi danh sách lỗi.',
  });
  expect(api.orders[0].assignedToId).toBe(admins[0]._id);
  await page.getByRole('button', { name: `Xem chi tiết ${order.code}` }).click();
  await expect(panel.getByRole('alert')).toContainText('Không tải được người phụ trách');
  api.usersStatus = 200;
  api.users = [];
  await panel.getByRole('button', { name: 'Thử lại' }).click();
  await expect(assignee).toBeEnabled();
  await expect(
    panel.getByText('Không có quản trị viên đang hoạt động. Bạn vẫn có thể bỏ phân công.'),
  ).toBeVisible();
  await assignee.click();
  await page.getByRole('option', { name: 'Chưa phân công', exact: true }).click();
  await expect(panel.getByRole('button', { name: 'Lưu thay đổi' })).toBeInViewport();
  await panel.getByRole('button', { name: 'Lưu thay đổi' }).click();
  await expect(panel).toHaveCount(0);
  expect(api.requests.filter((item) => item.method === 'PATCH').at(-1)?.body).toEqual({
    status: order.status,
    adminNote: 'Lưu được khi danh sách lỗi.',
    assignedToId: null,
  });
});

for (const [kind, route, label] of [
  ['order', 'don-dat-mua', 'đơn đặt mua'],
  ['contact', 'lien-he', 'liên hệ'],
] as const) {
  test(`${kind} list handles loading, empty data and retryable failures`, async ({ page }) => {
    const api = await mockRequests(page);
    api.orders = [];
    api.contacts = [];
    let release!: () => void;
    api.listGate = new Promise<void>((resolve) => {
      release = resolve;
    });
    await page.goto(`/quan-tri/${route}`);
    await expect(page.getByRole('status')).toContainText(`Đang tải danh sách ${label}`);
    release();
    await expect(page.getByRole('heading', { name: `Chưa có ${label}` })).toBeVisible();
    api.listStatus = 503;
    await page.reload();
    await expect(page.getByRole('main').getByRole('alert')).toContainText(
      `Không tải được ${label}`,
    );
    api.listStatus = 200;
    api.orders = [structuredClone(order)];
    api.contacts = [{ ...contact }];
    await page.getByRole('button', { name: 'Thử lại' }).click();
    await expect(page.getByRole('table', { name: `Danh sách ${label}` })).toBeVisible();
    if (kind === 'order') {
      api.detailStatus = 404;
      await page.getByRole('button', { name: `Xem chi tiết ${order.code}` }).click();
      const panel = page.getByRole('dialog');
      await expect(panel.getByRole('alert')).toContainText('Không tải được chi tiết đơn');
      await expect(panel.getByRole('button', { name: 'Lưu thay đổi' })).toHaveCount(0);
      api.detailStatus = 200;
      await panel.getByRole('button', { name: 'Thử lại' }).click();
      await expect(panel.getByLabel('Ghi chú nội bộ')).toHaveValue(order.adminNote);
    }
  });
}

test('order deletion requires confirmation, preserves errors and returns from the last page', async ({
  page,
}) => {
  const api = await mockRequests(page);
  api.orders = Array.from({ length: 11 }, (_, index) => ({
    ...structuredClone(order),
    _id: (index + 1).toString(16).padStart(24, '0'),
    code: `REQ-20261207-${String(index + 1).padStart(4, '0')}`,
  }));
  await page.goto('/quan-tri/don-dat-mua');
  await page.getByRole('button', { name: 'Go to page 2', exact: true }).click();
  const lastCode = api.orders[10].code;
  await expect(page.getByRole('row', { name: new RegExp(lastCode) })).toBeVisible();
  await page.getByRole('button', { name: `Xóa đơn ${lastCode}` }).click();
  const panel = page.getByRole('dialog');
  await panel.getByRole('button', { name: 'Hủy', exact: true }).click();
  expect(api.requests.filter((item) => item.method === 'DELETE')).toHaveLength(0);
  await page.getByRole('button', { name: `Xóa đơn ${lastCode}` }).click();
  api.deleteStatus = 503;
  await panel.getByRole('button', { name: 'Xác nhận xóa' }).click();
  await expect(panel.getByRole('alert')).toHaveText('Chưa xóa được đơn.');
  api.deleteStatus = 204;
  await panel.getByRole('button', { name: 'Xác nhận xóa' }).click();
  await expect(panel).toHaveCount(0);
  await expect(page.getByRole('row', { name: new RegExp(order.code) })).toBeVisible();
  await expect(page.getByRole('row', { name: new RegExp(lastCode) })).toHaveCount(0);
  await expect(page.getByRole('status')).toHaveText('Đã xóa đơn đặt mua.');
  expect(api.requests.filter((item) => item.method === 'DELETE')).toHaveLength(2);
});

for (const [kind, route, canUpdate, canDelete] of [
  ['order', 'don-dat-mua', false, false],
  ['order', 'don-dat-mua', true, false],
  ['order', 'don-dat-mua', false, true],
  ['contact', 'lien-he', false, false],
  ['contact', 'lien-he', true, false],
] as const) {
  test(`${kind} independently gates update=${canUpdate}, delete=${canDelete}`, async ({ page }) => {
    const api = await mockRequests(page);
    const prefix = kind === 'order' ? 'order_request' : 'contact_request';
    api.me.permissions = [
      `${prefix}:read`,
      ...(canUpdate ? [`${prefix}:update`] : []),
      ...(canDelete ? [`${prefix}:delete`] : []),
    ];
    await page.goto(`/quan-tri/${route}`);
    await expect(page.getByRole('button', { name: /^Xóa đơn/ })).toHaveCount(canDelete ? 1 : 0);
    await page.getByRole('button', { name: /^Xem chi tiết/ }).click();
    const panel = page.getByRole('dialog');
    await expect(panel.getByRole('heading', { name: /^Chi tiết/ })).toBeVisible();
    await expect(panel.getByRole('button', { name: 'Lưu thay đổi' })).toHaveCount(
      canUpdate ? 1 : 0,
    );
    await expect(panel.getByLabel('Ghi chú nội bộ')).toHaveCount(canUpdate ? 1 : 0);
    if (!canUpdate) {
      await expect(
        panel.getByText(kind === 'order' ? order.adminNote : contact.adminNote, { exact: true }),
      ).toBeVisible();
    }
    expect(api.requests.filter((item) => item.method !== 'GET')).toHaveLength(0);
  });
}

test('direct routes without read permission do not request data or expose navigation', async ({
  page,
}) => {
  const api = await mockRequests(page);
  api.me.permissions = ['order_request:update', 'order_request:delete', 'contact_request:update'];
  for (const [route, permission, title] of [
    ['don-dat-mua', 'order_request:read', 'Đơn đặt mua'],
    ['lien-he', 'contact_request:read', 'Liên hệ'],
  ]) {
    await page.goto(`/quan-tri/${route}`);
    await expect(page.getByRole('main').getByRole('alert')).toContainText(
      `Bạn cần quyền ${permission}`,
    );
    await expect(
      page.getByRole('navigation').getByRole('link', { name: title, exact: true }),
    ).toHaveCount(0);
  }
  expect(api.requests.filter((item) => item.path !== '/admin/me')).toHaveLength(0);
});

test('super_admin inherits lead actions and terminal orders allow note and assignee updates', async ({
  page,
}) => {
  const api = await mockRequests(page);
  api.me.roles = ['super_admin'];
  api.me.permissions = [];
  api.orders[0].status = 'converted';
  await page.goto('/quan-tri/don-dat-mua');
  await expect(page.getByRole('button', { name: /^Xóa đơn/ })).toBeVisible();
  await page.getByRole('button', { name: /^Xem chi tiết/ }).click();
  const panel = page.getByRole('dialog');
  await panel.getByRole('combobox', { name: 'Trạng thái xử lý' }).click();
  await expect(page.getByRole('option')).toHaveText(['Đã chốt']);
  await page.keyboard.press('Escape');
  await panel.getByLabel('Ghi chú nội bộ').fill('Đã bàn giao.');
  await panel.getByRole('combobox', { name: 'Người phụ trách' }).click();
  await page.getByRole('option', { name: admins[1].email, exact: true }).click();
  await panel.getByRole('button', { name: 'Lưu thay đổi' }).click();
  await expect(panel).toHaveCount(0);
  expect(api.requests.find((item) => item.method === 'PATCH')?.body).toEqual({
    status: 'converted',
    adminNote: 'Đã bàn giao.',
    assignedToId: admins[1].id,
  });
  await page.goto('/quan-tri/lien-he');
  await page.getByRole('button', { name: /^Xem chi tiết/ }).click();
  await expect(panel.getByRole('button', { name: 'Lưu thay đổi' })).toBeVisible();
  await expect(panel.getByRole('button', { name: /^Xóa/ })).toHaveCount(0);
});
