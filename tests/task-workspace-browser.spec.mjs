import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const baseUrl = process.env.TASK_WORKSPACE_APP_URL ?? 'http://127.0.0.1:4178/';

const ecDate = {
  year: 2019,
  month: 3,
  day: 16,
  iso: '2019-03-16',
  formatted_am: 'ጥር 16 2019',
  formatted_en: 'Tir 16, 2019',
};

const initialTask = {
  id: 'a8b0c4f2-8d3b-4f7e-9a2c-1b3d5e7f9a11',
  tenant_id: 9001,
  task_scope: 'personal',
  title: 'የሳምንቱ ሪፖርት',
  description: 'የድርጅቱን ሳምንታዊ ሪፖርት ያዘጋጁ።',
  status: 'todo',
  priority: 'high',
  due_on: '2026-11-25',
  due_on_ec: ecDate,
  progress_percent: 0,
  created_by: 9001,
  assigned_to_user_id: 9001,
  updated_by: 9001,
  completed_at: null,
  version: 1,
  created_at: '2026-11-25T06:00:00Z',
  updated_at: '2026-11-25T06:00:00Z',
};

async function installTaskApi(page) {
  const captured = { create: null, updates: [], assignments: [], dependencies: [], removals: [] };
  let task = { ...initialTask, dependencies: [] };
  const prerequisite = { ...initialTask, id: 'c0d2e6f4-0f5d-4a9b-9c4e-3d5f7a9b1c33', title: 'የቅድሚያ ማረጋገጫ', dependencies: [] };
  await page.route('**/api/tasks**', async (route) => {
    const request = route.request();
    const method = request.method();
    const path = new URL(request.url()).pathname;
    if (method === 'GET' && path.endsWith('/' + task.id)) return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, data: task }) });
    if (method === 'GET') {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          data: { data: [task, prerequisite], current_page: 1, last_page: 1, per_page: 50, total: 2 },
        }),
      });
    }
    // Match task sub-resource writes before the generic task-create POST.
    // Otherwise /assign and /dependencies are incorrectly recorded as creates.
    // Specific task mutations must be matched before generic task creation.
    if (method === 'POST' && path.endsWith('/assign')) { const body=request.postDataJSON(); captured.assignments.push(body); task={...task,assigned_to_user_id:body.assigned_to_user_id,version:task.version+1}; return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({success:true,data:task})}); }
    if (method === 'POST' && path.endsWith('/dependencies')) { const body=request.postDataJSON(); captured.dependencies.push(body); task={...task,dependencies:[...(task.dependencies??[]),{id:prerequisite.id,title:prerequisite.title,status:prerequisite.status}],version:task.version+1}; return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({success:true,data:task})}); }
    if (method === 'POST') {
      captured.create = request.postDataJSON();
      task = {
        ...task,
        id: 'b9c1d5e3-9e4c-4f8a-8b3d-2c4e6f8a0b22',
        title: captured.create.title,
        description: captured.create.description,
        priority: captured.create.priority,
        due_on_ec: captured.create.due_on_ec ? { ...captured.create.due_on_ec, iso: '2019-03-16', formatted_am: 'ጥር 16 2019', formatted_en: 'Tir 16, 2019' } : null,
        version: 1,
      };
      return route.fulfill({
        status: 201,
        contentType: 'application/json',
        body: JSON.stringify({ success: true, data: task }),
      });
    }
    if (method === 'DELETE' && path.includes('/dependencies/')) { captured.removals.push({url:request.url(),params:new URL(request.url()).searchParams.toString()}); task={...task,dependencies:[],version:task.version+1}; return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({success:true,data:task})}); }
    if (method === 'PATCH') {
      const body = request.postDataJSON();
      captured.updates.push(body);
      task = { ...task, ...body, version: task.version + 1 };
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true, data: task }),
      });
    }
    return route.fulfill({ status: 405, contentType: 'application/json', body: '{}' });
  });
  return captured;
}

async function mountWorkspace(page, permissions = null) {
  const query = permissions ? `?permissions=${encodeURIComponent(permissions.join(','))}` : '';
  await page.goto(new URL(`/tests/fixtures/task-workspace-browser.html${query}`, baseUrl).toString());
  await expect(page.getByTestId('task-list')).toBeVisible();
  await expect(page.getByTestId('task-card').first()).toBeVisible();
}

test.describe('ARNA D08 Task workspace', () => {
  test('creates a personal task with an Ethiopian Calendar due date through the D08 API', async ({ page }) => {
    const captured = await installTaskApi(page);
    const consoleErrors = [];
    page.on('console', (message) => { if (message.type() === 'error') consoleErrors.push(message.text()); });
    page.on('requestfailed', (request) => consoleErrors.push(`request failed: ${request.method()} ${request.url()} ${request.failure()?.errorText ?? ''}`));
    await mountWorkspace(page);

    await expect(page.getByRole('heading', { name: 'የሳምንቱ ሪፖርት' })).toBeVisible();
    await expect(page.getByText('ጥር 16 2019').first()).toBeVisible();

    await page.getByTestId('task-create-toggle').click();
    const form = page.getByTestId('task-create-form');
    await form.getByTestId('task-title-input').fill('የወር መጨረሻ ሂሳብ');
    await form.getByLabel('ቅድሚያ').selectOption('urgent');
    await form.getByLabel('ዓመት').fill('2019');
    await form.getByLabel('ወር').fill('3');
    await form.getByLabel('ቀን').fill('20');
    const submitButton = form.getByTestId('task-submit');
    const submitDiagnostics = await form.evaluate((element) => {
      const button = element.querySelector('[data-testid="task-submit"]');
      const invalidFields = [...element.querySelectorAll(':invalid')].map((field) => ({
        tag: field.tagName,
        type: field.getAttribute('type'),
        value: field.value,
        pattern: field.getAttribute('pattern'),
        required: field.required,
      }));
      window.__taskWorkspaceSubmitEvents = { click: false, submit: false };
      button?.addEventListener('click', () => { window.__taskWorkspaceSubmitEvents.click = true; }, { once: true });
      element.addEventListener('submit', () => { window.__taskWorkspaceSubmitEvents.submit = true; }, { once: true });
      return { valid: element.checkValidity(), disabled: button?.disabled ?? null, invalidFields };
    });
    await submitButton.click();
    await page.waitForTimeout(250);
    if (!captured.create) {
      const events = await page.evaluate(() => window.__taskWorkspaceSubmitEvents);
      throw new Error(`Task creation was not observed: ${await page.locator('[role="alert"]').textContent()} | diagnostics=${JSON.stringify({ ...submitDiagnostics, events })} | ${consoleErrors.join(' | ')}`);
    }
    expect(captured.create).toMatchObject({
      task_scope: 'personal',
      title: 'የወር መጨረሻ ሂሳብ',
      priority: 'urgent',
      assigned_to_user_id: 9001,
      due_on_ec: { year: 2019, month: 3, day: 20 },
    });
    expect(captured.create).not.toHaveProperty('calendar_id');
    expect(captured.create).not.toHaveProperty('event_id');
  });

  test('updates status and progress using optimistic task versions', async ({ page }) => {
    const captured = await installTaskApi(page);
    await mountWorkspace(page);

    const card = page.getByTestId('task-card').first();
    await card.getByTestId('task-status').selectOption('in_progress');
    await expect.poll(() => captured.updates.length).toBe(1);
    expect(captured.updates[0]).toEqual({ version: 1, status: 'in_progress' });

    const progress = card.getByTestId('task-progress');
    await progress.evaluate((element) => {
      element.value = '35';
      element.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await card.getByTestId('task-progress-save').click();
    await expect.poll(() => captured.updates.length).toBe(2);
    expect(captured.updates[1]).toEqual({ version: 2, progress_percent: 35 });
  });

  test('reassigns a task and adds/removes prerequisites using optimistic versions', async ({ page }) => {
 const captured=await installTaskApi(page); await mountWorkspace(page);
 const card=page.getByTestId('task-card').first();
 await card.getByTestId('task-manage-'+initialTask.id).click();
 await card.getByLabel('የተመደበለት ተጠቃሚ መለያ').fill('9002');
 await card.getByRole('button',{name:'ክፍፍሉን አስቀምጥ'}).click();
 await expect.poll(()=>captured.assignments.length).toBe(1);
 expect(captured.assignments[0]).toEqual({version:1,assigned_to_user_id:9002});
 await card.getByLabel('ቅድመ ተግባር').selectOption('c0d2e6f4-0f5d-4a9b-9c4e-3d5f7a9b1c33');
 await card.getByRole('button',{name:'ቅድመ ተግባር ጨምር'}).click();
 await expect.poll(()=>captured.dependencies.length).toBe(1);
 expect(captured.dependencies[0]).toEqual({version:2,depends_on_task_id:'c0d2e6f4-0f5d-4a9b-9c4e-3d5f7a9b1c33'});
 await card.getByTestId('task-remove-dependency-c0d2e6f4-0f5d-4a9b-9c4e-3d5f7a9b1c33').click();
 await expect.poll(()=>captured.removals.length).toBe(1);
 expect(captured.removals[0].params).toBe('version=3');
});
test('assignment controls require task.assign while creators retain dependency management', async ({ page }) => {
    const captured = await installTaskApi(page);
    await mountWorkspace(page, ['task.view', 'task.create', 'task.update']);
    const card = page.getByTestId('task-card').first();
    await card.getByTestId('task-manage-' + initialTask.id).click();
    await expect(card.getByRole('heading', { name: 'ቅድመ ተግባራት' })).toBeVisible();
    await expect(card.getByLabel('የተመደበለት ተጠቃሚ መለያ')).toHaveCount(0);
    await expect(card.getByLabel('ቅድመ ተግባር')).toBeVisible();
    await card.getByLabel('ቅድመ ተግባር').selectOption('c0d2e6f4-0f5d-4a9b-9c4e-3d5f7a9b1c33');
    await card.getByRole('button', { name: 'ቅድመ ተግባር ጨምር' }).click();
    await expect.poll(() => captured.dependencies.length).toBe(1);
    expect(captured.assignments).toHaveLength(0);
  });

test('workspace controls meet automated accessibility checks', async ({ page }) => {
    await installTaskApi(page);
    await mountWorkspace(page);
    const results = await new AxeBuilder({ page }).include('.task-workspace').analyze();
    expect(results.violations).toEqual([]);
  });
});
