<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use App\Models\Job;
use App\Models\FuelExpense;
use App\Models\MaintenanceExpense;
use App\Models\Truck;
use App\Models\Driver;

class ReportController extends Controller
{
    /**
     * Generate Excel-compatible CSV downloads or tabular reports.
     */
    public function generate(Request $request)
    {
        $type = $request->input('type'); // revenue, expense, fuel, truck_profit, driver_profit
        $start = $request->input('start_date', now()->startOfMonth()->toDateString());
        $end = $request->input('end_date', now()->endOfMonth()->toDateString());

        switch ($type) {
            case 'revenue':
                return $this->exportRevenue($start, $end);
            case 'expense':
                return $this->exportExpense($start, $end);
            case 'fuel':
                return $this->exportFuel($start, $end);
            case 'truck_profit':
                return $this->exportTruckProfitability($start, $end);
            case 'driver_profit':
                return $this->exportDriverProfitability($start, $end);
            default:
                return response()->json(['message' => 'Invalid report type.'], 400);
        }
    }

    /**
     * Revenue Report (CSV)
     */
    protected function exportRevenue(string $start, string $end)
    {
        $jobs = Job::with(['truck', 'driver'])
            ->whereBetween('start_date', [$start, $end])
            ->where('status', 'completed')
            ->orderBy('start_date', 'asc')
            ->get();

        $headers = [
            "Content-type" => "text/csv; charset=UTF-8",
            "Content-Disposition" => "attachment; filename=revenue_report_{$start}_to_{$end}.csv",
            "Pragma" => "no-cache",
            "Cache-Control" => "must-revalidate, post-check=0, pre-check=0",
            "Expires" => "0"
        ];

        $callback = function() use ($jobs) {
            $file = fopen('php://output', 'w');
            
            // Add UTF-8 BOM for Excel compatibility
            fputs($file, "\xEF\xBB\xBF");
            
            fputcsv($file, ['Job ID', 'Date', 'Customer', 'Truck', 'Driver', 'Pickup', 'Dropoff', 'Revenue (THB)']);

            foreach ($jobs as $job) {
                fputcsv($file, [
                    $job->id,
                    $job->start_date->toDateString(),
                    $job->customer_name,
                    $job->truck->plate_number,
                    $job->driver->name,
                    $job->pickup_location,
                    $job->dropoff_location,
                    $job->revenue,
                ]);
            }
            fclose($file);
        };

        return response()->stream($callback, 200, $headers);
    }

    /**
     * Expense Report (CSV)
     */
    protected function exportExpense(string $start, string $end)
    {
        $fuel = FuelExpense::with('truck')
            ->whereBetween('date', [$start, $end])
            ->get()->map(fn($e) => [
                'date' => $e->date->toDateString(),
                'category' => 'Fuel',
                'truck' => $e->truck->plate_number,
                'amount' => $e->amount,
                'description' => "Fuel refill: {$e->liters} liters"
            ]);

        $maintenance = MaintenanceExpense::with('truck')
            ->whereBetween('date', [$start, $end])
            ->get()->map(fn($e) => [
                'date' => $e->date->toDateString(),
                'category' => 'Maintenance - ' . $e->category,
                'truck' => $e->truck->plate_number,
                'amount' => $e->amount,
                'description' => $e->description
            ]);

        $others = DB::table('other_expenses')
            ->leftJoin('trucks', 'other_expenses.truck_id', '=', 'trucks.id')
            ->whereBetween('date', [$start, $end])
            ->select('other_expenses.*', 'trucks.plate_number')
            ->get()->map(fn($e) => [
                'date' => $e->date,
                'category' => 'Overhead - ' . $e->category,
                'truck' => $e->plate_number ?? 'N/A',
                'amount' => $e->amount,
                'description' => $e->description
            ]);

        $allExpenses = $fuel->concat($maintenance)->concat($others)->sortBy('date');

        $headers = [
            "Content-type" => "text/csv; charset=UTF-8",
            "Content-Disposition" => "attachment; filename=expense_report_{$start}_to_{$end}.csv",
            "Pragma" => "no-cache",
            "Cache-Control" => "must-revalidate, post-check=0, pre-check=0",
            "Expires" => "0"
        ];

        $callback = function() use ($allExpenses) {
            $file = fopen('php://output', 'w');
            fputs($file, "\xEF\xBB\xBF");
            fputcsv($file, ['Date', 'Category', 'Truck', 'Amount (THB)', 'Description']);

            foreach ($allExpenses as $exp) {
                fputcsv($file, [
                    $exp['date'],
                    $exp['category'],
                    $exp['truck'],
                    $exp['amount'],
                    $exp['description'],
                ]);
            }
            fclose($file);
        };

        return response()->stream($callback, 200, $headers);
    }

    /**
     * Fuel Consumption Report (CSV)
     */
    protected function exportFuel(string $start, string $end)
    {
        $fuel = FuelExpense::with(['truck', 'driver'])
            ->whereBetween('date', [$start, $end])
            ->orderBy('date', 'asc')
            ->get();

        $headers = [
            "Content-type" => "text/csv; charset=UTF-8",
            "Content-Disposition" => "attachment; filename=fuel_report_{$start}_to_{$end}.csv",
            "Pragma" => "no-cache",
            "Cache-Control" => "must-revalidate, post-check=0, pre-check=0",
            "Expires" => "0"
        ];

        $callback = function() use ($fuel) {
            $file = fopen('php://output', 'w');
            fputs($file, "\xEF\xBB\xBF");
            fputcsv($file, ['Date', 'Truck Plate', 'Driver', 'Liters Refilled', 'Amount Paid (THB)', 'OCR Verified']);

            foreach ($fuel as $entry) {
                fputcsv($file, [
                    $entry->date->toDateString(),
                    $entry->truck->plate_number,
                    $entry->driver->name,
                    $entry->liters,
                    $entry->amount,
                    $entry->ocr_status,
                ]);
            }
            fclose($file);
        };

        return response()->stream($callback, 200, $headers);
    }

    /**
     * Truck Profitability Report (CSV)
     */
    protected function exportTruckProfitability(string $start, string $end)
    {
        $trucks = Truck::all()->map(function ($truck) use ($start, $end) {
            $revenue = $truck->jobs()
                ->whereBetween('start_date', [$start, $end])
                ->where('status', 'completed')
                ->sum('revenue');

            $fuel = $truck->fuelExpenses()
                ->whereBetween('date', [$start, $end])
                ->sum('amount');

            $maintenance = $truck->maintenanceExpenses()
                ->whereBetween('date', [$start, $end])
                ->sum('amount');

            $others = $truck->otherExpenses()
                ->whereBetween('date', [$start, $end])
                ->sum('amount');

            $net = $revenue - ($fuel + $maintenance + $others);

            return [
                'plate_number' => $truck->plate_number,
                'type' => $truck->truck_type,
                'revenue' => (float)$revenue,
                'fuel' => (float)$fuel,
                'maintenance' => (float)$maintenance,
                'other' => (float)$others,
                'net_profit' => (float)$net
            ];
        });

        $headers = [
            "Content-type" => "text/csv; charset=UTF-8",
            "Content-Disposition" => "attachment; filename=truck_profitability_{$start}_to_{$end}.csv",
            "Pragma" => "no-cache",
            "Cache-Control" => "must-revalidate, post-check=0, pre-check=0",
            "Expires" => "0"
        ];

        $callback = function() use ($trucks) {
            $file = fopen('php://output', 'w');
            fputs($file, "\xEF\xBB\xBF");
            fputcsv($file, ['Truck Plate', 'Truck Type', 'Revenue (THB)', 'Fuel Cost (THB)', 'Maintenance Cost (THB)', 'Overheads (THB)', 'Net Profit (THB)']);

            foreach ($trucks as $t) {
                fputcsv($file, [
                    $t['plate_number'],
                    $t['type'],
                    $t['revenue'],
                    $t['fuel'],
                    $t['maintenance'],
                    $t['other'],
                    $t['net_profit']
                ]);
            }
            fclose($file);
        };

        return response()->stream($callback, 200, $headers);
    }

    /**
     * Driver Profitability Report (CSV)
     */
    protected function exportDriverProfitability(string $start, string $end)
    {
        $drivers = Driver::all()->map(function ($driver) use ($start, $end) {
            $completedJobs = $driver->jobs()
                ->whereBetween('start_date', [$start, $end])
                ->where('status', 'completed')
                ->get();

            $revenue = $completedJobs->sum('revenue');
            $fuel = $driver->fuelExpenses()
                ->whereBetween('date', [$start, $end])
                ->sum('amount');

            $others = DB::table('other_expenses')
                ->join('jobs', 'other_expenses.job_id', '=', 'jobs.id')
                ->where('jobs.driver_id', $driver->id)
                ->whereBetween('other_expenses.date', [$start, $end])
                ->sum('other_expenses.amount');

            $salaryCost = $driver->salary + ($driver->per_trip_fee * $completedJobs->count());
            $net = $revenue - ($fuel + $others + $salaryCost);

            return [
                'name' => $driver->name,
                'phone' => $driver->phone,
                'jobs_completed' => $completedJobs->count(),
                'revenue' => (float)$revenue,
                'fuel' => (float)$fuel,
                'salary_cost' => (float)$salaryCost,
                'net_profit' => (float)$net
            ];
        });

        $headers = [
            "Content-type" => "text/csv; charset=UTF-8",
            "Content-Disposition" => "attachment; filename=driver_profitability_{$start}_to_{$end}.csv",
            "Pragma" => "no-cache",
            "Cache-Control" => "must-revalidate, post-check=0, pre-check=0",
            "Expires" => "0"
        ];

        $callback = function() use ($drivers) {
            $file = fopen('php://output', 'w');
            fputs($file, "\xEF\xBB\xBF");
            fputcsv($file, ['Driver Name', 'Phone', 'Trips Completed', 'Revenue Generated (THB)', 'Fuel Costs Logged (THB)', 'Salary & Fees Paid (THB)', 'Net Profit Contribution (THB)']);

            foreach ($drivers as $d) {
                fputcsv($file, [
                    $d['name'],
                    $d['phone'],
                    $d['jobs_completed'],
                    $d['revenue'],
                    $d['fuel'],
                    $d['salary_cost'],
                    $d['net_profit']
                ]);
            }
            fclose($file);
        };

        return response()->stream($callback, 200, $headers);
    }
}
