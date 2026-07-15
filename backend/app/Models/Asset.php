<?php

namespace App\Models;

use App\Traits\BelongsToTenant;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Asset extends Model
{
    use HasFactory, BelongsToTenant;

    protected $fillable = [
        'tenant_id',
        'asset_profile_id',
        'submission_letter_id',
        'asset_tag',
        'serial_number',
        'status',
        'criticality_level',
        'purchase_cost',
        'purchase_date',
        'estimated_lifespan_years',
        'current_custodian_id',
        'location_details',
        'network_details',
    ];

    protected $casts = [
        'purchase_cost' => 'decimal:2',
        'purchase_date' => 'date',
        'estimated_lifespan_years' => 'integer',
        'location_details' => 'array',
        'network_details' => 'array',
    ];

    public function assetProfile()
    {
        return $this->belongsTo(AssetProfile::class);
    }

    public function submissionLetter()
    {
        return $this->belongsTo(SubmissionLetter::class);
    }

    public function currentCustodian()
    {
        return $this->belongsTo(User::class, 'current_custodian_id');
    }

    public function histories()
    {
        return $this->hasMany(AssetHistory::class);
    }
}
