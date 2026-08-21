import React from 'react';
import { Server, Settings, Sparkles, RefreshCw, CheckCircle2, AlertCircle } from 'lucide-react';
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
  config,
  onOpenSettings,
  onLoadMockData,
  onResetAll,
  hasResults,
  isAnalyzing,
}) => {
  const isBackendConfigured = Boolean(
    config.backendUrl &&
    !config.backendUrl.includes('BURAYA_DEPLOY_URL') &&
    config.backendUrl.startsWith('http')
  );

  return (
    <header className="bg-[#56111D]/80 border-b border-[#781B2D]/60 backdrop-blur-md sticky top-0 z-30 shadow-md" id="main-header">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-col sm:flex-row items-center justify-between gap-4">
        {/* Brand identity */}
        <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-start">
          <div className="flex items-center gap-3">
            {/* Lawducation minimal logo */}
            <div className="w-10 h-10 rounded-2xl bg-[#F5EFEB] flex items-center justify-center shadow-sm border border-[#E5DDD2] text-[#6B1728]">
              <svg viewBox="0 0 24 24" className="w-5 h-5 fill-none stroke-current stroke-[1.75]" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 10L12 3L21 10" />
                <path d="M5 10V20H19V10" />
                <path d="M12 7V17" />
                <path d="M9 13H15" />
                <path d="M9 17H15" />
              </svg>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-serif-title text-xl font-bold tracking-wide text-white">
                  Lawducation
                </span>
                <span className="text-[10px] font-semibold tracking-wider uppercase px-2 py-0.5 rounded-full bg-[#7D1E31] text-[#F5EFEB] border border-[#9A2840]">
                  Yoklama
                </span>
              </div>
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

        {/* Action Controls & Backend Status */}
        <div className="flex items-center flex-wrap gap-2.5 w-full sm:w-auto justify-end">
          {/* Backend Status Pill */}
          <button
            id="btn-backend-status"
            onClick={onOpenSettings}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium border transition-all ${
              isBackendConfigured
                ? 'bg-[#F5EFEB] text-[#4A0E19] border-[#E5DDD2] hover:bg-white shadow-sm'
                : 'bg-[#7D1E31] text-[#FEECEC] border-[#9A2840] hover:bg-[#8F2238] animate-pulse'
            }`}
            title="FastAPI Backend URL yapılandırması için tıklayın"
          >
            <Server className="w-3.5 h-3.5" />
            <span className="truncate max-w-[150px] sm:max-w-[180px]">
              {isBackendConfigured ? config.backendUrl.replace(/^https?:\/\//, '') : 'Backend URL Tanımla'}
            </span>
            {isBackendConfigured ? (
              <CheckCircle2 className="w-3.5 h-3.5 text-[#2E7D32]" />
            ) : (
              <AlertCircle className="w-3.5 h-3.5 text-[#FFD599]" />
            )}
          </button>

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
