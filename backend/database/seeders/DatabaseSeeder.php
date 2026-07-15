<?php

namespace Database\Seeders;

use App\Models\Tenant;
use App\Models\User;
use App\Models\AssetProfile;
use App\Models\SubmissionLetter;
use App\Models\Asset;
use App\Models\AssetHistory;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;
use Carbon\Carbon;

class DatabaseSeeder extends Seeder
{
    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        // 1. Create Tenants
        $tenant1 = Tenant::create(['company_name' => 'Enterprise Corp']);
        $tenant2 = Tenant::create(['company_name' => 'Logistics Pro']);
        $tenant3 = Tenant::create(['company_name' => 'GovTech Labs']);

        // 2. Create Users for Tenant 1 (Enterprise Corp)
        $admin1 = User::create([
            'tenant_id' => $tenant1->id,
            'name' => 'Enterprise Admin',
            'email' => 'admin@enterprise.com',
            'password' => Hash::make('password123'),
            'role' => 'Admin'
        ]);

        $manager1 = User::create([
            'tenant_id' => $tenant1->id,
            'name' => 'Enterprise Manager',
            'email' => 'manager@enterprise.com',
            'password' => Hash::make('password123'),
            'role' => 'Manager'
        ]);

        $staff1 = User::create([
            'tenant_id' => $tenant1->id,
            'name' => 'Enterprise Staff',
            'email' => 'staff@enterprise.com',
            'password' => Hash::make('password123'),
            'role' => 'Staff'
        ]);

        // Users for Tenant 2 (Logistics Pro)
        $admin2 = User::create([
            'tenant_id' => $tenant2->id,
            'name' => 'Logistics Admin',
            'email' => 'admin@logistics.com',
            'password' => Hash::make('password123'),
            'role' => 'Admin'
        ]);

        // 3. Create Asset Profiles for Tenant 1
        $pcProfile = AssetProfile::create([
            'tenant_id' => $tenant1->id,
            'profile_name' => 'Developer Workstation',
            'min_specifications' => [
                'cpu_cores' => 6,
                'ram_gb' => 16,
                'storage_gb' => 512
            ]
        ]);

        $serverProfile = AssetProfile::create([
            'tenant_id' => $tenant1->id,
            'profile_name' => 'Core Infrastructure Server',
            'min_specifications' => [
                'cpu_cores' => 16,
                'ram_gb' => 64,
                'storage_gb' => 2048
            ]
        ]);

        // 4. Create Submission Letters for Tenant 1
        $letterProc1 = SubmissionLetter::create([
            'tenant_id' => $tenant1->id,
            'letter_number' => 'LTR-PRC-2024-001',
            'letter_date' => Carbon::now()->subYears(2)->subMonths(6)->toDateString(), // 2.5 years ago
            'description' => 'Initial Developer Workstations Procurement Order',
            'document_path' => 'letters/procurement_workstations_2024.pdf'
        ]);

        $letterProc2 = SubmissionLetter::create([
            'tenant_id' => $tenant1->id,
            'letter_number' => 'LTR-PRC-2026-001',
            'letter_date' => Carbon::now()->subMonths(6)->toDateString(), // 0.5 years ago
            'description' => 'Q1 Hardware Upgrades Procurement',
            'document_path' => 'letters/procurement_upgrades_2026.pdf'
        ]);

        $letterReloc = SubmissionLetter::create([
            'tenant_id' => $tenant1->id,
            'letter_number' => 'LTR-MUT-2026-001',
            'letter_date' => Carbon::now()->subMonths(1)->toDateString(),
            'description' => 'Core Server Relocation Approval',
            'document_path' => 'letters/relocation_core_server_2026.pdf'
        ]);

        // 5. Create Assets for Tenant 1 (Enterprise Corp)

        // Asset A: Developer PC (Procured 2.5 years ago, high maintenance, disposal candidate)
        // Lifespan 3 years. Age 2.5 years. Cost 1500. NBV = 1500 - (1500/3 * 2.5) = 250.
        // Maintenance cost: 600 > NBV (250) -> Disposal candidate
        $assetA = Asset::create([
            'tenant_id' => $tenant1->id,
            'asset_profile_id' => $pcProfile->id,
            'submission_letter_id' => $letterProc1->id,
            'asset_tag' => 'AST-DEV-001',
            'serial_number' => 'SN-DELL-8827-01',
            'status' => 'active',
            'criticality_level' => 'medium',
            'purchase_cost' => 1500.00,
            'purchase_date' => Carbon::now()->subYears(2)->subMonths(6)->toDateString(),
            'estimated_lifespan_years' => 3,
            'current_custodian_id' => $staff1->id,
            'location_details' => [
                'building' => 'Headquarters',
                'room' => 'Room 304',
                'rack_number' => null
            ],
            'network_details' => [
                'ip_address' => '192.168.10.15',
                'mac_address' => '3A:4B:5C:6D:7E:8F'
            ]
        ]);

        // Log procurement history
        AssetHistory::create([
            'tenant_id' => $tenant1->id,
            'asset_id' => $assetA->id,
            'submission_letter_id' => $letterProc1->id,
            'action' => 'procured',
            'from_location' => [],
            'to_location' => $assetA->location_details,
            'user_id' => $manager1->id,
            'maintenance_cost' => 0.00,
            'notes' => 'Asset initially registered during workspace setup',
            'created_at' => Carbon::now()->subYears(2)->subMonths(6)
        ]);

        // Log heavy maintenance
        AssetHistory::create([
            'tenant_id' => $tenant1->id,
            'asset_id' => $assetA->id,
            'submission_letter_id' => null,
            'action' => 'maintenance_performed',
            'from_location' => $assetA->location_details,
            'to_location' => $assetA->location_details,
            'user_id' => $staff1->id,
            'maintenance_cost' => 600.00, // Exceeds NBV
            'notes' => 'Motherboard replaced and RAM upgraded due to failure',
            'created_at' => Carbon::now()->subMonths(3)
        ]);


        // Asset B: New Developer PC (Procured 0.5 years ago. Health: Good)
        // Lifespan 3 years. Age 0.5. Cost 1800. NBV = 1800 - 300 = 1500.
        // Maintenance: 0.
        $assetB = Asset::create([
            'tenant_id' => $tenant1->id,
            'asset_profile_id' => $pcProfile->id,
            'submission_letter_id' => $letterProc2->id,
            'asset_tag' => 'AST-DEV-002',
            'serial_number' => 'SN-DELL-8827-02',
            'status' => 'active',
            'criticality_level' => 'low',
            'purchase_cost' => 1800.00,
            'purchase_date' => Carbon::now()->subMonths(6)->toDateString(),
            'estimated_lifespan_years' => 3,
            'current_custodian_id' => $staff1->id,
            'location_details' => [
                'building' => 'Headquarters',
                'room' => 'Room 304',
                'rack_number' => null
            ],
            'network_details' => [
                'ip_address' => '192.168.10.16',
                'mac_address' => '4A:5B:6C:7D:8E:9F'
            ]
        ]);

        AssetHistory::create([
            'tenant_id' => $tenant1->id,
            'asset_id' => $assetB->id,
            'submission_letter_id' => $letterProc2->id,
            'action' => 'procured',
            'from_location' => [],
            'to_location' => $assetB->location_details,
            'user_id' => $manager1->id,
            'maintenance_cost' => 0.00,
            'notes' => 'Q1 developer equipment rollout',
            'created_at' => Carbon::now()->subMonths(6)
        ]);


        // Asset C: Infrastructure Server (Procured 6 years ago. Lifespan 5 years. EOL. NBV = 0. Maintenance 450. Disposal Candidate)
        $assetC = Asset::create([
            'tenant_id' => $tenant1->id,
            'asset_profile_id' => $serverProfile->id,
            'submission_letter_id' => $letterProc1->id,
            'asset_tag' => 'AST-SRV-001',
            'serial_number' => 'SN-HP-SRV-1002',
            'status' => 'maintenance',
            'criticality_level' => 'mission_critical',
            'purchase_cost' => 12000.00,
            'purchase_date' => Carbon::now()->subYears(6)->toDateString(),
            'estimated_lifespan_years' => 5,
            'current_custodian_id' => $manager1->id,
            'location_details' => [
                'building' => 'Data Center A',
                'room' => 'Server Room 2',
                'rack_number' => 'Rack-04'
            ],
            'network_details' => [
                'ip_address' => '10.10.20.1',
                'mac_address' => 'AA:BB:CC:DD:11:22'
            ]
        ]);

        AssetHistory::create([
            'tenant_id' => $tenant1->id,
            'asset_id' => $assetC->id,
            'submission_letter_id' => $letterProc1->id,
            'action' => 'procured',
            'from_location' => [],
            'to_location' => $assetC->location_details,
            'user_id' => $admin1->id,
            'maintenance_cost' => 0.00,
            'notes' => 'Core database node deployment',
            'created_at' => Carbon::now()->subYears(6)
        ]);

        // Relocation history
        $oldLocationC = $assetC->location_details;
        $newLocationC = [
            'building' => 'Data Center B',
            'room' => 'Main Room',
            'rack_number' => 'Rack-12'
        ];

        AssetHistory::create([
            'tenant_id' => $tenant1->id,
            'asset_id' => $assetC->id,
            'submission_letter_id' => $letterReloc->id,
            'action' => 'relocated',
            'from_location' => $oldLocationC,
            'to_location' => $newLocationC,
            'user_id' => $manager1->id,
            'maintenance_cost' => 450.00, // Moving fee
            'notes' => 'Server relocated due to Data Center A consolidation',
            'created_at' => Carbon::now()->subMonths(1)
        ]);

        // Actually update coordinates
        $assetC->update([
            'location_details' => $newLocationC,
            'submission_letter_id' => $letterReloc->id,
        ]);
    }
}
