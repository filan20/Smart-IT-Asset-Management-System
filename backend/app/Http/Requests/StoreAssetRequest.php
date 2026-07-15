<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Support\Facades\Auth;

class StoreAssetRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return Auth::check();
    }

    /**
     * Get the validation rules that apply to the request.
     */
    public function rules(): array
    {
        $tenantId = Auth::user()->tenant_id;

        return [
            'asset_profile_id' => [
                'nullable',
                Rule::exists('asset_profiles', 'id')->where(function ($query) use ($tenantId) {
                    $query->where('tenant_id', $tenantId);
                })
            ],
            'asset_tag' => [
                'required',
                'string',
                Rule::unique('assets', 'asset_tag')->where(function ($query) use ($tenantId) {
                    $query->where('tenant_id', $tenantId);
                })
            ],
            'serial_number' => 'required|string',
            'status' => 'required|string|in:active,maintenance,decommissioned',
            'criticality_level' => 'required|string|in:low,medium,high,mission_critical',
            'purchase_cost' => 'required|numeric|min:0',
            'purchase_date' => 'required|date',
            'estimated_lifespan_years' => 'required|integer|min:1',
            'current_custodian_id' => [
                'required',
                Rule::exists('users', 'id')->where(function ($query) use ($tenantId) {
                    $query->where('tenant_id', $tenantId);
                })
            ],
            'location_details' => 'required|array',
            'location_details.building' => 'required|string',
            'location_details.room' => 'required|string',
            'location_details.rack_number' => 'nullable|string',
            
            'network_details' => 'required|array',
            'network_details.ip_address' => 'required|ip',
            'network_details.mac_address' => 'required|string', // E.g., mac address format
            
            // Specifications payload for validation guard
            'specifications' => 'required_with:asset_profile_id|array',
            
            // Letter context
            'letter_number' => 'required|string',
            'letter_date' => 'nullable|date',
            'letter_description' => 'nullable|string',
        ];
    }
}
