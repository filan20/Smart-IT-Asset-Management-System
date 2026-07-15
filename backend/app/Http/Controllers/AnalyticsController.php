<?php

namespace App\Http\Controllers;

use App\Models\Asset;
use Illuminate\Http\Request;
use Carbon\Carbon;

class AnalyticsController extends Controller
{
    /**
     * Get ISO 55001 Compliance Dashboard Analytics.
     */
    public function isoDashboard()
    {
        // Get all assets for the authenticated tenant with their histories
        $assets = Asset::with(['assetProfile', 'histories'])->get();

        $totalAssetsValue = 0;
        $totalNbv = 0;
        $totalMaintenanceCost = 0;
        $disposalCandidatesCount = 0;

        // Initialize structures for risk distribution (criticality vs status)
        $riskMatrix = [
            'low' => ['active' => 0, 'maintenance' => 0, 'decommissioned' => 0],
            'medium' => ['active' => 0, 'maintenance' => 0, 'decommissioned' => 0],
            'high' => ['active' => 0, 'maintenance' => 0, 'decommissioned' => 0],
            'mission_critical' => ['active' => 0, 'maintenance' => 0, 'decommissioned' => 0],
        ];

        // Initialize structures for lifespan buckets
        $lifespanBuckets = [
            'Under 3 Years' => ['Good' => 0, 'Warranty Expired' => 0, 'End-of-Life' => 0],
            '3 to 5 Years' => ['Good' => 0, 'Warranty Expired' => 0, 'End-of-Life' => 0],
            'Over 5 Years' => ['Good' => 0, 'Warranty Expired' => 0, 'End-of-Life' => 0],
        ];

        $financialTcoFlagged = [];

        foreach ($assets as $asset) {
            $cost = floatval($asset->purchase_cost);
            $lifespan = intval($asset->estimated_lifespan_years);
            $purchaseDate = Carbon::parse($asset->purchase_date);
            $now = Carbon::now();

            // Calculate age in years
            $ageInYears = max(0, $purchaseDate->diffInDays($now, false) / 365.25);

            // Straight-line depreciation calculation: NBV = max(0, cost - (cost / lifespan * age))
            $depreciation = $lifespan > 0 ? ($cost / $lifespan) * $ageInYears : $cost;
            $nbv = max(0.00, $cost - $depreciation);

            // Sum accumulated maintenance costs
            $accumMaintenance = floatval($asset->histories->sum('maintenance_cost'));

            // Accumulate statistics
            $totalAssetsValue += $cost;
            $totalNbv += $nbv;
            $totalMaintenanceCost += $accumMaintenance;

            // Health Status categorization
            $healthStatus = 'Good';
            if ($ageInYears >= $lifespan) {
                $healthStatus = 'End-of-Life';
            } elseif ($ageInYears >= $lifespan * 0.5) {
                $healthStatus = 'Warranty Expired';
            }

            // Group into age buckets
            $ageBucket = 'Under 3 Years';
            if ($ageInYears >= 5.0) {
                $ageBucket = 'Over 5 Years';
            } elseif ($ageInYears >= 3.0) {
                $ageBucket = '3 to 5 Years';
            }

            $lifespanBuckets[$ageBucket][$healthStatus]++;

            // Risk Matrix tabulation
            $crit = $asset->criticality_level;
            $stat = $asset->status;
            if (isset($riskMatrix[$crit][$stat])) {
                $riskMatrix[$crit][$stat]++;
            }

            // TCO Flagging: maintenance exceeds Net Book Value (NBV)
            $isDisposalCandidate = $accumMaintenance > $nbv;
            if ($isDisposalCandidate) {
                $disposalCandidatesCount++;
                $financialTcoFlagged[] = [
                    'id' => $asset->id,
                    'asset_tag' => $asset->asset_tag,
                    'serial_number' => $asset->serial_number,
                    'profile_name' => $asset->assetProfile ? $asset->assetProfile->profile_name : 'General',
                    'purchase_cost' => round($cost, 2),
                    'purchase_date' => $asset->purchase_date->toDateString(),
                    'estimated_lifespan_years' => $lifespan,
                    'age_in_years' => round($ageInYears, 2),
                    'net_book_value' => round($nbv, 2),
                    'accumulated_maintenance_cost' => round($accumMaintenance, 2),
                    'criticality_level' => $crit,
                    'status' => $stat,
                ];
            }
        }

        // Format risk matrix for frontend consumption
        $formattedRiskData = [];
        foreach ($riskMatrix as $crit => $stats) {
            $formattedRiskData[] = [
                'criticality' => $crit,
                'active' => $stats['active'],
                'maintenance' => $stats['maintenance'],
                'decommissioned' => $stats['decommissioned'],
                'total' => $stats['active'] + $stats['maintenance'] + $stats['decommissioned']
            ];
        }

        // Format lifespan buckets for stacked bar chart
        $formattedLifespanData = [];
        foreach ($lifespanBuckets as $bucketName => $counts) {
            $formattedLifespanData[] = [
                'bucket' => $bucketName,
                'Good' => $counts['Good'],
                'Warranty Expired' => $counts['Warranty Expired'],
                'End-of-Life' => $counts['End-of-Life'],
            ];
        }

        return response()->json([
            'financial_stats' => [
                'total_assets_value' => round($totalAssetsValue, 2),
                'total_net_book_value' => round($totalNbv, 2),
                'total_maintenance_cost' => round($totalMaintenanceCost, 2),
                'disposal_candidates_count' => $disposalCandidatesCount,
            ],
            'risk_distribution' => $formattedRiskData,
            'lifespan_buckets' => $formattedLifespanData,
            'financial_tco_flagged' => $financialTcoFlagged,
        ]);
    }
}
