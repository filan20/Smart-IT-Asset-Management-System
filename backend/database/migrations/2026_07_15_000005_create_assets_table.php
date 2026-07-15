<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('assets', function (Blueprint $table) {
            $table->id();
            $table->foreignId('tenant_id')->constrained('tenants')->onDelete('cascade');
            $table->foreignId('asset_profile_id')->nullable()->constrained('asset_profiles')->onDelete('set null');
            $table->foreignId('submission_letter_id')->nullable()->constrained('submission_letters')->onDelete('set null');
            $table->string('asset_tag');
            $table->string('serial_number');
            $table->enum('status', ['active', 'maintenance', 'decommissioned'])->default('active');
            $table->enum('criticality_level', ['low', 'medium', 'high', 'mission_critical'])->default('medium');
            $table->decimal('purchase_cost', 15, 2);
            $table->date('purchase_date');
            $table->integer('estimated_lifespan_years');
            $table->foreignId('current_custodian_id')->constrained('users')->onDelete('cascade');
            $table->json('location_details'); // building, room, rack_number
            $table->json('network_details');  // ip_address, mac_address, etc.
            $table->timestamps();

            // Compound unique constraint for asset tag per tenant
            $table->unique(['tenant_id', 'asset_tag']);

            // Indexes
            $table->index('tenant_id');
            $table->index('status');
            $table->index('criticality_level');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('assets');
    }
};
