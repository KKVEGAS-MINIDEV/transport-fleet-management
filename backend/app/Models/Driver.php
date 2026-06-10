<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;

class Driver extends Model
{
    use HasUuids;

    protected $fillable = [
        'user_id',
        'name',
        'phone',
        'line_user_id',
        'salary',
        'per_trip_fee',
        'overtime_rate',
        'status',
    ];

    protected $casts = [
        'salary' => 'decimal:2',
        'per_trip_fee' => 'decimal:2',
        'overtime_rate' => 'decimal:2',
    ];

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function jobs()
    {
        return $this->hasMany(Job::class);
    }

    public function fuelExpenses()
    {
        return $this->hasMany(FuelExpense::class);
    }

    public function payrollExpenses()
    {
        return $this->hasMany(PayrollExpense::class);
    }

    public function alerts()
    {
        return $this->hasMany(AiAlert::class);
    }
}
