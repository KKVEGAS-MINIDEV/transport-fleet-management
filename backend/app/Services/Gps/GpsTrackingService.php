<?php

namespace App\Services\Gps;

use App\Models\Job;
use App\Models\GpsTrip;
use Illuminate\Support\Facades\Log;

class GpsTrackingService
{
    protected GpsProviderInterface $provider;

    public function __construct(GpsProviderInterface $provider)
    {
        $this->provider = $provider;
    }

    /**
     * Pull and record GPS data for a completed job.
     */
    public function syncTripForJob(Job $job): ?GpsTrip
    {
        $truck = $job->truck;
        if (!$truck) return null;

        $device = $truck->gpsDevice;
        if (!$device || $device->status !== 'active') {
            Log::info("No active GPS device registered for truck: {$truck->plate_number}");
            return null;
        }

        Log::info("Syncing GPS trip for Job: {$job->id} (Truck: {$truck->plate_number})");

        $history = $this->provider->getTripHistory(
            $device->device_imei,
            $job->start_date->toIso8601String(),
            $job->end_date->toIso8601String()
        );

        if ($history['distance_km'] <= 0) {
            Log::warning("No mileage data received from GPS provider for Job: {$job->id}");
            return null;
        }

        // Save trip data
        $trip = GpsTrip::create([
            'truck_id' => $truck->id,
            'job_id' => $job->id,
            'start_time' => $job->start_date,
            'end_time' => $job->end_date,
            'distance_km' => $history['distance_km'],
            'duration_hours' => $history['duration_hours'],
            'route_points' => $history['route'],
        ]);

        // Automatically update odometer on truck
        $truck->increment('current_mileage', (int) $history['distance_km']);

        return $trip;
    }
}
