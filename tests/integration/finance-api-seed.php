<?php

declare(strict_types=1);

use Illuminate\Support\Facades\DB;
use MaaleArna\Arna\Core\Auth\Models\User;
use MaaleArna\Arna\Core\Authorization\Models\Permission;
use MaaleArna\Arna\Core\Authorization\Models\Role;
use MaaleArna\Arna\Core\Domains\Finance\Models\AccountingPeriod;
use MaaleArna\Arna\Core\Domains\Finance\Models\LedgerAccount;
use MaaleArna\Arna\Core\Domains\Finance\Models\LegalEntity;
use MaaleArna\Arna\Core\Domains\Finance\Support\FinanceCalendarDateAdapter;
use MaaleArna\Arna\Core\Tenancy\Models\Tenant;

$apiRoot = getenv('ARNA_API_ROOT') ?: dirname(__DIR__, 2).'/api';
if (!is_file($apiRoot.'/vendor/autoload.php')) {
    fwrite(STDERR, "ARNA API dependencies are not installed.\n");
    exit(1);
}
require $apiRoot.'/vendor/autoload.php';
$app = require $apiRoot.'/bootstrap/app.php';
$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();

$fixturePath = getenv('FINANCE_FIXTURE_FILE');
if (!$fixturePath) {
    fwrite(STDERR, "FINANCE_FIXTURE_FILE must point to a runner-local file.\n");
    exit(1);
}

$fixture = DB::transaction(function (): array {
    $tenant = Tenant::factory()->create([
        'name_en' => 'Finance Integration Tenant',
        'slug' => 'finance-integration-'.bin2hex(random_bytes(4)),
        'is_active' => true,
    ]);
    $otherTenant = Tenant::factory()->create([
        'name_en' => 'Isolated Foreign Tenant',
        'slug' => 'finance-foreign-'.bin2hex(random_bytes(4)),
        'is_active' => true,
    ]);

    $slugs = [
        'finance.entity.view', 'finance.entity.manage', 'finance.account.view',
        'finance.period.view', 'finance.journal.view', 'finance.journal.create',
        'finance.journal.post', 'finance.report.view', 'finance.dimension.view',
        'finance.dimension.manage', 'finance.document.view',
        'shareholder.view', 'governance.meeting.view', 'governance.proxy.view', 'governance.election.view',
    ];
    $permissions = [];
    foreach ($slugs as $slug) {
        $permissions[$slug] = Permission::query()->updateOrCreate(
            ['slug' => $slug],
            [
                'name_en' => $slug, 'category' => 'finance', 'scope' => 'tenant',
                'tenant_id' => null, 'is_active' => true, 'is_system' => false,
            ],
        );
    }

    $permissions['app.finance.access'] = Permission::query()->firstOrCreate(
        ['slug' => 'app.finance.access'],
        [
            'name_am' => 'የፋይናንስ መዳረሻ',
            'name_en' => 'Finance application access',
            'description_am' => 'የፋይናንስ አፕሊኬሽን መግቢያ',
            'description_en' => 'Access to the Finance application.',
            'category' => 'platform',
            'scope' => 'global',
            'tenant_id' => null,
            'application_id' => null,
            'is_active' => true,
            'is_system' => true,
        ],
    );


    $makeUser = static function (string $label, array $granted) use ($tenant, $permissions): array {
        $user = User::factory()->create([
            'first_name_en' => $label, 'is_active' => true,
            'default_tenant_id' => $tenant->id, 'locale' => 'am',
        ]);
        $user->tenants()->attach($tenant->id, ['joined_at' => now(), 'status' => 'active']);
        $role = Role::query()->create([
            'name_en' => $label.' Finance Integration',
            'slug' => 'finance-integration-'.strtolower(str_replace(' ', '-', $label)).'-'.bin2hex(random_bytes(3)),
            'scope' => 'tenant', 'tenant_id' => $tenant->id, 'is_active' => true,
        ]);
        foreach ($granted as $slug) {
            $role->permissions()->attach($permissions[$slug]->getKey(), ['assigned_at' => now()]);
        }
        $user->roles()->attach($role->getKey(), ['assigned_at' => now()]);
        return [$user, $user->createToken('finance-app-integration')->plainTextToken];
    };

    $full = array_keys($permissions);
    [$owner, $ownerToken] = $makeUser('Finance Owner', $full);
    [, $approverToken] = $makeUser('Finance Approver', $full);
    $limited = array_values(array_diff($full, [
        'finance.entity.manage', 'finance.journal.post', 'finance.dimension.view',
        'finance.dimension.manage', 'finance.document.view',
    ]));
    [, $limitedToken] = $makeUser('Finance Limited', $limited);
    $withoutEntityView = array_values(array_diff($full, ['finance.entity.view']));
    [, $noFinanceEntityViewToken] = $makeUser('Finance Without Entity View', $withoutEntityView);

    $main = LegalEntity::query()->create([
        'tenant_id' => $tenant->id, 'code' => 'A-MAIN',
        'name_am' => 'ዋና ድርጅት', 'name_en' => 'Integration Main Entity',
        'base_currency' => 'ETB', 'status' => 'active',
    ]);
    $branch = LegalEntity::query()->create([
        'tenant_id' => $tenant->id, 'code' => 'B-BRANCH',
        'name_am' => 'ቅርንጫፍ', 'name_en' => 'Integration Branch Entity',
        'base_currency' => 'ETB', 'status' => 'active',
    ]);
    $foreign = LegalEntity::query()->create([
        'tenant_id' => $otherTenant->id, 'code' => 'Z-FOREIGN',
        'name_en' => 'Must Never Be Visible', 'base_currency' => 'ETB', 'status' => 'active',
    ]);

    foreach ([$main, $branch] as $entity) {
        AccountingPeriod::query()->create([
            'tenant_id' => $tenant->id, 'legal_entity_id' => $entity->id,
            'code' => 'FY-2026', 'starts_on' => '2026-01-01',
            'ends_on' => '2026-12-31', 'status' => AccountingPeriod::OPEN,
        ]);
    }

    $makeAccount = static function (LegalEntity $entity, string $code, string $name, string $type, string $normal): LedgerAccount {
        return LedgerAccount::query()->create([
            'tenant_id' => $entity->tenant_id, 'legal_entity_id' => $entity->id,
            'code' => $code, 'name_en' => $name, 'account_type' => $type,
            'normal_balance' => $normal, 'is_posting_allowed' => true, 'status' => 'active',
        ]);
    };
    $mainCash = $makeAccount($main, '1000', 'Integration Cash', 'asset', 'debit');
    $mainEquity = $makeAccount($main, '3000', 'Integration Equity', 'equity', 'credit');
    $branchCash = $makeAccount($branch, '1000', 'Branch Cash Only', 'asset', 'debit');
    $branchEquity = $makeAccount($branch, '3000', 'Branch Equity Only', 'equity', 'credit');
    $foreignCash = $makeAccount($foreign, '1000', 'Foreign Cash Must Not Leak', 'asset', 'debit');

    $shareholderId = (int) DB::table('shareholders')->insertGetId([
        'tenant_id' => $tenant->id, 'shareholder_type' => 'individual',
        'first_name_en' => 'Finance API Integration Source', 'is_active' => true,
        'created_at' => now(), 'updated_at' => now(),
    ]);

    $foreignShareholderId = (int) DB::table('shareholders')->insertGetId([
        'tenant_id' => $otherTenant->id, 'shareholder_type' => 'individual',
        'first_name_en' => 'Foreign Finance Integration Shareholder', 'is_active' => true,
        'created_at' => now(), 'updated_at' => now(),
    ]);

    $unitId = (int) DB::table('organization_units')->insertGetId([
        'tenant_id' => $tenant->id,
        'legal_entity_id' => $main->id,
        'code' => 'FIN-RECORDS',
        'unit_type' => 'department',
        'name_en' => 'Finance Records',
        'status' => 'active',
        'created_at' => now(),
        'updated_at' => now(),
    ]);
    DB::table('document_entity_code_assignments')->insert([
        'tenant_id' => $tenant->id,
        'legal_entity_id' => $main->id,
        'entity_code' => '01',
        'is_active' => true,
        'created_at' => now(),
        'updated_at' => now(),
    ]);
    DB::table('document_department_code_assignments')->insert([
        'tenant_id' => $tenant->id,
        'legal_entity_id' => $main->id,
        'organization_unit_id' => $unitId,
        'entity_code' => '01',
        'department_code' => '01',
        'is_active' => true,
        'created_at' => now(),
        'updated_at' => now(),
    ]);
    $fileBytes = 'Finance integration issued-document fixture';
    $fileId = (int) DB::table('files')->insertGetId([
        'tenant_id' => $tenant->id,
        'user_id' => $owner->id,
        'original_name' => 'trial-balance.pdf',
        'name' => 'trial-balance.pdf',
        'size' => strlen($fileBytes),
        'path' => 'documents/finance-integration-trial-balance.pdf',
        'disk' => 'local',
        'version' => 1,
        'status' => 'published',
        'is_public' => false,
        'created_at' => now(),
        'updated_at' => now(),
    ]);
    $documentNumber = 'ማዓ/01/01/08/2019/0001';
    $documentId = (int) DB::table('documents')->insertGetId([
        'uuid' => (string) \Illuminate\Support\Str::uuid(),
        'tenant_id' => $tenant->id,
        'legal_entity_id' => $main->id,
        'organization_unit_id' => $unitId,
        'entity_code' => '01',
        'department_code' => '01',
        'document_type_code' => 'RPT',
        'document_type_number' => '08',
        'ec_year' => 2019,
        'sequence_number' => 1,
        'canonical_number' => $documentNumber,
        'replaces_document_id' => null,
        'title' => 'Integration October Trial Balance',
        'file_id' => $fileId,
        'file_version' => 1,
        'file_sha256' => hash('sha256', $fileBytes),
        'status' => 'issued',
        'request_hash' => hash('sha256', 'finance-integration-document'),
        'idempotency_key' => 'finance-integration-document-'.bin2hex(random_bytes(4)),
        'metadata' => null,
        'issued_by' => $owner->id,
        'issued_at' => now(),
        'voided_by' => null,
        'voided_at' => null,
        'void_reason' => null,
        'revoked_by' => null,
        'revoked_at' => null,
        'revoke_reason' => null,
        'created_at' => now(),
        'updated_at' => now(),
    ]);
    DB::table('finance_document_links')->insert([
        'tenant_id' => $tenant->id,
        'legal_entity_id' => $main->id,
        'document_id' => $documentId,
        'source_domain' => 'finance',
        'source_type' => 'trial_balance',
        'source_id' => 'trial-balance:2026-10',
        'purpose' => 'reconciliation_evidence',
        'is_primary' => false,
        'linked_by' => $owner->id,
        'linked_at' => now(),
        'metadata' => json_encode(['period' => '2026-10'], JSON_THROW_ON_ERROR),
        'created_at' => now(),
        'updated_at' => now(),
    ]);

    $adapter = app(FinanceCalendarDateAdapter::class);
    return [
        'tenant_id' => (int) $tenant->id, 'owner_id' => (int) $owner->id,
        'owner_token' => $ownerToken, 'approver_token' => $approverToken,
        'limited_token' => $limitedToken, 'no_finance_entity_view_token' => $noFinanceEntityViewToken,
        'main_entity_id' => (int) $main->id,
        'branch_entity_id' => (int) $branch->id, 'foreign_entity_id' => (int) $foreign->id,
        'main_cash_id' => (int) $mainCash->id, 'main_equity_id' => (int) $mainEquity->id,
        'branch_cash_id' => (int) $branchCash->id, 'branch_equity_id' => (int) $branchEquity->id,
        'foreign_cash_id' => (int) $foreignCash->id, 'shareholder_id' => (string) $shareholderId,
        'foreign_shareholder_id' => (string) $foreignShareholderId,
        'document_id' => (int) $documentId, 'document_number' => $documentNumber,
        'effective_date_ec' => $adapter->toEthiopianDate('2026-10-15'),
        'report_date_gregorian' => '2026-11-29',
        'report_date_ec' => $adapter->toEthiopianDate('2026-11-29'),
    ];
});

$lines = [];
foreach ($fixture as $key => $value) {
    $lines[] = $key.'='.base64_encode((string) $value);
}
file_put_contents($fixturePath, implode("\n", $lines)."\n", LOCK_EX);
chmod($fixturePath, 0600);
fwrite(STDOUT, "Created isolated Finance API fixture for tenant {$fixture['tenant_id']}.\n");
fwrite(STDOUT, "Entities: main={$fixture['main_entity_id']}, branch={$fixture['branch_entity_id']}; foreign tenant entity={$fixture['foreign_entity_id']}.\n");
fwrite(STDOUT, "Issued Documents fixture: document_id={$fixture['document_id']}; Finance link rows=".DB::table('finance_document_links')->where('document_id', $fixture['document_id'])->count().".\n");
fwrite(STDOUT, "Bearer tokens and fixture identifiers written only to the runner-local protected file.\n");
