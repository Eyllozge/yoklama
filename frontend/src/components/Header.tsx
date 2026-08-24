import React from 'react';
import { Settings, Sparkles, RefreshCw } from 'lucide-react';
import { SheetConfig } from '../types';

interface HeaderProps {
  config: SheetConfig;
  onOpenSettings: () => void;
  onLoadMockData: () => void;
  onResetAll: () => void;
  hasResults: boolean;
  isAnalyzing: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  onOpenSettings,
  onLoadMockData,
  onResetAll,
  hasResults,
  isAnalyzing,
}) => {
  return (
    <header className="bg-[#56111D]/80 border-b border-[#781B2D]/60 backdrop-blur-md sticky top-0 z-30 shadow-md" id="main-header">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-col sm:flex-row items-center justify-between gap-4">
        {/* Brand identity */}
        <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-start">
          <div className="flex items-center gap-3">
            <div>
              <span className="font-serif-title text-xl font-bold tracking-wide text-white">
                Lawducation
              </span>
              <p className="text-xs text-[#EAD8D8]/80 font-normal">
                Zoom Katılımcı Analizi & Google Sheets Entegrasyonu
              </p>
            </div>
          </div>

          {/* Mobile settings trigger */}
          <button
            id="btn-settings-mobile"
            onClick={onOpenSettings}
            className="sm:hidden p-2 rounded-xl bg-[#4A0E19] border border-[#781B2D] text-[#F5EFEB] hover:bg-[#5E1322]"
            title="Backend Ayarları"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>

        {/* Action Controls */}
        <div className="flex items-center flex-wrap gap-2.5 w-full sm:w-auto justify-end">
          {/* Demo Data Test Button */}
          <button
            id="btn-load-demo"
            onClick={onLoadMockData}
            disabled={isAnalyzing}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium bg-[#F5EFEB] hover:bg-white text-[#4A0E19] border border-[#E5DDD2] transition-colors shadow-sm disabled:opacity-50"
            title="Örnek Zoom OCR verisi ile arayüzü ve onay akışını test edin"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#A25000]" />
            <span>Örnek Veri</span>
          </button>

          {/* Reset / New Session */}
          {hasResults && (
            <button
              id="btn-reset-session"
              onClick={onResetAll}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium bg-[#4A0E19] hover:bg-[#3D0B14] border border-[#781B2D] text-[#EAD8D8] hover:text-white transition-colors"
              title="Mevcut sonuçları ve yüklenen dosyaları temizle"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Temizle</span>
            </button>
          )}

          {/* Settings Trigger Desktop */}
          <button
            id="btn-settings-desktop"
            onClick={onOpenSettings}
            className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium bg-[#4A0E19] hover:bg-[#5E1322] border border-[#781B2D] text-[#EAD8D8] hover:text-white transition-colors"
          >
            <Settings className="w-3.5 h-3.5" />
            <span>Ayarlar</span>
          </button>
        </div>
      </div>
    </header>
  );
};