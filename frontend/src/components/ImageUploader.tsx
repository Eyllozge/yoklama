import React, { useRef, useState } from 'react';
import { Upload, Image as ImageIcon, X, Loader2, Sparkles, AlertCircle, FileCheck2, Eye } from 'lucide-react';
import { UploadFileItem } from '../types';

interface ImageUploaderProps {
  files: UploadFileItem[];
  onAddFiles: (files: File[]) => void;
  onRemoveFile: (id: string) => void;
  onClearFiles: () => void;
  onAnalyzeAll: () => void;
  isAnalyzing: boolean;
  hasSheetId: boolean;
  analyzingProgress?: { current: number; total: number; filename: string };
  onPreviewImage?: (previewUrl: string, fileName: string) => void;
}

export const ImageUploader: React.FC<ImageUploaderProps> = ({
  files,
  onAddFiles,
  onRemoveFile,
  onClearFiles,
  onAnalyzeAll,
  isAnalyzing,
  hasSheetId,
  analyzingProgress,
  onPreviewImage,
}) => {
  const [isDragOver, setIsDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const droppedFiles = (Array.from(e.dataTransfer.files) as File[]).filter((file: File) =>
        file.type.startsWith('image/')
      );
      if (droppedFiles.length > 0) {
        onAddFiles(droppedFiles);
      }
    }
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const selectedFiles = Array.from(e.target.files);
      onAddFiles(selectedFiles);
      e.target.value = '';
    }
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };

  return (
    <div
      id="image-uploader-section"
      className="bg-[#F5EFEB] border border-[#E5DDD2] rounded-3xl p-6 sm:p-7 shadow-sm transition-all"
    >
      <div className="flex items-center justify-between mb-5 pb-4 border-b border-[#E7DED3]">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-xl bg-[#6B1728]/10 text-[#6B1728] flex items-center justify-center">
            <ImageIcon className="w-4 h-4" />
          </div>
          <div>
            <h2 className="font-serif-title text-base sm:text-lg font-bold text-[#2B2527]">
              Zoom Ekran Görüntüsü Yükleme
            </h2>
            <p className="text-xs text-[#756A6D]">
              Katılımcı listesini içeren ekran görüntülerini yükleyin (Çoklu dosya desteklenir)
            </p>
          </div>
        </div>

        {files.length > 0 && !isAnalyzing && (
          <button
            type="button"
            id="btn-clear-all-images"
            onClick={onClearFiles}
            className="text-xs text-[#756A6D] hover:text-[#9A2840] flex items-center gap-1 px-3 py-1.5 rounded-full bg-white border border-[#DDD3C7] shadow-2xs transition-colors"
          >
            <X className="w-3.5 h-3.5" />
            <span>Tümünü Temizle</span>
          </button>
        )}
      </div>

      {/* Hidden native input */}
      <input
        ref={fileInputRef}
        id="file-upload-input"
        type="file"
        multiple
        accept="image/png, image/jpeg, image/jpg, image/webp"
        onChange={handleFileInputChange}
        className="hidden"
      />

      {/* Dropzone Area */}
      <div
        id="dropzone-area"
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => !isAnalyzing && fileInputRef.current?.click()}
        className={`relative border-2 border-dashed rounded-2xl p-6 sm:p-8 text-center cursor-pointer transition-all ${
          isDragOver
            ? 'border-[#6B1728] bg-[#6B1728]/5 shadow-sm'
            : 'border-[#DDD3C7] bg-white hover:border-[#6B1728]/60 hover:bg-[#FAF6F2]'
        } ${isAnalyzing ? 'pointer-events-none opacity-60' : ''}`}
      >
        <div className="flex flex-col items-center justify-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-[#F5EFEB] border border-[#E5DDD2] flex items-center justify-center text-[#6B1728]">
            <Upload className="w-5 h-5" />
          </div>
          <div>
            <p className="text-sm font-semibold text-[#2B2527]">
              Zoom Ekran Görüntülerini Buraya Bırakın
            </p>
            <p className="text-xs text-[#756A6D] mt-1">
              veya dosya seçmek için <span className="text-[#6B1728] font-medium underline">tıklayın</span>
            </p>
          </div>
          <div className="flex items-center gap-2 text-[11px] text-[#8C8084]">
            <span className="px-2 py-0.5 rounded-full bg-[#F5EFEB] border border-[#E5DDD2]">PNG</span>
            <span className="px-2 py-0.5 rounded-full bg-[#F5EFEB] border border-[#E5DDD2]">JPG</span>
            <span className="px-2 py-0.5 rounded-full bg-[#F5EFEB] border border-[#E5DDD2]">WEBP</span>
            <span>• Birden fazla ekran görüntüsü seçilebilir</span>
          </div>
        </div>
      </div>

      {/* Uploaded Files List */}
      {files.length > 0 && (
        <div className="mt-5 space-y-2.5">
          <div className="flex items-center justify-between text-xs text-[#756A6D] font-medium px-1">
            <span>Yüklenen Görüntüler ({files.length})</span>
            <span className="text-[11px] text-[#8C8084]">
              Her dosya için ayrı ayrı OCR ve eşleştirme çalıştırılır
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {files.map((item, index) => (
              <div
                key={item.id}
                id={`file-card-${index}`}
                className={`flex items-center gap-3 p-3 rounded-2xl border bg-white transition-all shadow-2xs ${
                  item.status === 'analyzing'
                    ? 'border-[#6B1728] ring-2 ring-[#6B1728]/15'
                    : item.status === 'success'
                    ? 'border-[#2E7D32]/40 bg-[#FAFDF8]'
                    : item.status === 'error'
                    ? 'border-[#C62828]/40 bg-[#FFF9F9]'
                    : 'border-[#E5DDD2]'
                }`}
              >
                {/* Thumbnail */}
                <div className="relative w-12 h-12 rounded-xl bg-[#F5EFEB] overflow-hidden shrink-0 border border-[#E5DDD2] group">
                  <img
                    src={item.previewUrl}
                    alt={item.file.name}
                    className="w-full h-full object-cover"
                  />
                  {onPreviewImage && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onPreviewImage(item.previewUrl, item.file.name);
                      }}
                      className="absolute inset-0 bg-[#2B2527]/70 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white transition-opacity"
                      title="Büyük Önizleme"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                  )}
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold text-[#2B2527] truncate">
                    {item.file.name}
                  </p>
                  <p className="text-[11px] text-[#756A6D] mt-0.5">
                    {formatFileSize(item.file.size)}
                  </p>

                  {item.status === 'analyzing' && (
                    <div className="flex items-center gap-1 text-[11px] text-[#6B1728] font-medium mt-1">
                      <Loader2 className="w-3 h-3 animate-spin" />
                      <span>OCR taranıyor...</span>
                    </div>
                  )}
                  {item.status === 'success' && (
                    <div className="flex items-center gap-1 text-[11px] text-[#2E7D32] font-medium mt-1">
                      <FileCheck2 className="w-3 h-3" />
                      <span>{item.ocrCount ?? 0} isim okundu</span>
                    </div>
                  )}
                  {item.status === 'error' && (
                    <div className="flex items-center gap-1 text-[11px] text-[#C62828] font-medium mt-1 truncate" title={item.errorMessage}>
                      <AlertCircle className="w-3 h-3 shrink-0" />
                      <span className="truncate">{item.errorMessage || 'Hata oluştu'}</span>
                    </div>
                  )}
                </div>

                {/* Remove button */}
                {!isAnalyzing && (
                  <button
                    type="button"
                    id={`btn-remove-file-${index}`}
                    onClick={() => onRemoveFile(item.id)}
                    className="p-1.5 rounded-lg text-[#A4999C] hover:text-[#9A2840] hover:bg-[#F5EFEB] transition-colors"
                    title="Bu dosyayı kaldır"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Status Warning if Sheet ID is missing */}
      {!hasSheetId && files.length > 0 && (
        <div className="mt-4 p-3.5 rounded-2xl bg-[#FFF8E7] border border-[#FFE0A8] text-xs text-[#8C5300] flex items-center gap-2.5">
          <AlertCircle className="w-4 h-4 shrink-0 text-[#C26700]" />
          <span>
            Analizi başlatabilmek için lütfen yukarıdaki <strong>Google Sheet ID</strong> alanını doldurun.
          </span>
        </div>
      )}

      {/* Action CTA Button */}
      {files.length > 0 && (
        <div className="mt-5 flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-[#E7DED3]">
          <div className="text-xs text-[#756A6D]">
            {isAnalyzing && analyzingProgress ? (
              <span className="text-[#6B1728] font-medium flex items-center gap-2">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                Görüntü {analyzingProgress.current}/{analyzingProgress.total} işleniyor ({analyzingProgress.filename})...
              </span>
            ) : (
              <span>
                {files.length} adet Zoom ekran görüntüsü analize hazır.
              </span>
            )}
          </div>

          <button
            type="button"
            id="btn-analyze-images"
            onClick={onAnalyzeAll}
            disabled={isAnalyzing || !hasSheetId || files.length === 0}
            className="w-full sm:w-auto px-6 py-2.5 rounded-full font-medium text-xs text-white bg-[#6B1728] hover:bg-[#54121F] shadow-sm flex items-center justify-center gap-2 transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
          >
            {isAnalyzing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>OCR Analizi Yapılıyor...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4 text-[#FFD599]" />
                <span>Görüntüleri Analiz Et (/analyze)</span>
              </>
            )}
          </button>
        </div>
      )}
    </div>
  );
};
