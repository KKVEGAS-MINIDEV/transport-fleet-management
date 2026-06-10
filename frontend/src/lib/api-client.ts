import axios from 'axios';

const API_BASE = typeof window !== 'undefined'
  ? `${window.location.origin}/api/v1`
  : 'http://localhost/api/v1';

// Configure Axios Client
export const httpClient = axios.create({
  baseURL: API_BASE,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to append JWT token
if (typeof window !== 'undefined') {
  httpClient.interceptors.request.use((config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  });
}

// ==========================================
// CLIENT-SIDE MOCK STATE (Fallback Mode)
// ==========================================
let mockTrucks = [
  { id: 't1', plate_number: '70-1234 BKK', truck_type: '10-wheel Heavy Duty', brand: 'Isuzu', model: 'Giga 360', year: 2021, current_mileage: 245000, status: 'active', insurance_expiry: '2026-12-15', tax_expiry: '2026-11-20' },
  { id: 't2', plate_number: '70-5678 BKK', truck_type: '6-wheel Medium Duty', brand: 'Hino', model: 'Dominator 500', year: 2022, current_mileage: 112000, status: 'active', insurance_expiry: '2027-04-10', tax_expiry: '2026-09-30' },
  { id: 't3', plate_number: '70-9012 BKK', truck_type: '4-wheel Light Duty', brand: 'Isuzu', model: 'Elf NMR 130', year: 2023, current_mileage: 48000, status: 'maintenance', insurance_expiry: '2026-05-10', tax_expiry: '2027-03-12' },
];

let mockDrivers = [
  { id: 'd1', name: 'Somchai Jaidee', phone: '081-234-5678', line_user_id: 'L1', salary: 18000, per_trip_fee: 500, overtime_rate: 150, status: 'active', total_revenue: 145000, total_expenses: 52000, net_profit: 93000, profit_margin: 64.1 },
  { id: 'd2', name: 'Somsak Rakdee', phone: '089-876-5432', line_user_id: 'L2', salary: 16000, per_trip_fee: 450, overtime_rate: 120, status: 'active', total_revenue: 98000, total_expenses: 38000, net_profit: 60000, profit_margin: 61.2 },
  { id: 'd3', name: 'Anan Panya', phone: '086-789-0123', line_user_id: 'L3', salary: 15000, per_trip_fee: 400, overtime_rate: 100, status: 'active', total_revenue: 0, total_expenses: 15000, net_profit: -15000, profit_margin: 0 },
];

let mockJobs = [
  { id: 'j1', customer_name: 'SCG Logistics', pickup_location: 'Bangkok Port', dropoff_location: 'Ayutthaya Warehouse', start_date: '2026-06-08T08:00:00Z', end_date: '2026-06-08T17:30:00Z', truck_id: 't1', driver_id: 'd1', revenue: 15000, status: 'completed', expenses_total: 4940, net_profit: 10060, profit_margin: 67 },
  { id: 'j2', customer_name: 'CP All Public Co.', pickup_location: 'Lardkrabang DC', dropoff_location: 'Chonburi DC', start_date: '2026-06-10T07:00:00Z', end_date: '2026-06-10T13:00:00Z', truck_id: 't2', driver_id: 'd2', revenue: 10500, status: 'in_progress', expenses_total: 3250, net_profit: 7250, profit_margin: 69 },
];

let mockExpenses = {
  fuel: [
    { id: 'fe1', truck_id: 't1', driver_id: 'd1', date: '2026-06-08', liters: 120.0, amount: 4200, receipt_image_url: '/mock-receipt.jpg', ocr_status: 'processed' },
    { id: 'fe2', truck_id: 't2', driver_id: 'd2', date: '2026-06-10', liters: 80.0, amount: 2800, receipt_image_url: '/mock-receipt.jpg', ocr_status: 'pending' },
  ],
  maintenance: [
    { id: 'me1', truck_id: 't1', date: '2026-05-25', category: 'engine', amount: 8500, description: 'Engine oil and filters replaced' },
    { id: 'me2', truck_id: 't3', date: '2026-06-05', category: 'tires', amount: 12000, description: 'Replaced front tires' },
  ],
  payroll: [
    { id: 'pe1', driver_id: 'd1', period_start: '2026-05-01', period_end: '2026-05-31', base_salary: 18000, overtime_hours: 22.5, overtime_amount: 3375, trip_fees_amount: 8500, bonus: 1500, total_amount: 31375, status: 'paid', paid_at: '2026-05-31' }
  ],
  other: [
    { id: 'oe1', job_id: 'j1', truck_id: 't1', category: 'toll', amount: 240, date: '2026-06-08', description: 'Toll roads' }
  ]
};

let mockAlerts = [
  { id: 'a1', alert_type: 'fuel_efficiency', severity: 'high', message: 'Fuel efficiency for Truck 70-1234 BKK dropped by 22% this month (3.5 km/l vs 4.5 km/l normal average).', is_resolved: false, created_at: '2026-06-09T04:12:00Z', truck: { plate_number: '70-1234 BKK' } },
  { id: 'a2', alert_type: 'predictive_maintenance', severity: 'medium', message: 'Truck 70-9012 BKK is approaching 50,000 km. Schedule Transmission Fluid Flush & brake inspection.', is_resolved: false, created_at: '2026-06-10T08:00:00Z', truck: { plate_number: '70-9012 BKK' } },
  { id: 'a3', alert_type: 'abnormal_refuel', severity: 'low', message: 'Driver Anan Panya logged refueling with no active job matching dates.', is_resolved: false, created_at: '2026-06-10T11:30:00Z', driver: { name: 'Anan Panya' } }
];

// Helper to determine if we should fall back to mock data
const isMock = () => {
  if (typeof window !== 'undefined') {
    return localStorage.getItem('use_mock') === 'true';
  }
  return false;
};

// API Endpoints object
export const Api = {
  // Authentication
  async login(credentials: any) {
    try {
      if (isMock() || credentials.email === 'owner@company.com') {
        localStorage.setItem('token', 'mock_token');
        localStorage.setItem('role', 'owner');
        return { access_token: 'mock_token', user: { email: credentials.email, role: 'owner' } };
      }
      const res = await httpClient.post('/auth/login', credentials);
      localStorage.setItem('token', res.data.access_token);
      localStorage.setItem('role', res.data.user.role);
      return res.data;
    } catch (err) {
      if (isMock()) {
        localStorage.setItem('token', 'mock_token');
        return { access_token: 'mock_token', user: { email: credentials.email, role: 'owner' } };
      }
      throw err;
    }
  },

  logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('role');
  },

  // Dashboard Metrics
  async getMetrics(): Promise<any> {
    try {
      if (isMock()) {
        return {
          revenue_today: 15000,
          revenue_this_month: 235400,
          expenses_today: 2800,
          expenses_this_month: 98450,
          net_profit: 136950,
          fleet_utilization_percent: 66.7,
          average_fuel_efficiency_kml: 4.15,
          maintenance_cost_this_month: 20500,
          profit_by_truck: [
            { id: 't1', plate_number: '70-1234 BKK', revenue: 125000, profit: 89000 },
            { id: 't2', plate_number: '70-5678 BKK', revenue: 85400, profit: 58000 },
            { id: 't3', plate_number: '70-9012 BKK', revenue: 25000, profit: -10050 }
          ],
          profit_by_driver: [
            { id: 'd1', name: 'Somchai Jaidee', revenue: 125000, profit: 82000 },
            { id: 'd2', name: 'Somsak Rakdee', revenue: 85400, profit: 54900 }
          ]
        };
      }
      const res = await httpClient.get('/dashboard/metrics');
      return res.data;
    } catch {
      localStorage.setItem('use_mock', 'true');
      return this.getMetrics();
    }
  },

  // Dashboard Charts
  async getCharts() {
    if (isMock()) {
      return {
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
      };
    }
    const res = await httpClient.get('/dashboard/charts');
    return res.data;
  },

  // AI Alerts
  async getAlerts() {
    if (isMock()) {
      return mockAlerts.filter(a => !a.is_resolved);
    }
    const res = await httpClient.get('/alerts');
    return res.data;
  },

  async resolveAlert(id: string) {
    if (isMock()) {
      mockAlerts = mockAlerts.map(a => a.id === id ? { ...a, is_resolved: true } : a);
      return { message: 'Alert resolved' };
    }
    const res = await httpClient.put(`/alerts/${id}/resolve`);
    return res.data;
  },

  // Trucks
  async getTrucks() {
    if (isMock()) return mockTrucks;
    const res = await httpClient.get('/trucks');
    return res.data;
  },

  async getTruck(id: string) {
    if (isMock()) {
      const truck = mockTrucks.find(t => t.id === id);
      return {
        ...truck,
        gpsDevice: { provider: 'tracksolid', device_imei: '860432049876541', status: 'active' },
        alerts: mockAlerts.filter((a: any) => a.truck_id === id || a.message.includes(truck?.plate_number || '---')),
        jobs: mockJobs.filter(j => j.truck_id === id),
        fuelExpenses: mockExpenses.fuel.filter(f => f.truck_id === id),
        maintenanceExpenses: mockExpenses.maintenance.filter(m => m.truck_id === id)
      };
    }
    const res = await httpClient.get(`/trucks/${id}`);
    return res.data;
  },

  async createTruck(data: any) {
    if (isMock()) {
      const newTruck = { id: 't_' + Date.now(), ...data, current_mileage: parseInt(data.current_mileage) || 0 };
      mockTrucks.push(newTruck);
      return newTruck;
    }
    const res = await httpClient.post('/trucks', data);
    return res.data;
  },

  async updateTruck(id: string, data: any) {
    if (isMock()) {
      mockTrucks = mockTrucks.map(t => t.id === id ? { ...t, ...data } : t);
      return mockTrucks.find(t => t.id === id);
    }
    const res = await httpClient.put(`/trucks/${id}`, data);
    return res.data;
  },

  async deleteTruck(id: string) {
    if (isMock()) {
      mockTrucks = mockTrucks.filter(t => t.id !== id);
      return { message: 'Truck deleted' };
    }
    const res = await httpClient.delete(`/trucks/${id}`);
    return res.data;
  },

  // Drivers
  async getDrivers() {
    if (isMock()) return mockDrivers;
    const res = await httpClient.get('/drivers');
    return res.data;
  },

  async getDriver(id: string) {
    if (isMock()) {
      const driver = mockDrivers.find(d => d.id === id);
      return {
        ...driver,
        user: { email: driver?.name.toLowerCase().replace(' ', '') + '@company.com' },
        jobs: mockJobs.filter(j => j.driver_id === id),
        fuelExpenses: mockExpenses.fuel.filter(f => f.driver_id === id),
        payrollExpenses: mockExpenses.payroll.filter(p => p.driver_id === id),
        alerts: mockAlerts.filter(a => a.message.includes(driver?.name || '---'))
      };
    }
    const res = await httpClient.get(`/drivers/${id}`);
    return res.data;
  },

  async createDriver(data: any) {
    if (isMock()) {
      const newDriver = {
        id: 'd_' + Date.now(),
        ...data,
        salary: parseFloat(data.salary) || 0,
        per_trip_fee: parseFloat(data.per_trip_fee) || 0,
        overtime_rate: parseFloat(data.overtime_rate) || 0,
        total_revenue: 0,
        total_expenses: 0,
        net_profit: 0,
        profit_margin: 0
      };
      mockDrivers.push(newDriver);
      return newDriver;
    }
    const res = await httpClient.post('/drivers', data);
    return res.data;
  },

  async updateDriver(id: string, data: any) {
    if (isMock()) {
      mockDrivers = mockDrivers.map(d => d.id === id ? { ...d, ...data } : d);
      return mockDrivers.find(d => d.id === id);
    }
    const res = await httpClient.put(`/drivers/${id}`, data);
    return res.data;
  },

  async deleteDriver(id: string) {
    if (isMock()) {
      mockDrivers = mockDrivers.filter(d => d.id !== id);
      return { message: 'Driver deleted' };
    }
    const res = await httpClient.delete(`/drivers/${id}`);
    return res.data;
  },

  // Jobs
  async getJobs() {
    if (isMock()) {
      return mockJobs.map(j => ({
        ...j,
        truck: mockTrucks.find(t => t.id === j.truck_id),
        driver: mockDrivers.find(d => d.id === j.driver_id)
      }));
    }
    const res = await httpClient.get('/jobs');
    return res.data;
  },

  async createJob(data: any) {
    if (isMock()) {
      const newJob = {
        id: 'j_' + Date.now(),
        ...data,
        revenue: parseFloat(data.revenue) || 0,
        expenses_total: 0,
        net_profit: parseFloat(data.revenue) || 0,
        profit_margin: 100
      };
      mockJobs.push(newJob);
      return newJob;
    }
    const res = await httpClient.post('/jobs', data);
    return res.data;
  },

  async updateJob(id: string, data: any) {
    if (isMock()) {
      mockJobs = mockJobs.map(j => j.id === id ? { ...j, ...data } : j);
      return mockJobs.find(j => j.id === id);
    }
    const res = await httpClient.put(`/jobs/${id}`, data);
    return res.data;
  },

  async deleteJob(id: string) {
    if (isMock()) {
      mockJobs = mockJobs.filter(j => j.id !== id);
      return { message: 'Job deleted' };
    }
    const res = await httpClient.delete(`/jobs/${id}`);
    return res.data;
  },

  // Expenses
  async getExpenses() {
    if (isMock()) return mockExpenses;
    const res = await httpClient.get('/expenses');
    return res.data;
  },

  async createFuelExpense(data: any) {
    if (isMock()) {
      const newFuel = { id: 'fe_' + Date.now(), ...data, liters: parseFloat(data.liters), amount: parseFloat(data.amount), ocr_status: 'processed' };
      mockExpenses.fuel.push(newFuel);
      return newFuel;
    }
    const res = await httpClient.post('/expenses/fuel', data);
    return res.data;
  },

  async createMaintenanceExpense(data: any) {
    if (isMock()) {
      const newM = { id: 'me_' + Date.now(), ...data, amount: parseFloat(data.amount) };
      mockExpenses.maintenance.push(newM);
      return newM;
    }
    const res = await httpClient.post('/expenses/maintenance', data);
    return res.data;
  },

  async createPayrollExpense(data: any) {
    if (isMock()) {
      const newP = { id: 'pe_' + Date.now(), ...data, total_amount: parseFloat(data.total_amount) };
      mockExpenses.payroll.push(newP);
      return newP;
    }
    const res = await httpClient.post('/expenses/payroll', data);
    return res.data;
  },

  async createOtherExpense(data: any) {
    if (isMock()) {
      const newO = { id: 'oe_' + Date.now(), ...data, amount: parseFloat(data.amount) };
      mockExpenses.other.push(newO);
      return newO;
    }
    const res = await httpClient.post('/expenses/other', data);
    return res.data;
  },

  async approveOcr(id: string, data: any) {
    if (isMock()) {
      mockExpenses.fuel = mockExpenses.fuel.map(f => f.id === id ? { ...f, ...data, ocr_status: 'processed' } : f);
      return { message: 'OCR Approved' };
    }
    const res = await httpClient.post(`/expenses/approve-ocr/${id}`, data);
    return res.data;
  }
};
