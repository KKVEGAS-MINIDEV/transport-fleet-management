<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;

class Truck extends Model
{
    use HasUuids;

    protected $fillable = [
        'plate_number',
        'truck_type',
        'brand',
        'model',
        'year',
        'current_mileage',
        'status',
        'insurance_expiry',
        'tax_expiry',
    ];

    protected $casts = [
        'insurance_expiry' => 'date',
        'tax_expiry' => 'date',
        'year' => 'integer',
        'current_mileage' => 'integer',
    ];

    public function gpsDevice()
    {
        return $this->hasOne(GpsDevice::class);
    }

    public function gpsTrips()
    {
        return $this->hasMany(GpsTrip::class);
    }

    public function jobs()
    {
        return $this->hasMany(Job::class);
    }

    public function fuelExpenses()
    {
        return $this->hasMany(FuelExpense::class);
    }

    public function maintenanceExpenses()
    {
        return $this->hasMany(MaintenanceExpense::class);
    }

    public function otherExpenses()
    {
        return $this->hasMany(OtherExpense::class);
    }

    public function alerts()
    {
        return $this->hasMany(AiAlert::class);
    }
}
