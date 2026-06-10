<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;

class GpsDevice extends Model
{
    use HasUuids;

    protected $fillable = [
        'truck_id',
        'provider',
        'device_imei',
        'status',
    ];

    public function truck()
    {
        return $this->belongsTo(Truck::class);
    }
}
