<?php

namespace App\Models;

use App\Traits\BelongsToTenant;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class AssetHistory extends Model
{
    use HasFactory, BelongsToTenant;

    // Turn off automatic timestamps since this table only has created_at
    public $timestamps = false;

    protected $fillable = [
        'tenant_id',
        'asset_id',
        'submission_letter_id',
        'action',
        'from_location',
        'to_location',
        'user_id',
        'maintenance_cost',
        'notes',
        'created_at',
    ];

    protected $casts = [
        'from_location' => 'array',
        'to_location' => 'array',
        'maintenance_cost' => 'decimal:2',
        'created_at' => 'datetime',
    ];

    /**
     * Boot the model. Block update and delete operations.
     */
    protected static function booted(): void
    {
        parent::booted();

        static::updating(function ($model) {
            throw new \LogicException('Asset history records are immutable and cannot be updated.');
        });

        static::deleting(function ($model) {
            throw new \LogicException('Asset history records are immutable and cannot be deleted.');
        });
    }

    public function asset()
    {
        return $this->belongsTo(Asset::class);
    }

    public function submissionLetter()
    {
        return $this->belongsTo(SubmissionLetter::class);
    }

    public function user()
    {
        return $this->belongsTo(User::class);
    }
}
