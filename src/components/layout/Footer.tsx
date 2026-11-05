import React from 'react';
import { Download, RefreshCw, ShieldCheck, Heart, Upload } from 'lucide-react';
import { StorageService } from '../../lib/storage';

interface FooterProps {
  onSelectTab: (tab: string) => void;
  onRefreshData: () => void;
  canManageData: boolean;
}

export const Footer: React.FC<FooterProps> = ({ onSelectTab, onRefreshData, canManageData }) => {
  const handleExport = () => {
    const json = StorageService.exportAllDataJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `fluentstep-bd-export-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    try {
      const result = StorageService.importDataJson(await file.text());
      alert(result.message);
      if (result.success) onRefreshData();
    } catch (error) {
      console.error('Failed to import backup file:', error);
      alert('ব্যাকআপ ফাইল পড়া যায়নি। একটি বৈধ JSON ফাইল নির্বাচন করুন।');
    }
  };

  const handleReset = () => {
    if (confirm('আপনি কি নিশ্চিত যে সমস্ত অগ্রগতি ও ডেটা ডিফল্ট অবস্থায় রিসেট করতে চান?')) {
      StorageService.resetToDefault();
      onRefreshData();
    }
  };

  return (
    <footer className="bg-slate-900 text-slate-400 text-sm mt-16 border-t border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
          
          <div className="md:col-span-2 space-y-3">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-emerald-500 text-white font-bold flex items-center justify-center text-sm">
                FS
              </div>
              <span className="font-extrabold text-white text-lg font-english tracking-tight">
                FluentStep <span className="text-emerald-400">BD</span>
              </span>
            </div>
            <p className="text-slate-400 text-xs sm:text-sm leading-relaxed max-w-lg">
              বাংলাদেশের শিক্ষার্থীদের জন্য ধাপে ধাপে ইংরেজি শিক্ষা ও আইইএলটিএস প্রস্তুতির স্বয়ংক্রিয় প্ল্যাটফর্ম।
              শূন্য থেকে শুরু করে সাবলীল ইংরেজি ও ব্যান্ড ৭+ লক্ষ্য অর্জনে বাস্তবসম্মত অনুশীলন।
            </p>
            <div className="text-[11px] text-slate-300 leading-normal bg-slate-800/80 p-3 rounded-lg border border-slate-700/60">
              <strong className="text-slate-200">আইনি ও সতর্কমূলক বিজ্ঞপ্তি:</strong> ফ্লুয়েন্টস্টেপ বিডি একটি স্বাধীন শিক্ষামূলক সেবা।
              এটি British Council, IDP, Cambridge Assessment বা IELTS এর সাথে অনুমোদিত বা অংশীদার নয়।
              প্রদত্ত ব্যান্ড স্কোরসমূহ শিক্ষামূলক অনুশীলনের সুবিধার্থে অনুমিত।
            </div>
          </div>

          <div>
            <h4 className="text-white text-xs font-bold uppercase tracking-wider mb-3">
              মূল মডিউলসমূহ
            </h4>
            <ul className="space-y-2 text-xs">
              <li>
                <button onClick={() => onSelectTab('courses')} className="hover:text-emerald-400 transition">
                  • বর্ণমালা ও প্রাথমিক উচ্চারণ (Pre-A1)
                </button>
              </li>
              <li>
                <button onClick={() => onSelectTab('vocabulary')} className="hover:text-emerald-400 transition">
                  • ভোকাবুলারি একাডেমি (V1-V5 Forms)
                </button>
              </li>
              <li>
                <button onClick={() => onSelectTab('sentence-lab')} className="hover:text-emerald-400 transition">
                  • বাক্য বিশ্লেষণাগার (Sentence Lab)
                </button>
              </li>
              <li>
                <button onClick={() => onSelectTab('ielts')} className="hover:text-emerald-400 transition">
                  • আইইএলটিএস প্রস্তুতি কেন্দ্র
                </button>
              </li>
              <li>
                <button onClick={() => onSelectTab('srs')} className="hover:text-emerald-400 transition">
                  • স্পেসড রিপিটিশন রিভিশন (SM-2)
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-white text-xs font-bold uppercase tracking-wider mb-3">
              ডেটা ও ব্যবস্থাপনা
            </h4>
            <div className="space-y-2.5">
              {canManageData && (
                <button
                  onClick={() => onSelectTab('admin')}
                  className="w-full flex items-center justify-center gap-1.5 px-3 py-2 bg-indigo-600/30 hover:bg-indigo-600/50 text-indigo-300 border border-indigo-500/40 rounded-lg text-xs font-semibold transition"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>মাস্টার অ্যাডমিন কন্ট্রোল সেন্টার</span>
                </button>
              )}

              <button
                onClick={handleExport}
                className="w-full flex items-center justify-center gap-1.5 px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xs font-medium transition"
              >
                <Download className="w-3.5 h-3.5" />
                <span>ডেটা ব্যাকআপ এক্সপোর্ট (JSON)</span>
              </button>

              <label
                htmlFor="fluentstep-backup-import"
                className="w-full flex items-center justify-center gap-1.5 px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xs font-medium transition cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>ডেটা ব্যাকআপ ইমপোর্ট (JSON)</span>
              </label>
              <input
                id="fluentstep-backup-import"
                type="file"
                accept="application/json,.json"
                onChange={handleImport}
                className="hidden"
              />

              {canManageData && (
                <button
                  onClick={handleReset}
                  className="w-full flex items-center justify-center gap-1.5 px-3 py-2 bg-slate-800 hover:bg-rose-950/40 text-slate-400 hover:text-rose-400 rounded-lg text-xs font-medium transition"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>ডেটা রিসেট (Default Reset)</span>
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="pt-6 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-300 gap-3">
          <p>© 2026 FluentStep BD. Developed for Bangladeshi learners with precision.</p>
          <div className="flex items-center gap-1 text-slate-300">
            <span>Made with</span>
            <Heart className="w-3.5 h-3.5 text-rose-500 fill-rose-500" />
            <span>for real fluency</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
