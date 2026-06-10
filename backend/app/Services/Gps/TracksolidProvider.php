<?php

namespace App\Services\Gps;

use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class TracksolidProvider implements GpsProviderInterface
{
    protected string $apiUrl;
    protected string $apiKey;

    public function __construct()
    {
        $this->apiUrl = env('GPS_API_URL', 'https://api.tracksolid.com');
        $this->apiKey = env('GPS_API_KEY', '');
    }

    /**
     * Get live device location.
     */
    public function getLiveLocation(string $deviceImei): array
    {
        try {
            $token = $this->getAccessToken();
            $response = Http::post("{$this->apiUrl}/v1/device/location", [
                'accessToken' => $token,
                'imei' => $deviceImei,
            ]);

            if ($response->successful() && $response->json('code') === 0) {
                $data = $response->json('data');
                return [
                    'lat' => (float) $data['lat'],
                    'lng' => (float) $data['lng'],
                    'speed' => (float) $data['speed'],
                    'timestamp' => $data['gpsTime'],
                ];
            }

            Log::error("Tracksolid location retrieval failed: " . $response->body());
        } catch (\Exception $e) {
            Log::error("Tracksolid API Connection Error: " . $e->getMessage());
        }

        // Return empty or fallback
        return [
            'lat' => 0.0,
            'lng' => 0.0,
            'speed' => 0.0,
            'timestamp' => now()->toIso8601String(),
        ];
    }

    /**
     * Get historical trip details.
     */
    public function getTripHistory(string $deviceImei, string $startTime, string $endTime): array
    {
        try {
            $token = $this->getAccessToken();
            $response = Http::post("{$this->apiUrl}/v1/device/history", [
                'accessToken' => $token,
                'imei' => $deviceImei,
                'beginTime' => $startTime,
                'endTime' => $endTime,
            ]);

            if ($response->successful() && $response->json('code') === 0) {
                $data = $response->json('data');
                return [
                    'distance_km' => (float) ($data['mileage'] ?? 0.0),
                    'duration_hours' => round(($data['driveTime'] ?? 0) / 3600, 2),
                    'route' => $data['route'] ?? [],
                ];
            }

            Log::error("Tracksolid history retrieval failed: " . $response->body());
        } catch (\Exception $e) {
            Log::error("Tracksolid API Connection Error: " . $e->getMessage());
        }

        return [
            'distance_km' => 0.0,
            'duration_hours' => 0.0,
            'route' => [],
        ];
    }

    /**
     * Retrieve authentication token from Tracksolid.
     */
    protected function getAccessToken(): string
    {
        // Simple cached implementation of Tracksolid OAuth
        return cache()->remember('tracksolid_token', 7200, function () {
            $response = Http::post("{$this->apiUrl}/v1/oauth/token", [
                'app_key' => $this->apiKey,
                'grant_type' => 'client_credentials',
            ]);

            return $response->json('accessToken') ?? '';
        });
    }
}
