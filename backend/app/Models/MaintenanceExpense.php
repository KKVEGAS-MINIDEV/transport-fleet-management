<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;

class MaintenanceExpense extends Model
{
    use HasUuids;

    protected $fillable = [
        'truck_id',
        'date',
        'category',
        'amount',
        'description',
        'invoice_image_url',
    ];

    protected $casts = [
        'date' => 'date',
        'amount' => 'decimal:2',
    ];

    public function truck()
    {
        return $this->belongsTo(Truck::class);
    }
}
