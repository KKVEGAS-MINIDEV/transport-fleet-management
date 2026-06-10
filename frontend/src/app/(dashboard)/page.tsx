'use client';

import { useEffect, useState } from 'react';
import { Api } from '@/lib/api-client';
import { 
  DollarSign, 
  TrendingUp, 
  Truck, 
  Activity, 
  FileSpreadsheet,
  Wrench,
  Fuel,
  Briefcase,
  ArrowRight
} from 'lucide-react';
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  BarChart,
  Bar,
  Legend
} from 'recharts';

export default function ExecutiveDashboard() {
  const [metrics, setMetrics] = useState<any>(null);
  const [charts, setCharts] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // Individual Truck Inspection States
  const [trucksList, setTrucksList] = useState<any[]>([]);
  const [selectedTruckId, setSelectedTruckId] = useState<string>('');
  const [truckDetails, setTruckDetails] = useState<any>(null);
  const [loadingTruck, setLoadingTruck] = useState(false);

  useEffect(() => {
    async function loadData() {
      try {
        const [mRes, cRes, tRes] = await Promise.all([
          Api.getMetrics(),
          Api.getCharts(),
          Api.getTrucks()
        ]);
        setMetrics(mRes);
        setCharts(cRes);
        setTrucksList(tRes);

        // Auto-select first truck if available
        if (tRes.length > 0) {
          setSelectedTruckId(tRes[0].id);
        }
      } catch (err) {
        console.error('Error loading dashboard data', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  // Fetch individual truck details whenever selected ID changes
  useEffect(() => {
    if (!selectedTruckId) return;

    async function fetchTruckInfo() {
      setLoadingTruck(true);
      try {
        const details = await Api.getTruck(selectedTruckId);
        setTruckDetails(details);
      } catch (err) {
        console.error('Error loading truck details', err);
      } finally {
        setLoadingTruck(false);
      }
    }
    fetchTruckInfo();
  }, [selectedTruckId]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[500px]">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-emerald-500"></div>
      </div>
    );
  }

  // Helper variables for inspected truck
  const lastMaintenance = truckDetails?.maintenanceExpenses?.[0] || null;
  const lastFuel = truckDetails?.fuelExpenses?.[0] || null;
  
  // Find current active job: status is 'in_progress' or latest 'pending'
  const activeJob = truckDetails?.jobs?.find((j: any) => j.status === 'in_progress') 
    || truckDetails?.jobs?.find((j: any) => j.status === 'pending') 
    || null;

  return (
    <div className="space-y-8 animate-fade-in">
      
      {/* Title & Stats Meta */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold text-white tracking-tight">แดชบอร์ดผู้บริหาร</h2>
          <p className="text-slate-400 mt-1">วิเคราะห์ข้อมูลการเงิน กำไรสุทธิ และรายงานการใช้งานรถวิ่งงานในระบบขนส่ง</p>
        </div>
        <div className="text-right text-xs text-slate-500">
          อัปเดตล่าสุด: {new Date().toLocaleTimeString()} น.
        </div>
      </div>

      {/* KPI Cards Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        
        {/* Revenue Card */}
        <div className="glass-panel p-6 flex items-start justify-between">
          <div>
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">รายได้ทั้งหมด (เดือนนี้)</span>
            <h3 className="text-2xl font-bold text-white mt-2">
              {metrics ? numberFormat(metrics.revenue_this_month) : '0'} บาท
            </h3>
            <p className="text-xs text-emerald-400 mt-2 flex items-center gap-1">
              <TrendingUp size={12} />
              วันนี้: +{metrics ? numberFormat(metrics.revenue_today) : '0'} บาท
            </p>
          </div>
          <div className="bg-emerald-500/10 p-3 rounded-lg text-emerald-400">
            <DollarSign size={20} />
          </div>
        </div>

        {/* Expenses Card */}
        <div className="glass-panel p-6 flex items-start justify-between">
          <div>
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">รายจ่ายสะสม (เดือนนี้)</span>
            <h3 className="text-2xl font-bold text-white mt-2">
              {metrics ? numberFormat(metrics.expenses_this_month) : '0'} บาท
            </h3>
            <p className="text-xs text-slate-400 mt-2">
              วันนี้: {metrics ? numberFormat(metrics.expenses_today) : '0'} บาท
            </p>
          </div>
          <div className="bg-rose-500/10 p-3 rounded-lg text-rose-400">
            <TrendingUp size={20} className="rotate-180" />
          </div>
        </div>

        {/* Net Profit Card */}
        <div className="glass-panel p-6 flex items-start justify-between border-l-4 border-emerald-500">
          <div>
            <span className="text-xs font-semibold text-emerald-400 uppercase tracking-wider">กำไรสุทธิทั้งหมด</span>
            <h3 className="text-3xl font-extrabold text-white mt-2">
              {metrics ? numberFormat(metrics.net_profit) : '0'} บาท
            </h3>
            <p className="text-xs text-slate-400 mt-2">
              คิดเป็นอัตรากำไร: {metrics ? Math.round((metrics.net_profit / metrics.revenue_this_month) * 100) : '0'}%
            </p>
          </div>
          <div className="bg-emerald-500/10 p-3 rounded-lg text-emerald-400">
            <DollarSign size={20} />
          </div>
        </div>

        {/* Utilization Card */}
        <div className="glass-panel p-6 flex items-start justify-between">
          <div>
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">อัตราการใช้งานรถวิ่งงาน</span>
            <h3 className="text-2xl font-bold text-white mt-2">
              {metrics ? metrics.fleet_utilization_percent : '0'}%
            </h3>
            <p className="text-xs text-slate-400 mt-2 flex items-center gap-1">
              <Activity size={12} className="text-emerald-400" />
              อัตราประหยัดเชื้อเพลิงเฉลี่ย: {metrics ? metrics.average_fuel_efficiency_kml : '0'} กม./ลิตร
            </p>
          </div>
          <div className="bg-amber-500/10 p-3 rounded-lg text-amber-400">
            <Truck size={20} />
          </div>
        </div>

      </div>

      {/* INTERACTIVE TRUCK LOOKUP SECTION */}
      <div className="glass-panel p-6 border border-slate-800">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6 pb-4 border-b border-slate-800/80">
          <div className="flex items-center gap-2">
            <Truck className="text-emerald-400 animate-pulse" size={20} />
            <h3 className="font-bold text-white text-base">ระบบตรวจสอบและค้นหาข้อมูลตัวรถรายคัน</h3>
          </div>
          <div className="flex items-center gap-3 w-full md:w-80">
            <span className="text-xs text-slate-400 shrink-0 font-medium">ค้นหาทะเบียนรถ:</span>
            <select
              value={selectedTruckId}
              onChange={(e) => setSelectedTruckId(e.target.value)}
              className="w-full bg-slate-900 border border-slate-800 rounded-lg p-2 text-xs text-white focus:outline-none focus:border-emerald-500 font-semibold cursor-pointer"
            >
              <option value="" disabled>-- เลือกทะเบียนรถยนต์ --</option>
              {trucksList.map(t => (
                <option key={t.id} value={t.id}>{t.plate_number} ({t.brand} {t.model})</option>
              ))}
            </select>
          </div>
        </div>

        {loadingTruck ? (
          <div className="flex items-center justify-center py-12">
            <span className="inline-block w-6 h-6 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin"></span>
          </div>
        ) : truckDetails ? (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 text-sm">
            
            {/* 1. Current Mileage Card */}
            <div className="bg-slate-900/50 p-4 rounded-xl border border-slate-800 flex flex-col justify-between">
              <div>
                <span className="text-xs text-slate-500 font-semibold block">เลขไมล์สะสมปัจจุบัน</span>
                <span className="text-xl font-extrabold text-white mt-1.5 inline-block font-mono">
                  {truckDetails.current_mileage.toLocaleString()} กม.
                </span>
              </div>
              <div className="text-[10px] text-slate-500 mt-4 border-t border-slate-800/60 pt-2">
                ประเภทรถ: {truckDetails.truck_type}
              </div>
            </div>

            {/* 2. Last Maintenance Card */}
            <div className="bg-slate-900/50 p-4 rounded-xl border border-slate-800 flex flex-col justify-between">
              <div>
                <span className="text-xs text-slate-500 font-semibold flex items-center gap-1">
                  <Wrench size={13} className="text-rose-400" />
                  ประวัติซ่อมบำรุงล่าสุด
                </span>
                
                {lastMaintenance ? (
                  <div className="mt-2.5 space-y-1">
                    <p className="text-white font-bold text-xs uppercase">{lastMaintenance.category}</p>
                    <p className="text-slate-400 text-xs line-clamp-1">{lastMaintenance.description}</p>
                  </div>
                ) : (
                  <p className="text-slate-500 text-xs mt-3">ไม่มีบันทึกการซ่อมแซม</p>
                )}
              </div>
              
              <div className="text-[10px] text-slate-500 mt-4 border-t border-slate-800/60 pt-2 flex items-center justify-between">
                <span>{lastMaintenance ? new Date(lastMaintenance.date).toLocaleDateString() : 'N/A'}</span>
                <span className="font-semibold text-rose-400">
                  {lastMaintenance ? lastMaintenance.amount.toLocaleString() + ' บาท' : ''}
                </span>
              </div>
            </div>

            {/* 3. Last Fuel Refill Card */}
            <div className="bg-slate-900/50 p-4 rounded-xl border border-slate-800 flex flex-col justify-between">
              <div>
                <span className="text-xs text-slate-500 font-semibold flex items-center gap-1">
                  <Fuel size={13} className="text-emerald-400" />
                  รายการเติมน้ำมันล่าสุด
                </span>

                {lastFuel ? (
                  <div className="mt-2.5 space-y-1">
                    <p className="text-white font-bold text-xs">{lastFuel.liters} ลิตร</p>
                    <p className="text-slate-400 text-xs">สถานะ: {lastFuel.ocr_status === 'processed' ? '✓ บันทึกสำเร็จ' : 'รอตรวจสอบ'}</p>
                  </div>
                ) : (
                  <p className="text-slate-500 text-xs mt-3">ไม่มีบันทึกเติมน้ำมัน</p>
                )}
              </div>

              <div className="text-[10px] text-slate-500 mt-4 border-t border-slate-800/60 pt-2 flex items-center justify-between">
                <span>{lastFuel ? new Date(lastFuel.date).toLocaleDateString() : 'N/A'}</span>
                <span className="font-semibold text-emerald-400">
                  {lastFuel ? lastFuel.amount.toLocaleString() + ' บาท' : ''}
                </span>
              </div>
            </div>

            {/* 4. Active Job Card */}
            <div className="bg-slate-900/50 p-4 rounded-xl border border-slate-800 flex flex-col justify-between">
              <div>
                <span className="text-xs text-slate-500 font-semibold flex items-center gap-1">
                  <Briefcase size={13} className="text-amber-500" />
                  งานที่กำลังวิ่งอยู่ปัจจุบัน
                </span>

                {activeJob ? (
                  <div className="mt-2.5 space-y-1">
                    <p className="text-white font-bold text-xs line-clamp-1">{activeJob.customer_name}</p>
                    <p className="text-[10px] text-slate-400 flex items-center gap-1">
                      <span>{activeJob.pickup_location}</span>
                      <span>➔</span>
                      <span>{activeJob.dropoff_location}</span>
                    </p>
                  </div>
                ) : (
                  <p className="text-emerald-500 text-xs font-semibold mt-3">✓ รถคันนี้กำลังว่างงาน (ว่าง)</p>
                )}
              </div>

              <div className="text-[10px] text-slate-500 mt-4 border-t border-slate-800/60 pt-2 flex items-center justify-between">
                <span>{activeJob ? 'ค่าจ้างขนส่ง' : 'สถานะรถ'}</span>
                <span className="font-semibold text-white">
                  {activeJob ? activeJob.revenue.toLocaleString() + ' บาท' : 'พร้อมรับงาน'}
                </span>
              </div>
            </div>

          </div>
        ) : (
          <div className="text-center text-slate-500 text-xs py-4">ไม่พบข้อมูลตัวรถ</div>
        )}
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Monthly Revenue Chart */}
        <div className="glass-panel p-6">
          <h4 className="font-bold text-white mb-6">แนวโน้มรายได้รวม (ย้อนหลัง 6 เดือน)</h4>
          <div className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={charts?.monthly_revenue || []} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.3} />
                <XAxis dataKey="month" stroke="#94a3b8" fontSize={11} />
                <YAxis stroke="#94a3b8" fontSize={11} />
                <Tooltip contentStyle={{ backgroundColor: '#1e293b', borderColor: '#334155', color: '#f8fafc' }} />
                <Area type="monotone" dataKey="revenue" stroke="#10b981" strokeWidth={2} fillOpacity={1} fill="url(#colorRevenue)" name="รายได้ (บาท)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Fuel Spending vs Distance */}
        <div className="glass-panel p-6">
          <h4 className="font-bold text-white mb-6">เปรียบเทียบ ค่าน้ำมัน และ ระยะทางวิ่งสะสมของรถ</h4>
          <div className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts?.fuel_trend || []} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.3} />
                <XAxis dataKey="month" stroke="#94a3b8" fontSize={11} />
                <YAxis stroke="#94a3b8" fontSize={11} />
                <Tooltip contentStyle={{ backgroundColor: '#1e293b', borderColor: '#334155', color: '#f8fafc' }} />
                <Legend verticalAlign="top" height={36} iconType="circle" />
                <Bar dataKey="spending" fill="#f59e0b" name="ค่าน้ำมันสะสม (บาท)" radius={[4, 4, 0, 0]} />
                <Bar dataKey="distance_km" fill="#10b981" name="ระยะทางวิ่ง (กิโลเมตร)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

      </div>

      {/* Tables Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Truck Profitability Rankings */}
        <div className="glass-panel p-6">
          <h4 className="font-bold text-white mb-4">จัดอันดับรถทำกำไรสูงสุด (Net Profit Contribution)</h4>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400 font-semibold">
                  <th className="py-3">ทะเบียนรถ</th>
                  <th className="py-3 text-right">รายได้ทั้งหมด</th>
                  <th className="py-3 text-right">กำไรสุทธิสะสม</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/40">
                {metrics?.profit_by_truck.map((truck: any) => (
                  <tr key={truck.id} className="hover:bg-slate-800/20 transition-colors">
                    <td className="py-3.5 font-medium text-slate-200">{truck.plate_number}</td>
                    <td className="py-3.5 text-right text-slate-400">{numberFormat(truck.revenue)} บาท</td>
                    <td className="py-3.5 text-right font-semibold text-emerald-400">
                      {numberFormat(truck.profit)} บาท
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Driver Performance Rankings */}
        <div className="glass-panel p-6">
          <h4 className="font-bold text-white mb-4">จัดอันดับคนขับที่ทำกำไรสุทธิสูงสุด</h4>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400 font-semibold">
                  <th className="py-3">ชื่อคนขับรถ</th>
                  <th className="py-3 text-right">รายได้ที่รับงาน</th>
                  <th className="py-3 text-right">กำไรที่สร้างให้บริษัท</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/40">
                {metrics?.profit_by_driver.map((driver: any) => (
                  <tr key={driver.id} className="hover:bg-slate-800/20 transition-colors">
                    <td className="py-3.5 font-medium text-slate-200">{driver.name}</td>
                    <td className="py-3.5 text-right text-slate-400">{numberFormat(driver.revenue)} บาท</td>
                    <td className="py-3.5 text-right font-semibold text-emerald-400">
                      {numberFormat(driver.profit)} บาท
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

      </div>

    </div>
  );
}

// Format number utility
function numberFormat(val: number): string {
  return new Intl.NumberFormat().format(val);
}
