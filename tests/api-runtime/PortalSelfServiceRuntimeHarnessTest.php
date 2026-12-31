<?php

declare(strict_types=1);

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use MaaleArna\Arna\Core\Auth\Models\User;
use MaaleArna\Arna\Core\Domains\Shareholder\Models\Shareholder;
use MaaleArna\Arna\Core\Domains\Tenancy\Models\Tenant;
use MaaleArna\Arna\Core\Domains\Wallet\Models\Wallet;
use Tests\TestCase;

/**
 * Runtime-only API security harness for the two shareholder self-service routes.
 *
 * This file is maintained in arna-app and copied into a disposable checkout of
 * the pinned arna-api revision by CI. It is never committed to arna-api.
 */
final class PortalSelfServiceRuntimeHarnessTest extends TestCase
{
    use RefreshDatabase;

    private Tenant $tenantA;
    private Tenant $tenantB;
    private User $user;

    protected function setUp(): void
    {
        parent::setUp();

        $this->tenantA = Tenant::create([
            'slug' => 'portal-runtime-a',
            'name_am' => 'የሙከራ ተቋም ሀ',
            'name_en' => 'Portal Runtime A',
            'domain' => 'runtime-a.maalearna.com.et',
            'is_active' => true,
        ]);

        $this->tenantB = Tenant::create([
            'slug' => 'portal-runtime-b',
            'name_am' => 'የሙከራ ተቋም ለ',
            'name_en' => 'Portal Runtime B',
            'domain' => 'runtime-b.maalearna.com.et',
            'is_active' => true,
        ]);

        $this->user = User::factory()->create([
            'email' => 'portal-runtime-' . bin2hex(random_bytes(6)) . '@example.test',
        ]);
        $this->user->forceFill(['default_tenant_id' => $this->tenantA->id])->save();
        $this->user->tenants()->attach($this->tenantA->id, [
            'status' => 'active',
            'joined_at' => now(),
        ]);

        // Match the tenant context setup used by the domain's existing HTTP tests.
        $this->app->instance('tenant', $this->tenantA);
        $this->app->instance('arna.tenant', $this->tenantA);
        $this->app->instance('current_tenant', $this->tenantA);
    }

    public function test_shareholder_me_returns_only_the_authenticated_users_own_record(): void
    {
        $own = $this->makeShareholder($this->tenantA, 'SELF-PORTAL-MARKER', $this->user->id);
        $foreign = $this->makeShareholder($this->tenantB, 'FOREIGN-PORTAL-MARKER', $this->user->id);

        $response = $this->actingAs($this->user, 'sanctum')
            ->withHeader('X-Tenant-ID', (string) $this->tenantA->id)
            ->getJson(route('api.shareholders.me'));

        $response->assertOk()
            ->assertJsonPath('data.linked', true)
            ->assertJsonPath('data.shareholder.id', $own->id);

        $this->assertSame($own->id, $response->json('data.shareholder.id'));
        $this->assertStringNotContainsString('FOREIGN-PORTAL-MARKER', $response->getContent());
        $this->assertNotSame($own->id, $foreign->id);
    }

    public function test_shareholder_me_collapses_foreign_tenant_link_to_unlinked(): void
    {
        $foreign = $this->makeShareholder($this->tenantB, 'FOREIGN-ONLY-SHAREHOLDER', $this->user->id);

        $response = $this->actingAs($this->user, 'sanctum')
            ->withHeader('X-Tenant-ID', (string) $this->tenantA->id)
            ->getJson(route('api.shareholders.me'));

        $response->assertOk()
            ->assertJsonPath('data.linked', false)
            ->assertJsonPath('data.shareholder', null);

        $this->assertStringNotContainsString('FOREIGN-ONLY-SHAREHOLDER', $response->getContent());
        $this->assertDatabaseHas('shareholders', ['id' => $foreign->id, 'tenant_id' => $this->tenantB->id]);
    }

    public function test_shareholder_me_returns_unlinked_for_a_user_without_a_direct_record(): void
    {
        $response = $this->actingAs($this->user, 'sanctum')
            ->withHeader('X-Tenant-ID', (string) $this->tenantA->id)
            ->getJson(route('api.shareholders.me'));

        $response->assertOk()
            ->assertJsonPath('data.linked', false)
            ->assertJsonPath('data.shareholder', null);
    }

    public function test_wallet_me_returns_only_the_authenticated_users_own_wallet(): void
    {
        $ownShareholder = $this->makeShareholder($this->tenantA, 'SELF-WALLET-MARKER', $this->user->id);
        $foreignShareholder = $this->makeShareholder($this->tenantB, 'FOREIGN-WALLET-MARKER', $this->user->id);
        $ownWallet = $this->makeWallet($ownShareholder);
        $foreignWallet = $this->makeWallet($foreignShareholder);

        $response = $this->actingAs($this->user, 'sanctum')
            ->withHeader('X-Tenant-ID', (string) $this->tenantA->id)
            ->getJson(route('api.wallets.me'));

        $response->assertOk()
            ->assertJsonPath('data.linked', true)
            ->assertJsonPath('data.wallet.id', $ownWallet->id);

        $this->assertSame($ownWallet->id, $response->json('data.wallet.id'));
        $this->assertStringNotContainsString('FOREIGN-WALLET-MARKER', $response->getContent());
        $this->assertNotSame($ownWallet->id, $foreignWallet->id);
    }

    public function test_wallet_me_collapses_foreign_tenant_wallet_to_unlinked(): void
    {
        $foreignShareholder = $this->makeShareholder($this->tenantB, 'FOREIGN-ONLY-WALLET', $this->user->id);
        $foreignWallet = $this->makeWallet($foreignShareholder);

        $response = $this->actingAs($this->user, 'sanctum')
            ->withHeader('X-Tenant-ID', (string) $this->tenantA->id)
            ->getJson(route('api.wallets.me'));

        $response->assertOk()
            ->assertJsonPath('data.linked', false)
            ->assertJsonPath('data.wallet', null);

        $this->assertStringNotContainsString('FOREIGN-ONLY-WALLET', $response->getContent());
        $this->assertDatabaseHas('wallets', ['id' => $foreignWallet->id, 'tenant_id' => $this->tenantB->id]);
    }

    public function test_wallet_me_returns_unlinked_when_the_user_has_no_wallet(): void
    {
        $this->makeShareholder($this->tenantA, 'OWN-SHAREHOLDER-NO-WALLET', $this->user->id);

        $response = $this->actingAs($this->user, 'sanctum')
            ->withHeader('X-Tenant-ID', (string) $this->tenantA->id)
            ->getJson(route('api.wallets.me'));

        $response->assertOk()
            ->assertJsonPath('data.linked', false)
            ->assertJsonPath('data.wallet', null);
    }

    private function makeShareholder(Tenant $tenant, string $name, int $userId): Shareholder
    {
        return Shareholder::create([
            'tenant_id' => $tenant->id,
            'shareholder_type' => 'individual',
            'first_name_en' => $name,
            'user_id' => $userId,
            'is_active' => true,
        ]);
    }

    private function makeWallet(Shareholder $shareholder): Wallet
    {
        return Wallet::create([
            'tenant_id' => $shareholder->tenant_id,
            'shareholder_id' => $shareholder->id,
            'currency' => 'ETB',
            'current_balance' => '0.0000',
            'is_active' => true,
            'opened_at' => now(),
        ]);
    }
}
