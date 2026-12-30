import { createApp, h, ref } from 'vue';
import { createPinia } from 'pinia';
import { createMemoryHistory, createRouter, RouterView } from 'vue-router';
import { useLocaleStore } from '../../src/stores/locale';
import AppHeaderNavigation from '../../src/layouts/AppShell/AppHeaderNavigation/AppHeaderNavigation.vue';
import NotificationsCenter from '../../src/features/notifications/NotificationsCenter.vue';
import Combobox from '../../src/components/composites/Combobox/Combobox.vue';
import Modal from '../../src/components/composites/Modal/Modal.vue';
import Drawer from '../../src/components/composites/Drawer/Drawer.vue';
import FormField from '../../src/components/composites/FormField/FormField.vue';
import ErrorSupportPanel from '../../src/components/composites/ErrorSupportPanel/ErrorSupportPanel.vue';
import DataTable from '../../src/components/patterns/DataTable/DataTable.vue';
import BaseButton from '../../src/components/primitives/BaseButton/BaseButton.vue';
import Card from '../../src/components/patterns/Card/Card.vue';

const router = createRouter({
  history: createMemoryHistory(),
  routes: [
    { path: '/', name: 'a4-home', component: { render: () => h('div', 'A4 home') } },
    { path: '/files', name: 'a4-files', component: { render: () => h('div', { 'data-testid': 'a4-files-route' }, 'Files route') } },
    { path: '/shareholders', name: 'a4-shareholders', component: { render: () => h('div', { 'data-testid': 'a4-shareholders-route' }, 'Shareholders route') } },
  ],
});

const app = createApp({
  setup() {
    const localeStore = useLocaleStore();
    const selected = ref(null);
    const modalOpen = ref(false);
    const drawerOpen = ref(false);
    const modalTriggerVisible = ref(true);
    const drawerTriggerVisible = ref(true);
    const dynamicModalOpen = ref(false);
    const dynamicModalContentReady = ref(false);
    const dynamicDrawerOpen = ref(false);
    const dynamicDrawerContentReady = ref(false);
    const openDynamicModal = () => {
      dynamicModalContentReady.value = false;
      dynamicModalOpen.value = true;
      window.setTimeout(() => { dynamicModalContentReady.value = true; }, 80);
    };
    const openDynamicDrawer = () => {
      dynamicDrawerContentReady.value = false;
      dynamicDrawerOpen.value = true;
      window.setTimeout(() => { dynamicDrawerContentReady.value = true; }, 80);
    };
    const notificationsOpen = ref(false);
    const modalCloseEvents = ref(0);
    const drawerCloseEvents = ref(0);
    const tableSelectedKeys = ref([]);
    const typedSelectedKeys = ref([]);
    const paginationPage = ref(1);
    const missingModalOpen = ref(false);
    const missingDrawerOpen = ref(false);
    const namedIconButtonClicks = ref(0);
    const cardClicks = ref(0);
    const nestedCardClicks = ref(0);
    const tableSort = ref({ key: 'name', dir: 'asc' });
    const tableRowClicks = ref(0);
    const tableActionClicks = ref(0);
    const duplicateSelectedKeys = ref([]);
    const duplicateRows = [
      { id: 'duplicate-id', name: 'Duplicate one' },
      { id: 'duplicate-id', name: 'Duplicate two' },
      { id: 'unique-id', name: 'Unique row' },
    ];
    const unstableRows = ref([{ id: 'mutable-id', name: 'Mutable row' }]);
    const tableRows = [
      { id: 'row-1', name: 'Alpha account', status: 'Active' },
      { id: 'row-2', name: 'Beta account', status: 'Pending' },
    ];
    const tableColumns = [
      { key: 'name', label: 'Account name', sortable: true, priority: 'high' },
      { key: 'status', label: 'Status', priority: 'medium' },
    ];
    const tableSelectionLabels = {
      selectAll: 'Select all accounts',
      selectRow: (row) => `Select ${row.name}`,
    };
    const supportLabels = {
      toggle: 'Technical details',
      errorCode: 'Error code',
      requestId: 'Request reference',
      timestamp: 'Timestamp',
      occurredAt: 'Local time',
      copy: 'Copy support information',
      copied: 'Copied',
      copyFallbackInstruction: 'Select and copy the text below.',
    };
    const options = [
      { value: 'alpha', label: 'Alpha' },
      { value: 'blocked', label: 'Unavailable', disabled: true },
      { value: 'beta', label: 'Beta' },
      { value: 'gamma', label: 'Gamma' },
    ];

    return () => h('main', { style: 'padding: 2rem; display: grid; gap: 2rem; max-width: 42rem;' }, [
      h('section', { 'aria-label': 'Header navigation search test' }, [
        h(AppHeaderNavigation, {
          items: [
            { id: 'files', label: 'ፋይሎች', to: '/files' },
            { id: 'shareholders', label: 'ባለአክሲዮኖች', to: '/shareholders' },
          ],
          applications: [
            { slug: 'workspace', name_am: 'ወርክስፔስ', name_en: 'Workspace', domain: 'app.maalearna.com.et', description_am: 'የሥራ ቦታ', description_en: 'Work area', is_active: true, is_frontend_ready: true, icon_key: 'layout-grid', category: null, display_order: 1 },
            { slug: 'untrusted', name_am: 'ያልታመነ', name_en: 'Untrusted', domain: 'evil.example.com', description_am: '', description_en: '', is_active: true, is_frontend_ready: true, icon_key: null, category: null, display_order: 2 },
          ],
          applicationCatalogueState: 'ready',
        }),
        h('button', {
          type: 'button',
          'data-testid': 'set-locale-en',
          style: 'min-height: 44px;',
          onClick: () => { localeStore.setLocale('en'); document.documentElement.lang = 'en'; },
        }, 'Set English'),
        h('button', {
          type: 'button',
          'data-testid': 'set-locale-am',
          style: 'min-height: 44px;',
          onClick: () => { localeStore.setLocale('am'); document.documentElement.lang = 'am'; },
        }, 'Set Amharic'),
      ]),
      h(RouterView),
      h('section', { 'aria-label': 'Notifications center test' }, [
        h('button', { type: 'button', 'data-testid': 'open-notifications', onClick: () => { notificationsOpen.value = true; } }, 'Open notifications'),
        h(NotificationsCenter, {
          open: notificationsOpen.value,
          onClose: () => { notificationsOpen.value = false; },
        }),
      ]),
      h('section', { 'aria-label': 'Error support panel test' }, [
        h(ErrorSupportPanel, {
          code: 'AUTH_PERMISSION_DENIED',
          requestId: 'req-12345',
          timestamp: '2026-11-15T12:00:00Z',
          occurredAt: '15/11/2019 15:00 E.C.',
          labels: supportLabels,
        }),
      ]),
      h('section', { 'aria-label': 'FormField test' }, [
        h(FormField, {
          label: 'Account reference',
          htmlFor: 'a4-form-field-input',
        }, {
          default: ({ id, 'aria-describedby': describedBy, invalid, required, disabled }) => h('input', {
            id,
            'aria-describedby': describedBy,
            'aria-invalid': invalid ? 'true' : undefined,
            required,
            disabled,
            'data-testid': 'form-field-control',
            style: 'min-height: 44px; width: 100%;',
          }),
          help: () => h('span', { 'data-testid': 'form-field-help-slot' }, 'Enter the account reference.'),
        }),
      ]),
      h('section', { 'aria-label': 'Combobox test' }, [
        h('h1', 'Combobox browser test'),
        h(Combobox, {
          modelValue: selected.value,
          options,
          ariaLabel: 'Choose an item',
          placeholder: 'Choose an item',
          'onUpdate:modelValue': (value) => { selected.value = value; },
        }),
        h('output', { 'data-testid': 'combobox-selected', 'aria-live': 'polite' }, String(selected.value ?? 'none')),
        h('button', { type: 'button', 'data-testid': 'after-combobox' }, 'After combobox'),
      ]),
      h('section', { 'aria-label': 'DataTable test' }, [
        h(DataTable, {
          columns: tableColumns,
          rows: tableRows,
          rowKey: (row) => row.id,
          selectable: true,
          selectedKeys: tableSelectedKeys.value,
          selectionLabels: tableSelectionLabels,
          sortKey: tableSort.value.key,
          sortDir: tableSort.value.dir,
          'onUpdate:selectedKeys': (keys) => { tableSelectedKeys.value = keys; },
          'onUpdate:sort': (sort) => { tableSort.value = sort; },
          onRowClick: () => { tableRowClicks.value += 1; },
        }, {
          'row-actions': ({ row }) => h('button', {
            type: 'button',
            'aria-label': `Open ${row.name}`,
            'data-testid': `table-action-${row.id}`,
            onClick: () => { tableActionClicks.value += 1; },
          }, 'Open'),
        }),
        h('output', { 'data-testid': 'table-selected-keys' }, tableSelectedKeys.value.join(',')),
        h('output', { 'data-testid': 'table-sort' }, `${tableSort.value.key}:${tableSort.value.dir}`),
        h('output', { 'data-testid': 'table-row-clicks' }, String(tableRowClicks.value)),
        h('output', { 'data-testid': 'table-action-clicks' }, String(tableActionClicks.value)),
      ]),
      h('section', { 'aria-label': 'DataTable duplicate identity test', 'data-testid': 'duplicate-table-fixture' }, [
        h(DataTable, {
          columns: [{ key: 'name', label: 'Record', priority: 'high' }],
          rows: duplicateRows,
          rowKey: (row) => row.id,
          selectable: true,
          selectedKeys: duplicateSelectedKeys.value,
          selectionLabels: { selectAll: 'Select all records', selectRow: (row) => `Select ${row.name}` },
          'onUpdate:selectedKeys': (keys) => { duplicateSelectedKeys.value = keys; },
        }),
        h('output', { 'data-testid': 'duplicate-table-selected' }, duplicateSelectedKeys.value.join(',')),
      ]),
      h('section', { 'aria-label': 'DataTable unstable identity test', 'data-testid': 'unstable-table-fixture' }, [
        h('button', { type: 'button', 'data-testid': 'mutate-unstable-row-key', onClick: () => { unstableRows.value[0].id = 'mutated-id'; } }, 'Mutate row identity'),
        h(DataTable, {
          columns: [{ key: 'name', label: 'Record', priority: 'high' }],
          rows: unstableRows.value,
          rowKey: (row) => row.id,
          selectable: true,
          selectionLabels: { selectAll: 'Select mutable records', selectRow: (row) => `Select ${row.name}` },
        }),
      ]),
      h('section', { 'aria-label': 'DataTable typed-key and pagination test', 'data-testid': 'typed-table-fixture' }, [
        h(DataTable, {
          columns: [{ key: 'name', label: 'Record', sortable: true, priority: 'high' }],
          rows: [{ id: 1, name: 'Numeric key' }, { id: '1', name: 'String key' }],
          rowKey: (row) => row.id,
          selectable: true,
          selectedKeys: typedSelectedKeys.value,
          selectionLabels: { selectAll: 'Select all typed keys', selectRow: (row) => `Select ${row.name}` },
          pagination: { page: paginationPage.value, perPage: 10, total: 21 },
          paginationLabels: {
            ariaLabel: 'Typed-key pagination',
            perPageLabel: 'Rows per page',
            previousLabel: 'Previous page',
            nextLabel: 'Next page',
            totalLabel: ({ from, to, totalItems }) => `Showing ${from}-${to} of ${totalItems}`,
          },
          'onUpdate:selectedKeys': (keys) => { typedSelectedKeys.value = keys; },
          'onUpdate:page': (page) => { paginationPage.value = page; },
        }),
        h('output', { 'data-testid': 'typed-table-selected' }, typedSelectedKeys.value.map((key) => `${typeof key}:${key}`).join(',')),
        h('output', { 'data-testid': 'typed-table-page' }, String(paginationPage.value)),
      ]),
      h('section', { 'aria-label': 'Interactive Card keyboard test' }, [
        h(Card, {
          clickable: true,
          actionLabel: 'Open record details',
          'data-testid': 'keyboard-card',
          onClick: () => { cardClicks.value += 1; },
        }, { default: () => h('div', [
          h('span', 'Record summary'),
          h('button', { type: 'button', 'data-testid': 'nested-card-button', onClick: () => { nestedCardClicks.value += 1; } }, 'Nested action'),
        ]) }),
        h('output', { 'data-testid': 'keyboard-card-clicks' }, String(cardClicks.value)),
        h('output', { 'data-testid': 'nested-card-clicks' }, String(nestedCardClicks.value)),
      ]),
      h('section', { 'aria-label': 'BaseButton accessible-name enforcement test' }, [
        h(BaseButton, { iconOnly: true, 'data-testid': 'unnamed-icon-button' }, { default: () => h('span', { 'aria-hidden': 'true' }, '●') }),
        h(BaseButton, {
          iconOnly: true,
          ariaLabel: 'Open details',
          'data-testid': 'named-icon-button',
          onClick: () => { namedIconButtonClicks.value += 1; },
        }, { default: () => h('span', { 'aria-hidden': 'true' }, '●') }),
        h('output', { 'data-testid': 'named-icon-button-clicks' }, String(namedIconButtonClicks.value)),
      ]),
      h('section', { 'aria-label': 'Missing dialog close-label fail-closed test' }, [
        h('button', { type: 'button', 'data-testid': 'open-missing-label-modal', onClick: () => { missingModalOpen.value = true; } }, 'Open unnamed modal'),
        h(Modal, { open: missingModalOpen.value, title: 'Missing close label modal', 'onUpdate:open': (value) => { missingModalOpen.value = value; } }, { default: () => h('p', 'Modal content') }),
        h('button', { type: 'button', 'data-testid': 'open-missing-label-drawer', onClick: () => { missingDrawerOpen.value = true; } }, 'Open unnamed drawer'),
        h(Drawer, { open: missingDrawerOpen.value, title: 'Missing close label drawer', 'onUpdate:open': (value) => { missingDrawerOpen.value = value; } }, { default: () => h('p', 'Drawer content') }),
      ]),
      h('section', { 'aria-label': 'Modal test' }, [
        modalTriggerVisible.value ? h('button', { type: 'button', 'data-testid': 'open-modal', onClick: () => { modalOpen.value = true; } }, 'Open modal') : null,
        h(Modal, {
          open: modalOpen.value,
          title: 'A4 modal title',
          closeLabel: 'Close modal',
          'onUpdate:open': (value) => { modalOpen.value = value; },
          onClose: () => { modalCloseEvents.value += 1; },
        }, { default: () => h('div', [
          h('button', { type: 'button', autofocus: true, 'data-testid': 'modal-inside' }, 'Modal content'),
          h('button', { type: 'button', 'data-testid': 'remove-modal-opener', onClick: () => { modalTriggerVisible.value = false; } }, 'Remove opener'),
        ]) }),
        h('output', { 'data-testid': 'modal-close-events' }, String(modalCloseEvents.value)),
      ]),
      h('section', { 'aria-label': 'Drawer test' }, [
        drawerTriggerVisible.value ? h('button', { type: 'button', 'data-testid': 'open-drawer', onClick: () => { drawerOpen.value = true; } }, 'Open drawer') : null,
        h(Drawer, {
          open: drawerOpen.value,
          title: 'A4 drawer title',
          closeLabel: 'Close drawer',
          'onUpdate:open': (value) => { drawerOpen.value = value; },
          onClose: () => { drawerCloseEvents.value += 1; },
        }, { default: () => h('div', [
          h('button', { type: 'button', autofocus: true, 'data-testid': 'drawer-inside' }, 'Drawer content'),
          h('button', { type: 'button', 'data-testid': 'remove-drawer-opener', onClick: () => { drawerTriggerVisible.value = false; } }, 'Remove opener'),
        ]) }),
        h('output', { 'data-testid': 'drawer-close-events' }, String(drawerCloseEvents.value)),
      ]),
      h('section', { 'aria-label': 'Dynamic Modal focus test' }, [
        h('button', { type: 'button', 'data-testid': 'open-dynamic-modal', onClick: openDynamicModal }, 'Open dynamic modal'),
        h(Modal, {
          open: dynamicModalOpen.value,
          title: 'Dynamic modal',
          dismissible: false,
          'onUpdate:open': (value) => { dynamicModalOpen.value = value; },
        }, { default: () => dynamicModalContentReady.value
          ? h('button', { type: 'button', autofocus: true, 'data-testid': 'dynamic-modal-control', onClick: () => { dynamicModalOpen.value = false; } }, 'Close dynamic modal')
          : null }),
      ]),
      h('section', { 'aria-label': 'Dynamic Drawer focus test' }, [
        h('button', { type: 'button', 'data-testid': 'open-dynamic-drawer', onClick: openDynamicDrawer }, 'Open dynamic drawer'),
        h(Drawer, {
          open: dynamicDrawerOpen.value,
          title: 'Dynamic drawer',
          dismissible: false,
          'onUpdate:open': (value) => { dynamicDrawerOpen.value = value; },
        }, { default: () => dynamicDrawerContentReady.value
          ? h('button', { type: 'button', autofocus: true, 'data-testid': 'dynamic-drawer-control', onClick: () => { dynamicDrawerOpen.value = false; } }, 'Close dynamic drawer')
          : null }),
      ]),
    ]);
  },
});
app.use(createPinia());
app.use(router);
app.mount('#app');
