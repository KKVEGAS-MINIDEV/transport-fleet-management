<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\TruckController;
use App\Http\Controllers\DriverController;
use App\Http\Controllers\JobController;
use App\Http\Controllers\ExpenseController;
use App\Http\Controllers\LineWebhookController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\ReportController;

/*
|--------------------------------------------------------------------------
| API Routes
|--------------------------------------------------------------------------
*/

Route::prefix('v1')->group(function () {

    // Public Routes
    Route::post('auth/login', [AuthController::class, 'login']);
    Route::post('line/webhook', [LineWebhookController::class, 'handle']);

    // Protected Routes (requires JWT auth)
    Route::middleware(['auth:api'])->group(function () {
        
        // User Profiles
        Route::get('auth/me', [AuthController::class, 'me']);
        Route::post('auth/logout', [AuthController::class, 'logout']);

        // Fleet Management (Owner / Manager)
        Route::middleware(['role:owner,manager'])->group(function () {
            Route::apiResource('trucks', TruckController::class);
            Route::apiResource('drivers', DriverController::class);
        });

        // Job Management (Owner / Manager / Driver read-only or update-status)
        Route::apiResource('jobs', JobController::class);

        // Expense Management
        Route::get('expenses', [ExpenseController::class, 'index']);
        Route::post('expenses/fuel', [ExpenseController::class, 'storeFuel']);
        Route::post('expenses/maintenance', [ExpenseController::class, 'storeMaintenance']);
        Route::post('expenses/payroll', [ExpenseController::class, 'storePayroll']);
        Route::post('expenses/other', [ExpenseController::class, 'storeOther']);
        
        Route::middleware(['role:owner,manager'])->group(function () {
            Route::post('expenses/approve-ocr/{id}', [ExpenseController::class, 'approveOcr']);
        });

        // Dashboard Metrics
        Route::get('dashboard/metrics', [DashboardController::class, 'metrics']);
        Route::get('dashboard/charts', [DashboardController::class, 'charts']);

        // Reports
        Route::get('reports/generate', [ReportController::class, 'generate']);

        // AI Alerts
        Route::get('alerts', [DashboardController::class, 'alerts']);
        Route::put('alerts/{id}/resolve', [DashboardController::class, 'resolveAlert']);
    });
});
