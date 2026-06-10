<?php

namespace App\Services\Gps;

interface GpsProviderInterface
{
    /**
     * Retrieve live coordinates of a device.
     *
     * @param string $deviceImei
     * @return array{lat: float, lng: float, speed: float, timestamp: string}
     */
    public function getLiveLocation(string $deviceImei): array;

    /**
     * Pull historical trip log details.
     *
     * @param string $deviceImei
     * @param string $startTime ISO 8601
     * @param string $endTime ISO 8601
     * @return array{distance_km: float, duration_hours: float, route: array}
     */
    public function getTripHistory(string $deviceImei, string $startTime, string $endTime): array;
}
