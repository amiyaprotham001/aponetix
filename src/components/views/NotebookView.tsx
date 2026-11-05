import React, { useState } from 'react';
import {
  Bookmark,
  Search,
  Plus,
  Trash2,
  Download,
  Volume2,
  Tag,
  Check,
} from 'lucide-react';
import { NotebookItem } from '../../types';
import { StorageService } from '../../lib/storage';
import { speakEnglish } from '../../lib/audio';

export const NotebookView: React.FC = () => {
  const [items, setItems] = useState<NotebookItem[]>(() => StorageService.getNotebook());
  const [search, setSearch] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newTranslation, setNewTranslation] = useState('');
  const [newNote, setNewNote] = useState('');
  const [newTag, setNewTag] = useState('');

  const refreshItems = () => {
    setItems(StorageService.getNotebook());
  };

  const handleDelete = (id: string) => {
    StorageService.removeFromNotebook(id);
    refreshItems();
  };

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;

    StorageService.addToNotebook({
      entryType: 'sentence',
      title: newTitle.trim(),
      translationBn: newTranslation.trim() || 'ব্যক্তিগত সংরক্ষিত বাক্য',
      notes: newNote.trim() || undefined,
      tags: newTag ? newTag.split(',').map(t => t.trim()) : ['Custom'],
    });

    setNewTitle('');
    setNewTranslation('');
    setNewNote('');
    setNewTag('');
    setShowAddModal(false);
    refreshItems();
  };

  const handleExportNotebook = () => {
    const text = items
      .map(
        i =>
          `[${i.entryType.toUpperCase()}] ${i.title}\nবাংলা অর্থ: ${i.translationBn}\nনোট: ${i.notes || 'N/A'}\nট্যাগ: ${i.tags.join(', ')}\n`
      )
      .join('\n---\n\n');
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `fluentstep-notebook-${new Date().toISOString().split('T')[0]}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const filtered = items.filter(
    i =>
      search === '' ||
      i.title.toLowerCase().includes(search.toLowerCase()) ||
      i.translationBn.includes(search) ||
      i.tags.some(t => t.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <div className="space-y-8 py-4 max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-emerald-600 flex items-center gap-1.5">
            <Bookmark className="w-4 h-4 text-emerald-600" />
            <span>ব্যক্তিগত লার্নিং নোটবুক</span>
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">
            My Learning Notebook
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            লেসন ও ভোকাবুলারি একাডেমি থেকে আপনার সংরক্ষিত প্রয়োজনীয় শব্দ ও ব্যক্তিগত নোট।
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl shadow-xs transition"
          >
            <Plus className="w-4 h-4" />
            <span>নতুন নোট যোগ করুন</span>
          </button>
          <button
            onClick={handleExportNotebook}
            className="flex items-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs rounded-xl transition"
            title="নোটবুক ডাউনলোড করুন"
          >
            <Download className="w-4 h-4" />
            <span>এক্সপোর্ট</span>
          </button>
        </div>
      </div>

      {/* Search Bar */}
      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="নোটবুকে খুঁজুন (শব্দ, অর্থ বা ট্যাগ)..."
          className="w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-slate-300 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
        />
      </div>

      {/* Add Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-bold text-slate-900 text-base">নতুন ব্যক্তিগত এন্ট্রি যোগ করুন</h3>
              <button onClick={() => setShowAddModal(false)} className="text-slate-400 font-bold">✕</button>
            </div>

            <form onSubmit={handleAddSubmit} className="space-y-3">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">ইংরেজি শব্দ বা বাক্য:</label>
                <input
                  type="text"
                  required
                  value={newTitle}
                  onChange={e => setNewTitle(e.target.value)}
                  placeholder="e.g. In spite of..."
                  className="w-full px-3 py-2 border rounded-xl text-sm font-english"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">বাংলা অর্থ বা ভাবার্থ:</label>
                <input
                  type="text"
                  value={newTranslation}
                  onChange={e => setNewTranslation(e.target.value)}
                  placeholder="e.g. সত্ত্বেও..."
                  className="w-full px-3 py-2 border rounded-xl text-sm"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">ব্যক্তিগত নোট বা টিপস:</label>
                <textarea
                  rows={2}
                  value={newNote}
                  onChange={e => setNewNote(e.target.value)}
                  placeholder="e.g. এর পরে noun বা gerund বসে..."
                  className="w-full px-3 py-2 border rounded-xl text-sm"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">ট্যাগসমূহ (কমা দিয়ে আলাদা করুন):</label>
                <input
                  type="text"
                  value={newTag}
                  onChange={e => setNewTag(e.target.value)}
                  placeholder="e.g. IELTS, Writing, Preposition"
                  className="w-full px-3 py-2 border rounded-xl text-xs"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-600 text-white font-bold text-xs rounded-xl shadow-xs"
                >
                  সংরক্ষণ করুন
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Items List */}
      <div className="space-y-3">
        {filtered.map(item => (
          <div
            key={item.id}
            className="p-5 bg-white border border-slate-200 rounded-2xl shadow-xs hover:border-slate-300 transition flex items-start justify-between gap-4"
          >
            <div className="space-y-1.5 flex-1">
              <div className="flex items-center gap-2">
                <span className="text-lg font-bold text-slate-900 font-english">
                  {item.title}
                </span>
                <button
                  onClick={() => speakEnglish(item.title)}
                  className="p-1 rounded text-slate-400 hover:text-emerald-700"
                  title="উচ্চারণ শুনুন"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                </button>
                <span className="text-[10px] uppercase font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded">
                  {item.entryType}
                </span>
              </div>

              <div className="text-xs font-bold text-emerald-900">
                {item.translationBn}
              </div>

              {item.notes && (
                <div className="text-xs text-slate-600 bg-slate-50 p-2.5 rounded-xl border border-slate-100 mt-1">
                  💡 {item.notes}
                </div>
              )}

              {item.tags && item.tags.length > 0 && (
                <div className="flex flex-wrap gap-1 pt-1">
                  {item.tags.map((t, idx) => (
                    <span key={idx} className="text-[10px] font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md flex items-center gap-1">
                      <Tag className="w-2.5 h-2.5" />
                      <span>{t}</span>
                    </span>
                  ))}
                </div>
              )}
            </div>

            <button
              onClick={() => handleDelete(item.id)}
              className="text-slate-400 hover:text-rose-600 p-2 rounded-lg hover:bg-rose-50 transition"
              title="মুছে ফেলুন"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}

        {filtered.length === 0 && (
          <div className="text-center py-16 bg-white rounded-2xl border border-dashed border-slate-300">
            <Bookmark className="w-10 h-10 text-slate-300 mx-auto mb-2" />
            <h3 className="text-sm font-bold text-slate-700">নোটবুকে কোনো এন্ট্রি পাওয়া যায়নি</h3>
            <p className="text-xs text-slate-500 mt-1">
              ভোকাবুলারি একাডেমি বা লেসন থেকে প্রয়োজনীয় শব্দ সংরক্ষণ করুন।
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
