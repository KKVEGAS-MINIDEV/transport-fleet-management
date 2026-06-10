<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('gps_devices', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('truck_id')->unique();
            $table->string('provider'); // tracksolid, gpswox, etc.
            $table->string('device_imei')->unique()->index();
            $table->string('status', 50)->default('active');
            $table->timestamps();

            $table->foreign('truck_id')->references('id')->on('trucks')->onDelete('cascade');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('gps_devices');
    }
};
