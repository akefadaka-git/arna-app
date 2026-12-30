<?php

declare(strict_types=1);

use Illuminate\Support\Facades\DB;
use MaaleArna\Arna\Core\Auth\Models\User;
use MaaleArna\Arna\Core\Authorization\Models\Permission;
use MaaleArna\Arna\Core\Authorization\Models\Role;
use MaaleArna\Arna\Core\Tenancy\Models\Tenant;

$apiRoot = getenv('ARNA_API_ROOT') ?: dirname(__DIR__, 2).'/api';
require $apiRoot.'/vendor/autoload.php';
$app = require $apiRoot.'/bootstrap/app.php';
$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();

$fixturePath = getenv('FILES_FIXTURE_FILE');
if (!$fixturePath) {
    fwrite(STDERR, "FILES_FIXTURE_FILE must point to a runner-local protected file.\n");
    exit(1);
}

$fixture = DB::transaction(function (): array {
    $tenant = Tenant::factory()->create([
        'name_en' => 'Files Browser Integration Tenant',
        'slug' => 'files-integration-'.bin2hex(random_bytes(4)),
        'is_active' => true,
    ]);
    $foreignTenant = Tenant::factory()->create([
        'name_en' => 'Files Foreign Integration Tenant',
        'slug' => 'files-foreign-'.bin2hex(random_bytes(4)),
        'is_active' => true,
    ]);

    $slugs = [
        'file.list', 'file.view', 'file.upload', 'file.download',
        'file.update', 'file.delete', 'file.restore',
    ];
    $permissions = [];
    foreach ($slugs as $slug) {
        $permissions[$slug] = Permission::query()->firstOrCreate(
            ['slug' => $slug],
            [
                'name_en' => $slug,
                'category' => 'files',
                'scope' => 'tenant',
                'tenant_id' => null,
                'is_active' => true,
                'is_system' => false,
            ],
        );
    }

    $makeUser = static function (string $label, Tenant $userTenant, array $granted) use ($permissions): array {
        $user = User::factory()->create([
            'first_name_en' => $label,
            'is_active' => true,
            'default_tenant_id' => $userTenant->id,
            'locale' => 'en',
        ]);
        $user->tenants()->attach($userTenant->id, [
            'joined_at' => now(),
            'status' => 'active',
        ]);
        $role = Role::query()->create([
            'name_en' => $label.' Files Integration',
            'slug' => 'files-integration-'.strtolower(str_replace(' ', '-', $label)).'-'.bin2hex(random_bytes(3)),
            'scope' => 'tenant',
            'tenant_id' => $userTenant->id,
            'is_active' => true,
        ]);
        foreach ($granted as $slug) {
            $role->permissions()->attach($permissions[$slug]->getKey(), ['assigned_at' => now()]);
        }
        $user->roles()->attach($role->getKey(), ['assigned_at' => now()]);
        return [$user, $user->createToken('files-browser-integration')->plainTextToken];
    };

    [$owner, $ownerToken] = $makeUser('Files Owner', $tenant, $slugs);
    [, $limitedToken] = $makeUser('Files Limited', $tenant, ['file.list', 'file.view']);
    [, $foreignToken] = $makeUser('Files Foreign', $foreignTenant, $slugs);

    return [
        'tenant_id' => (int) $tenant->id,
        'foreign_tenant_id' => (int) $foreignTenant->id,
        'owner_id' => (int) $owner->id,
        'owner_token' => $ownerToken,
        'limited_token' => $limitedToken,
        'foreign_token' => $foreignToken,
    ];
});

$lines = [];
foreach ($fixture as $key => $value) {
    $lines[] = $key.'='.base64_encode((string) $value);
}
file_put_contents($fixturePath, implode("\n", $lines)."\n", LOCK_EX);
chmod($fixturePath, 0600);
fwrite(STDOUT, "Created disposable Files integration tenants {$fixture['tenant_id']} and {$fixture['foreign_tenant_id']}.\n");
fwrite(STDOUT, "Bearer tokens and identifiers are stored only in the runner-local protected fixture.\n");
