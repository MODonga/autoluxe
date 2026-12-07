<?php

use App\Http\Controllers\Api\Admin;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\CarController;
use App\Http\Controllers\Api\FavoriteController;
use App\Http\Controllers\Api\InquiryController;
use App\Http\Controllers\Api\OrderController;
use App\Http\Controllers\Api\TestDriveController;
use App\Http\Controllers\Api\TwoFactorController;
use App\Http\Middleware\EnsureAdmin;
use Illuminate\Support\Facades\Route;

// Every route carries the shared 'api' budget (300/min per user or IP); auth, checkout and
// payment add their own tighter limiters on top. Without this the public catalog was unthrottled.
Route::prefix('v1')->middleware('throttle:api')->group(function () {
    // Public
    Route::post('auth/register', [AuthController::class, 'register'])->middleware('throttle:register');
    Route::post('auth/login', [AuthController::class, 'login'])->middleware('throttle:login');
    Route::post('auth/two-factor', [AuthController::class, 'twoFactorChallenge'])->middleware('throttle:login');

    Route::get('cars', [CarController::class, 'index'])->name('cars.index');
    Route::get('cars/facets', [CarController::class, 'facets']);
    Route::get('cars/{car}', [CarController::class, 'show'])->name('cars.show');
    Route::get('cars/{car}/related', [CarController::class, 'related']);
    Route::get('cars/{car}/finance', [CarController::class, 'finance']);
    Route::get('cars/{car}/slots', [TestDriveController::class, 'slots']);
    Route::post('inquiries', [InquiryController::class, 'store'])->middleware('throttle:inquiry');

    // Authenticated customers
    Route::middleware('auth:sanctum')->group(function () {
        Route::get('auth/me', [AuthController::class, 'me']);
        Route::post('auth/logout', [AuthController::class, 'logout']);

        Route::get('favorites', [FavoriteController::class, 'index']);
        Route::post('favorites/{car}', [FavoriteController::class, 'toggle']);

        Route::get('orders', [OrderController::class, 'index']);
        Route::post('orders', [OrderController::class, 'store'])->middleware('throttle:checkout');
        Route::get('orders/{order:number}', [OrderController::class, 'show']);
        Route::post('orders/{order:number}/pay', [OrderController::class, 'pay'])->middleware('throttle:payment');
        Route::post('orders/{order:number}/cancel', [OrderController::class, 'cancel']);

        Route::get('test-drives', [TestDriveController::class, 'index']);
        Route::post('test-drives', [TestDriveController::class, 'store'])->middleware('throttle:checkout');

        // Admin
        Route::prefix('admin')->name('admin.')->middleware(EnsureAdmin::class)->group(function () {
            Route::get('dashboard', Admin\DashboardController::class);
            Route::get('brands', fn () => ['data' => \App\Models\Brand::orderBy('name')->get(['id', 'name'])]);
            Route::get('cars', [Admin\AdminCarController::class, 'index'])->name('cars.index');
            Route::post('cars', [Admin\AdminCarController::class, 'store'])->name('cars.store');
            // Admin addresses cars by numeric id (public routes use the slug).
            Route::match(['put', 'patch'], 'cars/{car:id}', [Admin\AdminCarController::class, 'update'])->name('cars.update');
            Route::delete('cars/{car:id}', [Admin\AdminCarController::class, 'destroy'])->name('cars.destroy');
            Route::get('orders', [Admin\AdminOrderController::class, 'index']);
            Route::get('orders/{order:number}', [Admin\AdminOrderController::class, 'show']);
            Route::post('orders/{order:number}/transition', [Admin\AdminOrderController::class, 'transition']);
            Route::get('inquiries', [Admin\AdminInquiryController::class, 'index']);
            Route::patch('inquiries/{inquiry}', [Admin\AdminInquiryController::class, 'update']);
            Route::get('audit-logs', [Admin\AdminAuditController::class, 'index']);
            Route::get('2fa', [TwoFactorController::class, 'status']);
            Route::post('2fa/setup', [TwoFactorController::class, 'setup']);
            Route::post('2fa/confirm', [TwoFactorController::class, 'confirm']);
            Route::delete('2fa', [TwoFactorController::class, 'disable']);
        });
    });
});
