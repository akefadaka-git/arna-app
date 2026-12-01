<?php

declare(strict_types=1);

use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use MaaleArna\Arna\Core\Auth\Models\User;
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

    return [
        'email' => $email,
        'password' => $password,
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
fwrite(STDOUT, "No application roles or application-access grants were assigned.\n");
fwrite(STDOUT, "Credentials were written only to a runner-local file with mode 0600.\n");
