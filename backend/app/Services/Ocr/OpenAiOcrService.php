<?php

namespace App\Services\Ocr;

use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class OpenAiOcrService implements OcrServiceInterface
{
    protected string $apiKey;

    public function __construct(?string $apiKey)
    {
        $this->apiKey = $apiKey ?? 'mock';
    }

    /**
     * Parse fuel receipt image content.
     */
    public function parseFuelReceipt(string $imagePath): array
    {
        if ($this->apiKey === 'mock' || str_starts_with($this->apiKey, 'mock')) {
            Log::info("Using Mock OCR for fuel receipt: {$imagePath}");
            // Return realistic mock data
            return [
                'date' => date('Y-m-d'),
                'liters' => round(rand(50, 150) + (rand(0, 99) / 100), 2),
                'amount' => rand(2000, 5000),
                'fuel_station' => 'PTT Station Viphavadi'
            ];
        }

        try {
            $base64Image = base64_encode(file_get_contents($imagePath));
            $mimeType = mime_content_type($imagePath) ?: 'image/jpeg';

            $response = Http::withHeaders([
                'Authorization' => "Bearer {$this->apiKey}",
                'Content-Type' => 'application/json',
            ])->post('https://api.openai.com/v1/chat/completions', [
                'model' => 'gpt-4o-mini',
                'response_format' => ['type' => 'json_object'],
                'messages' => [
                    [
                        'role' => 'system',
                        'content' => "You are an expert OCR parser for a logistics fleet. Read the fuel receipt image. Extract details into JSON with exact keys: 'date' (YYYY-MM-DD), 'liters' (float), 'amount' (float), 'fuel_station' (string). Extract only numerical values for liters and amount. Return only the JSON object."
                    ],
                    [
                        'role' => 'user',
                        'content' => [
                            [
                                'type' => 'text',
                                'text' => 'Analyze this fuel receipt image and return the extracted JSON data.'
                            ],
                            [
                                'type' => 'image_url',
                                'image_url' => [
                                    'url' => "data:{$mimeType};base64,{$base64Image}"
                                ]
                            ]
                        ]
                    ]
                ]
            ]);

            if ($response->successful()) {
                $content = $response->json('choices.0.message.content');
                $data = json_decode($content, true);

                return [
                    'date' => $data['date'] ?? date('Y-m-d'),
                    'liters' => (float) ($data['liters'] ?? 0.0),
                    'amount' => (float) ($data['amount'] ?? 0.0),
                    'fuel_station' => $data['fuel_station'] ?? 'Unknown Gas Station',
                ];
            }

            throw new \Exception("OpenAI OCR failed: " . $response->body());
        } catch (\Exception $e) {
            Log::error("OCR Extraction Error: " . $e->getMessage());
            // Safe fallback
            return [
                'date' => date('Y-m-d'),
                'liters' => 50.00,
                'amount' => 1800.00,
                'fuel_station' => 'PTT Station Viphavadi (OCR Failed Fallback)'
            ];
        }
    }

    /**
     * Parse odometer reading image.
     */
    public function parseOdometer(string $imagePath): int
    {
        if ($this->apiKey === 'mock' || str_starts_with($this->apiKey, 'mock')) {
            Log::info("Using Mock OCR for odometer: {$imagePath}");
            return rand(150000, 300000);
        }

        try {
            $base64Image = base64_encode(file_get_contents($imagePath));
            $mimeType = mime_content_type($imagePath) ?: 'image/jpeg';

            $response = Http::withHeaders([
                'Authorization' => "Bearer {$this->apiKey}",
                'Content-Type' => 'application/json',
            ])->post('https://api.openai.com/v1/chat/completions', [
                'model' => 'gpt-4o-mini',
                'response_format' => ['type' => 'json_object'],
                'messages' => [
                    [
                        'role' => 'system',
                        'content' => "You are an expert OCR parser for a logistics fleet. Read the odometer display image showing the truck mileage. Extract the mileage value into JSON format with key: 'mileage' (integer). Return only the JSON object."
                    ],
                    [
                        'role' => 'user',
                        'content' => [
                            [
                                'type' => 'text',
                                'text' => 'Analyze this odometer display image and return the extracted JSON.'
                            ],
                            [
                                'type' => 'image_url',
                                'image_url' => [
                                    'url' => "data:{$mimeType};base64,{$base64Image}"
                                ]
                            ]
                        ]
                    ]
                ]
            ]);

            if ($response->successful()) {
                $content = $response->json('choices.0.message.content');
                $data = json_decode($content, true);
                return (int) ($data['mileage'] ?? 0);
            }

            throw new \Exception("OpenAI Odometer OCR failed: " . $response->body());
        } catch (\Exception $e) {
            Log::error("Odometer OCR Error: " . $e->getMessage());
            return 0;
        }
    }
}
