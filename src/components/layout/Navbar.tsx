import React, { useState } from 'react';
import {
  BookOpen,
  Library,
  Cpu,
  Award,
  Sparkles,
  Bookmark,
  ShieldCheck,
  Flame,
  Globe,
  Menu,
  X,
  UserCheck,
  Headphones,
  Edit3,
  BarChart3,
  FileText,
  User,
} from 'lucide-react';
import { UserProfile } from '../../types';
import { isSupabaseConfigured } from '../../lib/supabase';

interface NavbarProps {
  currentTab: string;
  onSelectTab: (tab: string) => void;
  user: UserProfile;
  onToggleRole: () => void;
  onToggleLang: () => void;
  onOpenAuth: () => void;
  dueCardsCount: number;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentTab,
  onSelectTab,
  user,
  onToggleRole,
  onToggleLang,
  onOpenAuth,
  dueCardsCount,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const primaryNavItems = [
    { id: 'dashboard', labelEn: 'Dashboard', labelBn: 'ড্যাশবোর্ড', icon: BarChart3 },
    { id: 'courses', labelEn: 'Courses', labelBn: 'কোর্সসমূহ', icon: BookOpen },
    { id: 'grammar', labelEn: 'Grammar', labelBn: 'ব্যাকরণ একাডেমি', icon: FileText },
    { id: 'vocabulary', labelEn: 'Vocab (V1-V5)', labelBn: 'ভোকাবুলারি', icon: Library },
    { id: 'sentence-lab', labelEn: 'Sentence Lab', labelBn: 'বাক্য ল্যাব', icon: Cpu },
    { id: 'listening', labelEn: 'Listening Lab', labelBn: 'লিসেনিং ল্যাব', icon: Headphones },
    { id: 'reading', labelEn: 'Reading', labelBn: 'রিডিং একাডেমি', icon: BookOpen },
    { id: 'writing', labelEn: 'Writing', labelBn: 'রাইটিং একাডেমি', icon: Edit3 },
    { id: 'ielts', labelEn: 'IELTS Center', labelBn: 'আইইএলটিএস', icon: Award },
    { id: 'speaking', labelEn: 'Speaking Practice', labelBn: 'স্পিকিং প্র্যাকটিস', icon: UserCheck },
    { id: 'srs', labelEn: 'SRS Review', labelBn: 'স্মৃতি রিভিশন', icon: Sparkles, badge: dueCardsCount > 0 ? dueCardsCount : undefined },
    { id: 'notebook', labelEn: 'Notebook', labelBn: 'নোটবুক', icon: Bookmark },
  ];

  return (
    <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-slate-200 shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          
          {/* Logo & Tagline */}
          <button
            type="button"
            className="flex items-center gap-3 cursor-pointer shrink-0 text-left"
            onClick={() => onSelectTab('landing')}
            aria-label="Go to FluentStep BD home"
          >
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-500 flex items-center justify-center text-white font-bold text-xl shadow-md">
              FS
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-extrabold text-xl tracking-tight text-slate-900 font-english">
                  FluentStep <span className="text-emerald-600">BD</span>
                </span>
                <span className="px-1.5 py-0.5 text-[10px] font-semibold bg-emerald-100 text-emerald-800 rounded">
                  v2.0
                </span>
              </div>
              <p className="text-[11px] text-slate-700 font-medium hidden sm:block">
                ধাপে ধাপে ইংরেজি সাবলীলতা ও আইইএলটিএস
              </p>
            </div>
          </button>

          {/* Desktop Navigation Links */}
          <nav className="hidden xl:flex items-center gap-0.5 overflow-x-auto py-1">
            {primaryNavItems.map(item => {
              const Icon = item.icon;
              const isActive = currentTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => onSelectTab(item.id)}
                  className={`relative flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap ${
                    isActive
                      ? 'bg-emerald-50 text-emerald-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                  }`}
                >
                  <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-emerald-600' : ''}`} />
                  <span>{user.interfaceLanguage === 'bn' ? item.labelBn : item.labelEn}</span>
                  {item.badge !== undefined && (
                    <span className="ml-0.5 px-1.5 py-0.2 bg-rose-500 text-white text-[10px] font-bold rounded-full animate-pulse">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Quick Actions & Profile Area */}
          <div className="hidden sm:flex items-center gap-2 shrink-0">
            {/* Streak Counter */}
            <div className="flex items-center gap-1 px-2.5 py-1 bg-amber-50 border border-amber-200 rounded-full text-xs font-bold text-amber-700" title="Daily Learning Streak">
              <Flame className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
              <span>{user.streakDays} দিন</span>
            </div>

            {/* Language Toggle */}
            <button
              onClick={onToggleLang}
              className="flex items-center gap-1 px-2 py-1 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
              title="Toggle Bangla / English"
            >
              <Globe className="w-3.5 h-3.5 text-slate-500" />
              <span>{user.interfaceLanguage === 'bn' ? 'বাংলা' : 'EN'}</span>
            </button>

            {/* Profile / Auth Button */}
            <button
              onClick={onOpenAuth}
              className="flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 transition"
              title="User Account & Profiles"
            >
              <User className="w-3.5 h-3.5 text-slate-500" />
              <span className="truncate max-w-[80px]">{user.name.split(' ')[0]}</span>
            </button>

            {/* Role Switcher Pill */}
            {!isSupabaseConfigured && (
              <button
                onClick={onToggleRole}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold border transition ${
                  user.role === 'admin'
                    ? 'bg-purple-50 text-purple-700 border-purple-200 hover:bg-purple-100'
                    : 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200'
                }`}
                title="Demo-only role switcher"
              >
                <UserCheck className="w-3.5 h-3.5" />
                <span>{user.role === 'admin' ? '🛡️ Admin' : '🎓 Learner'}</span>
              </button>
            )}

            {/* Admin Direct Button */}
            {(user.role === 'admin' || user.role === 'superadmin') && (
              <button
                onClick={() => onSelectTab('admin')}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition ${
                  currentTab === 'admin'
                    ? 'bg-indigo-600 text-white border-indigo-600'
                    : 'bg-indigo-50 text-indigo-700 border-indigo-200 hover:bg-indigo-100'
                }`}
                title="Admin Control Center"
              >
                Admin
              </button>
            )}
          </div>

          {/* Mobile Menu Toggle Button */}
          <div className="flex xl:hidden items-center gap-2">
            {!isSupabaseConfigured && (
              <button
                onClick={onToggleRole}
                className="px-2 py-1 text-xs font-bold bg-slate-100 rounded text-slate-700"
              >
                {user.role === 'admin' ? '🛡️ Admin' : '🎓 Learner'}
              </button>
            )}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-lg text-slate-600 hover:bg-slate-100"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="xl:hidden bg-white border-b border-slate-200 px-4 pt-2 pb-4 space-y-1 shadow-lg max-h-[80vh] overflow-y-auto">
          {primaryNavItems.map(item => {
            const Icon = item.icon;
            const isActive = currentTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  onSelectTab(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-xs font-bold ${
                  isActive
                    ? 'bg-emerald-50 text-emerald-700 font-bold'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <Icon className="w-4 h-4 text-slate-500" />
                  <span>{user.interfaceLanguage === 'bn' ? item.labelBn : item.labelEn}</span>
                </div>
                {item.badge !== undefined && (
                  <span className="px-2 py-0.5 bg-rose-500 text-white text-[10px] font-bold rounded-full">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}

          {(user.role === 'admin' || user.role === 'superadmin') && (
            <div className="pt-2 border-t">
              <button
                onClick={() => {
                  onSelectTab('admin');
                  setMobileMenuOpen(false);
                }}
                className="w-full flex items-center gap-2 px-3 py-2 text-xs font-bold text-indigo-700 bg-indigo-50 rounded-lg"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>মাস্টার অ্যাডমিন কন্ট্রোল সেন্টার</span>
              </button>
            </div>
          )}

          <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
            <button
              onClick={onOpenAuth}
              className="flex items-center gap-1.5 text-xs font-semibold text-slate-700"
            >
              <User className="w-4 h-4" />
              <span>প্রোফাইল: {user.name}</span>
            </button>
            <button
              onClick={onToggleLang}
              className="flex items-center gap-1.5 text-xs font-semibold text-slate-600"
            >
              <Globe className="w-4 h-4" />
              <span>{user.interfaceLanguage === 'bn' ? 'বাংলা' : 'English'}</span>
            </button>
          </div>
        </div>
      )}
    </header>
  );
};
