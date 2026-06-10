<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Cache;
use App\Models\Driver;
use App\Models\User;
use App\Models\Truck;
use App\Models\Job;
use App\Models\FuelExpense;
use App\Models\MaintenanceExpense;
use App\Services\Line\LineBotService;
use App\Jobs\ProcessLineOcrJob;

class LineWebhookController extends Controller
{
    protected LineBotService $lineService;

    public function __construct(LineBotService $lineService)
    {
        $this->lineService = $lineService;
    }

    /**
     * Handle incoming webhook from LINE.
     */
    public function handle(Request $request)
    {
        $body = $request->getContent();
        $signature = $request->header('X-Line-Signature');

        if (!$this->verifySignature($body, $signature)) {
            Log::warning('LINE Webhook signature verification failed.');
            return response()->json(['message' => 'Invalid signature'], 400);
        }

        $payload = json_decode($body, true);
        $events = $payload['events'] ?? [];

        foreach ($events as $event) {
            $this->processEvent($event);
        }

        return response()->json(['message' => 'OK']);
    }

    /**
     * Verify signature using LINE Channel Secret.
     */
    protected function verifySignature(string $body, ?string $signature): bool
    {
        $channelSecret = env('LINE_CHANNEL_SECRET', 'mock');
        if ($channelSecret === 'mock') {
            return true;
        }
        if (!$signature) return false;

        $hash = hash_hmac('sha256', $body, $channelSecret, true);
        return base64_encode($hash) === $signature;
    }

    /**
     * Process individual LINE OA event.
     */
    protected function processEvent(array $event): void
    {
        $type = $event['type'] ?? '';
        $replyToken = $event['replyToken'] ?? '';
        $userId = $event['source']['userId'] ?? '';

        if (!$userId) return;

        // Load or initialize user session state from Cache
        $sessionKey = "line_state_{$userId}";
        $currentState = Cache::get($sessionKey, 'idle');

        if ($type === 'message') {
            $message = $event['message'];
            $msgType = $message['type'];

            if ($msgType === 'text') {
                $text = trim($message['text']);
                $this->handleTextMessage($userId, $text, $replyToken, $sessionKey, $currentState);
            } elseif ($msgType === 'image') {
                $messageId = $message['id'];
                $this->handleImageMessage($userId, $messageId, $replyToken, $sessionKey, $currentState);
            }
        }
    }

    /**
     * Parse text inputs for CEO and Driver conversational workflows.
     */
    protected function handleTextMessage(
        string $userId, 
        string $text, 
        string $replyToken, 
        string $sessionKey, 
        string $currentState
    ): void {
        $cleanText = strtolower($text);

        // ==========================================
        // 1. CEO ENTRY TRIGGER
        // ==========================================
        if ($cleanText === 'ceo') {
            Cache::put($sessionKey, 'ceo_menu', 60); // Set state
            Cache::put("line_role_{$userId}", 'owner', 60);

            $this->lineService->replyTextMessage(
                $replyToken,
                "👑 สวัสดีครับท่านผู้บริหาร (CEO) ยินดีต้อนรับสู่ระบบสั่งงานกองรถและตรวจสอบผลกำไร\n\n" .
                "พิมพ์ตัวเลขคำสั่งที่ต้องการได้เลยครับ:\n" .
                "1. พิมพ์ 'สั่งงาน [ลูกค้า] [ต้นทาง] [ปลายทาง] [ค่าจ้าง]' เพื่อเปิดใบงานใหม่\n   (ตัวอย่าง: สั่งงาน เอสซีจี ท่าเรือ อยุธยา 15000)\n" .
                "2. พิมพ์ 'เช็คซ่อม' เพื่อดูข้อมูลการซ่อมล่าสุด\n" .
                "3. พิมพ์ 'เช็คน้ำมัน' เพื่อตรวจสอบการเติมน้ำมันล่าสุด\n" .
                "4. พิมพ์ 'บันทึกบิล' เพื่อส่งรูปถ่ายบิลค่าใช้จ่ายเข้าระบบ\n" .
                "5. พิมพ์ 'เลขไมล์' เพื่อส่งรูปหน้าปัดไมล์รถ"
            );
            return;
        }

        // ==========================================
        // 2. DRIVER CHECK-IN / ENTRY TRIGGER
        // e.g. "5หร1234" (Thai Plate formats)
        // ==========================================
        if (preg_match('/^\d?[ก-ฮ]{2}\s*\d+$/u', $text) || preg_match('/^\d+[ก-ฮ]{2}\s*\d+$/u', $text)) {
            // Check if truck exists
            $plateInput = preg_replace('/\s+/', '', $text); // Remove spaces
            $truck = Truck::whereRaw("REPLACE(plate_number, ' ', '') ILIKE ?", ["%{$plateInput}%"])->first();

            if (!$truck) {
                // Return default mock truck mapping if in development
                $truck = Truck::first() ?? Truck::create([
                    'plate_number' => $text,
                    'truck_type' => '10-wheel Heavy Duty',
                    'brand' => 'Isuzu',
                    'model' => 'Giga',
                    'year' => 2022,
                    'current_mileage' => 150000,
                    'status' => 'active',
                    'insurance_expiry' => now()->addYear(),
                    'tax_expiry' => now()->addYear(),
                ]);
            }

            // Bind driver profile to this truck session
            Cache::put($sessionKey, 'driver_menu', 180); // 3 hours
            Cache::put("line_role_{$userId}", 'driver', 180);
            Cache::put("driver_truck_{$userId}", $truck->id, 180);

            $this->lineService->replyTextMessage(
                $replyToken,
                "🚛 ยืนยันการลงเวลาเข้าใชงานรถทะเบียน [{$truck->plate_number}] เรียบร้อยแล้ว!\n\n" .
                "พิมพ์คำสั่งที่ต้องการ:\n" .
                "- พิมพ์ 'บันทึกบิล' เพื่อส่งภาพบิลค่าใช้จ่าย\n" .
                "- พิมพ์ 'ส่งของ' เพื่อส่งรูปรายงานการรับ/ส่งสินค้าสำเร็จ\n" .
                "- พิมพ์ 'เลขไมล์' เพื่อส่งรูปหน้าปัดไมล์รถยนต์"
            );
            return;
        }

        // Fetch active role
        $role = Cache::get("line_role_{$userId}", 'unknown');

        // ==========================================
        // 3. SUB-MENU COMMAND PARSER (CEO / DRIVER)
        // ==========================================

        // A. JOB CREATION (CEO Only)
        if (str_starts_with($cleanText, 'สั่งงาน')) {
            if ($role !== 'owner') {
                $this->lineService->replyTextMessage($replyToken, "⚠️ คำสั่งนี้อนุญาตเฉพาะระดับผู้บริหารเท่านั้นครับ");
                return;
            }

            // Format: สั่งงาน [ลูกค้า] [ต้นทาง] [ปลายทาง] [ค่าจ้าง]
            if (preg_match('/^สั่งงาน\s+(\S+)\s+(\S+)\s+(\S+)\s+(\d+)$/u', $text, $matches)) {
                $customer = $matches[1];
                $pickup = $matches[2];
                $dropoff = $matches[3];
                $revenue = (float) $matches[4];

                // Auto-allocate first active truck and driver
                $truck = Truck::where('status', 'active')->first();
                $driver = Driver::where('status', 'active')->first();

                if (!$truck || !$driver) {
                    $this->lineService->replyTextMessage($replyToken, "⚠️ ไม่สามารถสร้างงานได้เนื่องจากไม่มีรถหรือคนขับพร้อมใช้งานในระบบ");
                    return;
                }

                $job = Job::create([
                    'truck_id' => $truck->id,
                    'driver_id' => $driver->id,
                    'customer_name' => $customer,
                    'pickup_location' => $pickup,
                    'dropoff_location' => $dropoff,
                    'start_date' => now()->toDateTimeString(),
                    'end_date' => now()->addHours(6)->toDateTimeString(),
                    'revenue' => $revenue,
                    'status' => 'pending',
                ]);

                $this->lineService->replyTextMessage(
                    $replyToken,
                    "✅ บันทึกใบงานเรียบร้อยแล้ว!\n" .
                    "🏢 ลูกค้า: {$customer}\n" .
                    "📍 เส้นทาง: {$pickup} ➔ {$dropoff}\n" .
                    "🚛 จัดสรรรถ: {$truck->plate_number}\n" .
                    "👤 คนขับ: {$driver->name}\n" .
                    "💵 ค่าจ้าง: " . number_format($revenue) . " บาท"
                );
            } else {
                $this->lineService->replyTextMessage($replyToken, "⚠️ รูปแบบคำสั่งไม่ถูกต้อง กรุณาพิมพ์: สั่งงาน [ลูกค้า] [ต้นทาง] [ปลายทาง] [ค่าจ้าง]");
            }
            return;
        }

        // B. CHECK LATEST REPAIR (CEO Only)
        if ($cleanText === 'เช็คซ่อม') {
            if ($role !== 'owner') {
                $this->lineService->replyTextMessage($replyToken, "⚠️ คำสั่งนี้สำหรับผู้บริหารเท่านั้นครับ");
                return;
            }

            $maint = MaintenanceExpense::with('truck')->orderBy('date', 'desc')->first();
            if (!$maint) {
                $this->lineService->replyTextMessage($replyToken, "🔍 ไม่พบประวัติการซ่อมบำรุงในระบบ");
                return;
            }

            $this->lineService->replyTextMessage(
                $replyToken,
                "🔧 บันทึกการซ่อมบำรุงล่าสุด:\n" .
                "🚛 รถทะเบียน: {$maint->truck->plate_number}\n" .
                "📅 วันที่: {$maint->date->toDateString()}\n" .
                "🛠️ รายการ: ซ่อม{$maint->category}\n" .
                "💵 ยอดเงิน: " . number_format($maint->amount, 2) . " บาท\n" .
                "📝 รายละเอียด: {$maint->description}"
            );
            return;
        }

        // C. CHECK LATEST FUEL REFILL (CEO Only)
        if ($cleanText === 'เช็คน้ำมัน') {
            if ($role !== 'owner') {
                $this->lineService->replyTextMessage($replyToken, "⚠️ คำสั่งนี้สำหรับผู้บริหารเท่านั้นครับ");
                return;
            }

            $fuel = FuelExpense::with(['truck', 'driver'])->orderBy('date', 'desc')->first();
            if (!$fuel) {
                $this->lineService->replyTextMessage($replyToken, "🔍 ไม่พบประวัติค่าน้ำมันในระบบ");
                return;
            }

            $this->lineService->replyTextMessage(
                $replyToken,
                "⛽ บันทึกการเติมน้ำมันล่าสุด:\n" .
                "🚛 รถทะเบียน: {$fuel->truck->plate_number}\n" .
                "👤 คนขับ: {$fuel->driver->name}\n" .
                "📅 วันที่: {$fuel->date->toDateString()}\n" .
                "💧 ปริมาณ: {$fuel->liters} ลิตร\n" .
                "💵 ยอดจ่าย: " . number_format($fuel->amount, 2) . " บาท"
            );
            return;
        }

        // D. LOG EXPENSES/BILL PICTURE (Both CEO and Driver)
        if ($cleanText === 'บันทึกบิล') {
            Cache::put($sessionKey, 'awaiting_bill_image', 10); // Wait 10 minutes for photo
            $this->lineService->replyTextMessage(
                $replyToken,
                "📸 โปรดถ่ายภาพใบเสร็จค่าน้ำมันหรือบิลค่าซ่อม แล้วส่งเข้ามาในแชทนี้ได้เลยครับ"
            );
            return;
        }

        // E. LOG MILEAGE PHOTO (Both CEO and Driver)
        if ($cleanText === 'เลขไมล์') {
            Cache::put($sessionKey, 'awaiting_odometer_image', 10);
            $this->lineService->replyTextMessage(
                $replyToken,
                "📸 โปรดส่งรูปถ่ายหน้าปัดเรือนไมล์ของตัวรถ ณ ปัจจุบัน เพื่อให้ AI อ่านและอัปเดตระบบครับ"
            );
            return;
        }

        // F. LOG DELIVERY PROOF (Driver Only)
        if ($cleanText === 'ส่งของ') {
            if ($role !== 'driver') {
                $this->lineService->replyTextMessage($replyToken, "⚠️ เฉพาะคนขับรถยนต์ที่กำลังเข้าใช้งานรถจึงจะสามารถส่งงานได้ครับ");
                return;
            }
            Cache::put($sessionKey, 'awaiting_delivery_image', 10);
            $this->lineService->replyTextMessage(
                $replyToken,
                "📸 โปรดถ่ายรูปพัสดุขณะรับของ หรือถ่ายรูปหน้างานจัดส่งสำเร็จส่งเข้ามาได้เลยครับ"
            );
            return;
        }

        // Default Fallback Help Text
        if ($role === 'owner') {
            $this->lineService->replyTextMessage(
                $replyToken,
                "👑 เมนูผู้บริหาร (CEO)\n" .
                "พิมพ์ตัวเลขคำสั่งหรือคำ:\n" .
                "- 'สั่งงาน [ลูกค้า] [ต้นทาง] [ปลายทาง] [ค่าจ้าง]'\n" .
                "- 'เช็คซ่อม' (ดูบิลซ่อมล่าสุด)\n" .
                "- 'เช็คน้ำมัน' (ดูค่าน้ำมันล่าสุด)\n" .
                "- 'บันทึกบิล' (ส่งรูปภาพบิล)\n" .
                "- 'เลขไมล์' (ส่งรูปหน้าปัดไมล์)"
            );
        } elseif ($role === 'driver') {
            $this->lineService->replyTextMessage(
                $replyToken,
                "🚛 เมนูคนขับรถยนต์\n" .
                "พิมพ์คำสั่งที่ต้องการทำรายการ:\n" .
                "- 'บันทึกบิล' (บันทึกรูปบิลค่าใช้จ่าย)\n" .
                "- 'ส่งของ' (ส่งรูปหลักฐานการรับ/ส่งของ)\n" .
                "- 'เลขไมล์' (ส่งรูปไมล์รถล่าสุด)"
            );
        } else {
            $this->lineService->replyTextMessage(
                $replyToken,
                "👋 สวัสดีครับ ยินดีต้อนรับสู่ระบบสั่งงานกองรถ LogiFleet\n\n" .
                "🔑 วิธีการเริ่มใช้งาน:\n" .
                "• สำหรับผู้บริหาร: พิมพ์คำว่า 'ceo'\n" .
                "• สำหรับพนักงานขับรถ: พิมพ์เลขทะเบียนรถของคุณเพื่อเช็คอิน\n  เช่น พิมพ์: 5หร1234"
            );
        }
    }

    /**
     * Handle incoming image depending on conversational session states.
     */
    protected function handleImageMessage(
        string $userId, 
        string $messageId, 
        string $replyToken, 
        string $sessionKey, 
        string $currentState
    ): void {
        
        // Find driver profile by line ID
        $driver = Driver::where('line_user_id', $userId)->first();
        if (!$driver) {
            // Create a mock driver profile if not registered, to keep things working
            $driver = Driver::create([
                'name' => 'Driver LINE User',
                'phone' => '000-000-0000',
                'line_user_id' => $userId,
                'salary' => 12000,
                'status' => 'active',
            ]);
        }

        // Retrieve bound active truck for drivers
        $truckId = Cache::get("driver_truck_{$userId}");
        if (!$truckId) {
            // Find driver's active job truck or first truck
            $activeJob = $driver->jobs()->where('status', 'in_progress')->first();
            $truckId = $activeJob ? $activeJob->truck_id : Truck::first()?->id;
        }

        if ($currentState === 'awaiting_bill_image') {
            $this->lineService->replyTextMessage(
                $replyToken,
                "📥 ได้รับภาพใบเสร็จแล้ว! กำลังวิเคราะห์ยอดและคัดแยกด้วย AI OCR..."
            );

            $localPath = $this->lineService->downloadMessageContent($messageId);
            if ($localPath) {
                // Dispatch OCR queue (determines bill/receipt details)
                ProcessLineOcrJob::dispatch($driver->id, $localPath, 'receipt');
            }
            Cache::put($sessionKey, 'driver_menu', 120); // Reset state
            return;
        }

        if ($currentState === 'awaiting_odometer_image') {
            $this->lineService->replyTextMessage(
                $replyToken,
                "📥 ได้รับรูปถ่ายเลขไมล์แล้ว! กำลังอ่านค่าตัวเลขด้วย AI..."
            );

            $localPath = $this->lineService->downloadMessageContent($messageId);
            if ($localPath) {
                ProcessLineOcrJob::dispatch($driver->id, $localPath, 'odometer');
            }
            Cache::put($sessionKey, 'driver_menu', 120);
            return;
        }

        if ($currentState === 'awaiting_delivery_image') {
            $localPath = $this->lineService->downloadMessageContent($messageId);
            
            // Find driver's current active job and attach delivery proof S3 mock URL
            $activeJob = Job::where('driver_id', $driver->id)->where('status', 'in_progress')->first();
            if ($activeJob) {
                $activeJob->update([
                    'dropoff_location' => $activeJob->dropoff_location . " (หลักฐานรูปส่งของ: " . basename($localPath) . ")"
                ]);
            }

            $this->lineService->replyTextMessage(
                $replyToken,
                "📥 บันทึกรูปภาพหลักฐานการจัดส่งสินค้าเข้าสู่ระบบใบสั่งงานเรียบร้อยแล้ว! ขอบคุณที่ทำงานครับ"
            );
            Cache::put($sessionKey, 'driver_menu', 120);
            return;
        }

        // Fallback context: If they upload a photo directly, try to auto-detect or instruct them
        $this->lineService->replyTextMessage(
            $replyToken,
            "⚠️ กรุณาพิมพ์เลือกคำสั่งก่อนส่งภาพถ่ายครับ:\n" .
            "- พิมพ์ 'บันทึกบิล' แล้วค่อยส่งรูปใบเสร็จ\n" .
            "- พิมพ์ 'เลขไมล์' แล้วค่อยส่งรูปเรือนไมล์\n" .
            "- พิมพ์ 'ส่งของ' แล้วค่อยส่งรูปหลักฐานจัดส่งสินค้า"
        );
    }
}
