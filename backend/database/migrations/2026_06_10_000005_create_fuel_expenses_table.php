<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('fuel_expenses', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('truck_id');
            $table->uuid('driver_id');
            $table->uuid('job_id')->nullable();
            $table->date('date');
            $table->decimal('liters', 8, 2);
            $table->decimal('amount', 10, 2);
            $table->string('receipt_image_url', 1024)->nullable();
            $table->string('ocr_status', 50)->default('pending')->index(); // pending, processed, failed
            $table->jsonb('ocr_raw_data')->nullable();
            $table->timestamps();

            $table->foreign('truck_id')->references('id')->on('trucks')->onDelete('restrict');
            $table->foreign('driver_id')->references('id')->on('drivers')->onDelete('restrict');
            $table->foreign('job_id')->references('id')->on('jobs')->onDelete('set null');
            $table->index(['truck_id', 'date']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('fuel_expenses');
    }
};
