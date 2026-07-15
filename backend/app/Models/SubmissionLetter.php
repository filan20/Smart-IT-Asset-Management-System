<?php

namespace App\Models;

use App\Traits\BelongsToTenant;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class SubmissionLetter extends Model
{
    use HasFactory, BelongsToTenant;

    protected $fillable = [
        'tenant_id',
        'letter_number',
        'letter_date',
        'description',
        'document_path',
    ];

    protected $casts = [
        'letter_date' => 'date',
    ];

    public function assets()
    {
        return $this->hasMany(Asset::class);
    }

    public function assetHistories()
    {
        return $this->hasMany(AssetHistory::class);
    }
}
