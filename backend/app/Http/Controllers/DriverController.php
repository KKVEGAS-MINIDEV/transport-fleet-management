<?php

namespace App\Http\Controllers;

use App\Models\Driver;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\DB;

class DriverController extends Controller
{
    /**
     * Display a listing of the drivers with summarized statistics.
     */
    public function index(Request $request)
    {
        $drivers = Driver::withCount(['jobs' => function ($q) {
            $q->where('status', 'completed');
        }])->get();

        // Calculate profitability metrics for each driver
        $drivers = $drivers->map(function ($driver) {
            // Get job revenue and related expenses
            $jobsStats = DB::table('jobs')
                ->where('driver_id', $driver->id)
                ->where('status', 'completed')
                ->select(
                    DB::raw('SUM(revenue) as total_revenue'),
                    DB::raw('COUNT(id) as total_jobs')
                )->first();

            $fuelStats = DB::table('fuel_expenses')
                ->where('driver_id', $driver->id)
                ->select(DB::raw('SUM(amount) as total_fuel'))
                ->first();

            $otherExpenses = DB::table('other_expenses')
                ->join('jobs', 'other_expenses.job_id', '=', 'jobs.id')
                ->where('jobs.driver_id', $driver->id)
                ->select(DB::raw('SUM(other_expenses.amount) as total_others'))
                ->first();

            $totalRevenue = (float) ($jobsStats->total_revenue ?? 0.00);
            $totalFuel = (float) ($fuelStats->total_fuel ?? 0.00);
            $totalOthers = (float) ($otherExpenses->total_others ?? 0.00);
            $driverCost = (float) ($driver->salary + ($driver->per_trip_fee * ($jobsStats->total_jobs ?? 0)));
            $totalExpenses = $totalFuel + $totalOthers + $driverCost;

            $driver->total_revenue = $totalRevenue;
            $driver->total_expenses = $totalExpenses;
            $driver->net_profit = $totalRevenue - $totalExpenses;
            $driver->profit_margin = $totalRevenue > 0 ? round(($driver->net_profit / $totalRevenue) * 100, 2) : 0;
            
            return $driver;
        });

        return response()->json($drivers);
    }

    /**
     * Store a newly created driver.
     */
    public function store(Request $request)
    {
        $validated = $request->validate([
            'name' => 'required|string',
            'phone' => 'required|string',
            'email' => 'required|email|unique:users,email',
            'password' => 'required|string|min:6',
            'line_user_id' => 'nullable|string|unique:drivers,line_user_id',
            'salary' => 'required|numeric|min:0',
            'per_trip_fee' => 'required|numeric|min:0',
            'overtime_rate' => 'required|numeric|min:0',
            'status' => 'required|string|in:active,inactive,suspended',
        ]);

        return DB::transaction(function () use ($validated) {
            // Create user account for driver
            $user = User::create([
                'email' => $validated['email'],
                'password' => Hash::make($validated['password']),
                'role' => 'driver',
            ]);

            $driver = Driver::create([
                'user_id' => $user->id,
                'name' => $validated['name'],
                'phone' => $validated['phone'],
                'line_user_id' => $validated['line_user_id'],
                'salary' => $validated['salary'],
                'per_trip_fee' => $validated['per_trip_fee'],
                'overtime_rate' => $validated['overtime_rate'],
                'status' => $validated['status'],
            ]);

            return response()->json($driver, 201);
        });
    }

    /**
     * Display the specified driver.
     */
    public function show(string $id)
    {
        $driver = Driver::with([
            'user',
            'jobs' => function ($q) {
                $q->with('truck')->orderBy('start_date', 'desc')->limit(10);
            },
            'fuelExpenses' => function ($q) {
                $q->with('truck')->orderBy('date', 'desc')->limit(10);
            },
            'payrollExpenses' => function ($q) {
                $q->orderBy('period_end', 'desc')->limit(5);
            },
            'alerts' => function ($q) {
                $q->orderBy('created_at', 'desc');
            }
        ])->findOrFail($id);

        return response()->json($driver);
    }

    /**
     * Update the specified driver.
     */
    public function update(Request $request, string $id)
    {
        $driver = Driver::findOrFail($id);

        $validated = $request->validate([
            'name' => 'sometimes|required|string',
            'phone' => 'sometimes|required|string',
            'line_user_id' => 'nullable|string|unique:drivers,line_user_id,' . $id,
            'salary' => 'sometimes|required|numeric|min:0',
            'per_trip_fee' => 'sometimes|required|numeric|min:0',
            'overtime_rate' => 'sometimes|required|numeric|min:0',
            'status' => 'sometimes|required|string|in:active,inactive,suspended',
        ]);

        $driver->update($validated);

        return response()->json($driver);
    }

    /**
     * Remove the specified driver.
     */
    public function destroy(string $id)
    {
        $driver = Driver::findOrFail($id);

        // Check for active assignments in pending/in_progress jobs
        $hasActiveJobs = $driver->jobs()->whereIn('status', ['pending', 'in_progress'])->exists();
        if ($hasActiveJobs) {
            return response()->json([
                'message' => 'Cannot delete driver because they are assigned to active or pending jobs.'
            ], 422);
        }

        DB::transaction(function () use ($driver) {
            if ($driver->user_id) {
                User::where('id', $driver->user_id)->delete();
            }
            $driver->delete();
        });

        return response()->json([
            'message' => 'Driver deleted successfully.'
        ]);
    }
}
