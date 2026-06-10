<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;

class PayrollExpense extends Model
{
    use HasUuids;

    protected $fillable = [
        'driver_id',
        'period_start',
        'period_end',
        'base_salary',
        'overtime_hours',
        'overtime_amount',
        'trip_fees_amount',
        'bonus',
        'total_amount',
        'paid_at',
        'status',
    ];

    protected $casts = [
        'period_start' => 'date',
        'period_end' => 'date',
        'base_salary' => 'decimal:2',
        'overtime_hours' => 'decimal:2',
        'overtime_amount' => 'decimal:2',
        'trip_fees_amount' => 'decimal:2',
        'bonus' => 'decimal:2',
        'total_amount' => 'decimal:2',
        'paid_at' => 'date',
    ];

    public function driver()
    {
        return $this->belongsTo(Driver::class);
    }
}
