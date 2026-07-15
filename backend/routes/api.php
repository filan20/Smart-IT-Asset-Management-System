<?php

use App\Http\Controllers\AuthController;
use App\Http\Controllers\AssetController;
use App\Http\Controllers\AnalyticsController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| API Routes
|--------------------------------------------------------------------------
|
| Here is where you can register API routes for your application. These
| routes are loaded by the RouteServiceProvider and all of them will
| be assigned to the "api" middleware group. Make something great!
|
*/

// Public Authentication Endpoint
Route::post('/login', [AuthController::class, 'login']);

// Protected Tenant-Isolated Route Group
Route::middleware(['auth:sanctum', 'tenant'])->group(function () {
    // Auth profile endpoints
    Route::get('/me', [AuthController::class, 'me']);
    Route::post('/logout', [AuthController::class, 'logout']);

    // Asset Management endpoints
    Route::get('/assets', [AssetController::class, 'index']);
    Route::post('/assets', [AssetController::class, 'store']);
    Route::get('/assets/{id}', [AssetController::class, 'show']);
    Route::post('/assets/{id}/relocate', [AssetController::class, 'relocate']);
    Route::delete('/assets/{id}', [AssetController::class, 'destroy']);
    Route::get('/letters', [AssetController::class, 'letters']);

    // Analytics endpoint (depreciation and TCO candidate analysis)
    Route::get('/analytics/iso-dashboard', [AnalyticsController::class, 'isoDashboard']);
});
