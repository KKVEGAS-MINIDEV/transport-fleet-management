<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;

class GpsTrip extends Model
{
    use HasUuids;

    public $timestamps = false; // Custom created_at timestamp only

    protected $fillable = [
        'truck_id',
        'job_id',
        'start_time',
        'end_time',
        'distance_km',
        'duration_hours',
        'route_points',
    ];

    protected $casts = [
        'start_time' => 'datetime',
        'end_time' => 'datetime',
        'distance_km' => 'decimal:2',
        'duration_hours' => 'decimal:2',
        'route_points' => 'array',
    ];

    public function truck()
    {
        return $this->belongsTo(Truck::class);
    }

    public function job()
    {
        return $this->belongsTo(Job::class);
    }
}
