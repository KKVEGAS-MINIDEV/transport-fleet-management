'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Api } from '@/lib/api-client';
import { LogOut, User, Database } from 'lucide-react';

export default function Header() {
  const router = useRouter();
  const [email, setEmail] = useState('user@company.com');
  const [role, setRole] = useState('manager');
  const [useMock, setUseMock] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setEmail(localStorage.getItem('user_email') || 'owner@company.com');
      setRole(localStorage.getItem('role') || 'owner');
      setUseMock(localStorage.getItem('use_mock') === 'true');
    }
  }, []);

  const handleLogout = () => {
    Api.logout();
    router.push('/login');
  };

  const toggleMockMode = () => {
    const nextVal = !useMock;
    setUseMock(nextVal);
    localStorage.setItem('use_mock', nextVal ? 'true' : 'false');
    window.location.reload();
  };

  return (
    <header className="bg-slate-900 border-b border-slate-800 h-16 flex items-center justify-between px-8 text-slate-300 w-full">
      
      {/* Left Area: DB Toggle */}
      <div className="flex items-center gap-3">
        <button
          onClick={toggleMockMode}
          className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
            useMock 
              ? 'bg-amber-500/10 text-amber-400 border-amber-500/30'
              : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
          }`}
          title="คลิกเพื่อสลับการทำงานระหว่าง โหมดข้อมูลจำลอง และ โหมดเชื่อมต่อ API จริง"
        >
          <Database size={13} />
          {useMock ? 'โหมดเดโม (ออฟไลน์)' : 'โหมดเชื่อมต่อ API จริง'}
        </button>
      </div>

      {/* User Actions */}
      <div className="flex items-center gap-6">
        {/* User Card */}
        <div className="flex items-center gap-3 border-l border-slate-800 pl-6">
          <div className="bg-slate-800 p-2 rounded-full text-slate-300">
            <User size={16} />
          </div>
          <div className="text-left hidden md:block">
            <p className="text-xs text-slate-500 uppercase font-semibold">
              {role === 'owner' ? 'เจ้าของกิจการ' : role === 'manager' ? 'ผู้จัดการ' : 'คนขับรถ'}
            </p>
            <p className="text-sm font-medium text-white">{email}</p>
          </div>
          <button
            onClick={handleLogout}
            className="text-slate-400 hover:text-rose-400 p-1 rounded transition-colors ml-2"
            title="ออกจากระบบ"
          >
            <LogOut size={18} />
          </button>
        </div>
      </div>
    </header>
  );
}
