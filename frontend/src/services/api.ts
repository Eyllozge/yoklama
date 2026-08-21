import {
  AnalyzeResultItem,
  BackendAnalyzeResponse,
  BackendConfirmResponse,
  SheetConfig,
} from '../types';

/**
 * Extracts Google Sheet ID from a full Google Sheets URL or returns the clean ID string
 */
export function extractSheetId(input: string): string {
  if (!input) return '';
  const trimmed = input.trim();
  
  // Match standard Google Sheet URL pattern: /spreadsheets/d/([a-zA-Z0-9-_]+)
  const match = trimmed.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  if (match && match[1]) {
    return match[1];
  }
  
  // Return trimmed raw ID
  return trimmed;
}

/**
 * Normalizes backend URL
 */
export function formatBackendUrl(url: string): string {
  if (!url) return '';
  let clean = url.trim();
  if (clean.endsWith('/')) {
    clean = clean.slice(0, -1);
  }
  return clean;
}

/**
 * Normalizes score to 0-100 percentage integer
 */
export function normalizeScore(score: number): number {
  if (typeof score !== 'number' || isNaN(score)) return 0;
  if (score <= 1) {
    return Math.round(score * 100);
  }
  return Math.min(100, Math.round(score));
}

/**
 * Calls Backend Endpoint 1: POST /analyze
 */
export async function analyzeImageFile(
  file: File,
  config: SheetConfig
): Promise<{ ocr_raw_count: number; results: AnalyzeResultItem[] }> {
  const backendBase = formatBackendUrl(config.backendUrl);
  if (!backendBase) {
    throw new Error('Lütfen geçerli bir FastAPI Backend URL adresi girin.');
  }

  const cleanSheetId = extractSheetId(config.sheetId);
  if (!cleanSheetId) {
    throw new Error('Google Sheet ID girilmesi zorunludur.');
  }

  const formData = new FormData();
  formData.append('image', file);
  formData.append('sheet_id', cleanSheetId);
  formData.append('worksheet', (config.worksheet || 'Yoklama').trim());
  formData.append('roster_col', (config.rosterCol || 'A').trim().toUpperCase());

  const targetUrl = `${backendBase}/analyze`;

  try {
    const response = await fetch(targetUrl, {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) {
      let errorMsg = `Sunucu hatası (${response.status} ${response.statusText})`;
      try {
        const errorJson = await response.json();
        if (errorJson.detail) {
          errorMsg = typeof errorJson.detail === 'string' 
            ? errorJson.detail 
            : JSON.stringify(errorJson.detail);
        } else if (errorJson.message) {
          errorMsg = errorJson.message;
        }
      } catch {
        // Fallback to text
        const errorText = await response.text().catch(() => '');
        if (errorText) errorMsg = errorText.slice(0, 300);
      }
      throw new Error(errorMsg);
    }

    const data: BackendAnalyzeResponse = await response.json();

    const normalizedResults: AnalyzeResultItem[] = (data.results || []).map((item, index) => {
      const isAuto = item.status === 'auto';
      return {
        id: `${file.name}-${index}-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
        ocr_name: item.ocr_name,
        matched_name: item.matched_name,
        score: normalizeScore(item.score),
        row_index: typeof item.row_index === 'number' ? item.row_index : null,
        status: item.status,
        selected: isAuto && typeof item.row_index === 'number', // Auto is pre-checked if row_index exists
        sourceImageName: file.name,
      };
    });

    return {
      ocr_raw_count: data.ocr_raw_count ?? normalizedResults.length,
      results: normalizedResults,
    };
  } catch (err: unknown) {
    if (err instanceof TypeError && err.message.includes('fetch')) {
      throw new Error(
        `Backend'e ulaşılamadı (${backendBase}). Lütfen backend servisinin çalıştığından ve CORS ayarlarının açık olduğundan emin olun.`
      );
    }
    throw err;
  }
}

/**
 * Calls Backend Endpoint 2: POST /confirm
 */
export async function confirmAttendanceToSheet(
  rowIndices: number[],
  config: SheetConfig
): Promise<BackendConfirmResponse> {
  const backendBase = formatBackendUrl(config.backendUrl);
  if (!backendBase) {
    throw new Error('Lütfen geçerli bir FastAPI Backend URL adresi girin.');
  }

  const cleanSheetId = extractSheetId(config.sheetId);
  if (!cleanSheetId) {
    throw new Error('Google Sheet ID girilmesi zorunludur.');
  }

  if (!rowIndices.length) {
    throw new Error('Sheet\'e işlenecek en az bir katılımcı seçmelisiniz.');
  }

  const formData = new FormData();
  formData.append('sheet_id', cleanSheetId);
  formData.append('worksheet', (config.worksheet || 'Yoklama').trim());
  formData.append('attendance_col', (config.attendanceCol || 'E').trim().toUpperCase());
  formData.append('row_indices', rowIndices.join(','));

  const targetUrl = `${backendBase}/confirm`;

  try {
    const response = await fetch(targetUrl, {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) {
      let errorMsg = `Sunucu hatası (${response.status} ${response.statusText})`;
      try {
        const errorJson = await response.json();
        if (errorJson.detail) {
          errorMsg = typeof errorJson.detail === 'string' ? errorJson.detail : JSON.stringify(errorJson.detail);
        } else if (errorJson.message) {
          errorMsg = errorJson.message;
        }
      } catch {
        const errorText = await response.text().catch(() => '');
        if (errorText) errorMsg = errorText.slice(0, 300);
      }
      throw new Error(errorMsg);
    }

    const data: BackendConfirmResponse = await response.json();
    return data;
  } catch (err: unknown) {
    if (err instanceof TypeError && err.message.includes('fetch')) {
      throw new Error(
        `Backend'e ulaşılamadı (${backendBase}). Lütfen backend servisinin çalıştığından ve CORS ayarlarının açık olduğundan emin olun.`
      );
    }
    throw err;
  }
}

/**
 * Generates rich mock data for testing UI before FastAPI backend is deployed
 */
export function getMockAnalyzeResults(): { ocr_raw_count: number; results: AnalyzeResultItem[] } {
  const mockItems: Array<{
    ocr_name: string;
    matched_name: string | null;
    score: number;
    row_index: number | null;
    status: 'auto' | 'review';
  }> = [
    { ocr_name: 'Av. Mehmet Yılmaz (Law)', matched_name: 'Mehmet Yılmaz', score: 98, row_index: 3, status: 'auto' },
    { ocr_name: 'Stj. Av. Zeynep Arslan', matched_name: 'Zeynep Arslan', score: 96, row_index: 7, status: 'auto' },
    { ocr_name: 'Emre Demir - Istanbul', matched_name: 'Emre Demir', score: 94, row_index: 12, status: 'auto' },
    { ocr_name: 'Elif Sude Yildiz', matched_name: 'Elif Sude Yıldız', score: 97, row_index: 15, status: 'auto' },
    { ocr_name: 'Canberk Akin (Hukuk)', matched_name: 'Canberk Akın', score: 92, row_index: 18, status: 'auto' },
    { ocr_name: 'Selin Celik / Baro', matched_name: 'Selin Çelik', score: 95, row_index: 22, status: 'auto' },
    { ocr_name: 'Av. Burak Onder', matched_name: 'Burak Önder', score: 91, row_index: 25, status: 'auto' },
    { ocr_name: 'Gözde Kayaalp', matched_name: 'Gözde Kayaalp', score: 100, row_index: 29, status: 'auto' },
    { ocr_name: 'Aliihsan K.', matched_name: 'Ali İhsan Korkmaz', score: 68, row_index: 34, status: 'review' },
    { ocr_name: 'Av. Buse T.', matched_name: 'Buse Nur Tekin', score: 64, row_index: 41, status: 'review' },
    { ocr_name: 'Iphone_Ahmet_User', matched_name: 'Ahmet Faruk Şen', score: 55, row_index: 48, status: 'review' },
    { ocr_name: 'Stajyer Gizem', matched_name: 'Gizem Vural', score: 62, row_index: 53, status: 'review' },
    { ocr_name: 'Misafir Katılımcı #4', matched_name: null, score: 20, row_index: null, status: 'review' },
  ];

  const results: AnalyzeResultItem[] = mockItems.map((item, idx) => ({
    id: `mock-${idx}-${Date.now()}`,
    ocr_name: item.ocr_name,
    matched_name: item.matched_name,
    score: item.score,
    row_index: item.row_index,
    status: item.status,
    selected: item.status === 'auto' && item.row_index !== null,
    sourceImageName: 'zoom_ekran_goruntusu_1.png',
  }));

  return {
    ocr_raw_count: 14,
    results,
  };
}
