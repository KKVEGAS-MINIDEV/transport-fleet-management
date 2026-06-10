<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('other_expenses', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('job_id')->nullable();
            $table->uuid('truck_id')->nullable();
            $table->string('category', 100)->index(); // toll, tax, insurance, fine, miscellaneous
            $table->decimal('amount', 10, 2);
            $table->date('date');
            $table->text('description')->nullable();
            $table->timestamps();

            $table->foreign('job_id')->references('id')->on('jobs')->onDelete('set null');
            $table->foreign('truck_id')->references('id')->on('trucks')->onDelete('set null');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('other_expenses');
    }
};
