<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('gps_trips', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('truck_id');
            $table->uuid('job_id')->nullable();
            $table->dateTime('start_time');
            $table->dateTime('end_time');
            $table->decimal('distance_km', 8, 2);
            $table->decimal('duration_hours', 6, 2);
            $table->jsonb('route_points')->nullable(); // Array of lat, lng, speed, timestamp objects
            $table->timestamp('created_at')->useCurrent();

            $table->foreign('truck_id')->references('id')->on('trucks')->onDelete('restrict');
            $table->foreign('job_id')->references('id')->on('jobs')->onDelete('set null');
            $table->index(['truck_id', 'start_time', 'end_time']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('gps_trips');
    }
};
