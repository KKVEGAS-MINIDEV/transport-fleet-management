<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;

class Job extends Model
{
    use HasUuids;

    protected $fillable = [
        'truck_id',
        'driver_id',
        'customer_name',
        'pickup_location',
        'dropoff_location',
        'start_date',
        'end_date',
        'revenue',
        'status',
    ];

    protected $casts = [
        'start_date' => 'datetime',
        'end_date' => 'datetime',
        'revenue' => 'decimal:2',
    ];

    public function truck()
    {
        return $this->belongsTo(Truck::class);
    }

    public function driver()
    {
        return $this->belongsTo(Driver::class);
    }

    public function fuelExpenses()
    {
        return $this->hasMany(FuelExpense::class);
    }

    public function otherExpenses()
    {
        return $this->hasMany(OtherExpense::class);
    }

    public function gpsTrips()
    {
        return $this->hasMany(GpsTrip::class);
    }

    public function alerts()
    {
        return $this->hasMany(AiAlert::class);
    }

    /**
     * Compute total variable expenses for this job.
     */
    public function getExpensesAttribute(): float
    {
        $fuel = $this->fuelExpenses()->sum('amount');
        $others = $this->otherExpenses()->sum('amount');
        
        // Add driver per_trip_fee (if defined)
        $driverFee = $this->driver ? (float) $this->driver->per_trip_fee : 0.00;

        return (float) ($fuel + $others + $driverFee);
    }

    /**
     * Calculate net profit for this job.
     */
    public function getProfitAttribute(): float
    {
        return (float) $this->revenue - $this->expenses;
    }
}
