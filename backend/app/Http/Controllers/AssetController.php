<?php

namespace App\Http\Controllers;

use App\Models\Asset;
use App\Models\AssetProfile;
use App\Models\AssetHistory;
use App\Models\SubmissionLetter;
use App\Http\Requests\StoreAssetRequest;
use App\Http\Requests\RelocateAssetRequest;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Auth;
use Illuminate\Validation\ValidationException;

class AssetController extends Controller
{
    /**
     * Display a listing of the assets.
     */
    public function index(Request $request)
    {
        $query = Asset::with(['assetProfile', 'submissionLetter', 'currentCustodian']);

        // Filter by status if provided
        if ($request->has('status') && $request->status !== '') {
            $query->where('status', $request->status);
        }

        // Filter by criticality_level
        if ($request->has('criticality_level') && $request->criticality_level !== '') {
            $query->where('criticality_level', $request->criticality_level);
        }

        // Search tag or serial number
        if ($request->has('search') && $request->search !== '') {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('asset_tag', 'like', "%{$search}%")
                  ->orWhere('serial_number', 'like', "%{$search}%");
            });
        }

        $assets = $query->latest()->get();

        return response()->json($assets);
    }

    /**
     * Store a newly created asset in storage (with Specification Compliance Guard).
     */
    public function store(StoreAssetRequest $request)
    {
        $tenantId = Auth::user()->tenant_id;

        // 1. If profile is specified, validate specifications against the profile's boundaries.
        if ($request->filled('asset_profile_id')) {
            $profile = AssetProfile::findOrFail($request->asset_profile_id);
            $minSpecs = $profile->min_specifications;
            $inputSpecs = $request->input('specifications', []);

            $errors = [];
            foreach ($minSpecs as $key => $minVal) {
                if (!array_key_exists($key, $inputSpecs)) {
                    $errors["specifications.{$key}"] = ["The specification parameter '{$key}' is required for the profile '{$profile->profile_name}'."];
                } else {
                    $inputVal = $inputSpecs[$key];
                    if (is_numeric($minVal) && is_numeric($inputVal)) {
                        if ($inputVal < $minVal) {
                            $errors["specifications.{$key}"] = ["The value for '{$key}' must be at least {$minVal} (provided: {$inputVal})."];
                        }
                    }
                }
            }

            if (!empty($errors)) {
                throw ValidationException::withMessages($errors);
            }
        }

        // 2. Wrap letter resolution and asset insertion inside a database transaction
        $asset = DB::transaction(function () use ($request, $tenantId) {
            // Find or create the submission letter
            $letter = SubmissionLetter::firstOrCreate(
                [
                    'tenant_id' => $tenantId,
                    'letter_number' => $request->letter_number
                ],
                [
                    'letter_date' => $request->input('letter_date', now()->toDateString()),
                    'description' => $request->input('letter_description', 'Procurement letter for tag ' . $request->asset_tag),
                ]
            );

            // Create the asset
            $assetData = $request->validated();
            $assetData['tenant_id'] = $tenantId;
            $assetData['submission_letter_id'] = $letter->id;

            $newAsset = Asset::create($assetData);

            // Log asset procurement to immutable history ledger
            AssetHistory::create([
                'tenant_id' => $tenantId,
                'asset_id' => $newAsset->id,
                'submission_letter_id' => $letter->id,
                'action' => 'procured',
                'from_location' => [], // Empty source location for new asset
                'to_location' => $newAsset->location_details,
                'user_id' => Auth::id(),
                'maintenance_cost' => 0.00,
                'notes' => 'Asset initially registered under letter ' . $letter->letter_number,
                'created_at' => now(),
            ]);

            return $newAsset;
        });

        return response()->json([
            'message' => 'Asset registered successfully.',
            'asset' => $asset->load(['assetProfile', 'submissionLetter', 'currentCustodian'])
        ], 201);
    }

    /**
     * Display the specified asset.
     */
    public function show($id)
    {
        $asset = Asset::with(['assetProfile', 'submissionLetter', 'currentCustodian', 'histories.user', 'histories.submissionLetter'])
            ->findOrFail($id);

        return response()->json($asset);
    }

    /**
     * Relocate an existing asset (with DB Transaction & Audit Trail logging).
     */
    public function relocate(RelocateAssetRequest $request, $id)
    {
        $asset = Asset::findOrFail($id);
        $tenantId = Auth::user()->tenant_id;

        $updatedAsset = DB::transaction(function () use ($request, $asset, $tenantId) {
            // Save the original location coordinates
            $oldLocation = $asset->location_details;

            // Define the new location coordinates
            $newLocation = [
                'building' => $request->new_building,
                'room' => $request->new_room,
                'rack_number' => $request->new_rack_number ?: ($oldLocation['rack_number'] ?? null),
            ];

            // Resolve or create the submission letter backing this relocation
            $letter = SubmissionLetter::firstOrCreate(
                [
                    'tenant_id' => $tenantId,
                    'letter_number' => $request->letter_number
                ],
                [
                    'letter_date' => $request->input('letter_date', now()->toDateString()),
                    'description' => $request->input('letter_description', "Asset relocation letter for tag {$asset->asset_tag}"),
                ]
            );

            // Update the asset coordinates
            $asset->update([
                'location_details' => $newLocation,
                'submission_letter_id' => $letter->id,
            ]);

            // Append a new relocation history log (immutable)
            AssetHistory::create([
                'tenant_id' => $tenantId,
                'asset_id' => $asset->id,
                'submission_letter_id' => $letter->id,
                'action' => 'relocated',
                'from_location' => $oldLocation,
                'to_location' => $newLocation,
                'user_id' => Auth::id(),
                'maintenance_cost' => $request->input('maintenance_cost', 0.00),
                'notes' => $request->notes,
                'created_at' => now(),
            ]);

            return $asset;
        });

        return response()->json([
            'message' => 'Asset relocated successfully.',
            'asset' => $updatedAsset->load(['assetProfile', 'submissionLetter', 'currentCustodian'])
        ]);
    }

    /**
     * Remove the specified asset from storage.
     */
    public function destroy($id)
    {
        $asset = Asset::findOrFail($id);
        $asset->delete();

        return response()->json([
            'message' => 'Asset deleted successfully.'
        ]);
    }

    /**
     * Get distinct submission letters.
     */
    public function letters(Request $request)
    {
        $letters = SubmissionLetter::latest()->get();
        return response()->json($letters);
    }
}
