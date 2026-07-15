<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Tenant extends Model
{
    use HasFactory;

    protected $fillable = ['company_name'];

    public function users()
    {
        return $this->hasMany(User::class);
    }

    public function submissionLetters()
    {
        return $this->hasMany(SubmissionLetter::class);
    }

    public function assetProfiles()
    {
        return $this->hasMany(AssetProfile::class);
    }

    public function assets()
    {
        return $this->hasMany(Asset::class);
    }
}
