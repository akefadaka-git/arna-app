<?php

declare(strict_types=1);

use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Schema;
use MaaleArna\Arna\Core\Domains\PublicContent\Models\CorporateSitePage;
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

// The browser acceptance test exercises password replacement, which must
// revoke Laravel's database-backed browser sessions on the same MySQL DB.
if (! Schema::hasTable('sessions')) {
    Schema::create('sessions', function (Blueprint $table): void {
        $table->string('id')->primary();
        $table->foreignId('user_id')->nullable()->index();
        $table->string('ip_address', 45)->nullable();
        $table->text('user_agent')->nullable();
        $table->longText('payload');
        $table->integer('last_activity')->index();
    });
}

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

    // A dedicated identity exercises the forced first-login replacement flow.
    $firstLoginEmail = 'browser-sso-first-login-'.$suffix.'@example.test';
    $firstLoginPassword = 'Arna@2019';
    $firstLoginUser = User::factory()->create([
        'email' => $firstLoginEmail,
        'password' => Hash::make($firstLoginPassword),
        'is_active' => true,
        'email_verified_at' => now(),
        'default_tenant_id' => $tenant->id,
        'locale' => 'en',
        'must_change_password' => true,
    ]);
    $firstLoginUser->tenants()->attach($tenant->id);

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

    // Give the browser acceptance test a second, separately authenticated
    // tenant member so message delivery and recipient inbox behavior are
    // exercised through two real browser sessions.
    foreach ([
        'notifications.view',
        'communications.conversation.create',
        'communications.message.send',
        'communications.group.manage',
    ] as $permissionSlug) {
        $applicationAccessRole->givePermissionTo($permissionSlug);
        if (!$applicationAccessRole->hasPermission($permissionSlug)) {
            throw new RuntimeException('Required Communications browser permission was not seeded: '.$permissionSlug);
        }
    }

    $peerEmail = 'browser-sso-peer-'.$suffix.'@example.test';
    $peerPassword = bin2hex(random_bytes(24));
    $peerUser = User::factory()->create([
        'email' => $peerEmail,
        'password' => Hash::make($peerPassword),
        'is_active' => true,
        'email_verified_at' => now(),
        'default_tenant_id' => $tenant->id,
        'locale' => 'en',
    ]);
    $peerUser->tenants()->attach($tenant->id);
    $applicationAccessRole->users()->attach($peerUser->id, [
        'assigned_at' => now(),
        'assigned_by' => null,
    ]);

    // Keep the public homepage fixture available without adding authenticated-app CTAs.
    Artisan::call('db:seed', [
        '--class' => 'Database\\Seeders\\CorporateSiteBaselineSeeder',
        '--force' => true,
    ]);
    CorporateSitePage::query()->where('page_key', 'home')->firstOrFail();

    return [
        'email' => $email,
        'password' => $password,
        'first_login_email' => $firstLoginEmail,
        'first_login_password' => $firstLoginPassword,
        'authorized_email' => $authorizedEmail,
        'authorized_password' => $authorizedPassword,
        'peer_email' => $peerEmail,
        'peer_password' => $peerPassword,
        'peer_id' => (string) $peerUser->id,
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
