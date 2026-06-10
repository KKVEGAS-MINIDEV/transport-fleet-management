<?php

namespace App\Services\Ocr;

interface OcrServiceInterface
{
    /**
     * Parse fuel receipt image content.
     *
     * @param string $imagePath Local or storage path to the image
     * @return array{date: string, liters: float, amount: float, fuel_station: string}
     */
    public function parseFuelReceipt(string $imagePath): array;

    /**
     * Parse odometer reading image.
     *
     * @param string $imagePath Local or storage path to the image
     * @return int Extracted mileage
     */
    public function parseOdometer(string $imagePath): int;
}
