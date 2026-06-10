<?php

namespace App\Http\Controllers;

use App\Models\Job;
use Illuminate\Http\Request;

class JobController extends Controller
{
    /**
     * Display a listing of jobs.
     */
    public function index(Request $request)
    {
        $query = Job::with(['truck', 'driver']);

        if ($request->filled('status')) {
            $query->where('status', $request->input('status'));
        }

        if ($request->filled('driver_id')) {
            $query->where('driver_id', $request->input('driver_id'));
        }

        if ($request->filled('truck_id')) {
            $query->where('truck_id', $request->input('truck_id'));
        }

        $jobs = $query->orderBy('start_date', 'desc')->get();

        // Append calculated attributes for list response
        $jobs = $jobs->map(function ($job) {
            $job->expenses_total = $job->expenses;
            $job->net_profit = $job->profit;
            $job->profit_margin = $job->revenue > 0 ? round(($job->profit / $job->revenue) * 100, 2) : 0;
            return $job;
        });

        return response()->json($jobs);
    }

    /**
     * Store a newly created job.
     */
    public function store(Request $request)
    {
        $validated = $request->validate([
            'truck_id' => 'required|uuid|exists:trucks,id',
            'driver_id' => 'required|uuid|exists:drivers,id',
            'customer_name' => 'required|string',
            'pickup_location' => 'required|string',
            'dropoff_location' => 'required|string',
            'start_date' => 'required|date',
            'end_date' => 'required|date|after_or_equal:start_date',
            'revenue' => 'required|numeric|min:0',
            'status' => 'required|string|in:pending,in_progress,completed,cancelled',
        ]);

        // Validate vehicle and driver availability if starting job
        if (in_array($validated['status'], ['pending', 'in_progress'])) {
            // Check truck status
            $truckStatus = \App\Models\Truck::where('id', $validated['truck_id'])->value('status');
            if ($truckStatus === 'maintenance') {
                return response()->json([
                    'message' => 'Cannot assign this truck. It is currently undergoing maintenance.'
                ], 422);
            }
        }

        $job = Job::create($validated);

        return response()->json($job, 201);
    }

    /**
     * Display the specified job.
     */
    public function show(string $id)
    {
        $job = Job::with([
            'truck', 
            'driver', 
            'fuelExpenses', 
            'otherExpenses', 
            'gpsTrips',
            'alerts'
        ])->findOrFail($id);

        $job->expenses_total = $job->expenses;
        $job->net_profit = $job->profit;
        $job->profit_margin = $job->revenue > 0 ? round(($job->profit / $job->revenue) * 100, 2) : 0;

        return response()->json($job);
    }

    /**
     * Update the specified job.
     */
    public function update(Request $request, string $id)
    {
        $job = Job::findOrFail($id);

        $validated = $request->validate([
            'truck_id' => 'sometimes|required|uuid|exists:trucks,id',
            'driver_id' => 'sometimes|required|uuid|exists:drivers,id',
            'customer_name' => 'sometimes|required|string',
            'pickup_location' => 'sometimes|required|string',
            'dropoff_location' => 'sometimes|required|string',
            'start_date' => 'sometimes|required|date',
            'end_date' => 'sometimes|required|date|after_or_equal:start_date',
            'revenue' => 'sometimes|required|numeric|min:0',
            'status' => 'sometimes|required|string|in:pending,in_progress,completed,cancelled',
        ]);

        $job->update($validated);

        // Update truck mileage if job is completed
        if ($validated['status'] === 'completed') {
            // Retrieve GPS trip if available
            $tripDistance = $job->gpsTrips()->sum('distance_km');
            if ($tripDistance > 0) {
                $job->truck->increment('current_mileage', (int) $tripDistance);
            }
        }

        return response()->json($job);
    }

    /**
     * Remove the specified job.
     */
    public function destroy(string $id)
    {
        $job = Job::findOrFail($id);
        
        if (in_array($job->status, ['in_progress', 'completed'])) {
            return response()->json([
                'message' => 'Cannot delete jobs that are in progress or completed.'
            ], 422);
        }

        $job->delete();

        return response()->json([
            'message' => 'Job deleted successfully.'
        ]);
    }
}
