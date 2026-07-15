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
        Schema::create('asset_histories', function (Blueprint $table) {
            $table->id();
            $table->foreignId('tenant_id')->constrained('tenants')->onDelete('cascade');
            $table->foreignId('asset_id')->constrained('assets')->onDelete('cascade');
            $table->foreignId('submission_letter_id')->nullable()->constrained('submission_letters')->onDelete('set null');
            $table->string('action'); // e.g. "procured", "relocated", "maintenance_performed"
            $table->json('from_location'); // Nullable or JSON
            $table->json('to_location');   // Nullable or JSON
            $table->foreignId('user_id')->constrained('users')->onDelete('cascade');
            $table->decimal('maintenance_cost', 15, 2)->default(0.00);
            $table->text('notes')->nullable();
            $table->timestamp('created_at')->useCurrent();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('asset_histories');
    }
};
