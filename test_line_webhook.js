/**
 * LINE OA Webhook Testing Script
 * 
 * This script simulates incoming LINE events and posts them to your local Laravel webhook.
 * Run this after spinning up Docker (or your local backend) to verify the conversational flows.
 * 
 * Usage:
 *   1. Make sure the backend server is running (e.g. on port 80 via Docker).
 *   2. Run command: node test_line_webhook.js [endpoint_url]
 *      Default endpoint: http://localhost:3000/api/line/webhook
 */

const http = require('http');

const ENDPOINT = process.argv[2] || 'http://localhost:3000/api/line/webhook';
const MOCK_USER_ID_CEO = 'U_ceo_mock_user_12345';
const MOCK_USER_ID_DRIVER = 'U_driver_mock_user_67890';

console.log(`🚀 Starting LINE Webhook Test Suite against: ${ENDPOINT}\n`);

// Helper to make POST request
function sendWebhookEvent(eventPayload) {
  return new Promise((resolve, reject) => {
    const url = new URL(ENDPOINT);
    const postData = JSON.stringify({
      destination: 'xxx',
      events: [eventPayload]
    });

    const options = {
      hostname: url.hostname,
      port: url.port || 80,
      path: url.pathname,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(postData),
        'X-Line-Signature': 'mock_signature_bypass' // Webhook Controller bypasses signature verification if set to 'mock'
      }
    };

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => {
        resolve({ statusCode: res.statusCode, body: data });
      });
    });

    req.on('error', (e) => {
      reject(e);
    });

    req.write(postData);
    req.end();
  });
}

// Generate text event payload
function makeTextEvent(userId, text) {
  return {
    type: 'message',
    replyToken: 'nHuyWiB7yP5Zw52FIkcQobpHGC4D9H',
    source: {
      type: 'user',
      userId: userId
    },
    timestamp: Date.now(),
    mode: 'active',
    message: {
      type: 'text',
      id: 'msg_' + Math.random().toString(36).substring(7),
      text: text
    }
  };
}

// Generate image event payload
function makeImageEvent(userId) {
  return {
    type: 'message',
    replyToken: 'nHuyWiB7yP5Zw52FIkcQobpHGC4D9H',
    source: {
      type: 'user',
      userId: userId
    },
    timestamp: Date.now(),
    mode: 'active',
    message: {
      type: 'image',
      id: 'img_' + Math.random().toString(36).substring(7),
      contentProvider: {
        type: 'line'
      }
    }
  };
}

// Run test scenarios sequentially
async function runTests() {
  try {
    // ----------------------------------------------------
    // Scenario 1: CEO typing "ceo" to unlock menu
    // ----------------------------------------------------
    console.log('--- TEST 1: CEO typing "ceo" ---');
    const t1 = makeTextEvent(MOCK_USER_ID_CEO, 'ceo');
    const r1 = await sendWebhookEvent(t1);
    console.log(`Status: ${r1.statusCode}`);
    console.log(`Response: ${r1.body}\n`);

    // ----------------------------------------------------
    // Scenario 2: CEO dispatching a job
    // ----------------------------------------------------
    console.log('--- TEST 2: CEO entering job command "สั่งงาน เอสซีจี ท่าเรือ อยุธยา 15000" ---');
    const t2 = makeTextEvent(MOCK_USER_ID_CEO, 'สั่งงาน เอสซีจี ท่าเรือ อยุธยา 15000');
    const r2 = await sendWebhookEvent(t2);
    console.log(`Status: ${r2.statusCode}`);
    console.log(`Response: ${r2.body}\n`);

    // ----------------------------------------------------
    // Scenario 3: Driver checking-in with license plate
    // ----------------------------------------------------
    console.log('--- TEST 3: Driver checking in with plate "5หร1234" ---');
    const t3 = makeTextEvent(MOCK_USER_ID_DRIVER, '5หร1234');
    const r3 = await sendWebhookEvent(t3);
    console.log(`Status: ${r3.statusCode}`);
    console.log(`Response: ${r3.body}\n`);

    // ----------------------------------------------------
    // Scenario 4: Driver triggers bill upload command
    // ----------------------------------------------------
    console.log('--- TEST 4: Driver entering "บันทึกบิล" ---');
    const t4 = makeTextEvent(MOCK_USER_ID_DRIVER, 'บันทึกบิล');
    const r4 = await sendWebhookEvent(t4);
    console.log(`Status: ${r4.statusCode}`);
    console.log(`Response: ${r4.body}\n`);

    // ----------------------------------------------------
    // Scenario 5: Driver uploads bill photo
    // ----------------------------------------------------
    console.log('--- TEST 5: Driver sending bill Image ---');
    const t5 = makeImageEvent(MOCK_USER_ID_DRIVER);
    const r5 = await sendWebhookEvent(t5);
    console.log(`Status: ${r5.statusCode}`);
    console.log(`Response: ${r5.body}\n`);

    console.log('🎉 LINE Webhook Test Sweeps completed successfully!');
  } catch (error) {
    console.error('❌ Test run failed:', error.message);
    console.log('Make sure your backend service is running locally on Port 80 before starting the test.');
  }
}

runTests();
