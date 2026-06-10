<?php

namespace App\Services\Gps;

class MockGpsProvider implements GpsProviderInterface
{
    /**
     * Live coordinates mock.
     */
    public function getLiveLocation(string $deviceImei): array
    {
        return [
            'lat' => 13.7563 + (rand(-100, 100) / 10000),
            'lng' => 100.5018 + (rand(-100, 100) / 10000),
            'speed' => rand(40, 80),
            'timestamp' => now()->toIso8601String()
        ];
    }

    /**
     * History mock coordinates.
     */
    public function getTripHistory(string $deviceImei, string $startTime, string $endTime): array
    {
        $start = new \DateTime($startTime);
        $end = new \DateTime($endTime);
        $durationHours = round(($end->getTimestamp() - $start->getTimestamp()) / 3600, 2);
        
        // Assume avg speed 60 km/h
        $distanceKm = round($durationHours * 60 * (1 + (rand(-10, 10) / 100)), 2);

        // Generate simple route line
        $route = [
            ['lat' => 13.7563, 'lng' => 100.5018, 'speed' => 0, 'timestamp' => $startTime],
            ['lat' => 13.9000, 'lng' => 100.5500, 'speed' => 65, 'timestamp' => date('Y-m-d H:i:s', $start->getTimestamp() + ($end->getTimestamp() - $start->getTimestamp()) / 2)],
            ['lat' => 14.2000, 'lng' => 100.6000, 'speed' => 0, 'timestamp' => $endTime]
        ];

        return [
            'distance_km' => $distanceKm,
            'duration_hours' => $durationHours,
            'route' => $route
        ];
    }
}
