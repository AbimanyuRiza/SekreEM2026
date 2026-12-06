<?php

use App\Http\Controllers\AuthController;
use App\Http\Controllers\ProkerController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Route;

// Public health check for verifying database connectivity (e.g., after migrating to Neon)
Route::get('/health', function () {
    try {
        DB::select('select 1');

        return response()->json([
            'status' => 'ok',
            'database' => 'connected',
            'driver' => config('database.default'),
        ]);
    } catch (\Throwable $e) {
        Log::error('Database health check failed', [
            'driver' => config('database.default'),
            'error' => $e->getMessage(),
        ]);

        return response()->json([
            'status' => 'error',
            'database' => 'disconnected',
        ], 503);
    }
})->middleware('throttle:30,1');

// Public login endpoint with brute-force rate limiting (10 attempts/minute)
Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:10,1');

// Protected endpoints using Sanctum Bearer Token
Route::middleware('auth:sanctum')->group(function () {
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::get('/user', function (Request $request) {
        return response()->json($request->user());
    });

    Route::apiResource('prokers', ProkerController::class);
});
