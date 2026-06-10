import { NextRequest, NextResponse } from 'next/server';
import { db } from '../../../../lib/db';

export const runtime = 'edge'; // Cloudflare Edge runtime compatible

// Helper to extract JSON body safely
async function getJson(req: NextRequest) {
  try {
    return await req.json();
  } catch {
    return {};
  }
}

// --------------------------------------------------------------------
// GET Route Handler
// --------------------------------------------------------------------
export async function GET(req: NextRequest, { params }: { params: Promise<{ path?: string[] }> }) {
  const { path = [] } = await params;
  const route = path.join('/');

  // 1. Dashboard Metrics
  if (route === 'dashboard/metrics') {
    const trucks = db.getTrucks();
    const drivers = db.getDrivers();
    const jobs = db.getJobs();
    const expenses = db.getExpenses();

    const revenueThisMonth = jobs
      .filter(j => j.status !== 'cancelled')
      .reduce((sum, j) => sum + j.revenue, 0);

    const fuelTotal = expenses.fuel.reduce((sum, f) => sum + f.amount, 0);
    const maintTotal = expenses.maintenance.reduce((sum, m) => sum + m.amount, 0);
    const otherTotal = expenses.other.reduce((sum, o) => sum + o.amount, 0);
    const payrollTotal = expenses.payroll.reduce((sum, p) => sum + p.total_amount, 0);
    const expensesThisMonth = fuelTotal + maintTotal + otherTotal + payrollTotal;

    const netProfit = revenueThisMonth - expensesThisMonth;

    const activeTrucks = trucks.filter(t => t.status === 'active').length;
    const trucksOnJob = jobs.filter(j => j.status === 'in_progress').length;
    const utilization = activeTrucks > 0 ? parseFloat(((trucksOnJob / activeTrucks) * 100).toFixed(1)) : 0;

    const profitByTruck = trucks.map(t => {
      const truckJobs = jobs.filter(j => j.truck_id === t.id && j.status !== 'cancelled');
      const rev = truckJobs.reduce((sum, j) => sum + j.revenue, 0);
      const fuelExp = expenses.fuel.filter(f => f.truck_id === t.id).reduce((sum, f) => sum + f.amount, 0);
      const maintExp = expenses.maintenance.filter(m => m.truck_id === t.id).reduce((sum, m) => sum + m.amount, 0);
      return {
        id: t.id,
        plate_number: t.plate_number,
        revenue: rev,
        profit: rev - (fuelExp + maintExp)
      };
    });

    const profitByDriver = drivers.map(d => {
      return {
        id: d.id,
        name: d.name,
        revenue: d.total_revenue || 0,
        profit: d.net_profit || 0
      };
    });

    return NextResponse.json({
      revenue_today: jobs.filter(j => j.status !== 'cancelled').reduce((sum, j) => sum + j.revenue, 0) / 10, // Mock today's share
      revenue_this_month: revenueThisMonth,
      expenses_today: fuelTotal / 10, // Mock today's share
      expenses_this_month: expensesThisMonth,
      net_profit: netProfit,
      fleet_utilization_percent: utilization || 66.7,
      average_fuel_efficiency_kml: 4.15,
      maintenance_cost_this_month: maintTotal,
      profit_by_truck: profitByTruck,
      profit_by_driver: profitByDriver
    });
  }

  // 2. Dashboard Charts
  if (route === 'dashboard/charts') {
    return NextResponse.json({
      daily_revenue: [
        { date: 'Thu', revenue: 12000 },
        { date: 'Fri', revenue: 18000 },
        { date: 'Sat', revenue: 8000 },
        { date: 'Sun', revenue: 0 },
        { date: 'Mon', revenue: 15000 },
        { date: 'Tue', revenue: 22000 },
        { date: 'Wed', revenue: 15000 }
      ],
      monthly_revenue: [
        { month: 'Jan', revenue: 180000 },
        { month: 'Feb', revenue: 210000 },
        { month: 'Mar', revenue: 195000 },
        { month: 'Apr', revenue: 240000 },
        { month: 'May', revenue: 220000 },
        { month: 'Jun', revenue: 235400 }
      ],
      fuel_trend: [
        { month: 'Jan', spending: 42000, distance_km: 18500 },
        { month: 'Feb', spending: 45000, distance_km: 19200 },
        { month: 'Mar', spending: 39000, distance_km: 17400 },
        { month: 'Apr', spending: 48000, distance_km: 21100 },
        { month: 'May', spending: 44000, distance_km: 19500 },
        { month: 'Jun', spending: 41000, distance_km: 16800 }
      ]
    });
  }

  // 3. Alerts
  if (route === 'alerts') {
    return NextResponse.json([
      { id: 'a1', alert_type: 'fuel_efficiency', severity: 'high', message: 'อัตราสิ้นเปลืองน้ำมันของทะเบียน 5หร1234 ลดลง 22% ในเดือนนี้ (3.5 กม./ลิตร เทียบกับปกติ 4.5 กม./ลิตร)', is_resolved: false, created_at: new Date().toISOString(), truck: { plate_number: '5หร1234' } },
      { id: 'a2', alert_type: 'predictive_maintenance', severity: 'medium', message: 'รถทะเบียน 70-9012 BKK ใกล้ถึงระยะ 50,000 กม. ควรจองคิวเปลี่ยนน้ำมันเกียร์และตรวจสอบเบรค', is_resolved: false, created_at: new Date().toISOString(), truck: { plate_number: '70-9012 BKK' } }
    ]);
  }

  // 4. Trucks List
  if (route === 'trucks') {
    return NextResponse.json(db.getTrucks());
  }

  // 5. Truck Details (e.g. trucks/t1)
  if (path[0] === 'trucks' && path[1]) {
    const id = path[1];
    const truck = db.getTruckById(id);
    if (!truck) return NextResponse.json({ error: 'Truck not found' }, { status: 404 });

    const expenses = db.getExpenses();
    const jobs = db.getJobs().filter(j => j.truck_id === id);
    const fuel = expenses.fuel.filter(f => f.truck_id === id);
    const maintenance = expenses.maintenance.filter(m => m.truck_id === id);

    return NextResponse.json({
      ...truck,
      gpsDevice: { provider: 'tracksolid', device_imei: '860432049876541', status: 'active' },
      alerts: [],
      jobs,
      fuelExpenses: fuel,
      maintenanceExpenses: maintenance
    });
  }

  // 6. Drivers List
  if (route === 'drivers') {
    return NextResponse.json(db.getDrivers());
  }

  // 7. Driver Details (e.g. drivers/d1)
  if (path[0] === 'drivers' && path[1]) {
    const id = path[1];
    const driver = db.getDriverById(id);
    if (!driver) return NextResponse.json({ error: 'Driver not found' }, { status: 404 });

    const expenses = db.getExpenses();
    const jobs = db.getJobs().filter(j => j.driver_id === id);
    const fuel = expenses.fuel.filter(f => f.driver_id === id);
    const payroll = expenses.payroll.filter(p => p.driver_id === id);

    return NextResponse.json({
      ...driver,
      user: { email: driver.name.replace(/\s+/g, '').toLowerCase() + '@company.com' },
      jobs,
      fuelExpenses: fuel,
      payrollExpenses: payroll,
      alerts: []
    });
  }

  // 8. Jobs List
  if (route === 'jobs') {
    return NextResponse.json(db.getJobs());
  }

  // 9. Expenses List
  if (route === 'expenses') {
    return NextResponse.json(db.getExpenses());
  }

  return NextResponse.json({ error: 'Endpoint not found' }, { status: 404 });
}

// --------------------------------------------------------------------
// POST Route Handler
// --------------------------------------------------------------------
export async function POST(req: NextRequest, { params }: { params: Promise<{ path?: string[] }> }) {
  const { path = [] } = await params;
  const route = path.join('/');
  const body = await getJson(req);

  // Auth mock login
  if (route === 'auth/login') {
    return NextResponse.json({
      access_token: 'mock_jwt_token_cloudflare',
      user: { email: body.email || 'owner@company.com', role: 'owner' }
    });
  }

  // Add Truck
  if (route === 'trucks') {
    const newTruck = db.addTruck({
      plate_number: body.plate_number,
      truck_type: body.truck_type,
      brand: body.brand,
      model: body.model,
      year: parseInt(body.year) || new Date().getFullYear(),
      current_mileage: parseInt(body.current_mileage) || 0,
      status: body.status || 'active',
      insurance_expiry: body.insurance_expiry || '',
      tax_expiry: body.tax_expiry || ''
    });
    return NextResponse.json(newTruck);
  }

  // Add Driver
  if (route === 'drivers') {
    const newDriver = db.addDriver({
      name: body.name,
      phone: body.phone,
      line_user_id: body.line_user_id || '',
      salary: parseFloat(body.salary) || 0,
      per_trip_fee: parseFloat(body.per_trip_fee) || 0,
      overtime_rate: parseFloat(body.overtime_rate) || 0,
      status: body.status || 'active'
    });
    return NextResponse.json(newDriver);
  }

  // Add Job (Supports Google Maps distance/fuel calculations)
  if (route === 'jobs') {
    // Estimations standard
    const revenue = parseFloat(body.revenue) || 0;
    const newJob = db.addJob({
      truck_id: body.truck_id,
      driver_id: body.driver_id,
      customer_name: body.customer_name,
      pickup_location: body.pickup_location,
      dropoff_location: body.dropoff_location,
      start_date: body.start_date || new Date().toISOString(),
      end_date: body.end_date || new Date(Date.now() + 6*3600*1000).toISOString(),
      revenue: revenue,
      status: body.status || 'pending'
    });
    return NextResponse.json(newJob);
  }

  // Add Fuel Expense
  if (route === 'expenses/fuel') {
    const exp = db.addFuelExpense({
      truck_id: body.truck_id,
      driver_id: body.driver_id,
      job_id: body.job_id || undefined,
      date: body.date || new Date().toISOString().split('T')[0],
      liters: parseFloat(body.liters) || 0,
      amount: parseFloat(body.amount) || 0,
      receipt_image_url: body.receipt_image_url || '/mock-receipt.jpg',
      ocr_status: body.ocr_status || 'processed'
    });
    return NextResponse.json(exp);
  }

  // Add Maintenance Expense
  if (route === 'expenses/maintenance') {
    const exp = db.addMaintenanceExpense({
      truck_id: body.truck_id,
      date: body.date || new Date().toISOString().split('T')[0],
      category: body.category || 'general',
      amount: parseFloat(body.amount) || 0,
      description: body.description || ''
    });
    return NextResponse.json(exp);
  }

  // Add Payroll Expense
  if (route === 'expenses/payroll') {
    const exp = db.addPayrollExpense({
      driver_id: body.driver_id,
      period_start: body.period_start || '',
      period_end: body.period_end || '',
      base_salary: parseFloat(body.base_salary) || 0,
      overtime_hours: parseFloat(body.overtime_hours) || 0,
      overtime_amount: parseFloat(body.overtime_amount) || 0,
      trip_fees_amount: parseFloat(body.trip_fees_amount) || 0,
      bonus: parseFloat(body.bonus) || 0,
      total_amount: parseFloat(body.total_amount) || 0,
      status: body.status || 'pending',
      paid_at: body.paid_at || undefined
    });
    return NextResponse.json(exp);
  }

  // Add Other Expense
  if (route === 'expenses/other') {
    const exp = db.addOtherExpense({
      job_id: body.job_id || undefined,
      truck_id: body.truck_id || undefined,
      category: body.category || 'other',
      amount: parseFloat(body.amount) || 0,
      date: body.date || new Date().toISOString().split('T')[0],
      description: body.description || ''
    });
    return NextResponse.json(exp);
  }

  // Approve OCR Fuel Expense
  if (path[0] === 'expenses' && path[1] === 'approve-ocr' && path[2]) {
    const id = path[2];
    const exp = db.updateFuelExpense(id, {
      liters: parseFloat(body.liters),
      amount: parseFloat(body.amount),
      ocr_status: 'processed'
    });
    return NextResponse.json(exp || { message: 'OCR Approved' });
  }

  return NextResponse.json({ error: 'Endpoint not found' }, { status: 404 });
}

// --------------------------------------------------------------------
// PUT Route Handler
// --------------------------------------------------------------------
export async function PUT(req: NextRequest, { params }: { params: Promise<{ path?: string[] }> }) {
  const { path = [] } = await params;
  const body = await getJson(req);

  // Update Truck
  if (path[0] === 'trucks' && path[1]) {
    const updated = db.updateTruck(path[1], body);
    return NextResponse.json(updated);
  }

  // Update Driver
  if (path[0] === 'drivers' && path[1]) {
    const updated = db.updateDriver(path[1], body);
    return NextResponse.json(updated);
  }

  // Update Job
  if (path[0] === 'jobs' && path[1]) {
    const updated = db.updateJob(path[1], body);
    return NextResponse.json(updated);
  }

  // Resolve Alert
  if (path[0] === 'alerts' && path[1] === 'resolve' && path[2]) {
    return NextResponse.json({ message: 'Alert resolved' });
  }

  return NextResponse.json({ error: 'Endpoint not found' }, { status: 404 });
}

// --------------------------------------------------------------------
// DELETE Route Handler
// --------------------------------------------------------------------
export async function DELETE(req: NextRequest, { params }: { params: Promise<{ path?: string[] }> }) {
  const { path = [] } = await params;

  // Delete Truck
  if (path[0] === 'trucks' && path[1]) {
    db.deleteTruck(path[1]);
    return NextResponse.json({ message: 'Truck deleted' });
  }

  // Delete Driver
  if (path[0] === 'drivers' && path[1]) {
    db.deleteDriver(path[1]);
    return NextResponse.json({ message: 'Driver deleted' });
  }

  // Delete Job
  if (path[0] === 'jobs' && path[1]) {
    db.deleteJob(path[1]);
    return NextResponse.json({ message: 'Job deleted' });
  }

  return NextResponse.json({ error: 'Endpoint not found' }, { status: 404 });
}
