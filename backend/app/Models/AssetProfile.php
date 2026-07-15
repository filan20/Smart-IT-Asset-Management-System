<?php

namespace App\Models;

use App\Traits\BelongsToTenant;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class AssetProfile extends Model
{
    use HasFactory, BelongsToTenant;

    protected $fillable = [
        'tenant_id',
        'profile_name',
        'min_specifications',
    ];

    protected $casts = [
        'min_specifications' => 'array',
    ];

    public function assets()
    {
        return $this->hasMany(Asset::class);
    }
}
