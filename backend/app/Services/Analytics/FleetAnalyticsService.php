<?php

namespace App\Services\Analytics;

use App\Models\Truck;
use App\Models\Driver;
use App\Models\Job;
use App\Models\FuelExpense;
use App\Models\MaintenanceExpense;
use App\Models\AiAlert;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class FleetAnalyticsService
{
    /**
     * Run all analytical checks and log alerts.
     */
    public function runAllChecks(): void
    {
        Log::info("Starting daily fleet analytics run...");
        
        $this->checkFuelConsumption();
        $this->checkMaintenanceSpikes();
        $this->checkAbnormalRefueling();
        $this->checkLossMakingJobs();
        $this->predictUpcomingMaintenance();
        
        Log::info("Fleet analytics run completed successfully.");
    }

    /**
     * Rule 1: Check if fuel efficiency (km/l) dropped by > 15% compared to historical average.
     */
    public function checkFuelConsumption(): void
    {
        $trucks = Truck::where('status', 'active')->get();

        foreach ($trucks as $truck) {
            // Calculate current month's stats
            $currentMonthFuel = FuelExpense::where('truck_id', $truck->id)
                ->whereMonth('date', now()->month)
                ->whereYear('date', now()->year)
                ->sum('liters');

            $currentMonthDistance = $truck->gpsTrips()
                ->whereMonth('start_time', now()->month)
                ->whereYear('start_time', now()->year)
                ->sum('distance_km');

            if ($currentMonthFuel <= 0 || $currentMonthDistance <= 0) continue;

            $currentKml = $currentMonthDistance / $currentMonthFuel;

            // Historical average (last 3 months, excluding current)
            $historyFuel = FuelExpense::where('truck_id', $truck->id)
                ->whereBetween('date', [now()->subMonths(3)->startOfMonth(), now()->subMonth()->endOfMonth()])
                ->sum('liters');

            $historyDistance = $truck->gpsTrips()
                ->whereBetween('start_time', [now()->subMonths(3)->startOfMonth()->toDateTimeString(), now()->subMonth()->endOfMonth()->toDateTimeString()])
                ->sum('distance_km');

            if ($historyFuel <= 0 || $historyDistance <= 0) continue;

            $historicalKml = $historyDistance / $historyFuel;
            $dropPercent = (($historicalKml - $currentKml) / $historicalKml) * 100;

            if ($dropPercent >= 15.0) {
                // Raise alert
                $message = sprintf(
                    "Fuel efficiency for Truck %s dropped by %.1f%% this month (%.2f km/l vs historical %.2f km/l average). Check for engine anomalies or fuel siphoning.",
                    $truck->plate_number,
                    $dropPercent,
                    $currentKml,
                    $historicalKml
                );

                AiAlert::firstOrCreate([
                    'truck_id' => $truck->id,
                    'alert_type' => 'fuel_efficiency',
                    'is_resolved' => false,
                ], [
                    'severity' => 'high',
                    'message' => $message,
                ]);
            }
        }
    }

    /**
     * Rule 2: Alert if the latest maintenance cost exceeds the truck's historical average by 50%.
     */
    public function checkMaintenanceSpikes(): void
    {
        $latestMaintenance = MaintenanceExpense::orderBy('date', 'desc')->first();
        if (!$latestMaintenance) return;

        $truckId = $latestMaintenance->truck_id;

        // Calculate average cost of preceding maintenance records
        $avgCost = MaintenanceExpense::where('truck_id', $truckId)
            ->where('id', '!=', $latestMaintenance->id)
            ->avg('amount');

        if (!$avgCost) return;

        if ($latestMaintenance->amount > ($avgCost * 1.5)) {
            $spikePercent = (($latestMaintenance->amount - $avgCost) / $avgCost) * 100;
            
            $truck = Truck::find($truckId);
            $message = sprintf(
                "Maintenance event on %s for Truck %s cost %.1f%% more than the historical service average (%s category. Cost: %.2f THB, Avg: %.2f THB).",
                $latestMaintenance->date->toDateString(),
                $truck->plate_number,
                $spikePercent,
                $latestMaintenance->category,
                $latestMaintenance->amount,
                $avgCost
            );

            AiAlert::firstOrCreate([
                'truck_id' => $truckId,
                'alert_type' => 'maintenance_spike',
                'is_resolved' => false,
                'message' => $message // prevent creating duplicates for same text
            ], [
                'severity' => 'medium',
            ]);
        }
    }

    /**
     * Rule 3: Alert if driver fuel spending frequency is abnormal.
     * e.g., refueling twice within 24 hours on the same vehicle.
     */
    public function checkAbnormalRefueling(): void
    {
        $abnormalRecords = DB::table('fuel_expenses as f1')
            ->join('fuel_expenses as f2', function($join) {
                $join->on('f1.driver_id', '=', 'f2.driver_id')
                     ->on('f1.truck_id', '=', 'f2.truck_id')
                     ->on('f1.id', '!=', 'f2.id');
            })
            ->whereRaw("f2.date = f1.date")
            ->whereRaw("f1.created_at < f2.created_at")
            ->select('f1.driver_id', 'f1.truck_id', 'f1.date', 'f1.amount as amount1', 'f2.amount as amount2')
            ->get();

        foreach ($abnormalRecords as $record) {
            $driver = Driver::find($record->driver_id);
            $truck = Truck::find($record->truck_id);

            $message = sprintf(
                "Driver %s logged multiple refuels on truck %s on %s (Amounts: %.2f THB and %.2f THB). Confirm logs validity.",
                $driver->name,
                $truck->plate_number,
                $record->date,
                $record->amount1,
                $record->amount2
            );

            AiAlert::firstOrCreate([
                'driver_id' => $driver->id,
                'truck_id' => $truck->id,
                'alert_type' => 'abnormal_refuel',
                'is_resolved' => false,
            ], [
                'severity' => 'low',
                'message' => $message,
            ]);
        }
    }

    /**
     * Rule 4: Alert if a completed job operates at a net financial loss.
     */
    public function checkLossMakingJobs(): void
    {
        $jobs = Job::where('status', 'completed')
            ->where('end_date', '>=', now()->subDays(3))
            ->get();

        foreach ($jobs as $job) {
            if ($job->profit < 0) {
                $message = sprintf(
                    "Job for customer '%s' completed on %s generated a net loss of %.2f THB (Revenue: %.2f THB, Total Variable Costs: %.2f THB).",
                    $job->customer_name,
                    $job->end_date->toDateString(),
                    abs($job->profit),
                    $job->revenue,
                    $job->expenses
                );

                AiAlert::firstOrCreate([
                    'job_id' => $job->id,
                    'alert_type' => 'job_loss',
                    'is_resolved' => false,
                ], [
                    'severity' => 'high',
                    'message' => $message,
                ]);
            }
        }
    }

    /**
     * Rule 5: Predictive maintenance.
     * Alert if mileage is approaching service intervals (multiples of 10,000 km).
     */
    public function predictUpcomingMaintenance(): void
    {
        $trucks = Truck::where('status', 'active')->get();

        foreach ($trucks as $truck) {
            $currentMileage = $truck->current_mileage;
            $nextInterval = (ceil($currentMileage / 10000) * 10000);
            
            // If truck mileage is exactly a multiple, nextInterval would be equal to current, offset by 10,000
            if ($nextInterval == $currentMileage) {
                $nextInterval += 10000;
            }

            $remaining = $nextInterval - $currentMileage;

            if ($remaining <= 1000) {
                $message = sprintf(
                    "Truck %s is within %d km of its next routine 10,000 km service milestone (%d km). Schedule general inspection.",
                    $truck->plate_number,
                    $remaining,
                    $nextInterval
                );

                AiAlert::firstOrCreate([
                    'truck_id' => $truck->id,
                    'alert_type' => 'predictive_maintenance',
                    'is_resolved' => false,
                ], [
                    'severity' => 'medium',
                    'message' => $message,
                ]);
            }
        }
    }
}
