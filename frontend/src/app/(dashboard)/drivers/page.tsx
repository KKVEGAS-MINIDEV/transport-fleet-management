'use client';

import { useEffect, useState } from 'react';
import { Api } from '@/lib/api-client';
import { Users, Plus, ShieldAlert, Phone, Trash2, Edit, Award } from 'lucide-react';

export default function DriversPage() {
  const [drivers, setDrivers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingDriver, setEditingDriver] = useState<any>(null);

  // Form states
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('password123');
  const [lineId, setLineId] = useState('');
  const [salary, setSalary] = useState('15000');
  const [tripFee, setTripFee] = useState('400');
  const [otRate, setOtRate] = useState('120');
  const [status, setStatus] = useState('active');

  useEffect(() => {
    loadDrivers();
  }, []);

  const loadDrivers = async () => {
    try {
      const res = await Api.getDrivers();
      setDrivers(res);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setEditingDriver(null);
    setName('');
    setPhone('');
    setEmail('');
    setPassword('password123');
    setLineId('');
    setSalary('15000');
    setTripFee('400');
    setOtRate('120');
    setStatus('active');
    setShowForm(false);
  };

  const handleEdit = (driver: any) => {
    setEditingDriver(driver);
    setName(driver.name);
    setPhone(driver.phone);
    setEmail(driver.user?.email || (driver.name.toLowerCase().replace(' ', '') + '@company.com'));
    setPassword('');
    setLineId(driver.line_user_id || '');
    setSalary(String(driver.salary));
    setTripFee(String(driver.per_trip_fee));
    setOtRate(String(driver.overtime_rate));
    setStatus(driver.status);
    setShowForm(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      name,
      phone,
      email,
      password: password || 'password123',
      line_user_id: lineId || null,
      salary: parseFloat(salary),
      per_trip_fee: parseFloat(tripFee),
      overtime_rate: parseFloat(otRate),
      status,
    };

    try {
      if (editingDriver) {
        await Api.updateDriver(editingDriver.id, payload);
      } else {
        await Api.createDriver(payload);
      }
      loadDrivers();
      resetForm();
    } catch (err) {
      console.error(err);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('ต้องการลบข้อมูลพนักงานขับรถคนนี้ใช่ไหม?')) return;
    try {
      await Api.deleteDriver(id);
      loadDrivers();
    } catch (err) {
      console.error(err);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[500px]">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-emerald-500"></div>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold text-white tracking-tight">ข้อมูลและประวัติคนขับ</h2>
          <p className="text-slate-400 mt-1">บริหารจัดการพนักงานขับรถ อัตราเงินเดือน เบี้ยเลี้ยง และประเมินผลประสิทธิภาพการทำงาน</p>
        </div>
        <button
          onClick={() => { resetForm(); setShowForm(true); }}
          className="bg-emerald-500 hover:bg-emerald-600 text-white font-semibold py-2 px-4 rounded-lg text-sm flex items-center gap-2 shadow-lg shadow-emerald-500/10"
        >
          <Plus size={16} />
          เพิ่มคนขับรถใหม่
        </button>
      </div>

      {/* Driver Form Dialog */}
      {showForm && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 w-full max-w-lg shadow-xl text-left">
            <h3 className="text-lg font-bold text-white mb-4">
              {editingDriver ? 'แก้ไขข้อมูลพนักงานขับรถ' : 'บันทึกประวัติพนักงานขับรถใหม่'}
            </h3>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">ชื่อ-นามสกุล</label>
                  <input
                    type="text" required value={name} onChange={e => setName(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded p-2 text-sm text-white"
                    placeholder="สมชาย ใจดี"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">เบอร์โทรศัพท์</label>
                  <input
                    type="text" required value={phone} onChange={e => setPhone(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded p-2 text-sm text-white"
                    placeholder="081-234-5678"
                  />
                </div>
              </div>

              {!editingDriver && (
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">บัญชีผู้ใช้ (อีเมล)</label>
                    <input
                      type="email" required value={email} onChange={e => setEmail(e.target.value)}
                      className="w-full bg-slate-800 border border-slate-700 rounded p-2 text-sm text-white"
                      placeholder="driver@company.com"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">รหัสผ่าน</label>
                    <input
                      type="password" required value={password} onChange={e => setPassword(e.target.value)}
                      className="w-full bg-slate-800 border border-slate-700 rounded p-2 text-sm text-white"
                    />
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">LINE User ID (ระบุเพื่อผูก LINE OA)</label>
                  <input
                    type="text" value={lineId} onChange={e => setLineId(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded p-2 text-sm text-white"
                    placeholder="U12345..."
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">สถานะพนักงาน</label>
                  <select
                    value={status} onChange={e => setStatus(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded p-2 text-sm text-white"
                  >
                    <option value="active">ปกติ (Active)</option>
                    <option value="inactive">ลาพักงาน (Inactive)</option>
                    <option value="suspended">ระงับสัญญาณ (Suspended)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4 border-t border-slate-800/80 pt-4">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">เงินเดือนประจำ (บาท)</label>
                  <input
                    type="number" required value={salary} onChange={e => setSalary(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded p-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">เบี้ยเลี้ยง / ค่าเที่ยว (บาท)</label>
                  <input
                    type="number" required value={tripFee} onChange={e => setTripFee(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded p-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">ค่าล่วงเวลา / โอที (บาท/ชม.)</label>
                  <input
                    type="number" required value={otRate} onChange={e => setOtRate(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded p-2 text-sm text-white"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-800">
                <button
                  type="button" onClick={resetForm}
                  className="bg-slate-800 hover:bg-slate-700 text-slate-300 px-4 py-2 rounded text-sm"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  className="bg-emerald-500 hover:bg-emerald-600 text-white font-semibold px-4 py-2 rounded text-sm"
                >
                  {editingDriver ? 'บันทึกการแก้ไข' : 'บันทึกประวัติคนขับ'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Drivers List Card Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {drivers.map((driver) => (
          <div key={driver.id} className="glass-panel p-6 flex flex-col justify-between relative overflow-hidden group">
            {/* Top Row Card */}
            <div>
              <div className="flex items-center justify-between">
                <div className="bg-slate-800 p-2.5 rounded-xl text-slate-300">
                  <Users size={20} />
                </div>
                <span className={`px-2 py-0.5 rounded text-[10px] uppercase font-extrabold ${
                  driver.status === 'active' ? 'bg-emerald-500/10 text-emerald-400' :
                  driver.status === 'suspended' ? 'bg-rose-500/10 text-rose-400' :
                  'bg-slate-800 text-slate-400'
                }`}>
                  {driver.status === 'active' ? 'ปกติ' : driver.status === 'suspended' ? 'ระงับการขับ' : 'ลาพักงาน'}
                </span>
              </div>

              <div className="mt-4">
                <h4 className="font-bold text-white text-lg">{driver.name}</h4>
                <p className="text-xs text-slate-500 mt-1 flex items-center gap-1.5">
                  <Phone size={12} />
                  {driver.phone}
                </p>
                {driver.line_user_id && (
                  <p className="text-[10px] text-emerald-400 font-semibold mt-1">✓ เชื่อมโยง LINE OA แล้ว</p>
                )}
              </div>

              {/* Wage rates summary */}
              <div className="grid grid-cols-3 gap-2 mt-4 bg-slate-900/40 p-3 rounded-lg border border-slate-800/80 text-xs">
                <div>
                  <span className="text-[10px] text-slate-500 block">เงินเดือนประจำ</span>
                  <span className="font-bold text-slate-300">{driver.salary.toLocaleString()}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 block">เบี้ยเลี้ยงค่าเที่ยว</span>
                  <span className="font-bold text-slate-300">{driver.per_trip_fee}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 block">ค่าล่วงเวลา (OT)</span>
                  <span className="font-bold text-slate-300">{driver.overtime_rate}</span>
                </div>
              </div>
            </div>

            {/* Profit contribution block */}
            <div className="border-t border-slate-800/80 mt-6 pt-4">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-400 flex items-center gap-1">
                  <Award size={13} className="text-amber-500" />
                  กำไรสุทธิที่ทำเงินให้บริษัท:
                </span>
                <span className={`font-bold ${driver.net_profit >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {driver.net_profit.toLocaleString()} บาท
                </span>
              </div>
              <div className="flex items-center justify-between text-[10px] text-slate-500 mt-1.5">
                <span>รายได้ขนส่ง: {driver.total_revenue.toLocaleString()} บาท</span>
                <span>ส่วนต่างกำไร: {driver.profit_margin}%</span>
              </div>
            </div>

            {/* Edit / Delete overlay panel */}
            <div className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-2">
              <button
                onClick={() => handleEdit(driver)}
                className="bg-slate-800 text-slate-300 hover:text-emerald-400 p-1.5 rounded transition-all border border-slate-700"
                title="แก้ไขข้อมูล"
              >
                <Edit size={14} />
              </button>
              <button
                onClick={() => handleDelete(driver.id)}
                className="bg-slate-800 text-slate-300 hover:text-rose-400 p-1.5 rounded transition-all border border-slate-700"
                title="ลบพนักงาน"
              >
                <Trash2 size={14} />
              </button>
            </div>

          </div>
        ))}
      </div>

    </div>
  );
}
