<?php

namespace App\Services\Line;

use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;

class LineBotService
{
    protected string $accessToken;
    protected string $channelSecret;

    public function __construct()
    {
        $this->accessToken = env('LINE_CHANNEL_ACCESS_TOKEN', 'mock');
        $this->channelSecret = env('LINE_CHANNEL_SECRET', 'mock');
    }

    /**
     * Send a text reply back to the user.
     */
    public function replyTextMessage(string $replyToken, string $text): bool
    {
        if ($this->accessToken === 'mock' || str_starts_with($this->accessToken, 'mock')) {
            Log::info("Mock LINE Reply to token [{$replyToken}]: {$text}");
            return true;
        }

        try {
            $response = Http::withHeaders([
                'Authorization' => "Bearer {$this->accessToken}",
                'Content-Type' => 'application/json',
            ])->post('https://api.line.me/v2/bot/message/reply', [
                'replyToken' => $replyToken,
                'messages' => [
                    [
                        'type' => 'text',
                        'text' => $text,
                    ],
                ],
            ]);

            return $response->successful();
        } catch (\Exception $e) {
            Log::error("LINE reply error: " . $e->getMessage());
            return false;
        }
    }

    /**
     * Send a proactive push message to a driver.
     */
    public function pushTextMessage(string $to, string $text): bool
    {
        if ($this->accessToken === 'mock' || str_starts_with($this->accessToken, 'mock')) {
            Log::info("Mock LINE Push to user [{$to}]: {$text}");
            return true;
        }

        try {
            $response = Http::withHeaders([
                'Authorization' => "Bearer {$this->accessToken}",
                'Content-Type' => 'application/json',
            ])->post('https://api.line.me/v2/bot/message/push', [
                'to' => $to,
                'messages' => [
                    [
                        'type' => 'text',
                        'text' => $text,
                    ],
                ],
            ]);

            return $response->successful();
        } catch (\Exception $e) {
            Log::error("LINE push error: " . $e->getMessage());
            return false;
        }
    }

    /**
     * Download binary media content (e.g. image) sent by a user.
     *
     * @return string|null Local path to the saved image file, or null on failure.
     */
    public function downloadMessageContent(string $messageId): ?string
    {
        if ($this->accessToken === 'mock' || str_starts_with($this->accessToken, 'mock')) {
            Log::info("Mock LINE Content download for message ID: {$messageId}");
            // Return a mock path pointing to a blank file or template
            $mockName = "mock_receipt_{$messageId}.jpg";
            Storage::disk('public')->put("receipts/{$mockName}", 'mock_binary_data');
            return storage_path("app/public/receipts/{$mockName}");
        }

        try {
            $response = Http::withHeaders([
                'Authorization' => "Bearer {$this->accessToken}",
            ])->get("https://api-data.line.me/v2/bot/message/{$messageId}/content");

            if ($response->successful()) {
                $filename = "line_{$messageId}.jpg";
                $path = "receipts/{$filename}";
                Storage::disk('public')->put($path, $response->body());
                return storage_path("app/public/{$path}");
            }

            Log::error("Failed to download LINE message content: " . $response->body());
            return null;
        } catch (\Exception $e) {
            Log::error("LINE download content error: " . $e->getMessage());
            return null;
        }
    }
}
