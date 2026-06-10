<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use App\Models\User;
use App\Models\Truck;
use App\Models\Driver;
use App\Models\Job;
use App\Models\FuelExpense;
use App\Models\MaintenanceExpense;
use App\Models\PayrollExpense;
use App\Models\OtherExpense;
use App\Models\GpsDevice;
use App\Models\GpsTrip;
use App\Models\AiAlert;

class DatabaseSeeder extends Seeder
{
    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        // 1. CREATE USERS
        $ownerUser = User::create([
            'email' => 'owner@company.com',
            'password' => Hash::make('password123'),
            'role' => 'owner',
        ]);

        $managerUser = User::create([
            'email' => 'manager@company.com',
            'password' => Hash::make('password123'),
            'role' => 'manager',
        ]);

        $driverUser1 = User::create([
            'email' => 'driver1@company.com',
            'password' => Hash::make('password123'),
            'role' => 'driver',
        ]);

        $driverUser2 = User::create([
            'email' => 'driver2@company.com',
            'password' => Hash::make('password123'),
            'role' => 'driver',
        ]);

        $driverUser3 = User::create([
            'email' => 'driver3@company.com',
            'password' => Hash::make('password123'),
            'role' => 'driver',
        ]);

        // 2. CREATE DRIVERS
        $driver1 = Driver::create([
            'user_id' => $driverUser1->id,
            'name' => 'Somchai Jaidee',
            'phone' => '0812345678',
            'line_user_id' => 'U1234567890abcdef1234567890abcdef',
            'salary' => 18000.00,
            'per_trip_fee' => 500.00,
            'overtime_rate' => 150.00,
            'status' => 'active',
        ]);

        $driver2 = Driver::create([
            'user_id' => $driverUser2->id,
            'name' => 'Somsak Rakdee',
            'phone' => '0898765432',
            'line_user_id' => 'U0987654321fedcba0987654321fedcba',
            'salary' => 16000.00,
            'per_trip_fee' => 450.00,
            'overtime_rate' => 120.00,
            'status' => 'active',
        ]);

        $driver3 = Driver::create([
            'user_id' => $driverUser3->id,
            'name' => 'Anan Panya',
            'phone' => '0867890123',
            'line_user_id' => 'U1122334455bbccaa1122334455bbccaa',
            'salary' => 15000.00,
            'per_trip_fee' => 400.00,
            'overtime_rate' => 100.00,
            'status' => 'active',
        ]);

        // 3. CREATE TRUCKS
        $truck1 = Truck::create([
            'plate_number' => '70-1234 BKK',
            'truck_type' => '10-wheel Heavy Duty',
            'brand' => 'Isuzu',
            'model' => 'Giga 360',
            'year' => 2021,
            'current_mileage' => 245000,
            'status' => 'active',
            'insurance_expiry' => now()->addDays(200)->toDateString(),
            'tax_expiry' => now()->addDays(150)->toDateString(),
        ]);

        $truck2 = Truck::create([
            'plate_number' => '70-5678 BKK',
            'truck_type' => '6-wheel Medium Duty',
            'brand' => 'Hino',
            'model' => 'Dominator 500',
            'year' => 2022,
            'current_mileage' => 112000,
            'status' => 'active',
            'insurance_expiry' => now()->addDays(320)->toDateString(),
            'tax_expiry' => now()->addDays(80)->toDateString(),
        ]);

        $truck3 = Truck::create([
            'plate_number' => '70-9012 BKK',
            'truck_type' => '4-wheel Light Duty',
            'brand' => 'Isuzu',
            'model' => 'Elf NMR 130',
            'year' => 2023,
            'current_mileage' => 48000,
            'status' => 'maintenance',
            'insurance_expiry' => now()->subDays(10)->toDateString(), // expired
            'tax_expiry' => now()->addDays(300)->toDateString(),
        ]);

        // 4. REGISTER GPS DEVICES
        GpsDevice::create([
            'truck_id' => $truck1->id,
            'provider' => 'tracksolid',
            'device_imei' => '860432049876541',
            'status' => 'active',
        ]);

        GpsDevice::create([
            'truck_id' => $truck2->id,
            'provider' => 'tracksolid',
            'device_imei' => '860432049876542',
            'status' => 'active',
        ]);

        // 5. CREATE JOBS & RELATED TRIPS/EXPENSES
        $job1 = Job::create([
            'truck_id' => $truck1->id,
            'driver_id' => $driver1->id,
            'customer_name' => 'SCG Logistics',
            'pickup_location' => 'Bangkok Port (Siam Cargo)',
            'dropoff_location' => 'Ayutthaya Warehouse C',
            'start_date' => now()->subDays(2)->setHour(8)->setMinute(0)->toDateTimeString(),
            'end_date' => now()->subDays(2)->setHour(17)->setMinute(30)->toDateTimeString(),
            'revenue' => 15000.00,
            'status' => 'completed',
        ]);

        // Fuel for Job 1
        FuelExpense::create([
            'truck_id' => $truck1->id,
            'driver_id' => $driver1->id,
            'job_id' => $job1->id,
            'date' => now()->subDays(2)->toDateString(),
            'liters' => 120.00,
            'amount' => 4200.00,
            'receipt_image_url' => 'https://fleet-storage.s3.amazonaws.com/receipts/r1.jpg',
            'ocr_status' => 'processed',
            'ocr_raw_data' => [
                'date' => now()->subDays(2)->toDateString(),
                'liters' => 120.00,
                'amount' => 4200.00,
                'fuel_station' => 'PTT Station Viphavadi'
            ],
        ]);

        // Toll for Job 1
        OtherExpense::create([
            'job_id' => $job1->id,
            'truck_id' => $truck1->id,
            'category' => 'toll',
            'amount' => 240.00,
            'date' => now()->subDays(2)->toDateString(),
            'description' => 'Don Muang Tollway + Outer Ring Road Toll',
        ]);

        // GPS Trip for Job 1
        GpsTrip::create([
            'truck_id' => $truck1->id,
            'job_id' => $job1->id,
            'start_time' => $job1->start_date,
            'end_time' => $job1->end_date,
            'distance_km' => 180.50,
            'duration_hours' => 9.50,
            'route_points' => [
                ['lat' => 13.7563, 'lng' => 100.5018, 'speed' => 0, 'timestamp' => $job1->start_date->toIso8601String()],
                ['lat' => 14.0583, 'lng' => 100.6025, 'speed' => 65, 'timestamp' => $job1->start_date->addHours(4)->toIso8601String()],
                ['lat' => 14.3532, 'lng' => 100.5762, 'speed' => 0, 'timestamp' => $job1->end_date->toIso8601String()]
            ],
        ]);

        // Job 2 (Current Active Job)
        $job2 = Job::create([
            'truck_id' => $truck2->id,
            'driver_id' => $driver2->id,
            'customer_name' => 'CP All Public Co.',
            'pickup_location' => 'Lardkrabang DC',
            'dropoff_location' => 'Chonburi Distribution Center',
            'start_date' => now()->setHour(7)->setMinute(0)->toDateTimeString(),
            'end_date' => now()->addHours(6)->toDateTimeString(),
            'revenue' => 10500.00,
            'status' => 'in_progress',
        ]);

        // Fuel for Job 2
        FuelExpense::create([
            'truck_id' => $truck2->id,
            'driver_id' => $driver2->id,
            'job_id' => $job2->id,
            'date' => now()->toDateString(),
            'liters' => 80.00,
            'amount' => 2800.00,
            'receipt_image_url' => 'https://fleet-storage.s3.amazonaws.com/receipts/r2.jpg',
            'ocr_status' => 'processed',
            'ocr_raw_data' => [
                'date' => now()->toDateString(),
                'liters' => 80.00,
                'amount' => 2800.00,
                'fuel_station' => 'Bangchak Chonburi'
            ]
        ]);

        // 6. MAINTENANCE EXPENSES
        MaintenanceExpense::create([
            'truck_id' => $truck1->id,
            'date' => now()->subDays(15)->toDateString(),
            'category' => 'engine',
            'amount' => 8500.00,
            'description' => 'Engine Oil, Oil Filter and Fuel Filter Service at Isuzu Center.',
        ]);

        MaintenanceExpense::create([
            'truck_id' => $truck3->id,
            'date' => now()->subDays(5)->toDateString(),
            'category' => 'tires',
            'amount' => 12000.00,
            'description' => 'Replaced front two tires with Michelin Agilis 3.',
        ]);

        // 7. PAYROLL EXPENSES (Last Month)
        PayrollExpense::create([
            'driver_id' => $driver1->id,
            'period_start' => now()->subMonth()->startOfMonth()->toDateString(),
            'period_end' => now()->subMonth()->endOfMonth()->toDateString(),
            'base_salary' => 18000.00,
            'overtime_hours' => 22.50,
            'overtime_amount' => 3375.00, // 22.5 * 150
            'trip_fees_amount' => 8500.00, // 17 trips * 500
            'bonus' => 1500.00,
            'total_amount' => 31375.00,
            'paid_at' => now()->subMonth()->endOfMonth()->toDateString(),
            'status' => 'paid',
        ]);

        // 8. AI ALERTS
        AiAlert::create([
            'truck_id' => $truck1->id,
            'alert_type' => 'fuel_efficiency',
            'severity' => 'high',
            'message' => 'Fuel efficiency for Truck 70-1234 BKK dropped by 22% this month (3.5 km/l vs 4.5 km/l normal average).',
            'is_resolved' => false,
        ]);

        AiAlert::create([
            'truck_id' => $truck3->id,
            'alert_type' => 'predictive_maintenance',
            'severity' => 'medium',
            'message' => 'Truck 70-9012 BKK is approaching 50,000 km. Recommended scheduler task: Transmission Fluid Flush & brake inspection.',
            'is_resolved' => false,
        ]);

        AiAlert::create([
            'driver_id' => $driver3->id,
            'alert_type' => 'abnormal_refuel',
            'severity' => 'low',
            'message' => 'Driver Anan Panya logged refueling with no active job matching dates.',
            'is_resolved' => false,
        ]);
    }
}
