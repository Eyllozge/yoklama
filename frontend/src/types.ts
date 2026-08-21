export type MatchStatus = 'auto' | 'review';

export interface AnalyzeResultItem {
  id: string;
  ocr_name: string;
  matched_name: string | null;
  score: number; // e.g. 95 or 0.95
  row_index: number | null;
  status: MatchStatus;
  selected: boolean;
  sourceImageName?: string;
  isEdited?: boolean;
}

export interface BackendAnalyzeResponse {
  ocr_raw_count: number;
  results: Array<{
    ocr_name: string;
    matched_name: string | null;
    score: number;
    row_index: number | null;
    status: 'auto' | 'review';
  }>;
}

export interface BackendConfirmResponse {
  checked: number;
  message?: string;
}

export interface SheetConfig {
  sheetId: string;
  worksheet: string;
  rosterCol: string;
  attendanceCol: string;
  backendUrl: string;
}

export interface UploadFileItem {
  id: string;
  file: File;
  previewUrl: string;
  status: 'idle' | 'analyzing' | 'success' | 'error';
  errorMessage?: string;
  ocrCount?: number;
  matchCount?: number;
}

export interface NotificationState {
  type: 'success' | 'error' | 'info' | 'warning';
  title: string;
  message: string;
  details?: string;
  timestamp: number;
}
