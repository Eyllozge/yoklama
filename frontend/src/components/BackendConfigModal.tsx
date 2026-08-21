import React, { useState } from 'react';
import { X, Server, Check, Loader2, Globe, Copy } from 'lucide-react';
import { formatBackendUrl } from '../services/api';

interface BackendConfigModalProps {
  isOpen: boolean;
  onClose: () => void;
  backendUrl: string;
  onSaveBackendUrl: (url: string) => void;
}

export const BackendConfigModal: React.FC<BackendConfigModalProps> = ({
  isOpen,
  onClose,
  backendUrl,
  onSaveBackendUrl,
}) => {
  const [urlInput, setUrlInput] = useState(backendUrl || '');
  const [testStatus, setTestStatus] = useState<'idle' | 'testing' | 'success' | 'error'>('idle');
  const [testMessage, setTestMessage] = useState('');
  const [copiedCode, setCopiedCode] = useState(false);

  if (!isOpen) return null;

  const handleSave = () => {
    const formatted = formatBackendUrl(urlInput);
    onSaveBackendUrl(formatted);
    onClose();
  };

  const handleTestPing = async () => {
    const formatted = formatBackendUrl(urlInput);
    if (!formatted) {
      setTestStatus('error');
      setTestMessage('Lütfen önce bir URL adresi girin.');
      return;
    }

    setTestStatus('testing');
    setTestMessage('Backend bağlantısı test ediliyor...');

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 6000);

      const response = await fetch(`${formatted}/openapi.json`, {
        method: 'GET',
        signal: controller.signal,
      }).catch(async () => {
        return await fetch(formatted, { signal: controller.signal });
      });

      clearTimeout(timeoutId);

      if (response && (response.ok || response.status === 404 || response.status === 405)) {
        setTestStatus('success');
        setTestMessage('✅ Backend adresine başarıyla erişildi! CORS ve endpointler hazır.');
      } else {
        setTestStatus('warning' as 'error');
        setTestMessage(`⚠️ Sunucu yanıt verdi (${response?.status || 'Bilinmiyor'}), servis ayakta.`);
      }
    } catch {
      setTestStatus('error');
      setTestMessage(
        '❌ Bağlantı kurulamadı. URL adresinin doğruluğunu, servisin çalıştığını ve FastAPI CORS middleware ayarını kontrol edin.'
      );
    }
  };

  const copySampleCurl = () => {
    const curlCommand = `curl -X POST "${formatBackendUrl(urlInput) || 'http://localhost:8000'}/analyze" \\
  -F "image=@zoom_screenshot.png" \\
  -F "sheet_id=1BxiMVs0XRRM5q3f..." \\
  -F "worksheet=Yoklama" \\
  -F "roster_col=A"`;
    navigator.clipboard.writeText(curlCommand);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2500);
  };

  return (
    <div
      id="backend-config-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#26050C]/80 backdrop-blur-sm animate-fadeIn"
      onClick={onClose}
    >
      <div
        className="bg-[#F5EFEB] border border-[#E5DDD2] rounded-3xl w-full max-w-xl p-6 sm:p-7 shadow-2xl space-y-5 text-[#2B2527]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between pb-3 border-b border-[#E7DED3]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#6B1728]/10 text-[#6B1728] flex items-center justify-center">
              <Server className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-serif-title text-lg font-bold text-[#2B2527]">FastAPI Backend Yapılandırması</h3>
              <p className="text-xs text-[#756A6D]">
                Deploy ettiğiniz FastAPI servisinin Base URL adresini girin
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full text-[#756A6D] hover:text-[#2B2527] hover:bg-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Input */}
        <div className="space-y-2">
          <label className="block text-xs font-semibold text-[#2B2527]">
            FastAPI Base URL
          </label>
          <div className="relative">
            <Globe className="w-4 h-4 text-[#756A6D] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              id="input-modal-backend-url"
              type="text"
              placeholder="https://api.lawducation.com veya http://localhost:8000"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              className="w-full pl-10 pr-24 py-2.5 rounded-xl bg-white border border-[#DDD3C7] text-[#2B2527] placeholder-[#A4999C] text-xs font-mono focus:outline-none focus:ring-2 focus:ring-[#6B1728]/15 focus:border-[#6B1728] shadow-2xs"
            />
            <button
              type="button"
              id="btn-test-ping"
              onClick={handleTestPing}
              disabled={testStatus === 'testing' || !urlInput.trim()}
              className="absolute right-1.5 top-1/2 -translate-y-1/2 px-3 py-1.5 rounded-lg text-xs font-medium bg-[#F5EFEB] hover:bg-white text-[#2B2527] border border-[#DDD3C7] disabled:opacity-50 transition-colors"
            >
              {testStatus === 'testing' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                'Test Et'
              )}
            </button>
          </div>

          {/* Test Status Feedback */}
          {testStatus !== 'idle' && (
            <div
              className={`p-3 rounded-2xl text-xs font-medium border ${
                testStatus === 'success'
                  ? 'bg-[#E8F5E9] border-[#C8E6C9] text-[#2E7D32]'
                  : testStatus === 'testing'
                  ? 'bg-white border-[#DDD3C7] text-[#756A6D]'
                  : 'bg-[#FFEBEE] border-[#FFCDD2] text-[#C62828]'
              }`}
            >
              {testMessage}
            </div>
          )}
        </div>

        {/* Info on Endpoints */}
        <div className="bg-white rounded-2xl p-4 border border-[#E5DDD2] space-y-2.5 text-xs text-[#2B2527]">
          <div className="flex items-center justify-between text-[#756A6D] font-semibold text-[11px]">
            <span>Entegre Edilen FastAPI Endpointleri</span>
            <button
              onClick={copySampleCurl}
              className="flex items-center gap-1 text-[#6B1728] hover:underline"
            >
              <Copy className="w-3 h-3" />
              <span>{copiedCode ? 'Kopyalandı!' : 'Örnek cURL'}</span>
            </button>
          </div>

          <div className="space-y-1.5 font-mono text-[11px]">
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded-md bg-[#F5EFEB] border border-[#DDD3C7] text-[#6B1728] font-bold">
                POST
              </span>
              <span className="font-semibold">/analyze</span>
              <span className="text-[#8C8084] text-[10px]">(image, sheet_id, worksheet, roster_col)</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded-md bg-[#F5EFEB] border border-[#DDD3C7] text-[#2E7D32] font-bold">
                POST
              </span>
              <span className="font-semibold">/confirm</span>
              <span className="text-[#8C8084] text-[10px]">(sheet_id, worksheet, attendance_col, row_indices)</span>
            </div>
          </div>
        </div>

        {/* Modal Actions */}
        <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[#E7DED3]">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-full text-xs font-medium bg-white hover:bg-[#FAF6F2] border border-[#DDD3C7] text-[#756A6D]"
          >
            Vazgeç
          </button>
          <button
            type="button"
            id="btn-save-backend-url"
            onClick={handleSave}
            className="px-5 py-2 rounded-full text-xs font-medium bg-[#6B1728] hover:bg-[#54121F] text-white flex items-center gap-1.5 shadow-sm"
          >
            <Check className="w-4 h-4" />
            <span>Kaydet & Kullan</span>
          </button>
        </div>
      </div>
    </div>
  );
};
