<?php

namespace App\Http\Controllers;

use App\Models\FuelExpense;
use App\Models\MaintenanceExpense;
use App\Models\PayrollExpense;
use App\Models\OtherExpense;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class ExpenseController extends Controller
{
    /**
     * Get a combined listing of all expenses.
     */
    public function index(Request $request)
    {
        $truckId = $request->input('truck_id');
        
        $fuel = FuelExpense::with(['truck', 'driver', 'job'])
            ->when($truckId, fn($q) => $q->where('truck_id', $truckId))
            ->orderBy('date', 'desc')->get()->map(function ($e) {
                $e->type = 'fuel';
                return $e;
            });

        $maintenance = MaintenanceExpense::with('truck')
            ->when($truckId, fn($q) => $q->where('truck_id', $truckId))
            ->orderBy('date', 'desc')->get()->map(function ($e) {
                $e->type = 'maintenance';
                return $e;
            });

        $payroll = PayrollExpense::with('driver')
            ->orderBy('period_end', 'desc')->get()->map(function ($e) {
                $e->type = 'payroll';
                return $e;
            });

        $others = OtherExpense::with(['truck', 'job'])
            ->when($truckId, fn($q) => $q->where('truck_id', $truckId))
            ->orderBy('date', 'desc')->get()->map(function ($e) {
                $e->type = 'other';
                return $e;
            });

        // Merge and sort in PHP for dashboard convenience, or return grouped
        return response()->json([
            'fuel' => $fuel,
            'maintenance' => $maintenance,
            'payroll' => $payroll,
            'other' => $others
        ]);
    }

    /**
     * Log a fuel expense.
     */
    public function storeFuel(Request $request)
    {
        $validated = $request->validate([
            'truck_id' => 'required|uuid|exists:trucks,id',
            'driver_id' => 'required|uuid|exists:drivers,id',
            'job_id' => 'nullable|uuid|exists:jobs,id',
            'date' => 'required|date',
            'liters' => 'required|numeric|min:0.1',
            'amount' => 'required|numeric|min:0.1',
            'receipt_image' => 'nullable|image|max:5120', // Max 5MB
        ]);

        if ($request->hasFile('receipt_image')) {
            $path = $request->file('receipt_image')->store('receipts', 'public');
            $validated['receipt_image_url'] = Storage::url($path);
        }

        $expense = FuelExpense::create($validated);

        return response()->json($expense, 201);
    }

    /**
     * Log a maintenance expense.
     */
    public function storeMaintenance(Request $request)
    {
        $validated = $request->validate([
            'truck_id' => 'required|uuid|exists:trucks,id',
            'date' => 'required|date',
            'category' => 'required|string',
            'amount' => 'required|numeric|min:0.1',
            'description' => 'nullable|string',
            'invoice_image' => 'nullable|image|max:5120',
        ]);

        if ($request->hasFile('invoice_image')) {
            $path = $request->file('invoice_image')->store('invoices', 'public');
            $validated['invoice_image_url'] = Storage::url($path);
        }

        $expense = MaintenanceExpense::create($validated);

        return response()->json($expense, 201);
    }

    /**
     * Log payroll expense.
     */
    public function storePayroll(Request $request)
    {
        $validated = $request->validate([
            'driver_id' => 'required|uuid|exists:drivers,id',
            'period_start' => 'required|date',
            'period_end' => 'required|date|after_or_equal:period_start',
            'base_salary' => 'required|numeric|min:0',
            'overtime_hours' => 'nullable|numeric|min:0',
            'overtime_amount' => 'nullable|numeric|min:0',
            'trip_fees_amount' => 'nullable|numeric|min:0',
            'bonus' => 'nullable|numeric|min:0',
            'total_amount' => 'required|numeric|min:0',
            'paid_at' => 'nullable|date',
            'status' => 'required|string|in:draft,paid',
        ]);

        $expense = PayrollExpense::create($validated);

        return response()->json($expense, 201);
    }

    /**
     * Log other overhead expenses.
     */
    public function storeOther(Request $request)
    {
        $validated = $request->validate([
            'job_id' => 'nullable|uuid|exists:jobs,id',
            'truck_id' => 'nullable|uuid|exists:trucks,id',
            'category' => 'required|string|in:toll,tax,insurance,fine,miscellaneous',
            'amount' => 'required|numeric|min:0.1',
            'date' => 'required|date',
            'description' => 'nullable|string',
        ]);

        $expense = OtherExpense::create($validated);

        return response()->json($expense, 201);
    }

    /**
     * Approve OCR extracted fuel expense data.
     */
    public function approveOcr(Request $request, string $id)
    {
        $expense = FuelExpense::findOrFail($id);

        $validated = $request->validate([
            'liters' => 'required|numeric|min:0.1',
            'amount' => 'required|numeric|min:0.1',
            'date' => 'required|date',
        ]);

        $expense->update([
            'liters' => $validated['liters'],
            'amount' => $validated['amount'],
            'date' => $validated['date'],
            'ocr_status' => 'processed',
        ]);

        return response()->json([
            'message' => 'OCR details approved successfully.',
            'expense' => $expense
        ]);
    }
}
