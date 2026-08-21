import React from 'react';
import { X, ZoomIn } from 'lucide-react';

interface ZoomPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  imageUrl: string | null;
  imageName: string | null;
}

export const ZoomPreviewModal: React.FC<ZoomPreviewModalProps> = ({
  isOpen,
  onClose,
  imageUrl,
  imageName,
}) => {
  if (!isOpen || !imageUrl) return null;

  return (
    <div
      id="zoom-preview-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#26050C]/80 backdrop-blur-md animate-fadeIn"
      onClick={onClose}
    >
      <div
        className="relative max-w-4xl max-h-[90vh] bg-[#F5EFEB] border border-[#E5DDD2] rounded-3xl overflow-hidden shadow-2xl flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 bg-[#FAF6F2] border-b border-[#E7DED3]">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#2B2527]">
            <ZoomIn className="w-4 h-4 text-[#6B1728]" />
            <span className="truncate max-w-md">{imageName || 'Görüntü Önizleme'}</span>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-full text-[#756A6D] hover:text-[#2B2527] hover:bg-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Image Content */}
        <div className="overflow-auto p-4 flex items-center justify-center bg-white">
          <img
            src={imageUrl}
            alt={imageName || 'Zoom Screenshot'}
            className="max-w-full max-h-[75vh] object-contain rounded-xl shadow-sm"
          />
        </div>
      </div>
    </div>
  );
};
