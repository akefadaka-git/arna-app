import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';

const appUrl = process.env.FILES_API_INTEGRATION_APP_URL ?? 'http://127.0.0.1:4180/';
const apiBaseUrl = process.env.FILES_API_BASE_URL ?? 'http://127.0.0.1:8000';

function fixture() {
  const path = process.env.FILES_FIXTURE_FILE;
  assert.ok(path, 'FILES_FIXTURE_FILE must identify the runner-local fixture.');
  const values = Object.fromEntries(readFileSync(path, 'utf8').split(/\r?\n/).filter(Boolean).map((line) => {
    const separator = line.indexOf('=');
    assert.ok(separator > 0, 'Malformed Files fixture line.');
    return [line.slice(0, separator).toUpperCase(), Buffer.from(line.slice(separator + 1), 'base64').toString('utf8')];
  }));
  for (const key of ['TENANT_ID', 'FOREIGN_TENANT_ID', 'OWNER_TOKEN', 'LIMITED_TOKEN', 'FOREIGN_TOKEN']) {
    assert.ok(values[key], 'Missing Files fixture value: ' + key);
  }
  return {
    tenantId: Number(values.TENANT_ID),
    foreignTenantId: Number(values.FOREIGN_TENANT_ID),
    ownerToken: values.OWNER_TOKEN,
    limitedToken: values.LIMITED_TOKEN,
    foreignToken: values.FOREIGN_TOKEN,
  };
}

const config = fixture();

async function api(page, token, tenantId, path, options = {}) {
  return page.evaluate(async ({ base, bearer, tenant, endpoint, method, payload, upload }) => {
    const headers = {
      Accept: 'application/json',
      Authorization: 'Bearer ' + bearer,
      'X-Tenant-ID': String(tenant),
    };
    let body;
    if (upload) {
      body = new FormData();
      body.append('file', new Blob([upload.content], { type: upload.mime }), upload.filename);
      body.append('name', upload.name);
      body.append('is_public', upload.isPublic ?? '0');
    } else if (payload !== undefined) {
      headers['Content-Type'] = 'application/json';
      body = JSON.stringify(payload);
    }
    const response = await fetch(new URL(endpoint, base), { method, headers, body });
    const raw = await response.text();
    let data;
    try { data = raw ? JSON.parse(raw) : null; } catch { data = raw; }
    return { status: response.status, body: data, raw };
  }, {
    base: apiBaseUrl,
    bearer: token,
    tenant: tenantId,
    endpoint: path,
    method: options.method ?? 'GET',
    payload: options.body,
    upload: options.upload,
  });
}

test('Files browser exercises live API upload, list, metadata, download, permissions and tenant isolation', async ({ page }) => {
  await page.goto(new URL('/tests/fixtures/files-api-integration.html', appUrl).toString());
  await expect(page.getByRole('heading', { name: 'Files API browser integration' })).toBeVisible();

  const uploaded = await api(page, config.ownerToken, config.tenantId, '/api/files/upload', {
    method: 'POST',
    upload: {
      filename: 'browser-contract.pdf',
      name: 'Browser contract',
      mime: 'application/pdf',
      content: '%PDF-1.4\n% ARNA Files browser/API integration payload\n%%EOF',
    },
  });
  console.log('FILES_UPLOAD', JSON.stringify({ status: uploaded.status, body: uploaded.body }));
  expect(uploaded.status).toBe(201);
  expect(uploaded.body?.success).toBe(true);
  const fileId = uploaded.body?.data?.id;
  assert.ok(fileId, 'Live upload response must return the persisted file identifier.');

  expect(uploaded.body?.data?.is_public).toBe(false);
  expect(uploaded.body?.data?.mime_type).toBe('application/pdf');

  const publicUpload = await api(page, config.ownerToken, config.tenantId, '/api/files/upload', {
    method: 'POST',
    upload: {
      filename: 'browser-public.pdf',
      name: 'Browser public file',
      mime: 'application/pdf',
      content: '%PDF-1.4\n% ARNA public visibility contract\n%%EOF',
      isPublic: '1',
    },
  });
  expect(publicUpload.status).toBe(201);
  expect(publicUpload.body?.data?.is_public).toBe(true);
  const publicFileId = publicUpload.body?.data?.id;
  assert.ok(publicFileId, 'Public upload response must return the persisted file identifier.');

  const listed = await api(page, config.ownerToken, config.tenantId, '/api/files?search=browser-contract&per_page=20');
  expect(listed.status).toBe(200);
  expect(listed.body?.data?.some((item) => Number(item.id) === Number(fileId))).toBe(true);

  const metadata = await api(page, config.ownerToken, config.tenantId, '/api/files/' + fileId);
  expect(metadata.status).toBe(200);
  expect(metadata.body?.data?.original_name).toBe('browser-contract.pdf');
  expect(Number(metadata.body?.data?.tenant_id)).toBe(config.tenantId);

  const download = await api(page, config.ownerToken, config.tenantId, '/api/files/' + fileId + '/download');
  expect(download.status).toBe(200);
  expect(download.raw).toContain('ARNA Files browser/API integration payload');

  const updated = await api(page, config.ownerToken, config.tenantId, '/api/files/' + fileId, {
    method: 'PUT',
    body: { original_name: 'browser-contract-renamed.pdf' },
  });
  expect(updated.status).toBe(200);
  expect(updated.body?.data?.original_name).toBe('browser-contract-renamed.pdf');

  const limitedDownload = await api(page, config.limitedToken, config.tenantId, '/api/files/' + fileId + '/download');
  expect(limitedDownload.status).toBe(403);
  const limitedUpload = await api(page, config.limitedToken, config.tenantId, '/api/files/upload', {
    method: 'POST',
    upload: {
      filename: 'denied.pdf',
      name: 'Denied upload',
      mime: 'application/pdf',
      content: 'must not persist',
    },
  });
  expect(limitedUpload.status).toBe(403);

  const foreignUpload = await api(page, config.foreignToken, config.foreignTenantId, '/api/files/upload', {
    method: 'POST',
    upload: {
      filename: 'foreign-tenant.pdf',
      name: 'Foreign tenant fixture',
      mime: 'application/pdf',
      content: '%PDF-1.4\n% foreign tenant content\n%%EOF',
    },
  });
  expect(foreignUpload.status).toBe(201);
  const foreignFileId = foreignUpload.body?.data?.id;
  assert.ok(foreignFileId);

  const ownerListAfterForeignUpload = await api(page, config.ownerToken, config.tenantId, '/api/files?per_page=100');
  expect(ownerListAfterForeignUpload.status).toBe(200);
  expect(ownerListAfterForeignUpload.body?.data?.some((item) => Number(item.id) === Number(foreignFileId))).toBe(false);
  expect(ownerListAfterForeignUpload.body?.data?.some((item) => Number(item.id) === Number(publicFileId))).toBe(true);

  const foreignUserAgainstOwnerTenant = await api(
    page, config.foreignToken, config.tenantId, '/api/files',
  );
  expect(foreignUserAgainstOwnerTenant.status).toBe(403);

  const deleted = await api(page, config.ownerToken, config.tenantId, '/api/files/' + fileId, { method: 'DELETE' });
  expect(deleted.status).toBe(200);
  const trash = await api(page, config.ownerToken, config.tenantId, '/api/files/trash');
  expect(trash.status).toBe(200);
  expect(trash.body?.data?.some((item) => Number(item.id) === Number(fileId))).toBe(true);
  const restored = await api(page, config.ownerToken, config.tenantId, '/api/files/' + fileId + '/restore', { method: 'POST' });
  expect(restored.status).toBe(200);
  const restoredMetadata = await api(page, config.ownerToken, config.tenantId, '/api/files/' + fileId);
  expect(restoredMetadata.status).toBe(200);

  await page.getByTestId('files-integration-status').evaluate((element) => {
    element.textContent = 'Live API contract passed';
  });
  await expect(page.getByTestId('files-integration-status')).toHaveText('Live API contract passed');
});
