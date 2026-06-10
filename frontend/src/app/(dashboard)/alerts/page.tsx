'use client';

import { useEffect, useState } from 'react';
import { Api } from '@/lib/api-client';
import { AlertTriangle, CheckCircle, BellRing, Compass, ShieldAlert, Sparkles } from 'lucide-react';

export default function AlertsPage() {
  const [alerts, setAlerts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadAlerts();
  }, []);

  const loadAlerts = async () => {
    try {
      const res = await Api.getAlerts();
      setAlerts(res);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleResolve = async (id: string) => {
    try {
      await Api.resolveAlert(id);
      loadAlerts();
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
          <h2 className="text-3xl font-bold text-white tracking-tight">แจ้งเตือนวิเคราะห์ข้อมูลโดย AI</h2>
          <p className="text-slate-400 mt-1">ประเมินความผิดปกติในระบบขนส่ง อัตราการใช้น้ำมัน ค่าซ่อมแซม และการขับเคลื่อนกองรถยนต์</p>
        </div>
      </div>

      {/* AI Assistant Banner */}
      <div className="glass-panel p-6 bg-gradient-to-r from-slate-900 via-emerald-950/20 to-slate-900 border border-emerald-500/10">
        <div className="flex items-start gap-4">
          <div className="bg-emerald-500/10 p-3 rounded-2xl text-emerald-400 shrink-0">
            <Sparkles size={24} className="animate-pulse" />
          </div>
          <div>
            <h4 className="font-bold text-white">กลไกวิเคราะห์และค้นหาความผิดปกติด้วย AI</h4>
            <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
              ในทุกๆ คืน ระบบจะดึงข้อมูลตัวเลขเลขไมล์จากระบบ GPS เปรียบเทียบกับปริมาณน้ำมันเชื้อเพลิงที่เติมจริง รวมถึงวิเคราะห์บิลซ่อมแซมเครื่องยนต์ หากตรวจสอบพบความผิดปกติ เช่น อัตราสิ้นเปลืองน้ำมันที่ตกลงอย่างมีนัยสำคัญ (&gt;15%) ค่าบิลซ่อมที่ราคาสูงผิดปกติ หรือบันทึกเติมน้ำมันโดยที่ไม่มีใบงานวิ่งงาน ระบบจะทำการเปิดการแจ้งเตือนด้านล่างเพื่อให้ผู้ดูแลตรวจสอบความถูกต้อง
            </p>
          </div>
        </div>
      </div>

      {/* Alerts List */}
      <div className="space-y-4">
        {alerts.length === 0 ? (
          <div className="glass-panel p-12 text-center text-slate-500">
            <CheckCircle className="mx-auto text-emerald-400 mb-3" size={36} />
            <p className="font-semibold text-white">ไม่พบรายการต้องสงสัยใดๆ ในขณะนี้</p>
            <p className="text-xs text-slate-400 mt-1">กองรถทำงานอยู่ในสภาวะปกติและไม่มีความเบี่ยงเบนจากสถิติ</p>
          </div>
        ) : (
          alerts.map((alert) => (
            <div
              key={alert.id}
              className={`glass-panel p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 border-l-4 transition-all ${
                alert.severity === 'high' ? 'border-l-rose-500' :
                alert.severity === 'medium' ? 'border-l-amber-500' :
                'border-l-slate-600'
              }`}
            >
              <div className="flex items-start gap-4">
                <div className={`p-2.5 rounded-xl shrink-0 mt-0.5 ${
                  alert.severity === 'high' ? 'bg-rose-500/10 text-rose-400' :
                  alert.severity === 'medium' ? 'bg-amber-500/10 text-amber-400' :
                  'bg-slate-800 text-slate-400'
                }`}>
                  {alert.alert_type === 'fuel_efficiency' ? <Compass size={20} /> :
                   alert.alert_type === 'predictive_maintenance' ? <ShieldAlert size={20} /> :
                   <AlertTriangle size={20} />}
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-slate-200 text-sm capitalize">
                      {alert.alert_type === 'fuel_efficiency' ? 'แจ้งเตือน: สิ้นเปลืองน้ำมันผิดปกติ' :
                       alert.alert_type === 'predictive_maintenance' ? 'การซ่อมบำรุงเชิงคาดการณ์' :
                       alert.alert_type === 'abnormal_refuel' ? 'บันทึกเติมน้ำมันน่าสงสัย' : 'ใบสั่งงานขนส่งขาดทุน'}
                    </span>
                    <span className={`text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded ${
                      alert.severity === 'high' ? 'bg-rose-500/20 text-rose-400' :
                      alert.severity === 'medium' ? 'bg-amber-500/20 text-amber-400' :
                      'bg-slate-700 text-slate-400'
                    }`}>
                      ระดับความเร่งด่วน: {alert.severity === 'high' ? 'สูงมาก' : alert.severity === 'medium' ? 'ปานกลาง' : 'ต่ำ'}
                    </span>
                    {alert.truck && (
                      <span className="bg-slate-800 text-slate-300 text-[10px] px-2 py-0.5 rounded font-mono">
                        รถทะเบียน: {alert.truck.plate_number}
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-slate-300 mt-2 font-medium leading-relaxed">
                    {alert.message}
                  </p>
                  <p className="text-[10px] text-slate-500 mt-2 flex items-center gap-1">
                    <BellRing size={10} />
                    ตรวจพบความเบี่ยงเบนเมื่อ: {new Date(alert.created_at || Date.now()).toLocaleString()} น.
                  </p>
                </div>
              </div>

              <button
                onClick={() => handleResolve(alert.id)}
                className="bg-slate-800 hover:bg-emerald-500/15 border border-slate-700 hover:border-emerald-500/30 text-slate-300 hover:text-emerald-400 text-xs font-semibold px-4 py-2 rounded-lg transition-all flex items-center gap-1.5 shrink-0"
              >
                <CheckCircle size={14} />
                ตรวจสอบแล้ว
              </button>

            </div>
          ))
        )}
      </div>

    </div>
  );
}
