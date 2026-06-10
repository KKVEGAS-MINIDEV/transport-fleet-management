<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;

class OtherExpense extends Model
{
    use HasUuids;

    protected $fillable = [
        'job_id',
        'truck_id',
        'category',
        'amount',
        'date',
        'description',
    ];

    protected $casts = [
        'date' => 'date',
        'amount' => 'decimal:2',
    ];

    public function job()
    {
        return $this->belongsTo(Job::class);
    }

    public function truck()
    {
        return $this->belongsTo(Truck::class);
    }
}
