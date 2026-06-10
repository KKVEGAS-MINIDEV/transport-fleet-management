'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { 
  Truck, 
  Users, 
  Briefcase, 
  CreditCard, 
  FileText, 
  LayoutDashboard 
} from 'lucide-react';

export default function Sidebar() {
  const pathname = usePathname();

  const menuItems = [
    { name: 'แดชบอร์ดผู้บริหาร', href: '/', icon: LayoutDashboard },
    { name: 'จัดการยานพาหนะ (รถ)', href: '/trucks', icon: Truck },
    { name: 'ข้อมูลและประวัติคนขับ', href: '/drivers', icon: Users },
    { name: 'กระดานงาน / ใบสั่งงาน', href: '/jobs', icon: Briefcase },
    { name: 'บันทึกค่าใช้จ่าย & OCR', href: '/expenses', icon: CreditCard },
    { name: 'ออกรายงานระบบ', href: '/reports', icon: FileText },
  ];

  return (
    <aside className="w-64 bg-slate-900 border-r border-slate-800 text-slate-300 min-h-screen flex flex-col">
      {/* Brand Header */}
      <div className="p-6 border-b border-slate-800 flex items-center gap-3">
        <div className="bg-emerald-500 p-2 rounded-lg text-white">
          <Truck size={20} />
        </div>
        <div>
          <h1 className="font-bold text-white text-lg tracking-tight">LOGIFLEET</h1>
          <p className="text-xs text-slate-500">ระบบบริหารกองรถขนส่ง</p>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-4 space-y-1">
        {menuItems.map((item) => {
          const isActive = pathname === item.href || (item.href !== '/' && pathname.startsWith(item.href));
          const Icon = item.icon;
          return (
            <Link
              key={item.name}
              href={item.href}
              className={`flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all duration-200 ${
                isActive
                  ? 'bg-emerald-500/10 text-emerald-400 border-l-4 border-emerald-500 pl-3'
                  : 'hover:bg-slate-800/50 hover:text-white'
              }`}
            >
              <Icon size={18} className={isActive ? 'text-emerald-400' : 'text-slate-400'} />
              {item.name}
            </Link>
          );
        })}
      </nav>

      {/* Footer info */}
      <div className="p-4 border-t border-slate-800 text-center text-xs text-slate-600">
        &copy; 2026 LogiFleet Inc.
      </div>
    </aside>
  );
}
