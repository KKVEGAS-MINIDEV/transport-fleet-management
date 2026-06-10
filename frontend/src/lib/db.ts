// Server-side In-memory Datastore for Cloudflare Pages (Serverless)
// This file acts as our database layer, holding state in the serverless instance's hot memory.

export interface Truck {
  id: string;
  plate_number: string;
  truck_type: string;
  brand: string;
  model: string;
  year: number;
  current_mileage: number;
  status: 'active' | 'maintenance' | 'inactive';
  insurance_expiry: string;
  tax_expiry: string;
}

export interface Driver {
  id: string;
  name: string;
  phone: string;
  line_user_id: string;
  salary: number;
  per_trip_fee: number;
  overtime_rate: number;
  status: 'active' | 'inactive';
  total_revenue?: number;
  total_expenses?: number;
  net_profit?: number;
  profit_margin?: number;
}

export interface Job {
  id: string;
  customer_name: string;
  pickup_location: string;
  dropoff_location: string;
  start_date: string;
  end_date: string;
  truck_id: string;
  driver_id: string;
  revenue: number;
  status: 'pending' | 'in_progress' | 'completed' | 'cancelled';
  expenses_total: number;
  net_profit: number;
  profit_margin: number;
}

export interface FuelExpense {
  id: string;
  truck_id: string;
  driver_id: string;
  job_id?: string;
  date: string;
  liters: number;
  amount: number;
  receipt_image_url: string;
  ocr_status: 'pending' | 'processed';
  ocr_raw_data?: any;
}

export interface MaintenanceExpense {
  id: string;
  truck_id: string;
  date: string;
  category: string;
  amount: number;
  description: string;
}

export interface PayrollExpense {
  id: string;
  driver_id: string;
  period_start: string;
  period_end: string;
  base_salary: number;
  overtime_hours: number;
  overtime_amount: number;
  trip_fees_amount: number;
  bonus: number;
  total_amount: number;
  status: 'pending' | 'paid';
  paid_at?: string;
}

export interface OtherExpense {
  id: string;
  job_id?: string;
  truck_id?: string;
  category: string;
  amount: number;
  date: string;
  description: string;
}

// Global variable to persist state in hot instances of Cloudflare Pages/Workers
const globalStore = globalThis as unknown as {
  trucks?: Truck[];
  drivers?: Driver[];
  jobs?: Job[];
  expenses?: {
    fuel: FuelExpense[];
    maintenance: MaintenanceExpense[];
    payroll: PayrollExpense[];
    other: OtherExpense[];
  };
  lineStates?: Record<string, { state: string; role: string; truckId?: string; expiresAt: number }>;
};

// Seed initial data if not already seeded
if (!globalStore.trucks) {
  globalStore.trucks = [
    { id: 't1', plate_number: '5หร1234', truck_type: '10-wheel Heavy Duty', brand: 'Isuzu', model: 'Giga 360', year: 2021, current_mileage: 245000, status: 'active', insurance_expiry: '2026-12-15', tax_expiry: '2026-11-20' },
    { id: 't2', plate_number: '70-5678 BKK', truck_type: '6-wheel Medium Duty', brand: 'Hino', model: 'Dominator 500', year: 2022, current_mileage: 112000, status: 'active', insurance_expiry: '2027-04-10', tax_expiry: '2026-09-30' },
    { id: 't3', plate_number: '70-9012 BKK', truck_type: '4-wheel Light Duty', brand: 'Isuzu', model: 'Elf NMR 130', year: 2023, current_mileage: 48000, status: 'maintenance', insurance_expiry: '2026-05-10', tax_expiry: '2027-03-12' },
  ];
}

if (!globalStore.drivers) {
  globalStore.drivers = [
    { id: 'd1', name: 'สมชาย ใจดี', phone: '081-234-5678', line_user_id: 'U_ceo_mock_user_12345', salary: 18000, per_trip_fee: 500, overtime_rate: 150, status: 'active' },
    { id: 'd2', name: 'สมศักดิ์ รักดี', phone: '089-876-5432', line_user_id: 'U_driver_mock_user_67890', salary: 16000, per_trip_fee: 450, overtime_rate: 120, status: 'active' },
    { id: 'd3', name: 'อนันต์ ปัญญา', phone: '086-789-0123', line_user_id: '', salary: 15000, per_trip_fee: 400, overtime_rate: 100, status: 'active' },
  ];
}

if (!globalStore.jobs) {
  globalStore.jobs = [
    { id: 'j1', customer_name: 'SCG Logistics', pickup_location: 'ท่าเรือกรุงเทพ (คลองเตย)', dropoff_location: 'คลังสินค้าอยุธยา', start_date: '2026-06-08T08:00:00Z', end_date: '2026-06-08T17:30:00Z', truck_id: 't1', driver_id: 'd1', revenue: 15000, status: 'completed', expenses_total: 4940, net_profit: 10060, profit_margin: 67 },
    { id: 'j2', customer_name: 'CP All Public Co.', pickup_location: 'ศูนย์กระจายสินค้าลาดกระบัง', dropoff_location: 'ศูนย์กระจายสินค้าชลบุรี', start_date: '2026-06-10T07:00:00Z', end_date: '2026-06-10T13:00:00Z', truck_id: 't2', driver_id: 'd2', revenue: 10500, status: 'in_progress', expenses_total: 3250, net_profit: 7250, profit_margin: 69 },
  ];
}

if (!globalStore.expenses) {
  globalStore.expenses = {
    fuel: [
      { id: 'fe1', truck_id: 't1', driver_id: 'd1', date: '2026-06-08', liters: 120.0, amount: 4200, receipt_image_url: '/mock-receipt.jpg', ocr_status: 'processed' },
      { id: 'fe2', truck_id: 't2', driver_id: 'd2', date: '2026-06-10', liters: 80.0, amount: 2800, receipt_image_url: '/mock-receipt.jpg', ocr_status: 'pending' },
    ],
    maintenance: [
      { id: 'me1', truck_id: 't1', date: '2026-05-25', category: 'engine', amount: 8500, description: 'เปลี่ยนน้ำมันเครื่องและไส้กรอง' },
      { id: 'me2', truck_id: 't3', date: '2026-06-05', category: 'tires', amount: 12000, description: 'เปลี่ยนยางล้อหน้า 2 เส้น' },
    ],
    payroll: [
      { id: 'pe1', driver_id: 'd1', period_start: '2026-05-01', period_end: '2026-05-31', base_salary: 18000, overtime_hours: 22.5, overtime_amount: 3375, trip_fees_amount: 8500, bonus: 1500, total_amount: 31375, status: 'paid', paid_at: '2026-05-31' }
    ],
    other: [
      { id: 'oe1', job_id: 'j1', truck_id: 't1', category: 'toll', amount: 240, date: '2026-06-08', description: 'ค่าทางด่วนพิเศษ' }
    ]
  };
}

if (!globalStore.lineStates) {
  globalStore.lineStates = {};
}

// Database helper functions
export const db = {
  getTrucks: () => globalStore.trucks || [],
  getTruckById: (id: string) => (globalStore.trucks || []).find(t => t.id === id),
  addTruck: (truck: Omit<Truck, 'id'>) => {
    const newTruck = { ...truck, id: 't_' + Date.now() };
    globalStore.trucks?.push(newTruck);
    return newTruck;
  },
  updateTruck: (id: string, data: Partial<Truck>) => {
    globalStore.trucks = (globalStore.trucks || []).map(t => t.id === id ? { ...t, ...data } : t);
    return db.getTruckById(id);
  },
  deleteTruck: (id: string) => {
    globalStore.trucks = (globalStore.trucks || []).filter(t => t.id !== id);
    return true;
  },

  getDrivers: () => {
    const drivers = globalStore.drivers || [];
    const jobs = globalStore.jobs || [];
    const fuel = globalStore.expenses?.fuel || [];
    const other = globalStore.expenses?.other || [];
    const payroll = globalStore.expenses?.payroll || [];

    // Calculate dynamic driver business metrics
    return drivers.map(d => {
      const driverJobs = jobs.filter(j => j.driver_id === d.id);
      const totalRevenue = driverJobs.reduce((sum, j) => sum + j.revenue, 0);
      
      const driverFuel = fuel.filter(f => f.driver_id === d.id).reduce((sum, f) => sum + f.amount, 0);
      const driverPayroll = payroll.filter(p => p.driver_id === d.id).reduce((sum, p) => sum + p.total_amount, 0);
      const totalExpenses = driverFuel + driverPayroll;
      const netProfit = totalRevenue - totalExpenses;
      const profitMargin = totalRevenue > 0 ? parseFloat(((netProfit / totalRevenue) * 100).toFixed(1)) : 0;

      return {
        ...d,
        total_revenue: totalRevenue,
        total_expenses: totalExpenses,
        net_profit: netProfit,
        profit_margin: profitMargin
      };
    });
  },
  getDriverById: (id: string) => {
    const all = db.getDrivers();
    return all.find(d => d.id === id);
  },
  addDriver: (driver: Omit<Driver, 'id'>) => {
    const newDriver = { ...driver, id: 'd_' + Date.now() };
    globalStore.drivers?.push(newDriver);
    return newDriver;
  },
  updateDriver: (id: string, data: Partial<Driver>) => {
    globalStore.drivers = (globalStore.drivers || []).map(d => d.id === id ? { ...d, ...data } : d);
    return db.getDriverById(id);
  },
  deleteDriver: (id: string) => {
    globalStore.drivers = (globalStore.drivers || []).filter(d => d.id !== id);
    return true;
  },

  getJobs: () => {
    const list = globalStore.jobs || [];
    return list.map(j => ({
      ...j,
      truck: db.getTruckById(j.truck_id),
      driver: db.getDriverById(j.driver_id)
    }));
  },
  getJobById: (id: string) => {
    const all = db.getJobs();
    return all.find(j => j.id === id);
  },
  addJob: (job: Omit<Job, 'id' | 'expenses_total' | 'net_profit' | 'profit_margin'>) => {
    const newJob: Job = {
      ...job,
      id: 'j_' + Date.now(),
      expenses_total: 0,
      net_profit: job.revenue,
      profit_margin: 100
    };
    globalStore.jobs?.push(newJob);
    return newJob;
  },
  updateJob: (id: string, data: Partial<Job>) => {
    globalStore.jobs = (globalStore.jobs || []).map(j => j.id === id ? { ...j, ...data } : j);
    return db.getJobById(id);
  },
  deleteJob: (id: string) => {
    globalStore.jobs = (globalStore.jobs || []).filter(j => j.id !== id);
    return true;
  },

  getExpenses: () => globalStore.expenses || { fuel: [], maintenance: [], payroll: [], other: [] },
  addFuelExpense: (exp: Omit<FuelExpense, 'id'>) => {
    const newExp = { ...exp, id: 'fe_' + Date.now() };
    globalStore.expenses?.fuel.push(newExp);
    return newExp;
  },
  addMaintenanceExpense: (exp: Omit<MaintenanceExpense, 'id'>) => {
    const newExp = { ...exp, id: 'me_' + Date.now() };
    globalStore.expenses?.maintenance.push(newExp);
    return newExp;
  },
  addPayrollExpense: (exp: Omit<PayrollExpense, 'id'>) => {
    const newExp = { ...exp, id: 'pe_' + Date.now() };
    globalStore.expenses?.payroll.push(newExp);
    return newExp;
  },
  addOtherExpense: (exp: Omit<OtherExpense, 'id'>) => {
    const newExp = { ...exp, id: 'oe_' + Date.now() };
    globalStore.expenses?.other.push(newExp);
    return newExp;
  },
  updateFuelExpense: (id: string, data: Partial<FuelExpense>) => {
    if (globalStore.expenses) {
      globalStore.expenses.fuel = globalStore.expenses.fuel.map(f => f.id === id ? { ...f, ...data } : f);
    }
    return (globalStore.expenses?.fuel || []).find(f => f.id === id);
  },

  // LINE Session Cache Simulation
  getLineState: (userId: string) => {
    const record = globalStore.lineStates?.[userId];
    if (!record) return { state: 'idle', role: 'unknown', truckId: undefined };
    
    // Check expiration (ttl 1 hour)
    if (Date.now() > record.expiresAt) {
      delete globalStore.lineStates?.[userId];
      return { state: 'idle', role: 'unknown', truckId: undefined };
    }
    return record;
  },
  setLineState: (userId: string, state: string, role: string, truckId?: string) => {
    if (globalStore.lineStates) {
      globalStore.lineStates[userId] = {
        state,
        role,
        truckId,
        expiresAt: Date.now() + 3600 * 1000 // 1 hour TTL
      };
    }
  }
};
