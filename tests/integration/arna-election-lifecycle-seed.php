<?php

declare(strict_types=1);

use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use MaaleArna\Arna\Core\Auth\Models\User;
use MaaleArna\Arna\Core\Authorization\Models\Permission;
use MaaleArna\Arna\Core\Domains\Governance\Services\GovernanceElectionSourceSnapshotService;
use MaaleArna\Arna\Core\Domains\People\Models\Person;
use MaaleArna\Arna\Core\Domains\People\Models\PersonTenantAccess;
use MaaleArna\Arna\Core\Files\Models\File;
use MaaleArna\Arna\Core\Tenancy\Models\Tenant;
use MaaleArna\Arna\Core\Tenancy\Services\RequestTenantResolver;
use MaaleArna\Arna\Core\Tenancy\Services\TenantContextService;

$apiRoot = getenv('ARNA_API_ROOT') ?: dirname(__DIR__, 2).'/api';
if (!is_file($apiRoot.'/vendor/autoload.php')) {
    throw new RuntimeException('Pinned API dependencies are not installed.');
}
require $apiRoot.'/vendor/autoload.php';
$app = require $apiRoot.'/bootstrap/app.php';
$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();

Config::set('arna.tenant.context_resolver', RequestTenantResolver::class);
Config::set('arna.tenant.isolation_enabled', true);

$fixturePath = getenv('ARNA_ELECTION_FIXTURE_FILE');
if (!$fixturePath) {
    throw new RuntimeException('ARNA_ELECTION_FIXTURE_FILE must point to a runner-local file.');
}

$fixture = DB::transaction(function (): array {
    $suffix = bin2hex(random_bytes(8));
    $tenant = Tenant::query()->create([
        'name_am' => 'የምርጫ የተለየ ሙከራ',
        'name_en' => 'Isolated Election Lifecycle Test',
        'slug' => 'election-e2e-'.$suffix,
        'domain' => 'election-e2e-'.$suffix.'.example.test',
        'is_active' => true,
    ]);
    app(TenantContextService::class)->setTenantById((int) $tenant->id);

    $permissionSets = [
        'preparer' => [
            'app.app.access', 'governance.election.view',
            'governance.election.register.view', 'governance.election.register.prepare',
            'governance.election.register.accept.prepare', 'governance.election.register.accept.review', 'governance.election.entitlement.manage',
            'governance.election.tally.view', 'governance.election.tally.prepare',
            'governance.election.tally.recount', 'governance.election.tally.approve',
        ],
        'reconciler' => ['app.app.access', 'governance.election.view', 'governance.election.register.reconcile'],
        'reviewer' => [
            'app.app.access', 'governance.election.view',
            'governance.election.register.accept.review', 'governance.election.ballot.credential.issue',
            'governance.election.ballot.box.close', 'governance.election.tally.approve',
        ],
                'voter' => ['app.app.access', 'governance.election.view', 'governance.election.ballot.cast'],
        'custodian_a' => [
            'app.app.access', 'governance.election.view',
            'governance.election.ballot.box.manage', 'governance.election.ballot.box.view',
        ],
        'custodian_b' => [
            'app.app.access', 'governance.election.view',
            'governance.election.ballot.box.manage', 'governance.election.ballot.box.close',
            'governance.election.ballot.box.view',
        ],
        'certifier' => [
            'app.app.access', 'governance.election.view',
            'governance.election.results.certify', 'governance.election.tally.view',
        ],
    ];

    $actors = [];
    foreach ($permissionSets as $role => $slugs) {
        $email = 'election-'.$role.'-'.$suffix.'@example.test';
        $password = bin2hex(random_bytes(24));
        $user = User::query()->create([
            'first_name_en' => 'Election',
            'father_name_en' => ucfirst($role),
            'email' => $email,
            'password' => Hash::make($password),
            'locale' => 'en',
            'is_active' => true,
            'email_verified_at' => now(),
            'default_tenant_id' => $tenant->id,
        ]);
        $user->tenants()->attach($tenant->id, ['joined_at' => now()]);

        foreach ($slugs as $slug) {
            $permission = Permission::query()->firstOrCreate(
                ['slug' => $slug],
                [
                    'name_am' => $slug,
                    'name_en' => $slug,
                    'description_am' => $slug,
                    'description_en' => $slug,
                    'category' => 'governance',
                    'scope' => 'tenant',
                    'tenant_id' => null,
                    'application_id' => null,
                    'is_active' => true,
                    'is_system' => true,
                ],
            );
            $user->permissions()->attach($permission->id, ['assigned_at' => now()]);
        }

        $actors[$role] = ['id' => (int) $user->id, 'email' => $email, 'password' => $password];
    }

    $storeFile = static function (string $label, string $bytes) use ($tenant, $actors): File {
        $path = 'tenant_'.$tenant->id.'/election-e2e-'.$label.'-'.bin2hex(random_bytes(4)).'.pdf';
        Storage::disk('local')->put($path, $bytes);
        return File::query()->create([
            'user_id' => $actors['preparer']['id'],
            'tenant_id' => $tenant->id,
            'original_name' => $label.'.pdf',
            'name' => basename($path),
            'mime_type' => 'application/pdf',
            'extension' => 'pdf',
            'size' => strlen($bytes),
            'path' => $path,
            'disk' => 'local',
            'version' => 1,
            'status' => 'published',
            'is_public' => false,
        ]);
    };

    $authorityBytes = "%PDF-1.4\nIsolated synthetic election authority evidence\n";
    $authorityFile = $storeFile('authority', $authorityBytes);
    $electionId = (int) DB::table('governance_elections')->insertGetId([
        'tenant_id' => $tenant->id,
        'code' => 'E2E-'.$suffix,
        'title_en' => 'Isolated authenticated election lifecycle',
        'title_am' => 'የተለየ የምርጫ ሕይወት ዑደት',
        'election_scope' => 'board',
        'election_type' => 'board',
        'governance_model' => 'share_company',
        'electorate_basis' => 'shareholders_on_record_date',
        'vote_weight_basis' => 'eligible_shares',
        'ballot_secrecy' => 'secret',
        'status' => 'scheduled',
        'authority_reference' => 'E2E-AUTHORITY-'.$suffix,
        'authority_document_id' => $authorityFile->id,
        'authority_evidence_digest' => hash('sha256', $authorityBytes),
        'authority_version' => 'e2e-v1',
        'authority_snapshot' => json_encode(['schema_version' => '1', 'test_fixture' => true], JSON_THROW_ON_ERROR),
        'authority_verified_by' => $actors['reviewer']['id'],
        'authority_verified_at' => now(),
        'rule_set_version' => 'e2e-rules-v1',
        'rule_set_digest' => hash('sha256', 'isolated synthetic voting rules v1'),
        'rule_set_document_id' => $authorityFile->id,
        'timezone' => 'Africa/Addis_Ababa',
        'scheduled_start_at' => now()->addDay(),
        'scheduled_end_at' => now()->addDays(2),
        'authorized_at' => now(),
        'authorized_by' => $actors['reviewer']['id'],
        'version' => 2,
        'created_at' => now(),
        'updated_at' => now(),
    ]);

    $authorityEvidenceId = (int) DB::table('governance_election_authority_evidence')->insertGetId([
        'tenant_id' => $tenant->id,
        'election_id' => $electionId,
        'instrument_type' => 'test_resolution',
        'instrument_reference' => 'E2E-AUTHORITY-'.$suffix,
        'document_id' => $authorityFile->id,
        'storage_reference' => 'file-management:'.$authorityFile->id,
        'content_sha256' => hash('sha256', $authorityBytes),
        'status' => 'verified',
        'recorded_by' => $actors['preparer']['id'],
        'reviewed_by' => $actors['reviewer']['id'],
        'reviewed_at' => now(),
        'review_reason' => 'Independent synthetic fixture review.',
        'verified_by' => $actors['reviewer']['id'],
        'verified_at' => now(),
        'verification_reason' => 'Synthetic CI fixture verification.',
        'created_at' => now(),
        'updated_at' => now(),
    ]);
    DB::table('governance_elections')->where('id', $electionId)->update([
        'authority_evidence_id' => $authorityEvidenceId,
        'authority_verified_by' => $actors['reviewer']['id'],
        'authority_verified_at' => now(),
    ]);

    $shareholderId = (int) DB::table('shareholders')->insertGetId([
        'tenant_id' => $tenant->id,
        'shareholder_number' => 'E2E-SH-'.$suffix,
        'shareholder_type' => 'individual',
        'first_name_en' => 'Synthetic',
        'father_name_en' => 'Election',
        'grandfather_name_en' => 'Holder',
        'is_active' => true,
        'created_at' => now(),
        'updated_at' => now(),
    ]);

    $legalEvidence = [];
    foreach (['adopted_resolution', 'legal_opinion', 'operative_constitution', 'voting_rules'] as $type) {
        $bytes = "%PDF-1.4\nIsolated synthetic {$type} fixture\n";
        $file = $storeFile($type, $bytes);
        $legalEvidence[] = [
            'type' => $type,
            'file_id' => (int) $file->id,
            'sha256' => hash('sha256', $bytes),
        ];
    }

    $person = new Person(['first_name_en' => 'Synthetic Candidate', 'father_name_en' => 'Lifecycle']);
    $person->user_id = $actors['preparer']['id'];
    $person->status = 'active';
    $person->save();
    PersonTenantAccess::query()->create([
        'person_id' => $person->id,
        'tenant_id' => $tenant->id,
        'created_by' => $actors['preparer']['id'],
        'status' => 'active',
    ]);
    $candidateId = (int) DB::table('governance_election_candidates')->insertGetId([
        'tenant_id' => $tenant->id,
        'election_id' => $electionId,
        'person_id' => $person->id,
        'status' => 'eligible',
        'consent_status' => 'accepted',
        'version' => 1,
        'created_at' => now(),
        'updated_at' => now(),
    ]);

    return [
        'tenant_id' => (int) $tenant->id,
        'election_id' => $electionId,
        'shareholder_id' => $shareholderId,
        'candidate_id' => $candidateId,
        'actors' => $actors,
        'legal_evidence' => $legalEvidence,
    ];
});

$lines = [];
$flatten = static function (string $key, mixed $value) use (&$lines, &$flatten): void {
    if (is_array($value)) {
        foreach ($value as $childKey => $childValue) {
            $flatten($key === '' ? (string) $childKey : $key.'.'.$childKey, $childValue);
        }
        return;
    }
    $lines[] = $key.'='.base64_encode((string) $value);
};
$flatten('', $fixture);
if (file_put_contents($fixturePath, implode("\n", $lines)."\n", LOCK_EX) === false) {
    throw new RuntimeException('Unable to write the runner-local election fixture.');
}
chmod($fixturePath, 0600);
fwrite(STDOUT, "Created disposable tenant, seven independently authenticated actors, one authority-verified scheduled election, one shareholder, four synthetic legal evidence files and one eligible candidate.\n");
fwrite(STDOUT, "All credentials remain in a runner-local fixture file with mode 0600; no production records or credentials are used.\n");
