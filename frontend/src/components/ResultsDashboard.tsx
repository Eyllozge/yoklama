import React, { useState, useMemo } from 'react';
import {
  CheckCircle2,
  AlertTriangle,
  Search,
  CheckSquare,
  Square,
  Hash,
  ArrowRight,
  Users,
  ShieldCheck,
  Edit2,
  Check,
  X,
  FileSpreadsheet,
} from 'lucide-react';
import { AnalyzeResultItem } from '../types';

interface ResultsDashboardProps {
  results: AnalyzeResultItem[];
  onToggleItem: (id: string) => void;
  onSelectAllSection: (status: 'auto' | 'review', select: boolean) => void;
  onUpdateItem: (id: string, updates: Partial<AnalyzeResultItem>) => void;
  attendanceCol: string;
  worksheet: string;
}

export const ResultsDashboard: React.FC<ResultsDashboardProps> = ({
  results,
  onToggleItem,
  onSelectAllSection,
  onUpdateItem,
  attendanceCol,
  worksheet,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [activeFilter, setActiveFilter] = useState<'all' | 'auto' | 'review' | 'selected'>('all');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editMatchedName, setEditMatchedName] = useState('');
  const [editRowIndex, setEditRowIndex] = useState<string>('');

  // Partition results into Auto and Review
  const autoItems = useMemo(() => results.filter((r) => r.status === 'auto'), [results]);
  const reviewItems = useMemo(() => results.filter((r) => r.status === 'review'), [results]);
  const selectedItems = useMemo(() => results.filter((r) => r.selected && r.row_index !== null), [results]);

  // Filtered lists based on search and active tab
  const filteredResults = useMemo(() => {
    return results.filter((item) => {
      const matchesSearch =
        item.ocr_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (item.matched_name && item.matched_name.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (item.row_index && item.row_index.toString().includes(searchTerm));

      if (!matchesSearch) return false;

      if (activeFilter === 'auto') return item.status === 'auto';
      if (activeFilter === 'review') return item.status === 'review';
      if (activeFilter === 'selected') return item.selected;
      return true;
    });
  }, [results, searchTerm, activeFilter]);

  const filteredAuto = useMemo(
    () => filteredResults.filter((r) => r.status === 'auto'),
    [filteredResults]
  );
  const filteredReview = useMemo(
    () => filteredResults.filter((r) => r.status === 'review'),
    [filteredResults]
  );

  const isAllAutoSelected = autoItems.length > 0 && autoItems.every((item) => item.selected);
  const isAllReviewSelected = reviewItems.length > 0 && reviewItems.every((item) => item.selected);

  const startEdit = (item: AnalyzeResultItem) => {
    setEditingId(item.id);
    setEditMatchedName(item.matched_name || '');
    setEditRowIndex(item.row_index ? item.row_index.toString() : '');
  };

  const saveEdit = (id: string) => {
    const parsedRow = parseInt(editRowIndex, 10);
    onUpdateItem(id, {
      matched_name: editMatchedName.trim() || null,
      row_index: !isNaN(parsedRow) && parsedRow > 0 ? parsedRow : null,
      isEdited: true,
      selected: !isNaN(parsedRow) && parsedRow > 0,
    });
    setEditingId(null);
  };

  const cancelEdit = () => {
    setEditingId(null);
  };

  return (
    <div id="results-dashboard-section" className="space-y-6 animate-fadeIn">
      {/* KPI Stats Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
        {/* Stat 1: Toplam Okunan */}
        <div className="bg-[#F5EFEB] border border-[#E5DDD2] rounded-3xl p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#756A6D]">Toplam OCR</span>
            <Users className="w-4 h-4 text-[#756A6D]" />
          </div>
          <p className="text-2xl font-bold text-[#2B2527] mt-1.5">{results.length}</p>
          <span className="text-[11px] text-[#8C8084]">Okunan katılımcı</span>
        </div>

        {/* Stat 2: Otomatik Eşleşen */}
        <div className="bg-[#F5EFEB] border border-[#E5DDD2] rounded-3xl p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#2E7D32]">Otomatik Eşleşen</span>
            <ShieldCheck className="w-4 h-4 text-[#2E7D32]" />
          </div>
          <p className="text-2xl font-bold text-[#2E7D32] mt-1.5">{autoItems.length}</p>
          <span className="text-[11px] text-[#558B2F]">Güven skoru yüksek</span>
        </div>

        {/* Stat 3: Manuel Kontrol */}
        <div className="bg-[#F5EFEB] border border-[#E5DDD2] rounded-3xl p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#C26700]">Manuel İnceleme</span>
            <AlertTriangle className="w-4 h-4 text-[#C26700]" />
          </div>
          <p className="text-2xl font-bold text-[#C26700] mt-1.5">{reviewItems.length}</p>
          <span className="text-[11px] text-[#B26A00]">Kontrol gerekli</span>
        </div>

        {/* Stat 4: Seçili / Sheet'e İşlenecek */}
        <div className="bg-[#6B1728] border border-[#7D1E31] rounded-3xl p-5 shadow-sm text-white">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#F5EFEB] tracking-wide">
              İşlenecek Kişi
            </span>
            <FileSpreadsheet className="w-4 h-4 text-[#F5EFEB]" />
          </div>
          <p className="text-2xl font-bold text-white mt-1.5">{selectedItems.length}</p>
          <span className="text-[11px] text-[#EAD8D8]">
            {worksheet} / {attendanceCol} sütununa
          </span>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-[#F5EFEB] border border-[#E5DDD2] rounded-3xl p-4 sm:p-5 flex flex-col sm:flex-row items-center justify-between gap-3 shadow-sm">
        {/* Search */}
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-[#756A6D] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            id="input-search-results"
            type="text"
            placeholder="İsim veya satır no ara..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-8 py-2 rounded-full bg-white border border-[#DDD3C7] text-[#2B2527] placeholder-[#A4999C] text-xs focus:outline-none focus:ring-2 focus:ring-[#6B1728]/15 focus:border-[#6B1728] shadow-2xs"
          />
          {searchTerm && (
            <button
              onClick={() => setSearchTerm('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#756A6D] hover:text-[#2B2527]"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Filter Tabs */}
        <div className="flex items-center gap-1.5 w-full sm:w-auto overflow-x-auto pb-1 sm:pb-0">
          <button
            id="tab-filter-all"
            onClick={() => setActiveFilter('all')}
            className={`px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-all ${
              activeFilter === 'all'
                ? 'bg-[#2B2527] text-white shadow-sm'
                : 'bg-white text-[#574E51] border border-[#DDD3C7] hover:text-[#2B2527]'
            }`}
          >
            Tümü ({results.length})
          </button>
          <button
            id="tab-filter-auto"
            onClick={() => setActiveFilter('auto')}
            className={`px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-all ${
              activeFilter === 'auto'
                ? 'bg-[#2E7D32] text-white shadow-sm'
                : 'bg-white text-[#2E7D32] border border-[#DDD3C7] hover:bg-[#FAFDF8]'
            }`}
          >
            Otomatik ({autoItems.length})
          </button>
          <button
            id="tab-filter-review"
            onClick={() => setActiveFilter('review')}
            className={`px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-all ${
              activeFilter === 'review'
                ? 'bg-[#C26700] text-white shadow-sm'
                : 'bg-white text-[#C26700] border border-[#DDD3C7] hover:bg-[#FFFDF9]'
            }`}
          >
            Manuel ({reviewItems.length})
          </button>
          <button
            id="tab-filter-selected"
            onClick={() => setActiveFilter('selected')}
            className={`px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-all ${
              activeFilter === 'selected'
                ? 'bg-[#6B1728] text-white shadow-sm'
                : 'bg-white text-[#6B1728] border border-[#DDD3C7] hover:bg-[#FAF6F2]'
            }`}
          >
            Seçilenler ({selectedItems.length})
          </button>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* BÖLÜM 1: OTOMATİK EŞLEŞENLER (status: 'auto') */}
      {/* ========================================================================= */}
      {(activeFilter === 'all' || activeFilter === 'auto') && (
        <div
          id="section-auto-matches"
          className="bg-[#F5EFEB] border border-[#E5DDD2] rounded-3xl p-6 sm:p-7 shadow-sm transition-all"
        >
          {/* Section Header */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-4 mb-4 border-b border-[#E7DED3]">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-[#2E7D32]/10 text-[#2E7D32] flex items-center justify-center">
                <CheckCircle2 className="w-4 h-4" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-serif-title text-base font-bold text-[#2B2527]">
                    Otomatik Eşleşenler
                  </h3>
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#E8F5E9] text-[#2E7D32] border border-[#C8E6C9]">
                    {autoItems.length} Katılımcı
                  </span>
                </div>
                <p className="text-xs text-[#756A6D]">
                  Yüksek benzerlik skoru ile kesin eşleşen kayıtlar (Önceden seçili)
                </p>
              </div>
            </div>

            {/* Batch Toggle */}
            {autoItems.length > 0 && (
              <button
                type="button"
                id="btn-toggle-all-auto"
                onClick={() => onSelectAllSection('auto', !isAllAutoSelected)}
                className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium bg-white hover:bg-[#FAFDF8] border border-[#DDD3C7] text-[#2E7D32] shadow-2xs transition-colors"
              >
                {isAllAutoSelected ? (
                  <>
                    <CheckSquare className="w-3.5 h-3.5 text-[#2E7D32]" />
                    <span>Tüm Seçimi Kaldır</span>
                  </>
                ) : (
                  <>
                    <Square className="w-3.5 h-3.5 text-[#2E7D32]" />
                    <span>Tümünü Seç ({autoItems.length})</span>
                  </>
                )}
              </button>
            )}
          </div>

          {/* List or Table */}
          {filteredAuto.length === 0 ? (
            <div className="py-8 text-center text-[#8C8084] text-xs">
              {autoItems.length === 0
                ? 'Otomatik eşleşen katılımcı bulunamadı.'
                : 'Arama kriterine uygun otomatik eşleşme bulunamadı.'}
            </div>
          ) : (
            <div className="space-y-2.5">
              {filteredAuto.map((item, idx) => (
                <div
                  key={item.id}
                  id={`auto-item-${idx}`}
                  onClick={() => onToggleItem(item.id)}
                  className={`flex flex-col sm:flex-row sm:items-center justify-between p-3.5 rounded-2xl border transition-all cursor-pointer shadow-2xs ${
                    item.selected
                      ? 'bg-white border-[#2E7D32]/40 ring-1 ring-[#2E7D32]/20'
                      : 'bg-white/60 border-[#E5DDD2] opacity-60 hover:opacity-100'
                  }`}
                >
                  {/* Left: Checkbox + Row # + Names */}
                  <div className="flex items-start sm:items-center gap-3 min-w-0 flex-1">
                    <div className="pt-0.5 sm:pt-0">
                      {item.selected ? (
                        <div className="w-5 h-5 rounded-lg bg-[#2E7D32] flex items-center justify-center text-white">
                          <Check className="w-3.5 h-3.5 stroke-[3]" />
                        </div>
                      ) : (
                        <div className="w-5 h-5 rounded-lg border-2 border-[#DDD3C7] bg-white" />
                      )}
                    </div>

                    {/* Row Index Badge */}
                    <div className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#F5EFEB] border border-[#E5DDD2] text-[#2B2527] font-mono text-xs font-bold shrink-0">
                      <Hash className="w-3 h-3 text-[#756A6D]" />
                      <span>Satır {item.row_index ?? '?'}</span>
                    </div>

                    {/* Names comparison */}
                    <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2.5 min-w-0">
                      <div className="min-w-0">
                        <span className="text-[10px] text-[#756A6D] block sm:hidden">OCR:</span>
                        <span className="text-xs text-[#574E51] truncate block">
                          {item.ocr_name}
                        </span>
                      </div>

                      <ArrowRight className="w-3.5 h-3.5 text-[#2E7D32] shrink-0 hidden sm:block" />

                      <div className="min-w-0">
                        <span className="text-[10px] text-[#756A6D] block sm:hidden">Eşleşen:</span>
                        <span className="text-xs font-semibold text-[#2B2527] truncate block">
                          {item.matched_name || '—'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Right: Score + Source */}
                  <div className="flex items-center justify-between sm:justify-end gap-3 mt-2 sm:mt-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-[#E7DED3]">
                    <div className="flex items-center gap-1.5">
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[#E8F5E9] border border-[#C8E6C9] text-[#2E7D32]">
                        %{item.score} Benzerlik
                      </span>
                      {item.sourceImageName && (
                        <span className="text-[10px] text-[#8C8084] truncate max-w-[100px] hidden md:inline" title={item.sourceImageName}>
                          {item.sourceImageName}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* BÖLÜM 2: MANUEL KONTROL GEREKLİ (status: 'review') */}
      {/* ========================================================================= */}
      {(activeFilter === 'all' || activeFilter === 'review') && (
        <div
          id="section-review-matches"
          className="bg-[#F5EFEB] border border-[#E5DDD2] rounded-3xl p-6 sm:p-7 shadow-sm transition-all"
        >
          {/* Section Header */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-4 mb-4 border-b border-[#E7DED3]">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-[#C26700]/10 text-[#C26700] flex items-center justify-center">
                <AlertTriangle className="w-4 h-4" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-serif-title text-base font-bold text-[#2B2527]">
                    Manuel Kontrol Gerekli
                  </h3>
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#FFF3E0] text-[#C26700] border border-[#FFE0B2]">
                    {reviewItems.length} Katılımcı
                  </span>
                </div>
                <p className="text-xs text-[#756A6D]">
                  OCR okuması ile liste ismi tam örtüşmedi. Yan yana kontrol edip onaylayınız.
                </p>
              </div>
            </div>

            {/* Batch Toggle */}
            {reviewItems.length > 0 && (
              <button
                type="button"
                id="btn-toggle-all-review"
                onClick={() => onSelectAllSection('review', !isAllReviewSelected)}
                className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium bg-white hover:bg-[#FFFDF9] border border-[#DDD3C7] text-[#C26700] shadow-2xs transition-colors"
              >
                {isAllReviewSelected ? (
                  <>
                    <CheckSquare className="w-3.5 h-3.5 text-[#C26700]" />
                    <span>Tüm Seçimi Kaldır</span>
                  </>
                ) : (
                  <>
                    <Square className="w-3.5 h-3.5 text-[#C26700]" />
                    <span>Tümünü Seç ({reviewItems.length})</span>
                  </>
                )}
              </button>
            )}
          </div>

          {/* List */}
          {filteredReview.length === 0 ? (
            <div className="py-8 text-center text-[#8C8084] text-xs">
              {reviewItems.length === 0
                ? 'Manuel kontrol gerektiren kayıt yok.'
                : 'Arama kriterine uygun inceleme kaydı bulunamadı.'}
            </div>
          ) : (
            <div className="space-y-3">
              {filteredReview.map((item, idx) => {
                const isEditing = editingId === item.id;

                return (
                  <div
                    key={item.id}
                    id={`review-item-${idx}`}
                    className={`p-4 rounded-2xl border transition-all shadow-2xs ${
                      item.selected
                        ? 'bg-white border-[#C26700]/50 ring-1 ring-[#C26700]/20'
                        : 'bg-white/80 border-[#E5DDD2] hover:border-[#C26700]/30'
                    }`}
                  >
                    {isEditing ? (
                      /* Inline Edit Mode */
                      <div className="space-y-3" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-[#2B2527]">
                            Katılımcı Bilgilerini Düzenle
                          </span>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => saveEdit(item.id)}
                              className="px-3 py-1 rounded-full bg-[#6B1728] hover:bg-[#54121F] text-white text-xs font-medium flex items-center gap-1 shadow-sm"
                            >
                              <Check className="w-3 h-3" /> Kaydet
                            </button>
                            <button
                              type="button"
                              onClick={cancelEdit}
                              className="px-3 py-1 rounded-full bg-white border border-[#DDD3C7] text-[#756A6D] hover:text-[#2B2527] text-xs font-medium"
                            >
                              İptal
                            </button>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                          <div>
                            <label className="block text-[11px] text-[#756A6D] mb-1">
                              OCR Ham İsim
                            </label>
                            <input
                              type="text"
                              disabled
                              value={item.ocr_name}
                              className="w-full px-3 py-2 rounded-xl bg-[#F5EFEB] border border-[#DDD3C7] text-xs text-[#756A6D]"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] text-[#2B2527] mb-1 font-semibold">
                              Doğru Liste İsmi
                            </label>
                            <input
                              type="text"
                              value={editMatchedName}
                              onChange={(e) => setEditMatchedName(e.target.value)}
                              placeholder="Örn: Av. Mehmet Kaya"
                              className="w-full px-3 py-2 rounded-xl bg-white border border-[#C26700] text-xs text-[#2B2527] focus:outline-none"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] text-[#2B2527] mb-1 font-semibold">
                              Sheet Satır No (#)
                            </label>
                            <input
                              type="number"
                              value={editRowIndex}
                              onChange={(e) => setEditRowIndex(e.target.value)}
                              placeholder="Örn: 14"
                              className="w-full px-3 py-2 rounded-xl bg-white border border-[#C26700] text-xs text-[#2B2527] font-bold focus:outline-none"
                            />
                          </div>
                        </div>
                      </div>
                    ) : (
                      /* Display Mode (Side-by-side) */
                      <div className="flex flex-col gap-3">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          {/* Left: Checkbox + Row index */}
                          <div className="flex items-center gap-3">
                            <button
                              type="button"
                              id={`checkbox-review-${idx}`}
                              onClick={() => {
                                if (item.row_index !== null) {
                                  onToggleItem(item.id);
                                } else {
                                  startEdit(item);
                                }
                              }}
                              className="flex items-center gap-2"
                              title={
                                item.row_index === null
                                  ? 'Satır numarası bulunamadı, düzenlemek için tıklayın'
                                  : 'Yoklama listesine dahil et / çıkar'
                              }
                            >
                              {item.selected ? (
                                <div className="w-5 h-5 rounded-lg bg-[#C26700] flex items-center justify-center text-white">
                                  <Check className="w-3.5 h-3.5 stroke-[3]" />
                                </div>
                              ) : (
                                <div className="w-5 h-5 rounded-lg border-2 border-[#DDD3C7] bg-white" />
                              )}
                              <span className="text-xs font-semibold text-[#2B2527]">
                                {item.selected ? 'İşaretli (Sheet\'e Yazılacak)' : 'İşaretsiz'}
                              </span>
                            </button>

                            {/* Row Index Badge */}
                            {item.row_index !== null ? (
                              <span className="px-2.5 py-0.5 rounded-lg bg-[#F5EFEB] border border-[#E5DDD2] text-[#2B2527] font-mono text-xs font-bold">
                                Satır #{item.row_index}
                              </span>
                            ) : (
                              <span className="px-2.5 py-0.5 rounded-lg bg-[#FFEBEE] border border-[#FFCDD2] text-[#C62828] text-[11px] font-semibold">
                                Satır Belirsiz
                              </span>
                            )}
                          </div>

                          {/* Right: Confidence Pill & Edit Button */}
                          <div className="flex items-center gap-2 justify-end">
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${
                                item.score >= 70
                                  ? 'bg-[#FFF3E0] border border-[#FFE0B2] text-[#C26700]'
                                  : 'bg-[#FFEBEE] border border-[#FFCDD2] text-[#C62828]'
                              }`}
                            >
                              %{item.score} Benzerlik
                            </span>

                            <button
                              type="button"
                              onClick={() => startEdit(item)}
                              className="p-1.5 rounded-lg bg-[#F5EFEB] hover:bg-white border border-[#DDD3C7] text-[#756A6D] hover:text-[#2B2527] transition-colors"
                              title="Eşleşmeyi veya Satır Numarasını Elle Düzenle"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        {/* Side-by-side comparison boxes */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 bg-[#FAF6F2] p-3 rounded-2xl border border-[#E5DDD2]">
                          {/* OCR Raw Name */}
                          <div className="flex flex-col">
                            <span className="text-[10px] font-semibold text-[#756A6D] uppercase tracking-wider mb-0.5">
                              🔍 Zoom OCR Okunan Ham İsim
                            </span>
                            <span className="text-xs text-[#2B2527] bg-white px-3 py-2 rounded-xl border border-[#DDD3C7] font-mono">
                              {item.ocr_name}
                            </span>
                          </div>

                          {/* Matched Roster Name */}
                          <div className="flex flex-col">
                            <span className="text-[10px] font-semibold text-[#C26700] uppercase tracking-wider mb-0.5 flex items-center justify-between">
                              <span>📋 En Yakın Liste Eşleşmesi</span>
                              {item.isEdited && (
                                <span className="text-[9px] text-[#2E7D32]">(Düzenlendi)</span>
                              )}
                            </span>
                            <span className="text-xs font-semibold text-[#2B2527] bg-white px-3 py-2 rounded-xl border border-[#DDD3C7] font-mono">
                              {item.matched_name || '(Eşleşen isim bulunamadı)'}
                            </span>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
