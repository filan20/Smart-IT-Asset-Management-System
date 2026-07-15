<?php

namespace Tests\Feature;

use App\Models\Tenant;
use App\Models\User;
use App\Models\Asset;
use App\Models\AssetProfile;
use App\Models\AssetHistory;
use App\Models\SubmissionLetter;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AssetManagementTest extends TestCase
{
    use RefreshDatabase;

    protected Tenant $tenantA;
    protected Tenant $tenantB;
    protected User $userA;
    protected User $userB;

    protected function setUp(): void
    {
        parent::setUp();

        // Establish Tenant A
        $this->tenantA = Tenant::create(['company_name' => 'Tenant A Corp']);
        $this->userA = User::create([
            'tenant_id' => $this->tenantA->id,
            'name' => 'User A',
            'email' => 'usera_' . uniqid() . '@example.com',
            'password' => bcrypt('password123'),
            'role' => 'Manager'
        ]);

        // Establish Tenant B
        $this->tenantB = Tenant::create(['company_name' => 'Tenant B Logistics']);
        $this->userB = User::create([
            'tenant_id' => $this->tenantB->id,
            'name' => 'User B',
            'email' => 'userb_' . uniqid() . '@example.com',
            'password' => bcrypt('password123'),
            'role' => 'Staff'
        ]);
    }

    /**
     * Test 1: Row-level tenant isolation.
     */
    public function test_tenant_isolation_prevents_cross_tenant_access(): void
    {
        // Set User B as active to register an asset under Tenant B
        Sanctum::actingAs($this->userB);

        $letterB = SubmissionLetter::create([
            'tenant_id' => $this->tenantB->id,
            'letter_number' => 'LET-B-100',
            'letter_date' => now()->toDateString(),
            'description' => 'Tenant B Procurement',
        ]);

        $assetB = Asset::create([
            'tenant_id' => $this->tenantB->id,
            'submission_letter_id' => $letterB->id,
            'asset_tag' => 'AST-B-999',
            'serial_number' => 'SN-B-999',
            'status' => 'active',
            'criticality_level' => 'high',
            'purchase_cost' => 5000.00,
            'purchase_date' => now()->toDateString(),
            'estimated_lifespan_years' => 5,
            'current_custodian_id' => $this->userB->id,
            'location_details' => ['building' => 'Building B', 'room' => 'Room 202', 'rack_number' => 'R-05'],
            'network_details' => ['ip_address' => '10.0.0.2', 'mac_address' => '00:11:22:33:44:55']
        ]);

        // Log in as User A
        Sanctum::actingAs($this->userA);

        // Fetch assets. Tenant B's assets must NOT be returned.
        $response = $this->getJson('/api/assets');
        $response->assertStatus(200);
        $response->assertJsonMissing(['asset_tag' => 'AST-B-999']);

        // Directly trying to view Tenant B's asset should return 404
        $viewResponse = $this->getJson("/api/assets/{$assetB->id}");
        $viewResponse->assertStatus(404);
    }

    /**
     * Test 2: Specification compliance guard.
     */
    public function test_specification_compliance_guard(): void
    {
        Sanctum::actingAs($this->userA);

        // Create an asset profile under Tenant A with limits
        $profile = AssetProfile::create([
            'tenant_id' => $this->tenantA->id,
            'profile_name' => 'High-Performance Server',
            'min_specifications' => [
                'cpu_cores' => 8,
                'ram_gb' => 32
            ]
        ]);

        // payload failing min specifications
        $payloadFail = [
            'asset_profile_id' => $profile->id,
            'asset_tag' => 'AST-A-201',
            'serial_number' => 'SN-A-201',
            'status' => 'active',
            'criticality_level' => 'mission_critical',
            'purchase_cost' => 12000.00,
            'purchase_date' => now()->toDateString(),
            'estimated_lifespan_years' => 5,
            'current_custodian_id' => $this->userA->id,
            'location_details' => ['building' => 'Main Head', 'room' => 'Server Room A'],
            'network_details' => ['ip_address' => '192.168.1.10', 'mac_address' => 'AA:BB:CC:DD:EE:FF'],
            'letter_number' => 'LET-A-200',
            'specifications' => [
                'cpu_cores' => 4, // Needs 8
                'ram_gb' => 32
            ]
        ];

        $responseFail = $this->postJson('/api/assets', $payloadFail);
        $responseFail->assertStatus(422);
        $responseFail->assertJsonValidationErrors(['specifications.cpu_cores']);

        // payload passing min specifications
        $payloadPass = $payloadFail;
        $payloadPass['asset_tag'] = 'AST-A-202';
        $payloadPass['specifications']['cpu_cores'] = 16; // Meets requirement

        $responsePass = $this->postJson('/api/assets', $payloadPass);
        $responsePass->assertStatus(201);
    }

    /**
     * Test 3: Relocation transaction engine.
     */
    public function test_relocation_engine_executes_atomically(): void
    {
        Sanctum::actingAs($this->userA);

        // Create asset
        $asset = Asset::create([
            'tenant_id' => $this->tenantA->id,
            'asset_tag' => 'AST-A-701',
            'serial_number' => 'SN-A-701',
            'status' => 'active',
            'criticality_level' => 'medium',
            'purchase_cost' => 3000.00,
            'purchase_date' => now()->subYears(2)->toDateString(),
            'estimated_lifespan_years' => 3,
            'current_custodian_id' => $this->userA->id,
            'location_details' => ['building' => 'Old HQ', 'room' => 'Room 101'],
            'network_details' => ['ip_address' => '192.168.1.5', 'mac_address' => 'FF:EE:DD:CC:BB:AA']
        ]);

        $relocationPayload = [
            'letter_number' => 'LET-REL-001',
            'new_building' => 'New Tech Park',
            'new_room' => 'Floor 3 Server room',
            'notes' => 'Corporate team consolidation',
            'maintenance_cost' => 250.00
        ];

        $response = $this->postJson("/api/assets/{$asset->id}/relocate", $relocationPayload);
        $response->assertStatus(200);

        // Verify the asset coordinates in DB changed
        $asset->refresh();
        $this->assertEquals('New Tech Park', $asset->location_details['building']);
        $this->assertEquals('Floor 3 Server room', $asset->location_details['room']);

        // Verify the immutable ledger record exists
        $history = AssetHistory::where('asset_id', $asset->id)->first();
        $this->assertNotNull($history);
        $this->assertEquals('relocated', $history->action);
        $this->assertEquals('Old HQ', $history->from_location['building']);
        $this->assertEquals('New Tech Park', $history->to_location['building']);
        $this->assertEquals(250.00, $history->maintenance_cost);
    }

    /**
     * Test 4: Immutability of history ledger.
     */
    public function test_audit_trail_is_strictly_immutable(): void
    {
        Sanctum::actingAs($this->userA);

        $letter = SubmissionLetter::create([
            'tenant_id' => $this->tenantA->id,
            'letter_number' => 'LET-T4',
            'letter_date' => now()->toDateString(),
            'description' => 'Test Letter'
        ]);

        $asset = Asset::create([
            'tenant_id' => $this->tenantA->id,
            'asset_tag' => 'AST-A-T4',
            'serial_number' => 'SN-A-T4',
            'status' => 'active',
            'criticality_level' => 'medium',
            'purchase_cost' => 1000.00,
            'purchase_date' => now()->toDateString(),
            'estimated_lifespan_years' => 3,
            'current_custodian_id' => $this->userA->id,
            'location_details' => ['building' => 'Loc 1', 'room' => 'Room 1'],
            'network_details' => ['ip_address' => '192.168.1.1', 'mac_address' => '11:11:11:11:11:11']
        ]);

        $history = AssetHistory::create([
            'tenant_id' => $this->tenantA->id,
            'asset_id' => $asset->id,
            'submission_letter_id' => $letter->id,
            'action' => 'procured',
            'from_location' => [],
            'to_location' => $asset->location_details,
            'user_id' => $this->userA->id,
            'maintenance_cost' => 0.00,
            'notes' => 'Creation log',
            'created_at' => now(),
        ]);

        // Attempting to update must throw a LogicException
        $this->expectException(\LogicException::class);
        $history->update(['notes' => 'attempted modification']);

        // Attempting to delete must throw a LogicException
        $this->expectException(\LogicException::class);
        $history->delete();
    }
}
