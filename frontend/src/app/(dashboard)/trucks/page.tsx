'use client';

import { useEffect, useState } from 'react';
import { Api } from '@/lib/api-client';
import { Truck, Plus, ShieldAlert, Calendar, Trash2, Edit } from 'lucide-react';

export default function FleetPage() {
  const [trucks, setTrucks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingTruck, setEditingTruck] = useState<any>(null);
  
  // Form fields
  const [plate, setPlate] = useState('');
  const [type, setType] = useState('รถบรรทุก 10 ล้อ ขนาดใหญ่');
  const [brand, setBrand] = useState('');
  const [model, setModel] = useState('');
  const [year, setYear] = useState('2022');
  const [mileage, setMileage] = useState('0');
  const [status, setStatus] = useState('active');
  const [insExpiry, setInsExpiry] = useState('');
  const [taxExpiry, setTaxExpiry] = useState('');

  useEffect(() => {
    loadTrucks();
  }, []);

  const loadTrucks = async () => {
    try {
      const res = await Api.getTrucks();
      setTrucks(res);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setEditingTruck(null);
    setPlate('');
    setBrand('');
    setModel('');
    setYear('2022');
    setMileage('0');
    setStatus('active');
    setInsExpiry('');
    setTaxExpiry('');
    setShowForm(false);
  };

  const handleEdit = (truck: any) => {
    setEditingTruck(truck);
    setPlate(truck.plate_number);
    setType(truck.truck_type);
    setBrand(truck.brand);
    setModel(truck.model);
    setYear(String(truck.year));
    setMileage(String(truck.current_mileage));
    setStatus(truck.status);
    setInsExpiry(truck.insurance_expiry);
    setTaxExpiry(truck.tax_expiry);
    setShowForm(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      plate_number: plate,
      truck_type: type,
      brand,
      model,
      year: parseInt(year),
      current_mileage: parseInt(mileage),
      status,
      insurance_expiry: insExpiry,
      tax_expiry: taxExpiry,
    };

    try {
      if (editingTruck) {
        await Api.updateTruck(editingTruck.id, payload);
      } else {
        await Api.createTruck(payload);
      }
      loadTrucks();
      resetForm();
    } catch (err) {
      console.error(err);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('ยืนยันที่จะลบประวัติของรถคันนี้ใช่ไหม?')) return;
    try {
      await Api.deleteTruck(id);
      loadTrucks();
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

  // Stats
  const activeCount = trucks.filter(t => t.status === 'active').length;
  const maintCount = trucks.filter(t => t.status === 'maintenance').length;
  const expiredInsurance = trucks.filter(t => new Date(t.insurance_expiry) < new Date()).length;

  return (
    <div className="space-y-8 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold text-white tracking-tight">จัดการยานพาหนะ (รถ)</h2>
          <p className="text-slate-400 mt-1">ทะเบียนรถทั้งหมด ประเภทรถ เลขไมล์สะสม และสถานะประกันภัย/ภาษีประจำปี</p>
        </div>
        <button
          onClick={() => { resetForm(); setShowForm(true); }}
          className="bg-emerald-500 hover:bg-emerald-600 text-white font-semibold py-2 px-4 rounded-lg text-sm flex items-center gap-2 shadow-lg shadow-emerald-500/10"
        >
          <Plus size={16} />
          เพิ่มรถใหม่
        </button>
      </div>

      {/* Fleet Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="glass-panel p-5 flex items-center gap-4">
          <div className="bg-emerald-500/10 p-3 rounded-lg text-emerald-400">
            <Truck size={22} />
          </div>
          <div>
            <p className="text-xs text-slate-500 uppercase font-semibold">รถวิ่งงานปกติ</p>
            <p className="text-xl font-bold text-white mt-1">{activeCount} / {trucks.length} คัน</p>
          </div>
        </div>

        <div className="glass-panel p-5 flex items-center gap-4">
          <div className="bg-amber-500/10 p-3 rounded-lg text-amber-400">
            <Plus size={22} className="rotate-45" />
          </div>
          <div>
            <p className="text-xs text-slate-500 uppercase font-semibold">อยู่ระหว่างซ่อมบำรุง</p>
            <p className="text-xl font-bold text-white mt-1">{maintCount} คัน</p>
          </div>
        </div>

        <div className="glass-panel p-5 flex items-center gap-4 border-l-4 border-rose-500">
          <div className="bg-rose-500/10 p-3 rounded-lg text-rose-400">
            <ShieldAlert size={22} />
          </div>
          <div>
            <p className="text-xs text-rose-400 uppercase font-semibold">แจ้งเตือนต่ออายุประกันภัย</p>
            <p className="text-xl font-bold text-white mt-1">หมดอายุแล้ว {expiredInsurance} คัน</p>
          </div>
        </div>
      </div>

      {/* Form Dialog Box */}
      {showForm && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 w-full max-w-lg shadow-xl text-left">
            <h3 className="text-lg font-bold text-white mb-4">
              {editingTruck ? 'แก้ไขข้อมูลรถขนส่ง' : 'บันทึกข้อมูลรถใหม่'}
            </h3>
            
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">เลขทะเบียนรถ</label>
                  <input
                    type="text" required value={plate} onChange={e => setPlate(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded p-2 text-sm text-white"
                    placeholder="70-1234 กทม"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">ประเภทรถขนส่ง</label>
                  <select
                    value={type} onChange={e => setType(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded p-2 text-sm text-white"
                  >
                    <option>รถบรรทุก 4 ล้อ ขนาดเล็ก</option>
                    <option>รถบรรทุก 6 ล้อ ขนาดกลาง</option>
                    <option>รถบรรทุก 10 ล้อ ขนาดใหญ่</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">ยี่ห้อรถ</label>
                  <input
                    type="text" required value={brand} onChange={e => setBrand(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded p-2 text-sm text-white"
                    placeholder="Isuzu"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">รุ่นรถ</label>
                  <input
                    type="text" required value={model} onChange={e => setModel(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded p-2 text-sm text-white"
                    placeholder="Giga"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">ปีจดทะเบียน (ค.ศ.)</label>
                  <input
                    type="number" required value={year} onChange={e => setYear(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded p-2 text-sm text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">เลขไมล์ปัจจุบัน (กม.)</label>
                  <input
                    type="number" required value={mileage} onChange={e => setMileage(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded p-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">สถานะพร้อมทำงาน</label>
                  <select
                    value={status} onChange={e => setStatus(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded p-2 text-sm text-white"
                  >
                    <option value="active">พร้อมใช้งาน (Active)</option>
                    <option value="maintenance">อยู่ระหว่างซ่อมบำรุง (Maintenance)</option>
                    <option value="inactive">ปิดใช้งานชั่วคราว (Inactive)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">วันหมดอายุประกันภัย</label>
                  <input
                    type="date" required value={insExpiry} onChange={e => setInsExpiry(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded p-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">วันหมดอายุภาษีทะเบียน</label>
                  <input
                    type="date" required value={taxExpiry} onChange={e => setTaxExpiry(e.target.value)}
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
                  {editingTruck ? 'บันทึกการแก้ไข' : 'บันทึกข้อมูลรถ'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Trucks Table */}
      <div className="glass-panel p-6">
        <h4 className="font-bold text-white mb-6">รายชื่อยานพาหนะทั้งหมดในระบบ</h4>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400 font-semibold">
                <th className="py-3 px-4">เลขทะเบียนรถ</th>
                <th className="py-3 px-4">ยี่ห้อ & รุ่นรถ (ปี)</th>
                <th className="py-3 px-4">ประเภทรถ</th>
                <th className="py-3 px-4 text-right">เลขไมล์สะสม</th>
                <th className="py-3 px-4">วันหมดอายุประกันภัย</th>
                <th className="py-3 px-4">สถานะการทำงาน</th>
                <th className="py-3 px-4 text-center">จัดการ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/40">
              {trucks.map((truck) => (
                <tr key={truck.id} className="hover:bg-slate-800/20 transition-colors">
                  <td className="py-4 px-4 font-medium text-slate-200">{truck.plate_number}</td>
                  <td className="py-4 px-4 text-slate-300">{truck.brand} {truck.model} ({truck.year})</td>
                  <td className="py-4 px-4 text-slate-400 text-xs">{truck.truck_type}</td>
                  <td className="py-4 px-4 text-right text-slate-300 font-mono">
                    {new Intl.NumberFormat().format(truck.current_mileage)} กม.
                  </td>
                  <td className="py-4 px-4 text-slate-400 text-xs">
                    <span className={`flex items-center gap-1.5 ${
                      new Date(truck.insurance_expiry) < new Date() ? 'text-rose-400 font-bold' : 'text-slate-400'
                    }`}>
                      <Calendar size={13} />
                      {truck.insurance_expiry}
                    </span>
                  </td>
                  <td className="py-4 px-4">
                    <span className={`px-2 py-1 rounded text-xs font-bold ${
                      truck.status === 'active' ? 'bg-emerald-500/10 text-emerald-400' :
                      truck.status === 'maintenance' ? 'bg-amber-500/10 text-amber-400' :
                      'bg-slate-800 text-slate-400'
                    }`}>
                      {truck.status === 'active' ? 'พร้อมใช้งาน' : truck.status === 'maintenance' ? 'เข้าซ่อมบำรุง' : 'ปิดใช้งาน'}
                    </span>
                  </td>
                  <td className="py-4 px-4">
                    <div className="flex items-center justify-center gap-3">
                      <button
                        onClick={() => handleEdit(truck)}
                        className="text-slate-400 hover:text-emerald-400 transition-colors p-1"
                        title="แก้ไขข้อมูลรถ"
                      >
                        <Edit size={16} />
                      </button>
                      <button
                        onClick={() => handleDelete(truck.id)}
                        className="text-slate-400 hover:text-rose-400 transition-colors p-1"
                        title="ลบข้อมูลรถ"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
