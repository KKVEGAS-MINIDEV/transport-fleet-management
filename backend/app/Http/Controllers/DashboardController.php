<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use App\Models\Job;
use App\Models\Truck;
use App\Models\Driver;
use App\Models\FuelExpense;
use App\Models\MaintenanceExpense;
use App\Models\OtherExpense;
use App\Models\AiAlert;

class DashboardController extends Controller
{
    /**
     * Compile executive summaries and cards.
     */
    public function metrics()
    {
        // 1. REVENUE
        $revenueToday = Job::whereDate('start_date', date('Y-m-d'))->where('status', '!=', 'cancelled')->sum('revenue');
        $revenueMonth = Job::whereMonth('start_date', date('m'))->whereYear('start_date', date('Y'))->where('status', '!=', 'cancelled')->sum('revenue');

        // 2. EXPENSES (Fuel + Maintenance + Tolls/Others)
        $fuelMonth = FuelExpense::whereMonth('date', date('m'))->whereYear('date', date('Y'))->sum('amount');
        $maintenanceMonth = MaintenanceExpense::whereMonth('date', date('m'))->whereYear('date', date('Y'))->sum('amount');
        $otherMonth = OtherExpense::whereMonth('date', date('m'))->whereYear('date', date('Y'))->sum('amount');
        $payrollMonth = DB::table('drivers')->where('status', 'active')->sum('salary'); // estimated salary base
        
        $expensesMonth = $fuelMonth + $maintenanceMonth + $otherMonth + $payrollMonth;
        
        $fuelToday = FuelExpense::whereDate('date', date('Y-m-d'))->sum('amount');
        $maintenanceToday = MaintenanceExpense::whereDate('date', date('Y-m-d'))->sum('amount');
        $otherToday = OtherExpense::whereDate('date', date('Y-m-d'))->sum('amount');
        
        $expensesToday = $fuelToday + $maintenanceToday + $otherToday;

        // 3. NET PROFIT
        $netProfitMonth = $revenueMonth - $expensesMonth;

        // 4. FLEET UTILIZATION (Jobs active today / Total trucks)
        $totalTrucks = Truck::where('status', '!=', 'inactive')->count();
        $activeTrucks = Job::where('start_date', '<=', now())
            ->where('end_date', '>=', now())
            ->whereIn('status', ['in_progress', 'completed'])
            ->distinct('truck_id')
            ->count('truck_id');
            
        $utilizationRate = $totalTrucks > 0 ? round(($activeTrucks / $totalTrucks) * 100, 1) : 0;

        // 5. FUEL EFFICIENCY
        $totalLiters = FuelExpense::sum('liters');
        $totalDistance = DB::table('gps_trips')->sum('distance_km');
        $avgFuelEfficiency = $totalLiters > 0 ? round($totalDistance / $totalLiters, 2) : 0.0;

        // 6. TOP PROFITABILITY (Trucks)
        $truckProfit = Truck::all()->map(function ($truck) {
            $revenue = $truck->jobs()->where('status', 'completed')->sum('revenue');
            $fuel = $truck->fuelExpenses()->sum('amount');
            $maintenance = $truck->maintenanceExpenses()->sum('amount');
            $others = $truck->otherExpenses()->sum('amount');
            $profit = $revenue - ($fuel + $maintenance + $others);
            
            return [
                'id' => $truck->id,
                'plate_number' => $truck->plate_number,
                'revenue' => (float)$revenue,
                'profit' => (float)$profit,
            ];
        })->sortByDesc('profit')->values()->take(5);

        // 7. TOP PROFITABILITY (Drivers)
        $driverProfit = Driver::all()->map(function ($driver) {
            $revenue = $driver->jobs()->where('status', 'completed')->sum('revenue');
            $fuel = $driver->fuelExpenses()->sum('amount');
            $others = DB::table('other_expenses')
                ->join('jobs', 'other_expenses.job_id', '=', 'jobs.id')
                ->where('jobs.driver_id', $driver->id)
                ->sum('other_expenses.amount');
            $salaryCost = $driver->salary + ($driver->per_trip_fee * $driver->jobs()->where('status', 'completed')->count());
            $profit = $revenue - ($fuel + $others + $salaryCost);

            return [
                'id' => $driver->id,
                'name' => $driver->name,
                'revenue' => (float)$revenue,
                'profit' => (float)$profit,
            ];
        })->sortByDesc('profit')->values()->take(5);

        return response()->json([
            'revenue_today' => (float)$revenueToday,
            'revenue_this_month' => (float)$revenueMonth,
            'expenses_today' => (float)$expensesToday,
            'expenses_this_month' => (float)$expensesMonth,
            'net_profit' => (float)$netProfitMonth,
            'fleet_utilization_percent' => $utilizationRate,
            'average_fuel_efficiency_kml' => $avgFuelEfficiency,
            'maintenance_cost_this_month' => (float)$maintenanceMonth,
            'profit_by_truck' => $truckProfit,
            'profit_by_driver' => $driverProfit,
        ]);
    }

    /**
     * Compile chart datasets.
     */
    public function charts()
    {
        // Daily Revenue (Last 7 Days)
        $dailyRevenue = [];
        for ($i = 6; $i >= 0; $i--) {
            $date = now()->subDays($i)->toDateString();
            $rev = Job::whereDate('start_date', $date)->where('status', '!=', 'cancelled')->sum('revenue');
            $dailyRevenue[] = [
                'date' => date('D, M d', strtotime($date)),
                'revenue' => (float)$rev
            ];
        }

        // Monthly Revenue (Last 6 Months)
        $monthlyRevenue = [];
        for ($i = 5; $i >= 0; $i--) {
            $monthStart = now()->subMonths($i)->startOfMonth();
            $rev = Job::whereMonth('start_date', $monthStart->month)
                ->whereYear('start_date', $monthStart->year)
                ->where('status', '!=', 'cancelled')
                ->sum('revenue');
            $monthlyRevenue[] = [
                'month' => $monthStart->format('M Y'),
                'revenue' => (float)$rev
            ];
        }

        // Fuel Trend vs Mileage (Last 6 Months)
        $fuelTrend = [];
        for ($i = 5; $i >= 0; $i--) {
            $monthStart = now()->subMonths($i)->startOfMonth();
            $fuel = FuelExpense::whereMonth('date', $monthStart->month)
                ->whereYear('date', $monthStart->year)
                ->sum('amount');
            $km = DB::table('gps_trips')
                ->whereMonth('start_time', $monthStart->month)
                ->whereYear('start_time', $monthStart->year)
                ->sum('distance_km');

            $fuelTrend[] = [
                'month' => $monthStart->format('M Y'),
                'spending' => (float)$fuel,
                'distance_km' => (float)$km
            ];
        }

        return response()->json([
            'daily_revenue' => $dailyRevenue,
            'monthly_revenue' => $monthlyRevenue,
            'fuel_trend' => $fuelTrend,
        ]);
    }

    /**
     * Fetch active alerts.
     */
    public function alerts()
    {
        $alerts = AiAlert::with(['truck', 'driver', 'job'])
            ->where('is_resolved', false)
            ->orderBy('created_at', 'desc')
            ->get();

        return response()->json($alerts);
    }

    /**
     * Mark an alert as resolved.
     */
    public function resolveAlert($id)
    {
        $alert = AiAlert::findOrFail($id);
        $alert->update([
            'is_resolved' => true,
            'resolved_at' => now(),
        ]);

        return response()->json([
            'message' => 'Alert resolved successfully.',
            'alert' => $alert
        ]);
    }
}
