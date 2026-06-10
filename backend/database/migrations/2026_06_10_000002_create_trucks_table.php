<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('trucks', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->string('plate_number')->unique();
            $table->string('truck_type');
            $table->string('brand');
            $table->string('model');
            $table->integer('year');
            $table->integer('current_mileage')->default(0);
            $table->string('status', 50)->default('active')->index(); // active, maintenance, inactive
            $table->date('insurance_expiry');
            $table->date('tax_expiry');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('trucks');
    }
};
