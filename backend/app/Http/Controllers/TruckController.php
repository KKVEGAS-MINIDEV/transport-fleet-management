<?php

namespace App\Http\Controllers;

use App\Models\Truck;
use Illuminate\Http\Request;

class TruckController extends Controller
{
    /**
     * Display a listing of the trucks.
     */
    public function index(Request $request)
    {
        $query = Truck::query();

        if ($request->filled('status')) {
            $query->where('status', $request->input('status'));
        }

        if ($request->filled('search')) {
            $search = $request->input('search');
            $query->where(function ($q) use ($search) {
                $q->where('plate_number', 'ILIKE', "%{$search}%")
                  ->orWhere('brand', 'ILIKE', "%{$search}%")
                  ->orWhere('model', 'ILIKE', "%{$search}%")
                  ->orWhere('truck_type', 'ILIKE', "%{$search}%");
            });
        }

        return response()->json(
            $query->orderBy('plate_number', 'asc')->get()
        );
    }

    /**
     * Store a newly created truck in storage.
     */
    public function store(Request $request)
    {
        $validated = $request->validate([
            'plate_number' => 'required|string|unique:trucks,plate_number',
            'truck_type' => 'required|string',
            'brand' => 'required|string',
            'model' => 'required|string',
            'year' => 'required|integer|min:1900|max:' . (date('Y') + 1),
            'current_mileage' => 'required|integer|min:0',
            'status' => 'required|string|in:active,maintenance,inactive',
            'insurance_expiry' => 'required|date',
            'tax_expiry' => 'required|date',
        ]);

        $truck = Truck::create($validated);

        return response()->json($truck, 201);
    }

    /**
     * Display the specified truck.
     */
    public function show(string $id)
    {
        $truck = Truck::with([
            'gpsDevice',
            'alerts' => function ($q) {
                $q->orderBy('created_at', 'desc');
            },
            'jobs' => function ($q) {
                $q->with('driver')->orderBy('start_date', 'desc')->limit(10);
            },
            'fuelExpenses' => function ($q) {
                $q->orderBy('date', 'desc')->limit(10);
            },
            'maintenanceExpenses' => function ($q) {
                $q->orderBy('date', 'desc')->limit(10);
            }
        ])->findOrFail($id);

        return response()->json($truck);
    }

    /**
     * Update the specified truck in storage.
     */
    public function update(Request $request, string $id)
    {
        $truck = Truck::findOrFail($id);

        $validated = $request->validate([
            'plate_number' => 'sometimes|required|string|unique:trucks,plate_number,' . $id,
            'truck_type' => 'sometimes|required|string',
            'brand' => 'sometimes|required|string',
            'model' => 'sometimes|required|string',
            'year' => 'sometimes|required|integer|min:1900|max:' . (date('Y') + 1),
            'current_mileage' => 'sometimes|required|integer|min:0',
            'status' => 'sometimes|required|string|in:active,maintenance,inactive',
            'insurance_expiry' => 'sometimes|required|date',
            'tax_expiry' => 'sometimes|required|date',
        ]);

        $truck->update($validated);

        return response()->json($truck);
    }

    /**
     * Remove the specified truck from storage.
     */
    public function destroy(string $id)
    {
        $truck = Truck::findOrFail($id);
        
        // Prevent deletion if the truck has active jobs
        $hasActiveJobs = $truck->jobs()->whereIn('status', ['pending', 'in_progress'])->exists();
        if ($hasActiveJobs) {
            return response()->json([
                'message' => 'Cannot delete truck because it has active or pending jobs.'
            ], 422);
        }

        $truck->delete();

        return response()->json([
            'message' => 'Truck deleted successfully.'
        ]);
    }
}
