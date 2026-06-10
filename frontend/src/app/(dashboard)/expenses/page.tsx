'use client';

import { useEffect, useState } from 'react';
import { Api } from '@/lib/api-client';
import { 
  CreditCard, 
  Fuel, 
  Wrench, 
  Coins, 
  FileCheck, 
  Eye, 
  Plus,
  CheckCircle,
  Calendar,
  AlertCircle
} from 'lucide-react';

export default function ExpensesPage() {
  const [expenses, setExpenses] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'fuel' | 'maintenance' | 'payroll' | 'other'>('fuel');
  
  // OCR Approval Modal State
  const [selectedOcrExpense, setSelectedOcrExpense] = useState<any>(null);
  const [editOcrLiters, setEditOcrLiters] = useState('');
  const [editOcrAmount, setEditOcrAmount] = useState('');
  const [editOcrDate, setEditOcrDate] = useState('');

  useEffect(() => {
    loadExpenses();
  }, []);

  const loadExpenses = async () => {
    try {
      const res = await Api.getExpenses();
      setExpenses(res);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenOcrApproval = (expense: any) => {
    setSelectedOcrExpense(expense);
    setEditOcrLiters(String(expense.liters || ''));
    setEditOcrAmount(String(expense.amount || ''));
    
    // Format date string for input type="date"
    const dStr = expense.date ? expense.date.substring(0, 10) : '';
    setEditOcrDate(dStr);
  };

  const handleApproveOcr = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOcrExpense) return;

    try {
      await Api.approveOcr(selectedOcrExpense.id, {
        liters: parseFloat(editOcrLiters),
        amount: parseFloat(editOcrAmount),
        date: editOcrDate
      });
      setSelectedOcrExpense(null);
      loadExpenses();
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

  // Count pending fuel receipt OCR approvals
  const pendingOcr = expenses?.fuel.filter((f: any) => f.ocr_status === 'pending') || [];

  return (
    <div className="space-y-8 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold text-white tracking-tight">ระบบบันทึกรายจ่าย & ตรวจใบเสร็จ</h2>
          <p className="text-slate-400 mt-1">ตรวจสอบค่าน้ำมัน ค่าใช้จ่ายซ่อมรถ เงินเดือพนักงานขับรถ และการอนุมัติใบเสร็จจากการอัพโหลดไลน์</p>
        </div>
      </div>

      {/* OCR Approval Alerts Banner */}
      {pendingOcr.length > 0 && (
        <div className="bg-amber-500/10 border border-amber-500/30 text-amber-400 rounded-xl p-5 flex items-start gap-4">
          <AlertCircle className="shrink-0 mt-0.5" size={20} />
          <div className="flex-1">
            <h4 className="font-bold text-white text-sm">ใบเสร็จรับเงินค่าน้ำมัน รอการตรวจสอบข้อความโดย AI OCR</h4>
            <p className="text-xs mt-1 text-slate-300">
              พนักงานขับรถส่งภาพใบเสร็จค่าน้ำมันเข้ามาผ่านทาง LINE OA จำนวน {pendingOcr.length} รายการ กรุณาตรวจสอบความถูกต้องและอนุมัติลงระบบบัญชีค่าน้ำมัน
            </p>
            
            {/* Quick List of Pending OCR */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-4">
              {pendingOcr.map((e: any) => (
                <div key={e.id} className="bg-slate-900/80 border border-slate-800 p-3 rounded-lg flex items-center justify-between">
                  <div>
                    <span className="text-[10px] text-slate-400">ทะเบียนรถ: {e.truck?.plate_number}</span>
                    <p className="text-sm font-semibold text-white mt-0.5">ยอดรวมน้ำมัน: {e.amount.toLocaleString()} บาท</p>
                  </div>
                  <button
                    onClick={() => handleOpenOcrApproval(e)}
                    className="flex items-center gap-1 bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-bold px-3 py-1.5 rounded transition-colors"
                  >
                    <Eye size={12} />
                    ตรวจสอบและยืนยันข้อมูล
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB NAVIGATION */}
      <div className="flex border-b border-slate-800 gap-6">
        <button
          onClick={() => setActiveTab('fuel')}
          className={`flex items-center gap-2 pb-4 font-semibold text-sm border-b-2 transition-all ${
            activeTab === 'fuel' ? 'border-emerald-500 text-emerald-400' : 'border-transparent text-slate-400 hover:text-white'
          }`}
        >
          <Fuel size={16} />
          ประวัติการเติมน้ำมัน
        </button>
        <button
          onClick={() => setActiveTab('maintenance')}
          className={`flex items-center gap-2 pb-4 font-semibold text-sm border-b-2 transition-all ${
            activeTab === 'maintenance' ? 'border-emerald-500 text-emerald-400' : 'border-transparent text-slate-400 hover:text-white'
          }`}
        >
          <Wrench size={16} />
          ค่าซ่อมบำรุง / รักษารถ
        </button>
        <button
          onClick={() => setActiveTab('payroll')}
          className={`flex items-center gap-2 pb-4 font-semibold text-sm border-b-2 transition-all ${
            activeTab === 'payroll' ? 'border-emerald-500 text-emerald-400' : 'border-transparent text-slate-400 hover:text-white'
          }`}
        >
          <Coins size={16} />
          บัญชีเงินเดือน & ค่าเที่ยว
        </button>
        <button
          onClick={() => setActiveTab('other')}
          className={`flex items-center gap-2 pb-4 font-semibold text-sm border-b-2 transition-all ${
            activeTab === 'other' ? 'border-emerald-500 text-emerald-400' : 'border-transparent text-slate-400 hover:text-white'
          }`}
        >
          <CreditCard size={16} />
          ค่าทางด่วน / อื่นๆ
        </button>
      </div>

      {/* EXPENSE LOGS TABLE */}
      <div className="glass-panel p-6">
        {activeTab === 'fuel' && (
          <div className="space-y-4">
            <h4 className="font-bold text-white text-base">สมุดบันทึกประวัติการเติมเชื้อเพลิง</h4>
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400 font-semibold">
                  <th className="py-3 px-3">วันที่เติม</th>
                  <th className="py-3 px-3">ทะเบียนรถ</th>
                  <th className="py-3 px-3">พนักงานขับรถ</th>
                  <th className="py-3 px-3 text-right">จำนวนลิตรที่เติม</th>
                  <th className="py-3 px-3 text-right">ยอดรวมค่าบริการ</th>
                  <th className="py-3 px-3 text-center">สถานะ AI OCR</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/40">
                {expenses?.fuel.map((e: any) => (
                  <tr key={e.id} className="hover:bg-slate-800/20 transition-colors">
                    <td className="py-3 px-3 text-slate-300">
                      {new Date(e.date).toLocaleDateString()}
                    </td>
                    <td className="py-3 px-3 font-medium text-slate-200">{e.truck?.plate_number}</td>
                    <td className="py-3 px-3 text-slate-400">{e.driver?.name}</td>
                    <td className="py-3 px-3 text-right text-slate-300 font-mono">{e.liters} ลิตร</td>
                    <td className="py-3 px-3 text-right text-slate-200 font-semibold">{e.amount.toLocaleString()} บาท</td>
                    <td className="py-3 px-3 text-center">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                        e.ocr_status === 'processed' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-amber-500/10 text-amber-400 animate-pulse'
                      }`}>
                        {e.ocr_status === 'processed' ? 'บันทึกแล้ว' : 'รอตรวจสอบ'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {activeTab === 'maintenance' && (
          <div className="space-y-4">
            <h4 className="font-bold text-white text-base">ประวัติการเข้าศูนย์บริการและซ่อมบำรุงรถขนส่ง</h4>
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400 font-semibold">
                  <th className="py-3 px-3">วันที่ซ่อม</th>
                  <th className="py-3 px-3">ทะเบียนรถ</th>
                  <th className="py-3 px-3">ประเภทอะไหล่ / งานซ่อม</th>
                  <th className="py-3 px-3">รายละเอียดงานซ่อม</th>
                  <th className="py-3 px-3 text-right">ยอดค่าใช้จ่าย (บาท)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/40">
                {expenses?.maintenance.map((e: any) => (
                  <tr key={e.id} className="hover:bg-slate-800/20 transition-colors">
                    <td className="py-3 px-3 text-slate-300">
                      {new Date(e.date).toLocaleDateString()}
                    </td>
                    <td className="py-3 px-3 font-medium text-slate-200">{e.truck?.plate_number}</td>
                    <td className="py-3 px-3 text-slate-400 text-xs font-bold">
                      {e.category === 'tires' ? 'เปลี่ยนยาง' : e.category === 'engine' ? 'น้ำมันเครื่อง/เครื่องยนต์' : 'อื่นๆ'}
                    </td>
                    <td className="py-3 px-3 text-slate-300">{e.description}</td>
                    <td className="py-3 px-3 text-right font-semibold text-rose-400">{e.amount.toLocaleString()} บาท</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {activeTab === 'payroll' && (
          <div className="space-y-4">
            <h4 className="font-bold text-white text-base">บัญชีรอบจ่ายเงินเดือนพนักงานขับรถขนส่ง</h4>
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400 font-semibold">
                  <th className="py-3 px-3">รอบวันคำนวณเงิน</th>
                  <th className="py-3 px-3">ชื่อคนขับ</th>
                  <th className="py-3 px-3 text-right">เงินเดือนประจำ</th>
                  <th className="py-3 px-3 text-right">เงินล่วงเวลา (OT)</th>
                  <th className="py-3 px-3 text-right">เบี้ยเลี้ยงรายเที่ยว</th>
                  <th className="py-3 px-3 text-right">ยอดรวมค่าเหนื่อยสุทธิ</th>
                  <th className="py-3 px-3 text-center">สถานะการทำจ่าย</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/40">
                {expenses?.payroll.map((e: any) => (
                  <tr key={e.id} className="hover:bg-slate-800/20 transition-colors">
                    <td className="py-3 px-3 text-slate-300">
                      {new Date(e.period_start).toLocaleDateString()} - {new Date(e.period_end).toLocaleDateString()}
                    </td>
                    <td className="py-3 px-3 font-semibold text-slate-200">{e.driver?.name}</td>
                    <td className="py-3 px-3 text-right text-slate-400">{e.base_salary.toLocaleString()}</td>
                    <td className="py-3 px-3 text-right text-slate-400">{e.overtime_amount.toLocaleString()}</td>
                    <td className="py-3 px-3 text-right text-slate-400">{e.trip_fees_amount.toLocaleString()}</td>
                    <td className="py-3 px-3 text-right text-emerald-400 font-bold">{e.total_amount.toLocaleString()} บาท</td>
                    <td className="py-3 px-3 text-center">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                        e.status === 'paid' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-slate-850 text-slate-400'
                      }`}>
                        {e.status === 'paid' ? 'จ่ายเงินแล้ว' : 'ฉบับร่าง'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {activeTab === 'other' && (
          <div className="space-y-4">
            <h4 className="font-bold text-white text-base">ค่าทางด่วน ค่าปรับจราจร และค่าต่ออายุภาษีประจำปี</h4>
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400 font-semibold">
                  <th className="py-3 px-3">วันที่ใช้จ่าย</th>
                  <th className="py-3 px-3">ทะเบียนรถ</th>
                  <th className="py-3 px-3">ประเภทรายจ่าย</th>
                  <th className="py-3 px-3">รายละเอียด</th>
                  <th className="py-3 px-3 text-right">จำนวนเงิน (บาท)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/40">
                {expenses?.other.map((e: any) => (
                  <tr key={e.id} className="hover:bg-slate-800/20 transition-colors">
                    <td className="py-3 px-3 text-slate-300">
                      {new Date(e.date).toLocaleDateString()}
                    </td>
                    <td className="py-3 px-3 text-slate-200">{e.truck?.plate_number || 'N/A'}</td>
                    <td className="py-3 px-3 text-slate-400 uppercase text-[10px] font-bold">
                      {e.category === 'toll' ? 'ค่าทางด่วน' : e.category === 'tax' ? 'ค่าภาษี' : 'อื่นๆ'}
                    </td>
                    <td className="py-3 px-3 text-slate-300">{e.description}</td>
                    <td className="py-3 px-3 text-right font-semibold text-slate-200">{e.amount.toLocaleString()} บาท</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* OCR DIALOG BOX FOR VERIFICATION */}
      {selectedOcrExpense && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 w-full max-w-4xl shadow-xl flex flex-col md:flex-row gap-6 text-left">
            
            {/* Left Col: Uploaded Receipt Image Display */}
            <div className="flex-1 bg-slate-950 rounded-lg p-4 flex items-center justify-center border border-slate-800/80 min-h-[300px]">
              <div className="text-center text-slate-500">
                <FileCheck size={48} className="mx-auto text-amber-500 mb-3" />
                <p className="text-sm font-semibold text-white">รูปถ่ายภาพใบเสร็จค่าน้ำมัน</p>
                <p className="text-xs text-slate-400 mt-1">ไฟล์ในถังเก็บข้อมูล S3: {selectedOcrExpense.receipt_image_url}</p>
                <div className="mt-4 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 py-2 px-4 rounded text-xs">
                  ระบบ AI OCR ได้ทำการตรวจจับภาพถ่ายใบเสร็จสำเร็จ โปรดเทียบตัวเลขค่าน้ำมันด้านขวาว่าถูกต้องตรงกับในภาพไหม
                </div>
              </div>
            </div>

            {/* Right Col: Extracted Data Fields */}
            <div className="w-full md:w-96 flex flex-col justify-between">
              <div>
                <h3 className="text-lg font-bold text-white mb-2">อนุมัติใบเสร็จจาก LINE</h3>
                <p className="text-xs text-slate-400 mb-4">
                  ทะเบียนรถ [<b>{selectedOcrExpense.truck?.plate_number}</b>] บันทึกเติมโดย [<b>{selectedOcrExpense.driver?.name}</b>]
                </p>

                <form onSubmit={handleApproveOcr} className="space-y-4">
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">วันที่บนใบเสร็จ</label>
                    <input
                      type="date" required value={editOcrDate} onChange={e => setEditOcrDate(e.target.value)}
                      className="w-full bg-slate-800 border border-slate-700 rounded p-2 text-sm text-white font-semibold"
                    />
                  </div>

                  <div>
                    <label className="block text-xs text-slate-400 mb-1">ปริมาณน้ำมัน (ลิตร)</label>
                    <input
                      type="number" step="0.01" required value={editOcrLiters} onChange={e => setEditOcrLiters(e.target.value)}
                      className="w-full bg-slate-800 border border-slate-700 rounded p-2 text-sm text-white font-mono font-bold"
                    />
                  </div>

                  <div>
                    <label className="block text-xs text-slate-400 mb-1">ยอดเงินที่ทำรายการ (บาท)</label>
                    <input
                      type="number" required value={editOcrAmount} onChange={e => setEditOcrAmount(e.target.value)}
                      className="w-full bg-slate-800 border border-slate-700 rounded p-2 text-sm text-white font-mono font-bold text-emerald-400"
                    />
                  </div>

                  <div className="flex justify-end gap-3 pt-4 border-t border-slate-850 mt-6">
                    <button
                      type="button" onClick={() => setSelectedOcrExpense(null)}
                      className="bg-slate-800 hover:bg-slate-700 text-slate-300 px-4 py-2 rounded text-sm"
                    >
                      ยกเลิก
                    </button>
                    <button
                      type="submit"
                      className="flex items-center gap-1 bg-emerald-500 hover:bg-emerald-600 text-white font-semibold px-4 py-2 rounded text-sm"
                    >
                      <CheckCircle size={15} />
                      อนุมัติค่าน้ำมัน
                    </button>
                  </div>
                </form>
              </div>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
