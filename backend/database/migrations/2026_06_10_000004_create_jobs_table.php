<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('jobs', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('truck_id');
            $table->uuid('driver_id');
            $table->string('customer_name');
            $table->string('pickup_location');
            $table->string('dropoff_location');
            $table->dateTime('start_date');
            $table->dateTime('end_date');
            $table->decimal('revenue', 12, 2)->default(0.00);
            $table->string('status', 50)->default('pending')->index(); // pending, in_progress, completed, cancelled
            $table->timestamps();

            $table->foreign('truck_id')->references('id')->on('trucks')->onDelete('restrict');
            $table->foreign('driver_id')->references('id')->on('drivers')->onDelete('restrict');
            $table->index(['start_date', 'end_date']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('jobs');
    }
};
