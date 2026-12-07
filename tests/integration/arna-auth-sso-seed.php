<?php

declare(strict_types=1);

use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;
use MaaleArna\Arna\Core\Domains\PublicContent\Models\CorporateSitePage;
use Illuminate\Support\Facades\Hash;
use MaaleArna\Arna\Core\Auth\Models\User;
use MaaleArna\Arna\Core\Authorization\Models\Role;
use MaaleArna\Arna\Core\Tenancy\Models\Tenant;

$apiRoot = getenv('ARNA_API_ROOT') ?: dirname(__DIR__, 2).'/api';
if (!is_file($apiRoot.'/vendor/autoload.php')) {
    fwrite(STDERR, "ARNA API dependencies are not installed.\n");
    exit(1);
}

require $apiRoot.'/vendor/autoload.php';
$app = require $apiRoot.'/bootstrap/app.php';
$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();

$fixturePath = getenv('ARNA_AUTH_FIXTURE_FILE');
if (!$fixturePath) {
    fwrite(STDERR, "ARNA_AUTH_FIXTURE_FILE must point to a runner-local file.\n");
    exit(1);
}

$fixture = DB::transaction(function (): array {
    $suffix = bin2hex(random_bytes(8));
    $email = 'browser-sso-'.$suffix.'@example.test';
    $password = bin2hex(random_bytes(24));

    $tenant = Tenant::factory()->create([
        'name_en' => 'Isolated Browser SSO Test Tenant',
        'slug' => 'browser-sso-'.$suffix,
        'is_active' => true,
    ]);

    $user = User::factory()->create([
        'email' => $email,
        'password' => Hash::make($password),
        'is_active' => true,
        'email_verified_at' => now(),
        'default_tenant_id' => $tenant->id,
        'locale' => 'en',
    ]);

    $user->tenants()->attach($tenant->id);

    // A second identity receives only the application-entry roles needed
    // to exercise real protected pages on all four authenticated hosts.
    // Grants remain role-based; no direct user permission rows are created.
    $authorizedEmail = 'browser-sso-authorized-'.$suffix.'@example.test';
    $authorizedPassword = bin2hex(random_bytes(24));
    $authorizedUser = User::factory()->create([
        'email' => $authorizedEmail,
        'password' => Hash::make($authorizedPassword),
        'is_active' => true,
        'email_verified_at' => now(),
        'default_tenant_id' => $tenant->id,
        'locale' => 'en',
    ]);
    $authorizedUser->tenants()->attach($tenant->id);

    // Use a least-privilege tenant role containing only the five
    // application-entry permissions. In particular, do not use
    // platform_admin: its scope:tenant grant would also authorize CMS
    // business operations and invalidate the least-privilege regression.
    $applicationAccessRole = Role::query()->create([
        'name_am' => 'የአምስት መተግበሪያ መዳረሻ ሙከራ',
        'name_en' => 'Browser SSO Application Access Test',
        'slug' => 'browser-sso-app-access-'.$suffix,
        'description_am' => 'ለተለዩ የአሳሽ SSO ሙከራዎች ብቻ።',
        'description_en' => 'Isolated browser SSO test role with application entry only.',
        'scope' => 'tenant',
        'tenant_id' => $tenant->id,
        'application_id' => null,
        'is_active' => true,
    ]);
    foreach ([
        'app.app.access',
        'app.launcher.access',
        'app.admin.access',
        'app.finance.access',
        'app.portal.access',
    ] as $permissionSlug) {
        $applicationAccessRole->givePermissionTo($permissionSlug);
        if (!$applicationAccessRole->hasPermission($permissionSlug)) {
            throw new RuntimeException('Required SSO test permission was not seeded: '.$permissionSlug);
        }
    }
    $applicationAccessRole->users()->attach($authorizedUser->id, [
        'assigned_at' => now(),
        'assigned_by' => null,
    ]);

    // The public-site browser step needs an actual published homepage.
    // Seed the authoritative baseline only in this disposable CI database,
    // then add a test-only application CTA and publish that isolated fixture.
    Artisan::call('db:seed', [
        '--class' => 'Database\\Seeders\\CorporateSiteBaselineSeeder',
        '--force' => true,
    ]);
    $home = CorporateSitePage::query()->where('page_key', 'home')->firstOrFail();
    $sections = $home->sections ?? [];
    $sections = array_values(array_filter($sections, static fn (array $section): bool =>
        ($section['id'] ?? null) !== 'sso-test-application-link'
    ));
    $sections[] = [
        'id' => 'sso-test-application-link',
        'type' => 'call_to_action',
        'content' => [
            'visible' => true,
            'am' => [
                'title' => 'የሥራ ቦታ',
                'cta_label' => 'የሥራ ቦታን ይክፈቱ',
                'cta_url' => 'https://app.maalearna.com.et/launcher',
            ],
            'en' => [
                'title' => 'Workspace',
                'cta_label' => 'Open workspace',
                'cta_url' => 'https://app.maalearna.com.et/launcher',
            ],
        ],
    ];
    $home->sections = $sections;
    $home->status = 'published';
    $home->is_enabled = true;
    $home->scheduled_at = null;
    $home->published_at = now();
    $home->archived_at = null;
    $home->save();

    return [
        'email' => $email,
        'password' => $password,
        'authorized_email' => $authorizedEmail,
        'authorized_password' => $authorizedPassword,
        'tenant_id' => (string) $tenant->id,
    ];
});

$lines = [];
foreach ($fixture as $key => $value) {
    $lines[] = $key.'='.base64_encode($value);
}

if (file_put_contents($fixturePath, implode("\n", $lines)."\n", LOCK_EX) === false) {
    throw new RuntimeException('Could not write the isolated browser identity fixture.');
}

chmod($fixturePath, 0600);
fwrite(STDOUT, "Created one disposable browser identity in the isolated MySQL database.\n");
fwrite(STDOUT, "The first identity has no application roles or access grants.\n");
fwrite(STDOUT, "The second identity has role-based access to Workspace, Administration, Finance and Portal.\n");
fwrite(STDOUT, "Credentials were written only to a runner-local file with mode 0600.\n");
