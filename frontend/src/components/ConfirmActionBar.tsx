import React from 'react';
import { Send, Loader2, FileSpreadsheet, ArrowUpRight } from 'lucide-react';
import { AnalyzeResultItem } from '../types';

interface ConfirmActionBarProps {
  selectedItems: AnalyzeResultItem[];
  totalResultsCount: number;
  onConfirm: () => void;
  isConfirming: boolean;
  worksheet: string;
  attendanceCol: string;
  sheetId: string;
}

export const ConfirmActionBar: React.FC<ConfirmActionBarProps> = ({
  selectedItems,
  totalResultsCount,
  onConfirm,
  isConfirming,
  worksheet,
  attendanceCol,
  sheetId,
}) => {
  const rowIndices = selectedItems
    .map((item) => item.row_index)
    .filter((row): row is number => typeof row === 'number' && !isNaN(row));

  const uniqueRowIndices: number[] = Array.from(new Set<number>(rowIndices)).sort((a: number, b: number) => a - b);
  const rowIndicesString = uniqueRowIndices.join(', ');

  const googleSheetUrl = sheetId ? `https://docs.google.com/spreadsheets/d/${sheetId}/edit` : null;

  return (
    <div
      id="confirm-action-bar"
      className="sticky bottom-4 z-20 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 mt-8 animate-slideUp"
    >
      <div className="bg-[#F5EFEB] border border-[#E5DDD2] rounded-3xl p-4 sm:p-5 shadow-2xl backdrop-blur-md flex flex-col md:flex-row items-center justify-between gap-4">
        {/* Left: Summary & Selected Rows Info */}
        <div className="flex items-center gap-4 w-full md:w-auto">
          <div className="w-12 h-12 rounded-2xl bg-[#6B1728]/10 text-[#6B1728] flex items-center justify-center shrink-0">
            <FileSpreadsheet className="w-6 h-6" />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-serif-title text-sm sm:text-base font-bold text-[#2B2527]">
                {uniqueRowIndices.length} Katılımcı Onaylanmaya Hazır
              </span>
              <span className="text-xs text-[#756A6D]">
                (Toplam {totalResultsCount} katılımcı arasından)
              </span>
            </div>

            <div className="flex items-center gap-2 mt-1 text-xs text-[#756A6D] flex-wrap">
              <span className="font-medium text-[#756A6D]">Hedef:</span>
              <span className="px-2.5 py-0.5 rounded-full bg-white border border-[#DDD3C7] text-[#2B2527] font-mono text-[11px]">
                {worksheet || 'Yoklama'} / Sütun: {attendanceCol || 'E'}
              </span>

              {googleSheetUrl && (
                <a
                  href={googleSheetUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-[#6B1728] hover:underline inline-flex items-center gap-0.5 text-[11px] font-medium ml-1"
                >
                  Tabloyu Aç <ArrowUpRight className="w-3 h-3" />
                </a>
              )}
            </div>

            {uniqueRowIndices.length > 0 && (
              <p className="text-[11px] text-[#8C8084] font-mono truncate max-w-md mt-1">
                İşlenecek Satırlar: [{rowIndicesString}]
              </p>
            )}
          </div>
        </div>

        {/* Right: Confirmation CTA Button */}
        <div className="w-full md:w-auto flex items-center gap-3">
          <button
            type="button"
            id="btn-confirm-to-sheet"
            onClick={onConfirm}
            disabled={isConfirming || uniqueRowIndices.length === 0}
            className="w-full md:w-auto px-7 py-3 rounded-full font-medium text-xs sm:text-sm bg-[#6B1728] hover:bg-[#54121F] text-white shadow-md flex items-center justify-center gap-2.5 transition-all disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer active:scale-95"
          >
            {isConfirming ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Sheet&apos;e Yazılıyor (/confirm)...</span>
              </>
            ) : (
              <>
                <Send className="w-4 h-4" />
                <span>Seçilenleri Sheet&apos;e İşle ({uniqueRowIndices.length} Kişi)</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
