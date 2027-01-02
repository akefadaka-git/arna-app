import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';

const read = (path) => readFileSync(path, 'utf8');

function listVueFiles(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) return listVueFiles(path);
    return entry.isFile() && entry.name.endsWith('.vue') ? [path] : [];
  });
}

const vueSources = () => listVueFiles('src');

test('Combobox declares and wires the keyboard and ARIA contract', () => {
  const source = read('src/components/composites/Combobox/Combobox.vue');
  for (const key of ['ArrowDown', 'ArrowUp', 'Home', 'End', 'Enter', 'Escape', 'Tab']) {
    assert.ok(source.includes(`case '${key}'`), `Combobox must handle ${key}`);
  }
  assert.match(source, /@keydown="onKeydown"/);
  assert.match(source, /role="combobox"/);
  assert.match(source, /role="listbox"/);
  assert.match(source, /role="option"/);
  assert.match(source, /aria-activedescendant/);
  assert.match(source, /option\.disabled/);
  assert.match(source, /update:modelValue/);
  assert.match(source, /search', query: string/);
});

test('FileUploader preserves the upload boundary and abort lifecycle', () => {
  const source = read('src/components/patterns/FileUploader/FileUploader.vue');
  assert.match(source, /upload: UploadFn/);
  assert.match(source, /signal: AbortSignal/);
  assert.match(source, /new AbortController\(\)/);
  assert.match(source, /controller\.abort\(\)/);
  assert.match(source, /onBeforeUnmount\(\(\) =>/);
  assert.match(source, /@reject-file="onInputReject"/);
  assert.match(source, /items\.value\.find\(\(queued\) => queued\.localId === item\.localId\)/);
  assert.match(source, /abortControllers\.clear\(\)/);
  for (const event of ['uploaded', 'failed', 'removed', 'completed', 'rejected']) {
    assert.match(source, new RegExp(`event: '${event}'`), `missing ${event} event`);
  }
  for (const reason of ['size', 'type', 'count']) {
    assert.match(source, new RegExp(`reason: '${reason}'`), `missing ${reason} rejection`);
  }
  assert.match(source, /server/);
});

test('PermissionGate is a presentation gate backed by the auth permission set', () => {
  const source = read('src/components/patterns/PermissionGate/PermissionGate.vue');
  assert.match(source, /Conditional rendering based on the authenticated user's permissions/);
  assert.match(source, /authStore\.permissions/);
  assert.match(source, /const isAuthorized = computed<boolean>/);
  assert.match(source, /required\.length === 0/);
  assert.match(source, /<slot v-if="isAuthorized"/);
  assert.match(source, /name="fallback"/);
});

test('Modal and Drawer expose the optional close-label risk explicitly', () => {
  for (const path of [
    'src/components/composites/Modal/Modal.vue',
    'src/components/composites/Drawer/Drawer.vue',
  ]) {
    const source = read(path);
    assert.match(source, /closeLabel\?: string/);
    assert.match(source, /:aria-label="closeLabel \?\? ''"/);
    assert.match(source, /data-testid="(?:modal|drawer)-close"/);
    assert.match(source, /update:open/);
    assert.match(source, /event: 'close'/);
  }
});

test('icon-only buttons fail closed in production when the accessible name is absent', () => {
  const source = read('src/components/primitives/BaseButton/BaseButton.vue');
  assert.match(source, /const hasAccessibleName = computed<boolean>/);
  assert.match(source, /props\.iconOnly && !hasAccessibleName\.value/);
  assert.match(source, /:data-accessibility-error="iconOnly && !hasAccessibleName \? 'missing-name' : undefined"/);
});

test('clickable Card uses a semantic group and a separately named native action', () => {
  const cardSource = read('src/components/patterns/Card/Card.vue');
  assert.match(cardSource, /:role="clickable \? 'group' : undefined"/);
  assert.doesNotMatch(cardSource, /:tabindex=/);
  assert.doesNotMatch(cardSource, /onRootKeydown|onRootClick/);
  assert.match(cardSource, /actionLabel\?: string/);
  assert.match(cardSource, /v-if="clickable && actionLabel\?\.trim\(\)"/);
  assert.match(cardSource, /<button[\s\S]*?data-testid="card-action"[\s\S]*?@click="onActionClick"/);
  assert.match(cardSource, /function onActionClick\(event: MouseEvent\): void/);
  assert.match(cardSource, /emit\('click', event\)/);
  assert.match(cardSource, /props\.clickable && !props\.actionLabel\?\.trim\(\)/);

  const tagPattern = /<Card\b(?:[^>"']|"[^"]*"|'[^']*')*>/g;
  for (const path of vueSources().filter((path) => path !== 'src/components/patterns/Card/Card.vue')) {
    const tags = read(path).match(tagPattern) ?? [];
    for (const tag of tags) {
      assert.doesNotMatch(tag, /(?:^|\s):?clickable(?:\s|=|>)/,
        path + ' must not opt into Card action mode without a dedicated accessibility review');
    }
  }
});

test('all shared button wrappers forward the icon-only accessible-name contract', () => {
  const wrappers = [
    ['src/components/primitives/PrimaryButton/PrimaryButton.vue', 'primary'],
    ['src/components/primitives/SecondaryButton/SecondaryButton.vue', 'secondary'],
    ['src/components/primitives/DangerButton/DangerButton.vue', 'danger'],
    ['src/components/primitives/GhostButton/GhostButton.vue', 'ghost'],
    ['src/components/primitives/LinkButton/LinkButton.vue', 'link'],
  ];
  for (const [path, variant] of wrappers) {
    const source = read(path);
    assert.match(source, /iconOnly\?: boolean/, path + ' must expose iconOnly');
    assert.match(source, /ariaLabel\?: string/, path + ' must expose ariaLabel');
    assert.match(source, /:icon-only="iconOnly"/, path + ' must forward iconOnly');
    assert.match(source, /:aria-label="ariaLabel"/, path + ' must forward the accessible name');
    assert.match(source, new RegExp('variant="' + variant + '"'));
  }

  const iconButton = read('src/components/primitives/IconButton/IconButton.vue');
  assert.match(iconButton, /ariaLabel: string/, 'IconButton must require an accessible name');
  assert.match(iconButton, /:icon-only="true"/);
  assert.match(iconButton, /:aria-label="ariaLabel"/);

  const tagPattern = /<BaseButton\b(?:[^>"']|"[^"]*"|'[^']*')*>/g;
  for (const path of vueSources().filter((path) => path !== 'src/components/primitives/BaseButton/BaseButton.vue')) {
    const tags = read(path).match(tagPattern) ?? [];
    for (const tag of tags) {
      if (/(?:^|\s):?icon-only(?:\s|=|>)/.test(tag)) {
        assert.match(tag, /(?::aria-label|aria-label|:aria-labelledby|aria-labelledby)\s*=/,
          path + ' icon-only BaseButton must bind an accessible name');
      }
    }
  }
});

test('Modal and Drawer use deterministic focus entry and never render an unnamed close button', () => {
  for (const [path, prefix] of [
    ['src/components/composites/Modal/Modal.vue', 'modal'],
    ['src/components/composites/Drawer/Drawer.vue', 'drawer'],
  ]) {
    const source = read(path);
    assert.match(source, /function focusInitialElement\(\): void/);
    assert.match(source, /dialog\.showModal\(\);\s*focusInitialElement\(\);\s*observeDynamicAutofocus\(\);/);
    assert.match(source, /new MutationObserver\(/);
    assert.match(source, /document\.activeElement !== dialog/);
    assert.match(source, /stopObservingDynamicAutofocus\(\)/);
    assert.match(source, /captureReturnFocus\(\)/);
    assert.match(source, /restoreReturnFocus\(\)/);
    assert.match(source, /DOCUMENT_POSITION_FOLLOWING/);
    assert.match(source, /returnFocusFallback/);
    assert.match(source, /hasCloseLabel = computed<boolean>/);
    assert.match(source, /v-if="dismissible && hasCloseLabel"/);
    assert.match(source, new RegExp(`data-close-control-unavailable="dismissible && !hasCloseLabel \\? 'missing-label' : undefined"`));
    assert.match(source, new RegExp(`data-testid="${prefix}-root"`));
  }
});

test('DataTable preserves typed keys and detects invalid, duplicate and unstable row identities', () => {
  const source = read('src/components/patterns/DataTable/DataTable.vue');
  assert.match(source, /computed<Set<string \| number>>\(/);
  assert.match(source, /rowIdentitySnapshot = computed<RowIdentitySnapshot>/);
  assert.match(source, /duplicateIndices\.add\(firstIndex\)/);
  assert.match(source, /previousObjectKeys\.has\(objectRow\)/);
  assert.match(source, /Number\.isFinite\(key\)/);
  assert.match(source, /function isRowSelected\(key: string \| number, index: number\)/);
  assert.match(source, /rowIdentityError\(index\) !== undefined/);
  assert.match(source, /const pageKeySet = new Set\(pageKeys\)/);
  assert.match(source, /data-row-key-type/);
});

test('inspected Modal consumers pass dedicated close labels', () => {
  const consumers = [
    'src/features/loans/LoanRejectForm.vue',
    'src/features/loans/LoanApproveForm.vue',
    'src/features/wallet/WalletOpenForm.vue',
    'src/features/loans/LoanDisburseForm.vue',
    'src/features/loans/LoanWriteOffForm.vue',
    'src/features/wallet/WalletAdjustForm.vue',
    'src/features/wallet/WalletPaymentForm.vue',
    'src/features/loans/LoanRepaymentForm.vue',
    'src/features/loans/LoanCollateralForm.vue',
    'src/features/loans/LoanRestructureForm.vue',
    'src/features/loans/LoanApplicationForm.vue',
    'src/features/wallet/WalletObligationForm.vue',
    'src/features/wallet/WalletAllocationForm.vue',
    'src/features/loans/LoanCollateralReleaseForm.vue',
    'src/features/wallet/WalletAllocationReverseDialog.vue',
    'src/features/shareholders/HoldingEntryForm/HoldingEntryForm.vue',
    'src/features/shareholders/CertificateIssueForm/CertificateIssueForm.vue',
    'src/features/shareholders/CertificateCancelDialog/CertificateCancelDialog.vue',
    'src/features/files/FilesListView/FilesListView.vue',
  ];
  for (const path of consumers) {
    const source = read(path);
    assert.match(source, /<Modal[\s\S]*?:close-label="labels\./, `${path} must bind translated close label`);
  }
  for (const path of [
    'src/features/wallet/labels.ts',
    'src/features/loans/labels.ts',
    'src/features/shareholders/labels.ts',
    'src/features/files/labels.ts',
  ]) {
    assert.match(read(path), /closeLabel|uploadModalCloseLabel/);
  }
});


test('all SearchBar consumers provide a translated clear-button accessible name', () => {
  const component = read('src/components/composites/SearchBar/SearchBar.vue');
  assert.match(component, /clearLabel: string;/);
  assert.doesNotMatch(component, /clearLabel\?: string/);

  const consumers = [
    ['src/features/files/FilesListView/FilesListView.vue', 'files-list-view-search'],
    ['src/features/wallet/WalletListView.vue', 'wallet-list-view-search'],
    ['src/features/shareholders/ShareholderListView/ShareholderListView.vue', 'shareholder-list-view-search'],
  ];
  for (const [path, testId] of consumers) {
    const source = read(path);
    assert.match(source, new RegExp(`<SearchBar[\\s\\S]*?:clear-label="labels\\.searchClearLabel"[\\s\\S]*?data-testid="${testId}"`), `${path} must bind SearchBar clearLabel`);
  }

  const labelSources = [
    'src/features/files/labels.ts',
    'src/features/wallet/labels.ts',
    'src/features/shareholders/labels.ts',
  ];
  for (const path of labelSources) {
    const source = read(path);
    const match = source.match(/searchClearLabel:\s*'([^']+)'/);
    assert.ok(match, `${path} must provide a search clear label`);
    assert.equal(match[1], 'የፍለጋ ጽሑፉን አጽዳ', `${path} must use the approved Amharic clear label`);
  }
});


test('AppHeaderNavigation search chrome follows the active Amharic or English locale', () => {
  const source = read('src/layouts/AppShell/AppHeaderNavigation/AppHeaderNavigation.vue');
  const messages = read('src/core/localization/messages.ts');
  assert.match(source, /useLocaleStore/);
  assert.match(source, /useAppTranslations/);
  assert.match(source, /resolveNavigationLabel/);
  assert.match(source, /function displayLabel\(item: SearchNavItem\): string/);
  assert.match(source, /resolveNavigationLabel\(item\.id, item\.label, localeStore\.locale, t\)/);
  for (const label of ["'nav.dashboard': 'Dashboard'", "'nav.files': 'Documents'", "'nav.shareholders': 'Shareholders'", "'nav.wallets': 'Wallets'", "'nav.loans': 'Loans'", "'nav.governance': 'Governance'"]) {
    assert.ok(messages.includes(label), `missing shared English navigation message: ${label}`);
  }
  assert.match(source, /function applicationLabel\(application: LauncherApplication\): string/);
  assert.match(source, /resolvePlatformApplicationDestination\(application\.domain\)/);
  assert.match(source, /\.filter\(\(application\) => application\.is_active\)/);
  assert.doesNotMatch(source, /is_frontend_ready/);
  assert.match(source, /item\.keywords/);
  assert.match(source, /window\.location\.assign\(item\.href\)/);
  for (const key of [
    "'shell.search.title': 'Search ARNA'",
    "'shell.search.description': 'Find an available module or page'",
    "'shell.search.close': 'Close search'",
    "'shell.search.placeholder': 'Search modules and pages…'",
    "'shell.search.empty': 'No matching modules or pages'",
    "'shell.search.applications': 'Applications'",
    "'shell.search.pages': 'Pages'",
    "'shell.search.unavailableApplications': 'Application list is temporarily unavailable.'",
  ]) {
    assert.ok(messages.includes(key), `missing shared search message: ${key}`);
  }
  assert.doesNotMatch(source, /aria-label="Search ARNA modules and pages"|>Search ARNA<|>No matching modules or pages/);
});

test('checkbox and Combobox pointer targets meet the compact-control minimum', () => {
  const checkbox = read('src/components/primitives/BaseCheckbox/BaseCheckbox.vue');
  assert.match(checkbox, /min-width:\s*24px/);
  assert.match(checkbox, /min-height:\s*24px/);
  const combobox = read('src/components/composites/Combobox/Combobox.vue');
  assert.match(combobox, /\.combobox__option\s*\{[^}]*min-height:\s*32px/s);
});


test('every DataTable consumer instance binds a stable key, rows, columns and localized controls', () => {
  const paths = vueSources().filter((path) => path !== 'src/components/patterns/DataTable/DataTable.vue');
  const tagPattern = /<DataTable\b(?:[^>"']|"[^"]*"|'[^']*')*>/g;
  let instanceCount = 0;
  let consumerCount = 0;

  for (const path of paths) {
    const source = read(path);
    const tags = source.match(tagPattern) ?? [];
    if (tags.length === 0) continue;
    consumerCount += 1;

    for (const [index, tag] of tags.entries()) {
      instanceCount += 1;
      const label = path + ' DataTable instance ' + (index + 1);
      assert.match(tag, /:row-key\s*=/, label + ' must bind row-key');
      assert.match(tag, /:rows\s*=/, label + ' must bind rows');
      assert.match(tag, /:columns\s*=/, label + ' must bind columns');

      const rowKeyBinding = tag.match(/:row-key\s*=\s*["']([^"']+)["']/);
      assert.ok(rowKeyBinding, label + ' must use an explicit row-key binding');
      const expression = rowKeyBinding[1].trim();
      assert.doesNotMatch(expression, /Math\.random|Date\.now|randomUUID|performance\.now|index/i,
        label + ' must not derive identity from randomness, time, or array position');

      if (/^[A-Za-z_$][\w$]*$/.test(expression)) {
        assert.match(
          source,
          new RegExp('(?:function\\s+' + expression + '\\s*\\(|(?:const|let)\\s+' + expression + '\\s*=)'),
          label + ' must resolve to a declared row-key function or binding',
        );
      }

      if (/(?:^|\s)(?::?selectable)(?:\s|=|>)/.test(tag)) {
        assert.match(tag, /:selection-labels\s*=/, label + ' must localize selection controls');
      }
      if (/(?:^|\s):pagination\s*=/.test(tag)) {
        assert.match(tag, /:pagination-labels\s*=/, label + ' must localize pagination controls');
      }
    }
  }

  assert.ok(consumerCount >= 17, 'expected repository-wide DataTable consumer coverage, found ' + consumerCount + ' files');
  assert.ok(instanceCount >= 25, 'expected repository-wide DataTable instance coverage, found ' + instanceCount + ' instances');
});

test('all generic Modal consumers provide a translated close label and generic Drawer has no unreviewed consumers', () => {
  const paths = vueSources();
  let modalConsumerCount = 0;
  let genericDrawerCount = 0;
  const modalTagPattern = /<Modal\b(?:[^>"']|"[^"]*"|'[^']*')*>/g;
  const drawerTagPattern = /<Drawer\b(?:[^>"']|"[^"]*"|'[^']*')*>/g;

  for (const path of paths) {
    if (path === 'src/components/composites/Modal/Modal.vue') continue;
    const source = read(path);
    const modalTags = source.match(modalTagPattern) ?? [];
    for (const [index, tag] of modalTags.entries()) {
      modalConsumerCount += 1;
      assert.match(tag, /:close-label\s*=/,
        path + ' Modal instance ' + (index + 1) + ' must bind a translated close label');
    }

    if (path === 'src/components/composites/Drawer/Drawer.vue') continue;
    genericDrawerCount += (source.match(drawerTagPattern) ?? []).length;
  }

  assert.ok(modalConsumerCount >= 20, 'expected full Modal consumer census, found ' + modalConsumerCount);
  assert.equal(genericDrawerCount, 0,
    'generic Drawer must remain consumer-free until a feature integration is explicitly audited; AppMobileDrawer is a separate shell component');
});
