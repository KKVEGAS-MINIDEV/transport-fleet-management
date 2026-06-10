<?php

namespace App\Providers;

use Illuminate\Support\ServiceProvider;
use App\Services\Ocr\OcrServiceInterface;
use App\Services\Ocr\OpenAiOcrService;
use App\Services\Gps\GpsProviderInterface;
use App\Services\Gps\MockGpsProvider;
use App\Services\Gps\TracksolidProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        // Bind OCR Service
        $this->app->bind(OcrServiceInterface::class, function ($app) {
            return new OpenAiOcrService(env('OPENAI_API_KEY'));
        });

        // Bind GPS Provider based on configuration
        $this->app->bind(GpsProviderInterface::class, function ($app) {
            $provider = env('GPS_PROVIDER', 'mock');
            if ($provider === 'tracksolid') {
                return new TracksolidProvider();
            }
            return new MockGpsProvider();
        });
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        //
    }
}
