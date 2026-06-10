import { NextRequest, NextResponse } from 'next/server';
import { db } from '../../../../lib/db';

export const runtime = 'edge'; // Cloudflare Edge runtime compatible

// Helper to verify LINE signature
async function verifySignature(body: string, signature: string | null, channelSecret: string): Promise<boolean> {
  if (channelSecret === 'mock' || !channelSecret) {
    return true;
  }
  if (!signature) return false;

  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(channelSecret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  
  const signatureBytes = new Uint8Array(
    (signature.match(/.{1,2}/g) || []).map(byte => parseInt(byte, 16))
  );

  // Alternative standard Base64 signature verification
  const binarySignature = atob(signature);
  const sigBuffer = new Uint8Array(binarySignature.length);
  for (let i = 0; i < binarySignature.length; i++) {
    sigBuffer[i] = binarySignature.charCodeAt(i);
  }

  const calculatedSig = await crypto.subtle.sign(
    'HMAC',
    key,
    encoder.encode(body)
  );

  let equal = true;
  const calculatedSigBytes = new Uint8Array(calculatedSig);
  if (calculatedSigBytes.length !== sigBuffer.length) {
    return false;
  }
  for (let i = 0; i < calculatedSigBytes.length; i++) {
    if (calculatedSigBytes[i] !== sigBuffer[i]) {
      equal = false;
    }
  }
  return equal;
}

// Helper to reply to LINE message
async function replyMessage(replyToken: string, text: string, accessToken: string) {
  if (accessToken === 'mock' || !accessToken) {
    console.log(`[Mock LINE Reply] token: ${replyToken}, text: ${text}`);
    return true;
  }

  try {
    const response = await fetch('https://api.line.me/v2/bot/message/reply', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${accessToken}`
      },
      body: JSON.stringify({
        replyToken: replyToken,
        messages: [{ type: 'text', text: text }]
      })
    });
    return response.ok;
  } catch (err) {
    console.error('Error replying to LINE:', err);
    return false;
  }
}

// Helper to push LINE message
async function pushMessage(to: string, text: string, accessToken: string) {
  if (accessToken === 'mock' || !accessToken) {
    console.log(`[Mock LINE Push] to: ${to}, text: ${text}`);
    return true;
  }

  try {
    const response = await fetch('https://api.line.me/v2/bot/message/push', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${accessToken}`
      },
      body: JSON.stringify({
        to: to,
        messages: [{ type: 'text', text: text }]
      })
    });
    return response.ok;
  } catch (err) {
    console.error('Error pushing to LINE:', err);
    return false;
  }
}

// Mock OCR parsing
async function simulateOcr(imageMessageId: string, type: 'receipt' | 'odometer') {
  if (type === 'receipt') {
    return {
      date: new Date().toISOString().split('T')[0],
      liters: parseFloat((50 + Math.random() * 80).toFixed(2)),
      amount: Math.round(1800 + Math.random() * 2000),
      fuel_station: 'PTT Station (Edge AI OCR)'
    };
  } else {
    return {
      mileage: Math.round(245000 + Math.random() * 1000)
    };
  }
}

export async function POST(req: NextRequest) {
  const channelAccessToken = process.env.LINE_CHANNEL_ACCESS_TOKEN || 'mock';
  const channelSecret = process.env.LINE_CHANNEL_SECRET || 'mock';

  try {
    const bodyText = await req.text();
    const signature = req.headers.get('x-line-signature');

    // Bypass signature check if key is mock or verification passes
    const isValid = await verifySignature(bodyText, signature, channelSecret);
    if (!isValid && channelSecret !== 'mock') {
      return NextResponse.json({ message: 'Invalid signature' }, { status: 400 });
    }

    const payload = JSON.parse(bodyText);
    const events = payload.events || [];

    for (const event of events) {
      const type = event.type;
      const replyToken = event.replyToken;
      const userId = event.source?.userId;

      if (!userId) continue;

      // Get user session state
      const { state: currentState, role, truckId } = db.getLineState(userId);

      if (type === 'message') {
        const message = event.message;
        const msgType = message.type;

        if (msgType === 'text') {
          const text = (message.text || '').trim();
          const cleanText = text.toLowerCase();

          // ==========================================
          // 1. CEO STATE TRIGGER
          // ==========================================
          if (cleanText === 'ceo') {
            db.setLineState(userId, 'ceo_menu', 'owner');
            await replyMessage(
              replyToken,
              "👑 สวัสดีครับท่านผู้บริหาร (CEO) ยินดีต้อนรับสู่ระบบสั่งงานกองรถและตรวจสอบผลกำไร\n\n" +
              "พิมพ์ตัวเลขคำสั่งที่ต้องการได้เลยครับ:\n" +
              "1. พิมพ์ 'สั่งงาน [ลูกค้า] [ต้นทาง] [ปลายทาง] [ค่าจ้าง]' เพื่อเปิดใบงานใหม่\n   (ตัวอย่าง: สั่งงาน เอสซีจี ท่าเรือ อยุธยา 15000)\n" +
              "2. พิมพ์ 'เช็คซ่อม' เพื่อดูข้อมูลการซ่อมล่าสุด\n" +
              "3. พิมพ์ 'เช็คน้ำมัน' เพื่อตรวจสอบการเติมน้ำมันล่าสุด\n" +
              "4. พิมพ์ 'บันทึกบิล' เพื่อส่งรูปถ่ายบิลค่าใช้จ่ายเข้าระบบ\n" +
              "5. พิมพ์ 'เลขไมล์' เพื่อส่งรูปหน้าปัดไมล์รถ",
              channelAccessToken
            );
            continue;
          }

          // ==========================================
          // 2. DRIVER CHECK-IN TRIGGER (e.g. 5หร1234)
          // ==========================================
          const plateRegex = /^\d?[ก-ฮ]{2}\s*\d+$/u;
          const numPlateRegex = /^\d+[ก-ฮ]{2}\s*\d+$/u;
          if (plateRegex.test(text) || numPlateRegex.test(text)) {
            const plateInput = text.replace(/\s+/g, '');
            let truck = db.getTrucks().find(t => t.plate_number.replace(/\s+/g, '').includes(plateInput));

            if (!truck) {
              // Create mock truck to keep test flow alive
              truck = db.addTruck({
                plate_number: text,
                truck_type: '10-wheel Heavy Duty',
                brand: 'Isuzu',
                model: 'Giga',
                year: 2022,
                current_mileage: 150000,
                status: 'active',
                insurance_expiry: new Date(Date.now() + 365*24*3600*1000).toISOString().split('T')[0],
                tax_expiry: new Date(Date.now() + 365*24*3600*1000).toISOString().split('T')[0],
              });
            }

            db.setLineState(userId, 'driver_menu', 'driver', truck.id);
            await replyMessage(
              replyToken,
              `🚛 ยืนยันการลงเวลาเข้าใช้งานรถทะเบียน [${truck.plate_number}] เรียบร้อยแล้ว!\n\n` +
              `พิมพ์คำสั่งที่ต้องการ:\n` +
              `- พิมพ์ 'บันทึกบิล' เพื่อส่งภาพบิลค่าใช้จ่าย\n` +
              `- พิมพ์ 'ส่งของ' เพื่อส่งรูปรายงานการรับ/ส่งสินค้าสำเร็จ\n` +
              `- พิมพ์ 'เลขไมล์' เพื่อส่งรูปหน้าปัดไมล์รถยนต์`,
              channelAccessToken
            );
            continue;
          }

          // ==========================================
          // 3. SUB-MENU COMMAND PARSER
          // ==========================================
          
          // A. Job Creation (CEO only)
          if (text.startsWith('สั่งงาน')) {
            if (role !== 'owner') {
              await replyMessage(replyToken, "⚠️ คำสั่งนี้อนุญาตเฉพาะระดับผู้บริหารเท่านั้นครับ", channelAccessToken);
              continue;
            }

            const parts = text.split(/\s+/);
            if (parts.length >= 5) {
              const customer = parts[1];
              const pickup = parts[2];
              const dropoff = parts[3];
              const revenue = parseFloat(parts[4]);

              if (isNaN(revenue)) {
                await replyMessage(replyToken, "⚠️ ค่าจ้างต้องเป็นตัวเลขเท่านั้นครับ", channelAccessToken);
                continue;
              }

              // Auto-allocate first active truck and driver
              const truck = db.getTrucks().find(t => t.status === 'active');
              const driver = db.getDrivers().find(d => d.status === 'active');

              if (!truck || !driver) {
                await replyMessage(replyToken, "⚠️ ไม่สามารถสร้างงานได้เนื่องจากไม่มีรถหรือคนขับพร้อมใช้งานในระบบ", channelAccessToken);
                continue;
              }

              db.addJob({
                truck_id: truck.id,
                driver_id: driver.id,
                customer_name: customer,
                pickup_location: pickup,
                dropoff_location: dropoff,
                start_date: new Date().toISOString(),
                end_date: new Date(Date.now() + 6*3600*1000).toISOString(),
                revenue: revenue,
                status: 'pending'
              });

              await replyMessage(
                replyToken,
                `✅ บันทึกใบงานเรียบร้อยแล้ว!\n` +
                `🏢 ลูกค้า: ${customer}\n` +
                `📍 เส้นทาง: ${pickup} ➔ ${dropoff}\n` +
                `🚛 จัดสรรรถ: ${truck.plate_number}\n` +
                `👤 คนขับ: ${driver.name}\n` +
                `💵 ค่าจ้าง: ${revenue.toLocaleString()} บาท`,
                channelAccessToken
              );
            } else {
              await replyMessage(replyToken, "⚠️ รูปแบบคำสั่งไม่ถูกต้อง กรุณาพิมพ์: สั่งงาน [ลูกค้า] [ต้นทาง] [ปลายทาง] [ค่าจ้าง]", channelAccessToken);
            }
            continue;
          }

          // B. Check repair (CEO only)
          if (text === 'เช็คซ่อม') {
            if (role !== 'owner') {
              await replyMessage(replyToken, "⚠️ คำสั่งนี้สำหรับผู้บริหารเท่านั้นครับ", channelAccessToken);
              continue;
            }

            const maintenance = db.getExpenses().maintenance;
            const latest = maintenance[maintenance.length - 1];

            if (!latest) {
              await replyMessage(replyToken, "🔍 ไม่พบประวัติการซ่อมบำรุงในระบบ", channelAccessToken);
              continue;
            }

            const truck = db.getTruckById(latest.truck_id);
            await replyMessage(
              replyToken,
              `🔧 บันทึกการซ่อมบำรุงล่าสุด:\n` +
              `🚛 รถทะเบียน: ${truck ? truck.plate_number : 'ไม่ระบุ'}\n` +
              `📅 วันที่: ${latest.date}\n` +
              `🛠️ รายการ: ซ่อม${latest.category}\n` +
              `💵 ยอดเงิน: ${latest.amount.toLocaleString()} บาท\n` +
              `📝 รายละเอียด: ${latest.description}`,
              channelAccessToken
            );
            continue;
          }

          // C. Check fuel (CEO only)
          if (text === 'เช็คน้ำมัน') {
            if (role !== 'owner') {
              await replyMessage(replyToken, "⚠️ คำสั่งนี้สำหรับผู้บริหารเท่านั้นครับ", channelAccessToken);
              continue;
            }

            const fuel = db.getExpenses().fuel;
            const latest = fuel[fuel.length - 1];

            if (!latest) {
              await replyMessage(replyToken, "🔍 ไม่พบประวัติค่าน้ำมันในระบบ", channelAccessToken);
              continue;
            }

            const truck = db.getTruckById(latest.truck_id);
            const driver = db.getDriverById(latest.driver_id);
            await replyMessage(
              replyToken,
              `⛽ บันทึกการเติมน้ำมันล่าสุด:\n` +
              `🚛 รถทะเบียน: ${truck ? truck.plate_number : 'ไม่ระบุ'}\n` +
              `👤 คนขับ: ${driver ? driver.name : 'ไม่ระบุ'}\n` +
              `📅 วันที่: ${latest.date}\n` +
              `💧 ปริมาณ: ${latest.liters} ลิตร\n` +
              `💵 ยอดจ่าย: ${latest.amount.toLocaleString()} บาท`,
              channelAccessToken
            );
            continue;
          }

          // D. Log receipt
          if (text === 'บันทึกบิล') {
            db.setLineState(userId, 'awaiting_bill_image', role, truckId);
            await replyMessage(
              replyToken,
              "📸 โปรดถ่ายภาพใบเสร็จค่าน้ำมันหรือบิลค่าซ่อม แล้วส่งเข้ามาในแชทนี้ได้เลยครับ",
              channelAccessToken
            );
            continue;
          }

          // E. Log mileage
          if (text === 'เลขไมล์') {
            db.setLineState(userId, 'awaiting_odometer_image', role, truckId);
            await replyMessage(
              replyToken,
              "📸 โปรดส่งรูปถ่ายหน้าปัดเรือนไมล์ของตัวรถ ณ ปัจจุบัน เพื่อให้ AI อ่านและอัปเดตระบบครับ",
              channelAccessToken
            );
            continue;
          }

          // F. Log delivery
          if (text === 'ส่งของ') {
            if (role !== 'driver') {
              await replyMessage(replyToken, "⚠️ เฉพาะคนขับรถยนต์ที่กำลังเข้าใช้งานรถจึงจะสามารถส่งงานได้ครับ", channelAccessToken);
              continue;
            }
            db.setLineState(userId, 'awaiting_delivery_image', role, truckId);
            await replyMessage(
              replyToken,
              "📸 โปรดถ่ายรูปพัสดุขณะรับของ หรือถ่ายรูปหน้างานจัดส่งสำเร็จส่งเข้ามาได้เลยครับ",
              channelAccessToken
            );
            continue;
          }

          // Fallback response helper
          if (role === 'owner') {
            await replyMessage(
              replyToken,
              `👑 เมนูผู้บริหาร (CEO)\n` +
              `พิมพ์ตัวเลขคำสั่งหรือคำ:\n` +
              `- 'สั่งงาน [ลูกค้า] [ต้นทาง] [ปลายทาง] [ค่าจ้าง]'\n` +
              `- 'เช็คซ่อม' (ดูบิลซ่อมล่าสุด)\n` +
              `- 'เช็คน้ำมัน' (ดูค่าน้ำมันล่าสุด)\n` +
              `- 'บันทึกบิล' (ส่งรูปภาพบิล)\n` +
              `- 'เลขไมล์' (ส่งรูปหน้าปัดไมล์)`,
              channelAccessToken
            );
          } else if (role === 'driver') {
            await replyMessage(
              replyToken,
              `🚛 เมนูคนขับรถยนต์\n` +
              `พิมพ์คำสั่งที่ต้องการทำรายการ:\n` +
              `- 'บันทึกบิล' (บันทึกรูปบิลค่าใช้จ่าย)\n` +
              `- 'ส่งของ' (ส่งรูปหลักฐานการรับ/ส่งของ)\n` +
              `- 'เลขไมล์' (ส่งรูปไมล์รถล่าสุด)`,
              channelAccessToken
            );
          } else {
            await replyMessage(
              replyToken,
              `👋 สวัสดีครับ ยินดีต้อนรับสู่ระบบสั่งงานกองรถ LogiFleet\n\n` +
              `🔑 วิธีการเริ่มใช้งาน:\n` +
              `• สำหรับผู้บริหาร: พิมพ์คำว่า 'ceo'\n` +
              `• สำหรับพนักงานขับรถ: พิมพ์เลขทะเบียนรถของคุณเพื่อเช็คอิน\n  เช่น พิมพ์: 5หร1234`,
              channelAccessToken
            );
          }
        } else if (msgType === 'image') {
          // ==========================================
          // 4. IMAGE HANDLER (AI OCR)
          // ==========================================
          const messageId = message.id;

          // Find driver corresponding to this LINE user ID, or fallback
          let driver: any = db.getDrivers().find(d => d.line_user_id === userId);
          if (!driver) {
            driver = db.addDriver({
              name: 'Driver LINE User',
              phone: '000-000-0000',
              line_user_id: userId,
              salary: 12000,
              per_trip_fee: 400,
              overtime_rate: 100,
              status: 'active'
            });
          }

          const activeTruckId = truckId || db.getTrucks()[0]?.id;

          if (currentState === 'awaiting_bill_image') {
            await replyMessage(replyToken, "📥 ได้รับภาพใบเสร็จแล้ว! กำลังวิเคราะห์ยอดและคัดแยกด้วย AI OCR...", channelAccessToken);

            // Simulate AI OCR
            const ocrResult: any = await simulateOcr(messageId, 'receipt');

            // Save to expenses
            db.addFuelExpense({
              truck_id: activeTruckId,
              driver_id: driver.id,
              date: ocrResult.date,
              liters: ocrResult.liters,
              amount: ocrResult.amount,
              receipt_image_url: `/line_message_${messageId}.jpg`,
              ocr_status: 'pending',
              ocr_raw_data: ocrResult
            });

            // Reset state to driver_menu
            db.setLineState(userId, 'driver_menu', role, truckId);

            const truck = db.getTruckById(activeTruckId);
            await pushMessage(
              userId,
              `✅ ประมวลผลรูปใบเสร็จสำเร็จ:\n⛽ ปั๊ม: ${ocrResult.fuel_station}\n📅 วันที่: ${ocrResult.date}\n💧 ปริมาณ: ${ocrResult.liters} ลิตร\n💵 ยอดเงิน: ${ocrResult.amount.toLocaleString()} บาท\n\nบันทึกข้อมูลเข้ารถทะเบียน [${truck ? truck.plate_number : 'ไม่ระบุ'}] แล้ว รอผู้บริหารอนุมัติความถูกต้องครับ`,
              channelAccessToken
            );
          } else if (currentState === 'awaiting_odometer_image') {
            await replyMessage(replyToken, "📥 ได้รับรูปถ่ายเลขไมล์แล้ว! กำลังอ่านค่าตัวเลขด้วย AI...", channelAccessToken);

            // Simulate Odometer OCR
            const ocrResult: any = await simulateOcr(messageId, 'odometer');
            const truck = db.getTruckById(activeTruckId);

            if (truck) {
              const oldMileage = truck.current_mileage;
              if (ocrResult.mileage > oldMileage) {
                db.updateTruck(activeTruckId, { current_mileage: ocrResult.mileage });
                
                db.setLineState(userId, 'driver_menu', role, truckId);
                await pushMessage(
                  userId,
                  `✅ อัปเดตเลขไมล์เรียบร้อย:\n🚛 รถ: ${truck.plate_number}\n📈 เลขไมล์เดิม: ${oldMileage.toLocaleString()} กม.\n📊 เลขไมล์ใหม่: ${ocrResult.mileage.toLocaleString()} กม.`,
                  channelAccessToken
                );
              } else {
                db.setLineState(userId, 'driver_menu', role, truckId);
                await pushMessage(
                  userId,
                  `⚠️ ผลวิเคราะห์เลขไมล์อ่านได้ ${ocrResult.mileage.toLocaleString()} กม. ซึ่งน้อยกว่าหรือเท่ากับค่าในระบบปัจจุบัน (${oldMileage.toLocaleString()} กม.) ระบบจึงไม่ได้ปรับปรุงค่าเรือนไมล์ให้ครับ`,
                  channelAccessToken
                );
              }
            } else {
              db.setLineState(userId, 'driver_menu', role, truckId);
              await pushMessage(userId, "⚠️ ไม่พบประวัติรถในระบบเพื่อจับคู่ปรับปรุงเลขไมล์ครับ", channelAccessToken);
            }
          } else if (currentState === 'awaiting_delivery_image') {
            // Find active job for this driver
            const activeJob = db.getJobs().find(j => j.driver_id === driver.id && j.status === 'in_progress');
            
            if (activeJob) {
              db.updateJob(activeJob.id, {
                dropoff_location: activeJob.dropoff_location + ` (แนบรูปหลักฐาน: line_${messageId}.jpg)`,
                status: 'completed'
              });
            }

            db.setLineState(userId, 'driver_menu', role, truckId);
            await replyMessage(
              replyToken,
              "📥 บันทึกรูปภาพหลักฐานการจัดส่งสินค้าเข้าสู่ระบบใบสั่งงานเรียบร้อยแล้ว! ขอบคุณที่ตั้งใจทำงานครับ",
              channelAccessToken
            );
          } else {
            // Default image fallback
            await replyMessage(
              replyToken,
              "⚠️ กรุณาพิมพ์เลือกคำสั่งก่อนส่งภาพถ่ายครับ:\n" +
              "- พิมพ์ 'บันทึกบิล' แล้วค่อยส่งรูปใบเสร็จ\n" +
              "- พิมพ์ 'เลขไมล์' แล้วค่อยส่งรูปเรือนไมล์\n" +
              "- พิมพ์ 'ส่งของ' แล้วค่อยส่งรูปหลักฐานจัดส่งสินค้า",
              channelAccessToken
            );
          }
        }
      }
    }

    return NextResponse.json({ message: 'OK' });
  } catch (err: any) {
    console.error('Webhook processing error:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
