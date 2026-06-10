'use client';

import { useState } from 'react';
import { FileSpreadsheet, Calendar, Download, Sparkles } from 'lucide-react';

export default function ReportsPage() {
  const [reportType, setReportType] = useState('revenue');
  const [startDate, setStartDate] = useState(() => {
    const d = new Date();
    d.setDate(1); // First of current month
    return d.toISOString().substring(0, 10);
  });
  const [endDate, setEndDate] = useState(() => {
    return new Date().toISOString().substring(0, 10);
  });

  const handleDownload = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Construct direct API download URL
    const token = localStorage.getItem('token') || 'mock_token';
    const downloadUrl = `http://localhost/api/v1/reports/generate?type=${reportType}&start_date=${startDate}&end_date=${endDate}&token=${token}`;
    
    // Trigger download by opening link in new tab or direct window trigger
    window.open(downloadUrl, '_blank');
  };

  const reportsList = [
    { id: 'revenue', title: 'รายงานรายรับจากการขนส่ง', desc: 'สรุปรายการใบสั่งงานที่วิ่งรถสำเร็จ รายละเอียดลูกค้า วันที่จัดส่ง และทะเบียนรถที่ใช้วิ่งงาน' },
    { id: 'expense', title: 'รายงานรายจ่ายสะสมรวม', desc: 'สรุปค่าใช้จ่ายทุกด้านของบริษัท เช่น ค่าน้ำมันรถ ค่าซ่อมบำรุงรักษา อะไหล่ และค่าทางด่วนรายเที่ยว' },
    { id: 'fuel', title: 'รายงานอัตราสิ้นเปลืองน้ำมัน', desc: 'รายละเอียดวันเติมน้ำมัน ปริมาณจำนวนลิตร ยอดเงิน และสถานะการตรวจสอบใบเสร็จ' },
    { id: 'truck_profit', title: 'รายงานการทำกำไรแยกตามตัวรถ', desc: 'เปรียบเทียบระหว่างรายรับที่รถคันนั้นวิ่งงาน หักลบค่าน้ำมันและค่าดูแลรักษาของคันนั้นๆ เพื่อประเมินรถที่คุ้มค่าที่สุด' },
    { id: 'driver_profit', title: 'รายงานสัดส่วนรายได้แยกตามคนขับ', desc: 'วิเคราะห์อัตราการจ่ายเงินเดือนและเบี้ยเลี้ยงค่าเที่ยวพนักงานขับ เทียบกับผลผลิตรายได้ที่ขับส่งของให้บริษัท' }
  ];

  return (
    <div className="space-y-8 animate-fade-in">
      <div>
        <h2 className="text-3xl font-bold text-white tracking-tight">ออกรายงานระบบ</h2>
        <p className="text-slate-400 mt-1">ดาวน์โหลดข้อมูลสถิติรายรับ-รายจ่าย รายปักษ์หรือรายเดือน ในรูปแบบไฟล์ CSV เพื่อใช้งานกับ Excel</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        
        {/* Left: Configuration Form Card */}
        <div className="glass-panel p-6 lg:col-span-1">
          <h4 className="font-bold text-white mb-6">ตัวเลือกช่วงเวลาและรายงาน</h4>
          
          <form onSubmit={handleDownload} className="space-y-5">
            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                เลือกประเภทรายงาน
              </label>
              <select
                value={reportType}
                onChange={e => setReportType(e.target.value)}
                className="w-full bg-slate-900 border border-slate-800 rounded-lg p-3 text-sm text-white focus:outline-none focus:border-emerald-500 font-semibold"
              >
                <option value="revenue">รายงานรายรับจากการขนส่ง</option>
                <option value="expense">รายงานรายจ่ายรวม</option>
                <option value="fuel">รายงานอัตราสิ้นเปลืองน้ำมัน</option>
                <option value="truck_profit">รายงานการทำกำไรแยกตามตัวรถ</option>
                <option value="driver_profit">รายงานสัดส่วนรายได้แยกตามคนขับ</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                วันเริ่มต้นข้อมูล
              </label>
              <div className="relative">
                <Calendar className="absolute left-3 top-3.5 text-slate-500" size={16} />
                <input
                  type="date"
                  required
                  value={startDate}
                  onChange={e => setStartDate(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg py-2.5 pl-10 pr-4 text-sm text-white focus:outline-none focus:border-emerald-500 font-semibold"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                วันสิ้นสุดข้อมูล
              </label>
              <div className="relative">
                <Calendar className="absolute left-3 top-3.5 text-slate-500" size={16} />
                <input
                  type="date"
                  required
                  value={endDate}
                  onChange={e => setEndDate(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg py-2.5 pl-10 pr-4 text-sm text-white focus:outline-none focus:border-emerald-500 font-semibold"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full mt-4 bg-emerald-500 hover:bg-emerald-600 text-white font-semibold py-3 rounded-lg text-sm transition-all flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20"
            >
              <Download size={16} />
              ดาวน์โหลดรายงาน (.csv)
            </button>
          </form>
        </div>

        {/* Right: Available Datasets Descriptions */}
        <div className="glass-panel p-6 lg:col-span-2 space-y-6">
          <div className="flex items-center gap-2 pb-4 border-b border-slate-800/80">
            <FileSpreadsheet className="text-emerald-400" size={20} />
            <h4 className="font-bold text-white">รายละเอียดข้อมูลของรายงานแต่ละประเภท</h4>
          </div>

          <div className="space-y-4">
            {reportsList.map((item) => (
              <div
                key={item.id}
                onClick={() => setReportType(item.id)}
                className={`p-4 rounded-lg border cursor-pointer transition-all ${
                  reportType === item.id 
                    ? 'bg-emerald-500/5 border-emerald-500/30' 
                    : 'bg-slate-900/30 border-slate-800/60 hover:bg-slate-800/20'
                }`}
              >
                <h5 className={`font-bold text-sm ${reportType === item.id ? 'text-emerald-400' : 'text-slate-200'}`}>
                  {item.title}
                </h5>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>

          <div className="bg-slate-900/40 p-4 rounded-lg border border-slate-800 text-xs text-slate-500 flex items-start gap-2">
            <Sparkles size={14} className="text-emerald-400 shrink-0 mt-0.5" />
            <p>
              หมายเหตุ: ไฟล์รายงานทั้งหมดที่ดาวน์โหลดจะเป็นนามสกุล .csv เข้ารหัสแบบ UTF-8 พร้อม BOM (Byte Order Mark) ทำให้สามารถนำเข้าและเปิดอ่านภาษาไทยบน Microsoft Excel, Apple Numbers หรือ Google Sheets ได้อย่างสมบูรณ์แบบทันทีโดยภาษาไม่เพี้ยนครับ
            </p>
          </div>

        </div>

      </div>

    </div>
  );
}
