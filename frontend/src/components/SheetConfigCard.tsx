import React, { useState } from 'react';
import { Table, FileSpreadsheet, Columns, CheckSquare, Info, Link, Check, HelpCircle } from 'lucide-react';
import { SheetConfig } from '../types';
import { extractSheetId } from '../services/api';

interface SheetConfigCardProps {
  config: SheetConfig;
  onChange: (updated: Partial<SheetConfig>) => void;
  disabled?: boolean;
}

export const SheetConfigCard: React.FC<SheetConfigCardProps> = ({
  config,
  onChange,
  disabled = false,
}) => {
  const [showHelper, setShowHelper] = useState(false);
  const [pasteNotice, setPasteNotice] = useState(false);

  const handleSheetIdChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawVal = e.target.value;
    const extracted = extractSheetId(rawVal);
    
    if (rawVal.includes('docs.google.com') && extracted !== rawVal) {
      setPasteNotice(true);
      setTimeout(() => setPasteNotice(false), 3000);
      onChange({ sheetId: extracted });
    } else {
      onChange({ sheetId: rawVal });
    }
  };

  return (
    <div
      id="sheet-config-card"
      className="bg-[#F5EFEB] border border-[#E5DDD2] rounded-3xl p-6 sm:p-7 shadow-sm transition-all"
    >
      <div className="flex items-center justify-between mb-5 pb-4 border-b border-[#E7DED3]">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-xl bg-[#6B1728]/10 text-[#6B1728] flex items-center justify-center">
            <FileSpreadsheet className="w-4 h-4" />
          </div>
          <div>
            <h2 className="font-serif-title text-base sm:text-lg font-bold text-[#2B2527]">
              Google Sheets Yapılandırması
            </h2>
            <p className="text-xs text-[#756A6D]">
              Yoklamanın okunacağı ve yazılacağı tablo parametreleri
            </p>
          </div>
        </div>

        <button
          type="button"
          id="btn-toggle-sheet-help"
          onClick={() => setShowHelper(!showHelper)}
          className="text-xs text-[#756A6D] hover:text-[#2B2527] flex items-center gap-1 px-3 py-1.5 rounded-full bg-white border border-[#DDD3C7] shadow-2xs transition-colors"
        >
          <HelpCircle className="w-3.5 h-3.5" />
          <span>{showHelper ? 'Gizle' : 'Nasıl Bulunur?'}</span>
        </button>
      </div>

      {showHelper && (
        <div className="mb-5 p-4 rounded-2xl bg-white border border-[#DDD3C7] text-xs text-[#4A4044] space-y-2 animate-fadeIn">
          <div className="flex items-start gap-2.5">
            <Info className="w-4 h-4 text-[#6B1728] shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-[#2B2527]">Google Sheet ID Nedir?</p>
              <p className="text-[#655B5E] mt-0.5 leading-relaxed">
                Google E-Tablonuzun URL adresindeki <code className="text-[#6B1728] bg-[#F5EFEB] px-1.5 py-0.5 rounded font-mono font-medium">/d/</code> ile <code className="text-[#6B1728] bg-[#F5EFEB] px-1.5 py-0.5 rounded font-mono font-medium">/edit</code> arasındaki benzersiz koddur.
                İsterseniz doğrudan tüm linki yapıştırabilirsiniz; sistem ID&apos;yi otomatik ayıklar.
              </p>
            </div>
          </div>
          <p className="text-[11px] text-[#756A6D] pl-6 border-l-2 border-[#E5DDD2]">
            <strong>Önemli:</strong> FastAPI backend servisinizin Google Service Account hesabının bu tabloya <em>Düzenleyici (Editor)</em> yetkisine sahip olduğundan emin olun.
          </p>
        </div>
      )}

      {/* Grid of Inputs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-4">
        {/* Google Sheet ID Input */}
        <div className="lg:col-span-5">
          <label
            htmlFor="input-sheet-id"
            className="block text-xs font-semibold text-[#3A3235] mb-1.5 flex items-center justify-between"
          >
            <span className="flex items-center gap-1.5">
              <Link className="w-3.5 h-3.5 text-[#756A6D]" />
              Google Sheet ID veya Linki
              <span className="text-[#9A2840]">*</span>
            </span>
            {pasteNotice && (
              <span className="text-[10px] text-[#2E7D32] font-medium flex items-center gap-0.5">
                <Check className="w-3 h-3" /> ID ayıklandı
              </span>
            )}
          </label>
          <input
            id="input-sheet-id"
            type="text"
            value={config.sheetId}
            onChange={handleSheetIdChange}
            disabled={disabled}
            placeholder="Örn: 1BxiMVs0XRRM5q3f... veya tam URL"
            className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#DDD3C7] text-[#2B2527] placeholder-[#A4999C] text-xs font-mono focus:outline-none focus:ring-2 focus:ring-[#6B1728]/15 focus:border-[#6B1728] disabled:opacity-60 shadow-2xs"
          />
        </div>

        {/* Worksheet Name */}
        <div className="lg:col-span-3">
          <label
            htmlFor="input-worksheet"
            className="block text-xs font-semibold text-[#3A3235] mb-1.5 flex items-center gap-1.5"
          >
            <Table className="w-3.5 h-3.5 text-[#756A6D]" />
            Sayfa (Worksheet) Adı
          </label>
          <input
            id="input-worksheet"
            type="text"
            value={config.worksheet}
            onChange={(e) => onChange({ worksheet: e.target.value })}
            disabled={disabled}
            placeholder="Yoklama"
            className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#DDD3C7] text-[#2B2527] placeholder-[#A4999C] text-xs focus:outline-none focus:ring-2 focus:ring-[#6B1728]/15 focus:border-[#6B1728] disabled:opacity-60 shadow-2xs"
          />
        </div>

        {/* Roster Column */}
        <div className="lg:col-span-2">
          <label
            htmlFor="input-roster-col"
            className="block text-xs font-semibold text-[#3A3235] mb-1.5 flex items-center gap-1.5"
            title="Öğrenci/Katılımcı isimlerinin bulunduğu sütun"
          >
            <Columns className="w-3.5 h-3.5 text-[#756A6D]" />
            İsim Sütunu
          </label>
          <input
            id="input-roster-col"
            type="text"
            maxLength={3}
            value={config.rosterCol}
            onChange={(e) => onChange({ rosterCol: e.target.value.toUpperCase() })}
            disabled={disabled}
            placeholder="A"
            className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#DDD3C7] text-[#2B2527] placeholder-[#A4999C] text-xs font-bold text-center uppercase focus:outline-none focus:ring-2 focus:ring-[#6B1728]/15 focus:border-[#6B1728] disabled:opacity-60 shadow-2xs"
          />
        </div>

        {/* Attendance Column */}
        <div className="lg:col-span-2">
          <label
            htmlFor="input-attendance-col"
            className="block text-xs font-semibold text-[#3A3235] mb-1.5 flex items-center gap-1.5"
            title="Katılım işaretinin basılacağı sütun"
          >
            <CheckSquare className="w-3.5 h-3.5 text-[#756A6D]" />
            Yoklama Sütunu
          </label>
          <input
            id="input-attendance-col"
            type="text"
            maxLength={3}
            value={config.attendanceCol}
            onChange={(e) => onChange({ attendanceCol: e.target.value.toUpperCase() })}
            disabled={disabled}
            placeholder="E"
            className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#DDD3C7] text-[#2B2527] placeholder-[#A4999C] text-xs font-bold text-center uppercase focus:outline-none focus:ring-2 focus:ring-[#6B1728]/15 focus:border-[#6B1728] disabled:opacity-60 shadow-2xs"
          />
        </div>
      </div>
    </div>
  );
};
