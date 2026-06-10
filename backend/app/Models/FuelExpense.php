<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;

class FuelExpense extends Model
{
    use HasUuids;

    protected $fillable = [
        'truck_id',
        'driver_id',
        'job_id',
        'date',
        'liters',
        'amount',
        'receipt_image_url',
        'ocr_status',
        'ocr_raw_data',
    ];

    protected $casts = [
        'date' => 'date',
        'liters' => 'decimal:2',
        'amount' => 'decimal:2',
        'ocr_raw_data' => 'array',
    ];

    public function truck()
    {
        return $this->belongsTo(Truck::class);
    }

    public function driver()
    {
        return $this->belongsTo(Driver::class);
    }

    public function job()
    {
        return $this->belongsTo(Job::class);
    }
}
