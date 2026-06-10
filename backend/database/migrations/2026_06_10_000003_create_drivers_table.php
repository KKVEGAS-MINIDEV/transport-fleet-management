<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('drivers', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('user_id')->nullable()->unique();
            $table->string('name');
            $table->string('phone');
            $table->string('line_user_id')->nullable()->unique()->index();
            $table->decimal('salary', 10, 2)->default(0.00);
            $table->decimal('per_trip_fee', 10, 2)->default(0.00);
            $table->decimal('overtime_rate', 10, 2)->default(0.00);
            $table->string('status', 50)->default('active')->index(); // active, inactive, suspended
            $table->timestamps();

            $table->foreign('user_id')->references('id')->on('users')->onDelete('set null');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('drivers');
    }
};
