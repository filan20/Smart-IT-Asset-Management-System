'use client';

import React, { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import { 
  BarChart3, 
  Boxes, 
  Building2, 
  ChevronRight, 
  FileText, 
  LogOut, 
  Menu, 
  UserCircle2, 
  X,
  User,
  ShieldCheck,
  Briefcase
} from 'lucide-react';
import { authApi } from '@/lib/api';

interface UserProfile {
  id: number;
  name: string;
  email: string;
  role: string;
  tenant_id: number;
  company_name: string;
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const token = localStorage.getItem('auth_token');
      if (!token) {
        router.push('/login');
        return;
      }

      const storedProfile = localStorage.getItem('user_profile');
      if (storedProfile) {
        setProfile(JSON.parse(storedProfile));
      }
    }
  }, [router]);

  const handleLogout = async () => {
    try {
      await authApi.logout();
      router.push('/login');
    } catch (err) {
      // Fallback redirect on error
      localStorage.removeItem('auth_token');
      localStorage.removeItem('user_profile');
      router.push('/login');
    }
  };

  if (!profile) {
    return (
      <div className="min-h-screen bg-slate-900 flex justify-center items-center">
        <div className="h-8 w-8 border-4 border-indigo-400 border-t-transparent rounded-full animate-spin"></div>
        <span className="ml-4 text-slate-400 text-sm">Authorizing session...</span>
      </div>
    );
  }

  const navLinks = [
    { href: '/dashboard/analytics', label: 'Compliance Analytics', icon: BarChart3 },
    { href: '/dashboard/assets', label: 'Assets Catalog', icon: Boxes },
  ];

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      
      {/* Sidebar for Desktop */}
      <aside 
        className={`bg-slate-900 text-slate-300 border-r border-slate-800 transition-all duration-300 z-30 shrink-0 ${
          isSidebarOpen ? 'w-64' : 'w-20'
        } hidden md:flex md:flex-col`}
      >
        {/* Logo Section */}
        <div className="h-16 flex items-center px-6 gap-3 border-b border-slate-800 shrink-0 overflow-hidden">
          <div className="bg-gradient-to-tr from-indigo-500 to-emerald-400 p-2 rounded-lg shrink-0">
            <Building2 className="h-5 w-5 text-slate-900" />
          </div>
          {isSidebarOpen && (
            <span className="font-bold text-white tracking-tight whitespace-nowrap text-sm">Smart IT Asset</span>
          )}
        </div>

        {/* Tenant Selection / Info */}
        {isSidebarOpen ? (
          <div className="mx-4 my-4 p-3 bg-slate-800/50 border border-slate-700/30 rounded-xl">
            <span className="text-[10px] uppercase font-bold tracking-wider text-slate-500 block mb-1">Active Tenant Context</span>
            <div className="flex items-center gap-2 text-white">
              <div className="h-2 w-2 bg-emerald-400 rounded-full animate-pulse"></div>
              <span className="text-sm font-semibold truncate">{profile.company_name}</span>
            </div>
          </div>
        ) : (
          <div className="my-4 flex justify-center">
            <div className="h-3 w-3 bg-emerald-400 rounded-full animate-pulse" title={profile.company_name}></div>
          </div>
        )}

        {/* Navigation Links */}
        <nav className="flex-1 px-4 space-y-1.5 py-4">
          {navLinks.map((link) => {
            const Icon = link.icon;
            const isActive = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition ${
                  isActive 
                    ? 'bg-gradient-to-r from-indigo-600 to-indigo-700 text-white shadow-lg shadow-indigo-600/15' 
                    : 'hover:bg-slate-800 hover:text-white'
                }`}
              >
                <Icon className="h-5 w-5 shrink-0" />
                {isSidebarOpen && <span>{link.label}</span>}
              </Link>
            );
          })}
        </nav>

        {/* User Card & Logout Footer */}
        <div className="p-4 border-t border-slate-800 space-y-3">
          {isSidebarOpen && (
            <div className="p-3 bg-slate-800/40 rounded-xl flex items-center gap-3">
              <UserCircle2 className="h-9 w-9 text-slate-400 shrink-0" />
              <div className="min-w-0">
                <span className="font-semibold text-white text-sm block truncate">{profile.name}</span>
                <span className="text-xs text-indigo-400 font-medium block">{profile.role}</span>
              </div>
            </div>
          )}
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-xl hover:bg-red-950/40 hover:text-red-300 text-slate-400 transition cursor-pointer"
          >
            <LogOut className="h-5 w-5 shrink-0" />
            {isSidebarOpen && <span>Sign Out</span>}
          </button>
        </div>
      </aside>

      {/* Mobile Sidebar overlay */}
      {isMobileMenuOpen && (
        <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-sm z-50 md:hidden flex">
          <div className="w-64 bg-slate-900 text-slate-300 flex flex-col h-full relative">
            <button 
              onClick={() => setIsMobileMenuOpen(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-white"
            >
              <X className="h-6 w-6" />
            </button>

            <div className="h-16 flex items-center px-6 gap-3 border-b border-slate-800 shrink-0">
              <div className="bg-gradient-to-tr from-indigo-500 to-emerald-400 p-2 rounded-lg">
                <Building2 className="h-5 w-5 text-slate-900" />
              </div>
              <span className="font-bold text-white tracking-tight text-sm">Smart IT Asset</span>
            </div>

            <div className="mx-4 my-4 p-3 bg-slate-800/50 border border-slate-700/30 rounded-xl">
              <span className="text-[10px] uppercase font-bold tracking-wider text-slate-500 block mb-1">Active Tenant Context</span>
              <div className="flex items-center gap-2 text-white">
                <div className="h-2 w-2 bg-emerald-400 rounded-full animate-pulse"></div>
                <span className="text-sm font-semibold truncate">{profile.company_name}</span>
              </div>
            </div>

            <nav className="flex-1 px-4 space-y-1.5 py-4">
              {navLinks.map((link) => {
                const Icon = link.icon;
                const isActive = pathname === link.href;
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => setIsMobileMenuOpen(false)}
                    className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition ${
                      isActive 
                        ? 'bg-gradient-to-r from-indigo-600 to-indigo-700 text-white' 
                        : 'hover:bg-slate-800 hover:text-white'
                    }`}
                  >
                    <Icon className="h-5 w-5" />
                    <span>{link.label}</span>
                  </Link>
                );
              })}
            </nav>

            <div className="p-4 border-t border-slate-800 space-y-3">
              <div className="p-3 bg-slate-800/40 rounded-xl flex items-center gap-3">
                <UserCircle2 className="h-9 w-9 text-slate-400 shrink-0" />
                <div className="min-w-0">
                  <span className="font-semibold text-white text-sm block truncate">{profile.name}</span>
                  <span className="text-xs text-indigo-400 font-medium block">{profile.role}</span>
                </div>
              </div>
              <button
                onClick={handleLogout}
                className="w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-xl hover:bg-red-950/40 hover:text-red-300 text-slate-400 transition cursor-pointer"
              >
                <LogOut className="h-5 w-5" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        
        {/* Header panel */}
        <header className="h-16 bg-white border-b border-slate-200 px-6 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-4">
            {/* Toggle buttons */}
            <button 
              onClick={() => setIsMobileMenuOpen(true)}
              className="md:hidden text-slate-600 hover:text-slate-900 cursor-pointer"
            >
              <Menu className="h-6 w-6" />
            </button>
            <button 
              onClick={() => setIsSidebarOpen(!isSidebarOpen)}
              className="hidden md:block text-slate-500 hover:text-slate-900 cursor-pointer"
            >
              <Menu className="h-5 w-5" />
            </button>

            <h1 className="text-lg font-bold text-slate-850 capitalize">
              {pathname?.split('/').pop()?.replace('-', ' ')}
            </h1>
          </div>

          <div className="flex items-center gap-4">
            {/* Header profile quick info */}
            <div className="flex items-center gap-2 text-xs text-slate-500 bg-slate-100 border border-slate-200 px-3 py-1.5 rounded-full font-medium">
              <ShieldCheck className="h-4 w-4 text-indigo-600" />
              <span>Scope Isolation Secure</span>
            </div>
            
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-700 font-bold text-sm">
                {profile.name[0]}
              </div>
              <span className="text-sm font-semibold text-slate-700 hidden sm:inline">{profile.name}</span>
            </div>
          </div>
        </header>

        {/* Dashboard Pages Root */}
        <main className="flex-1 overflow-y-auto p-6 md:p-8 bg-slate-50/50">
          {children}
        </main>
      </div>

    </div>
  );
}
