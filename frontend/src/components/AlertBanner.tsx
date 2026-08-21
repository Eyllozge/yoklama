import React from 'react';
import { CheckCircle2, AlertCircle, AlertTriangle, Info, X } from 'lucide-react';
import { NotificationState } from '../types';

interface AlertBannerProps {
  notification: NotificationState | null;
  onDismiss: () => void;
}

export const AlertBanner: React.FC<AlertBannerProps> = ({ notification, onDismiss }) => {
  if (!notification) return null;

  const { type, title, message, details } = notification;

  const typeStyles = {
    success: {
      bg: 'bg-[#F5EFEB] border-[#2E7D32]/40 text-[#2B2527] shadow-xl',
      icon: <CheckCircle2 className="w-5 h-5 text-[#2E7D32] shrink-0" />,
      titleColor: 'text-[#2E7D32]',
    },
    error: {
      bg: 'bg-[#F5EFEB] border-[#C62828]/40 text-[#2B2527] shadow-xl',
      icon: <AlertCircle className="w-5 h-5 text-[#C62828] shrink-0" />,
      titleColor: 'text-[#C62828]',
    },
    warning: {
      bg: 'bg-[#F5EFEB] border-[#C26700]/40 text-[#2B2527] shadow-xl',
      icon: <AlertTriangle className="w-5 h-5 text-[#C26700] shrink-0" />,
      titleColor: 'text-[#C26700]',
    },
    info: {
      bg: 'bg-[#F5EFEB] border-[#6B1728]/40 text-[#2B2527] shadow-xl',
      icon: <Info className="w-5 h-5 text-[#6B1728] shrink-0" />,
      titleColor: 'text-[#6B1728]',
    },
  }[type];

  return (
    <div
      id="global-alert-banner"
      className="fixed top-20 right-4 left-4 sm:left-auto sm:w-96 z-50 animate-bounceIn"
    >
      <div
        className={`p-4 rounded-3xl border flex items-start gap-3 bg-white/95 backdrop-blur-md shadow-lg ${typeStyles.bg}`}
      >
        <div className="pt-0.5">{typeStyles.icon}</div>

        <div className="flex-1 min-w-0">
          <h4 className={`text-xs font-bold ${typeStyles.titleColor}`}>{title}</h4>
          <p className="text-xs text-[#574E51] mt-0.5 leading-relaxed">{message}</p>
          {details && (
            <p className="text-[11px] font-mono text-[#756A6D] mt-1.5 p-2 rounded-xl bg-[#FAF6F2] border border-[#E5DDD2] break-words">
              {details}
            </p>
          )}
        </div>

        <button
          onClick={onDismiss}
          className="p-1 rounded-full text-[#756A6D] hover:text-[#2B2527] hover:bg-[#FAF6F2] transition-colors"
          title="Kapat"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
