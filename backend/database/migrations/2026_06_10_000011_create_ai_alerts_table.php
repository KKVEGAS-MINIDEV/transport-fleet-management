<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('ai_alerts', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('truck_id')->nullable();
            $table->uuid('driver_id')->nullable();
            $table->uuid('job_id')->nullable();
            $table->string('alert_type'); // fuel_efficiency, maintenance_spike, etc.
            $table->string('severity'); // low, medium, high
            $table->text('message');
            $table->boolean('is_resolved')->default(false)->index();
            $table->timestamp('resolved_at')->nullable();
            $table->timestamp('created_at')->useCurrent()->index();

            $table->foreign('truck_id')->references('id')->on('trucks')->onDelete('cascade');
            $table->foreign('driver_id')->references('id')->on('drivers')->onDelete('cascade');
            $table->foreign('job_id')->references('id')->on('jobs')->onDelete('cascade');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('ai_alerts');
    }
};
