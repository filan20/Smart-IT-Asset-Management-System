<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Facades\Auth;

class RelocateAssetRequest extends FormRequest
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
        return [
            'letter_number' => 'required|string',
            'letter_date' => 'nullable|date',
            'letter_description' => 'nullable|string',
            'new_building' => 'required|string',
            'new_room' => 'required|string',
            'new_rack_number' => 'nullable|string',
            'notes' => 'required|string',
            'maintenance_cost' => 'nullable|numeric|min:0',
        ];
    }
}
