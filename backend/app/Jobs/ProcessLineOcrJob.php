<?php

namespace App\Jobs;

use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Log;
use App\Models\Driver;
use App\Models\FuelExpense;
use App\Models\Truck;
use App\Services\Ocr\OcrServiceInterface;
use App\Services\Line\LineBotService;

class ProcessLineOcrJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    protected string $driverId;
    protected string $imagePath;
    protected string $documentType; // receipt or odometer

    /**
     * Create a new job instance.
     */
    public function __construct(string $driverId, string $imagePath, string $documentType)
    {
        $this->driverId = $driverId;
        $this->imagePath = $imagePath;
        $this->documentType = $documentType;
    }

    /**
     * Execute the job.
     */
    public function handle(OcrServiceInterface $ocrService, LineBotService $lineService): void
    {
        $driver = Driver::find($this->driverId);
        if (!$driver) {
            Log::error("Driver not found in ProcessLineOcrJob: {$this->driverId}");
            return;
        }

        // Get driver's active truck via their current active job
        $activeJob = $driver->jobs()->where('status', 'in_progress')->first() 
            ?? $driver->jobs()->orderBy('start_date', 'desc')->first();

        $truck = $activeJob ? $activeJob->truck : null;

        if ($this->documentType === 'receipt') {
            Log::info("Processing fuel receipt OCR for driver: {$driver->name}");
            
            $ocrResult = $ocrService->parseFuelReceipt($this->imagePath);
            
            if (!$truck) {
                Log::error("No truck assigned for driver: {$driver->name}. Cannot log fuel expense.");
                $lineService->pushTextMessage(
                    $driver->line_user_id, 
                    "⚠️ Failed to log receipt: No truck currently assigned to you. Contact admin."
                );
                return;
            }

            // Create pending fuel expense
            $expense = FuelExpense::create([
                'truck_id' => $truck->id,
                'driver_id' => $driver->id,
                'job_id' => $activeJob?->id,
                'date' => $ocrResult['date'],
                'liters' => $ocrResult['liters'],
                'amount' => $ocrResult['amount'],
                'receipt_image_url' => url('/storage/receipts/' . basename($this->imagePath)),
                'ocr_status' => 'pending', // Pending manager approval
                'ocr_raw_data' => $ocrResult,
            ]);

            // Notify driver
            $lineService->pushTextMessage(
                $driver->line_user_id,
                "✅ Fuel Receipt Processed:\n⛽ Station: {$ocrResult['fuel_station']}\n📅 Date: {$ocrResult['date']}\n💧 Liters: {$ocrResult['liters']} L\n💵 Amount: " . number_format($ocrResult['amount'], 2) . " THB\n\nRecorded for truck [{$truck->plate_number}]. Awaiting manager approval."
            );

        } elseif ($this->documentType === 'odometer') {
            Log::info("Processing odometer OCR for driver: {$driver->name}");
            
            $mileage = $ocrService->parseOdometer($this->imagePath);
            
            if (!$truck) {
                Log::error("No truck assigned for driver: {$driver->name}. Cannot log odometer.");
                $lineService->pushTextMessage(
                    $driver->line_user_id, 
                    "⚠️ Failed to log odometer: No truck currently assigned. Contact admin."
                );
                return;
            }

            if ($mileage > $truck->current_mileage) {
                $oldMileage = $truck->current_mileage;
                $truck->update(['current_mileage' => $mileage]);
                
                $lineService->pushTextMessage(
                    $driver->line_user_id,
                    "✅ Odometer Updated:\n🚛 Truck: {$truck->plate_number}\n📈 Previous: {$oldMileage} km\n📊 Current: {$mileage} km"
                );
            } else {
                $lineService->pushTextMessage(
                    $driver->line_user_id,
                    "⚠️ Odometer image parsed: {$mileage} km, which is not greater than current mileage ({$truck->current_mileage} km). Odometer not updated."
                );
            }
        }
    }
}
