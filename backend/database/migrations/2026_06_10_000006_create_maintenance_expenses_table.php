<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('maintenance_expenses', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('truck_id');
            $table->date('date');
            $table->string('category'); // engine, tires, brakes, etc.
            $table->decimal('amount', 10, 2);
            $table->text('description')->nullable();
            $table->string('invoice_image_url', 1024)->nullable();
            $table->timestamps();

            $table->foreign('truck_id')->references('id')->on('trucks')->onDelete('restrict');
            $table->index(['truck_id', 'date']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('maintenance_expenses');
    }
};
