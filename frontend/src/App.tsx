import React, { useState, useEffect, useCallback } from 'react';
import confetti from 'canvas-confetti';
import {
  Header,
} from './components/Header';
import { SheetConfigCard } from './components/SheetConfigCard';
import { ImageUploader } from './components/ImageUploader';
import { ResultsDashboard } from './components/ResultsDashboard';
import { ConfirmActionBar } from './components/ConfirmActionBar';
import { BackendConfigModal } from './components/BackendConfigModal';
import { AlertBanner } from './components/AlertBanner';
import { ZoomPreviewModal } from './components/ZoomPreviewModal';
import {
  AnalyzeResultItem,
  NotificationState,
  SheetConfig,
  UploadFileItem,
} from './types';
import {
  analyzeImageFile,
  confirmAttendanceToSheet,
  extractSheetId,
  getMockAnalyzeResults,
} from './services/api';
import {
  CheckCircle2,
  FileSpreadsheet,
  HelpCircle,
  Layers,
  Sparkles,
  ExternalLink,
} from 'lucide-react';

const STORAGE_KEY_CONFIG = 'lawducation_sheet_config_v1';

// Backend adresi burada sabit — deploy ettiğinde tek satır değiştir, yeter.
// Yerelde test için http://localhost:8000, deploy sonrası kendi URL'inle değiştir.
const BACKEND_URL = 'https://yoklama-llxd.onrender.com'; 

const DEFAULT_CONFIG: SheetConfig = {
  sheetId: '',
  worksheet: 'Yoklama',
  rosterCol: 'A',
  attendanceCol: 'E',
  backendUrl: BACKEND_URL,
};

export default function App() {
  // 1. App Configuration State (persisted in localStorage)
  const [config, setConfig] = useState<SheetConfig>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_CONFIG);
      if (saved) {
        const parsed = JSON.parse(saved);
        // Daha önce boş kaydedilmiş bir backendUrl varsayılanı ezmesin
        if (!parsed.backendUrl) parsed.backendUrl = BACKEND_URL;
        return { ...DEFAULT_CONFIG, ...parsed };
      }
    } catch {
      // ignore
    }
    return DEFAULT_CONFIG;
  });

  // Save config to localStorage on change
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_CONFIG, JSON.stringify(config));
    } catch {
      // ignore
    }
  }, [config]);

  // 2. Uploaded Files State
  const [files, setFiles] = useState<UploadFileItem[]>([]);

  // 3. Analysis & Results State
  const [results, setResults] = useState<AnalyzeResultItem[]>([]);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analyzingProgress, setAnalyzingProgress] = useState<{
    current: number;
    total: number;
    filename: string;
  } | undefined>(undefined);

  // 4. Confirmation / Write to Sheet State
  const [isConfirming, setIsConfirming] = useState(false);
  const [lastConfirmedCount, setLastConfirmedCount] = useState<number | null>(null);

  // 5. Modals & Notifications
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [notification, setNotification] = useState<NotificationState | null>(null);
  const [previewImage, setPreviewImage] = useState<{ url: string; name: string } | null>(null);

  // Trigger Notification helper
  const showNotification = useCallback(
    (type: NotificationState['type'], title: string, message: string, details?: string) => {
      setNotification({
        type,
        title,
        message,
        details,
        timestamp: Date.now(),
      });
    },
    []
  );

  // Auto-dismiss notification after 7 seconds
  useEffect(() => {
    if (!notification) return;
    const timer = setTimeout(() => {
      setNotification(null);
    }, 7000);
    return () => clearTimeout(timer);
  }, [notification]);

  // Add files handler
  const handleAddFiles = (newFiles: File[]) => {
    const fileItems: UploadFileItem[] = newFiles.map((file) => ({
      id: `${file.name}-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      file,
      previewUrl: URL.createObjectURL(file),
      status: 'idle',
    }));

    setFiles((prev) => [...prev, ...fileItems]);
  };

  // Remove single file
  const handleRemoveFile = (id: string) => {
    setFiles((prev) => {
      const target = prev.find((f) => f.id === id);
      if (target?.previewUrl) {
        URL.revokeObjectURL(target.previewUrl);
      }
      return prev.filter((f) => f.id !== id);
    });
  };

  // Clear all files
  const handleClearFiles = () => {
    files.forEach((f) => {
      if (f.previewUrl) URL.revokeObjectURL(f.previewUrl);
    });
    setFiles([]);
    setResults([]);
    setLastConfirmedCount(null);
  };

  // Handle configuration update
  const handleConfigChange = (updated: Partial<SheetConfig>) => {
    setConfig((prev) => ({ ...prev, ...updated }));
  };

  // Analyze all uploaded images sequentially
  const handleAnalyzeAll = async () => {
    if (files.length === 0) {
      showNotification('warning', 'Dosya Seçilmedi', 'Lütfen en az bir Zoom ekran görüntüsü yükleyin.');
      return;
    }

    const cleanSheetId = extractSheetId(config.sheetId);
    if (!cleanSheetId) {
      showNotification(
        'error',
        'Sheet ID Eksik',
        'Lütfen yukarıdaki forma geçerli bir Google Sheet ID veya tam linkini girin.'
      );
      return;
    }

    if (!config.backendUrl) {
      setIsSettingsOpen(true);
      showNotification(
        'warning',
        'Backend URL Gerekli',
        'Lütfen FastAPI backend adresinizi ({BURAYA_DEPLOY_URL}) girin veya örnek veriyle test edin.'
      );
      return;
    }

    setIsAnalyzing(true);
    setResults([]);
    setLastConfirmedCount(null);

    const accumulatedResults: AnalyzeResultItem[] = [];
    let totalRawOcr = 0;
    const errors: string[] = [];

    // Process each image file
    for (let i = 0; i < files.length; i++) {
      const currentFileItem = files[i];
      setAnalyzingProgress({
        current: i + 1,
        total: files.length,
        filename: currentFileItem.file.name,
      });

      // Update file status to analyzing
      setFiles((prev) =>
        prev.map((item) =>
          item.id === currentFileItem.id ? { ...item, status: 'analyzing' } : item
        )
      );

      try {
        const response = await analyzeImageFile(currentFileItem.file, config);
        totalRawOcr += response.ocr_raw_count;
        accumulatedResults.push(...response.results);

        // Mark file as success
        setFiles((prev) =>
          prev.map((item) =>
            item.id === currentFileItem.id
              ? {
                  ...item,
                  status: 'success',
                  ocrCount: response.ocr_raw_count,
                  matchCount: response.results.length,
                }
              : item
          )
        );
      } catch (err: unknown) {
        const errorMsg = err instanceof Error ? err.message : 'Bilinmeyen analiz hatası';
        errors.push(`${currentFileItem.file.name}: ${errorMsg}`);

        // Mark file as error
        setFiles((prev) =>
          prev.map((item) =>
            item.id === currentFileItem.id
              ? { ...item, status: 'error', errorMessage: errorMsg }
              : item
          )
        );
      }
    }

    setIsAnalyzing(false);
    setAnalyzingProgress(undefined);

    // Deduplicate results by row_index if the same person appeared in multiple screenshots
    const deduplicatedResults: AnalyzeResultItem[] = [];
    const seenRowIndices = new Set<number>();

    accumulatedResults.forEach((item) => {
      if (item.row_index !== null) {
        if (!seenRowIndices.has(item.row_index)) {
          seenRowIndices.add(item.row_index);
          deduplicatedResults.push(item);
        }
      } else {
        deduplicatedResults.push(item);
      }
    });

    setResults(deduplicatedResults);

    if (deduplicatedResults.length > 0) {
      const autoCount = deduplicatedResults.filter((r) => r.status === 'auto').length;
      const reviewCount = deduplicatedResults.filter((r) => r.status === 'review').length;

      showNotification(
        'success',
        'Analiz Tamamlandı',
        `${files.length} görüntüden toplam ${deduplicatedResults.length} katılımcı bulundu. (${autoCount} otomatik eşleşti, ${reviewCount} kontrol bekliyor)`
      );
    } else if (errors.length > 0) {
      showNotification(
        'error',
        'Analiz Hatası',
        'Görüntüler işlenirken sorun oluştu. Lütfen backend servisini ve parametreleri kontrol edin.',
        errors.join('\n')
      );
    } else {
      showNotification(
        'warning',
        'İsim Bulunamadı',
        'Yüklenen ekran görüntülerinde eşleştirilebilecek katılımcı ismi tespit edilemedi.'
      );
    }
  };

  // Toggle single result checkbox
  const handleToggleItem = (id: string) => {
    setResults((prev) =>
      prev.map((item) => (item.id === id ? { ...item, selected: !item.selected } : item))
    );
  };

  // Select / Deselect all in a section
  const handleSelectAllSection = (status: 'auto' | 'review', select: boolean) => {
    setResults((prev) =>
      prev.map((item) => {
        if (item.status === status) {
          // If selecting, only select if row_index exists or allow selection
          return { ...item, selected: select };
        }
        return item;
      })
    );
  };

  // Update item manually (e.g. override row index or name)
  const handleUpdateItem = (id: string, updates: Partial<AnalyzeResultItem>) => {
    setResults((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...updates } : item))
    );
  };

  // Confirm and write to Google Sheet
  const handleConfirmToSheet = async () => {
    const selectedRows = results
      .filter((r) => r.selected && typeof r.row_index === 'number' && !isNaN(r.row_index))
      .map((r) => r.row_index as number);

    const uniqueRows: number[] = Array.from(new Set<number>(selectedRows)).sort((a: number, b: number) => a - b);

    if (uniqueRows.length === 0) {
      showNotification(
        'warning',
        'Seçim Yapılmadı',
        'Lütfen Google Sheet\'e yazılacak en az bir katılımcı işaretleyin.'
      );
      return;
    }

    if (!config.backendUrl) {
      setIsSettingsOpen(true);
      showNotification('warning', 'Backend URL Gerekli', 'Lütfen FastAPI backend adresinizi girin.');
      return;
    }

    setIsConfirming(true);

    try {
      const response = await confirmAttendanceToSheet(uniqueRows, config);
      const checkedCount = response.checked ?? uniqueRows.length;
      setLastConfirmedCount(checkedCount);

      // Trigger Confetti
      try {
        confetti({
          particleCount: 100,
          spread: 70,
          origin: { y: 0.6 },
          colors: ['#dc2626', '#10b981', '#f59e0b', '#3b82f6'],
        });
      } catch {
        // ignore
      }

      showNotification(
        'success',
        'Yoklama Başarıyla İşlendi!',
        `Google E-Tablonuzdaki '${config.worksheet || 'Yoklama'}' sayfasına ${checkedCount} kişi başarıyla işaretlendi.`
      );
    } catch (err: unknown) {
      const errorMsg = err instanceof Error ? err.message : 'Yoklama yazılırken hata oluştu.';
      showNotification(
        'error',
        'Sheet Yazma Hatası',
        'Katılımcılar Google Sheet\'e işlenemedi. Lütfen backend yetkilerini ve parametreleri kontrol edin.',
        errorMsg
      );
    } finally {
      setIsConfirming(false);
    }
  };

  // Load Mock Data for immediate testing
  const handleLoadMockData = () => {
    const mock = getMockAnalyzeResults();
    setResults(mock.results);
    setLastConfirmedCount(null);

    // Mock dummy file in list
    if (files.length === 0) {
      setFiles([
        {
          id: 'mock-file-1',
          file: new File(['mock'], 'zoom_ekran_goruntusu_ornek.png', { type: 'image/png' }),
          previewUrl: 'https://images.unsplash.com/photo-1588196749597-9ff075ee6b5b?auto=format&fit=crop&w=600&q=80',
          status: 'success',
          ocrCount: 14,
          matchCount: 13,
        },
      ]);
    }

    showNotification(
      'info',
      'Örnek Test Verisi Yüklendi',
      '14 adet Zoom katılımcısı (8 otomatik, 5 manuel kontrol) başarıyla yüklendi. Arayüzü ve filtreleri hemen test edebilirsiniz.'
    );
  };

  // Reset entire session
  const handleResetAll = () => {
    handleClearFiles();
    showNotification('info', 'Oturum Sıfırlandı', 'Yüklenen dosyalar ve sonuçlar temizlendi.');
  };

  const selectedItems = results.filter((r) => r.selected && r.row_index !== null);

  return (
    <div className="min-h-screen bg-[#661625] text-[#2B2527] flex flex-col selection:bg-[#6B1728] selection:text-white pb-24 font-sans">
      {/* Top Header */}
      <Header
        config={config}
        onOpenSettings={() => setIsSettingsOpen(true)}
        onLoadMockData={handleLoadMockData}
        onResetAll={handleResetAll}
        hasResults={results.length > 0}
        isAnalyzing={isAnalyzing}
      />

      {/* Global Alert Notification */}
      <AlertBanner notification={notification} onDismiss={() => setNotification(null)} />

      {/* Main Content Area */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Success Confirmation Banner if recently written to sheet */}
        {lastConfirmedCount !== null && (
          <div
            id="success-confirmed-banner"
            className="p-5 sm:p-6 rounded-3xl bg-[#F5EFEB] border border-[#C8E6C9] shadow-lg flex flex-col sm:flex-row items-center justify-between gap-4 animate-fadeIn"
          >
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-[#2E7D32]/10 flex items-center justify-center text-[#2E7D32] shrink-0">
                <CheckCircle2 className="w-6 h-6 stroke-[2.5]" />
              </div>
              <div>
                <h3 className="font-serif-title text-base sm:text-lg font-bold text-[#2B2527]">
                  {lastConfirmedCount} Katılımcı Google Sheet&apos;e Başarıyla İşlendi
                </h3>
                <p className="text-xs text-[#574E51] mt-0.5">
                  Seçilen katılımcıların yoklama sütununa ({config.attendanceCol || 'E'}) katılım işareti aktarıldı.
                </p>
              </div>
            </div>

            {config.sheetId && (
              <a
                href={`https://docs.google.com/spreadsheets/d/${extractSheetId(config.sheetId)}/edit`}
                target="_blank"
                rel="noreferrer"
                className="px-5 py-2.5 rounded-full bg-[#6B1728] hover:bg-[#54121F] text-white font-medium text-xs flex items-center gap-1.5 shadow-sm transition-transform active:scale-95 shrink-0"
              >
                <FileSpreadsheet className="w-4 h-4" />
                <span>Google Sheet&apos;i Aç</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
          </div>
        )}

        {/* Step 1: Google Sheet Configuration Form */}
        <SheetConfigCard
          config={config}
          onChange={handleConfigChange}
          disabled={isAnalyzing || isConfirming}
        />

        {/* Step 2: Image Uploader for Zoom Screenshots */}
        <ImageUploader
          files={files}
          onAddFiles={handleAddFiles}
          onRemoveFile={handleRemoveFile}
          onClearFiles={handleClearFiles}
          onAnalyzeAll={handleAnalyzeAll}
          isAnalyzing={isAnalyzing}
          hasSheetId={Boolean(extractSheetId(config.sheetId))}
          analyzingProgress={analyzingProgress}
          onPreviewImage={(url, name) => setPreviewImage({ url, name })}
        />

        {/* Step 3: OCR & Matching Results (Divided into Auto & Review) */}
        {results.length > 0 ? (
          <ResultsDashboard
            results={results}
            onToggleItem={handleToggleItem}
            onSelectAllSection={handleSelectAllSection}
            onUpdateItem={handleUpdateItem}
            attendanceCol={config.attendanceCol || 'E'}
            worksheet={config.worksheet || 'Yoklama'}
          />
        ) : (
          /* Minimalist Empty State */
          <div className="border border-[#E5DDD2] rounded-3xl p-8 sm:p-12 text-center bg-[#F5EFEB] shadow-sm">
            <div className="max-w-md mx-auto space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-white border border-[#DDD3C7] flex items-center justify-center text-[#756A6D] mx-auto shadow-2xs">
                <Layers className="w-6 h-6" />
              </div>
              <h3 className="font-serif-title text-base font-bold text-[#2B2527]">
                Yoklama Listesi Henüz Taranmadı
              </h3>
              <p className="text-xs text-[#756A6D] leading-relaxed">
                Zoom katılımcı panelinin ekran görüntülerini yükleyin ve{' '}
                <strong className="text-[#6B1728] font-semibold">&apos;Görüntüleri Analiz Et&apos;</strong> butonuna tıklayın.
                OCR eşleşmeleri bu alanda otomatik ve manuel kontrol olarak sınıflandırılacaktır.
              </p>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={handleLoadMockData}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-medium bg-white hover:bg-[#FAF6F2] border border-[#DDD3C7] text-[#574E51] hover:text-[#2B2527] transition-colors shadow-2xs"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#C26700]" />
                  <span>Örnek Test Verisi ile Dene</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Step 4: Sticky Bottom Action Bar to Confirm to Sheet */}
      {results.length > 0 && (
        <ConfirmActionBar
          selectedItems={selectedItems}
          totalResultsCount={results.length}
          onConfirm={handleConfirmToSheet}
          isConfirming={isConfirming}
          worksheet={config.worksheet || 'Yoklama'}
          attendanceCol={config.attendanceCol || 'E'}
          sheetId={extractSheetId(config.sheetId)}
        />
      )}

      {/* Backend Base URL Configuration Modal */}
      <BackendConfigModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        backendUrl={config.backendUrl}
        onSaveBackendUrl={(newUrl) => {
          handleConfigChange({ backendUrl: newUrl });
          showNotification(
            'success',
            'Backend URL Kaydedildi',
            `Yeni adres: ${newUrl || '(Boş)'}`
          );
        }}
      />

      {/* Image Lightbox Preview Modal */}
      <ZoomPreviewModal
        isOpen={Boolean(previewImage)}
        onClose={() => setPreviewImage(null)}
        imageUrl={previewImage?.url || null}
        imageName={previewImage?.name || null}
      />
    </div>
  );
}