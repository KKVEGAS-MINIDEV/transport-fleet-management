'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Api } from '@/lib/api-client';
import { Truck, Lock, Mail, AlertCircle } from 'lucide-react';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('owner@company.com');
  const [password, setPassword] = useState('password123');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      await Api.login({ email, password });
      if (typeof window !== 'undefined') {
        localStorage.setItem('user_email', email);
      }
      router.push('/');
    } catch (err: any) {
      setError(err.response?.data?.message || 'การเข้าสู่ระบบล้มเหลว กรุณาตรวจสอบความถูกต้องของอีเมลหรือรหัสผ่าน');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-4">
      {/* Design background decorative bubbles */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none"></div>
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-amber-500/5 rounded-full blur-3xl pointer-events-none"></div>

      <div className="w-full max-w-md glass-panel p-8 relative z-10">
        
        {/* Brand */}
        <div className="flex flex-col items-center mb-8">
          <div className="bg-emerald-500 p-3 rounded-2xl text-white mb-3 shadow-lg shadow-emerald-500/20">
            <Truck size={28} />
          </div>
          <h2 className="text-2xl font-bold text-white tracking-tight">ยินดีต้อนรับสู่ LogiFleet</h2>
          <p className="text-sm text-slate-400 mt-1">เข้าสู่ระบบเพื่อจัดการกองรถขนส่งและคนขับรถ</p>
        </div>

        {/* Error panel */}
        {error && (
          <div className="bg-rose-500/10 border border-rose-500/30 text-rose-400 text-sm p-4 rounded-lg mb-6 flex items-start gap-3">
            <AlertCircle className="shrink-0 mt-0.5" size={18} />
            <p>{error}</p>
          </div>
        )}

        {/* Login Form */}
        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
              บัญชีผู้ใช้งาน (อีเมล)
            </label>
            <div className="relative">
              <Mail className="absolute left-3.5 top-3.5 text-slate-500" size={18} />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-slate-900 border border-slate-800 rounded-lg py-3 pl-11 pr-4 text-sm text-white focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all"
                placeholder="you@company.com"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
              รหัสผ่าน
            </label>
            <div className="relative">
              <Lock className="absolute left-3.5 top-3.5 text-slate-500" size={18} />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-slate-900 border border-slate-800 rounded-lg py-3 pl-11 pr-4 text-sm text-white focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all"
                placeholder="••••••••"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-emerald-500 hover:bg-emerald-600 disabled:bg-slate-800 text-white font-semibold py-3 rounded-lg text-sm transition-all flex items-center justify-center shadow-lg shadow-emerald-500/20"
          >
            {loading ? (
              <span className="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
            ) : (
              'เข้าสู่ระบบ'
            )}
          </button>
        </form>

        {/* Quick Credentials Info */}
        <div className="mt-8 pt-6 border-t border-slate-800/80 text-center text-xs text-slate-500">
          <p className="font-semibold text-slate-400 mb-1">บัญชีเข้าใช้งานจำลอง:</p>
          <p>อีเมล: <code className="text-slate-300">owner@company.com</code></p>
          <p>รหัสผ่าน: <code className="text-slate-300">password123</code></p>
        </div>

      </div>
    </div>
  );
}
