/**
 * Receipt OCR Regex & Heuristic Parser
 * Didesain khusus untuk menangani variasi format struk belanja di Indonesia (IDN) & Internasional.
 */

// Helper untuk membersihkan dan mengekstrak semua angka dari baris teks
export const extractNumbersFromString = (str) => {
  const numRegex = /(?:Rp\.?\s*)?(\d{1,3}(?:[.,]\d{3})*(?:[.,]\d{2})?|\d+)/gi;
  const matches = [];
  let m;

  while ((m = numRegex.exec(str)) !== null) {
    const rawNum = m[1];
    if (!rawNum) continue;

    let cleaned = rawNum.replace(/\s+/g, '');

    // Format mata uang Indonesia: titik pemisah ribuan, koma pemisah desimal
    if (cleaned.includes('.') && cleaned.includes(',')) {
      cleaned = cleaned.replace(/\./g, '').replace(',', '.');
    } else if (cleaned.includes('.')) {
      const parts = cleaned.split('.');
      if (parts[parts.length - 1].length === 3) {
        // Contoh: 150.000 -> ribuan
        cleaned = cleaned.replace(/\./g, '');
      } else if (parts[parts.length - 1].length === 2) {
        // Contoh: 150.50 -> desimal
        cleaned = parts.slice(0, -1).join('') + '.' + parts[parts.length - 1];
      } else {
        cleaned = cleaned.replace(/\./g, '');
      }
    } else if (cleaned.includes(',')) {
      const parts = cleaned.split(',');
      if (parts[parts.length - 1].length === 3) {
        cleaned = cleaned.replace(/,/g, '');
      } else {
        cleaned = parts.slice(0, -1).join('') + '.' + parts[parts.length - 1];
      }
    }

    const parsed = parseFloat(cleaned);
    if (!isNaN(parsed) && parsed > 0 && parsed < 500000000) {
      matches.push(parsed);
    }
  }
  return matches;
};

export const parseReceiptText = (rawText) => {
  if (!rawText || typeof rawText !== 'string') {
    return {
      merchant: 'Struk Belanja',
      amount: 0,
      date: new Date().toISOString().split('T')[0],
      category: 'groceries',
      confidence: 0,
      rawLines: []
    };
  }

  const lines = rawText
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  // 1. Ekstraksi Nama Merchant (Heuristik Top Lines & Filter Kata Non-Merchant)
  let merchant = '';
  const ignoreWords = [
    'SELAMAT DATANG',
    'STRUK',
    'RECEIPT',
    'NPWP',
    'KASIR',
    'INVOICE',
    'ORDER',
    'TABEL',
    'POS',
    'TRANSAKSI',
    'TANGGAL',
    'TELP',
    'JL.'
  ];

  for (let i = 0; i < Math.min(lines.length, 5); i++) {
    const lineUpper = lines[i].toUpperCase();
    const containsIgnore = ignoreWords.some((w) => lineUpper.includes(w));
    const hasValidChars = /^[A-Za-z0-9\s&.',-]{3,}$/.test(lines[i]);

    if (!containsIgnore && hasValidChars && lines[i].length > 3) {
      merchant = lines[i].replace(/[|\\_{}\[\]]/g, '').trim();
      break;
    }
  }
  if (!merchant) merchant = 'Struk Belanja';

  // 2. Ekstraksi Tanggal Transaksi (Multi-format Regex)
  let date = new Date().toISOString().split('T')[0];
  const datePatterns = [
    /\b(0?[1-9]|[12][0-9]|3[01])[\/\-\.](0?[1-9]|1[0-2])[\/\-\.](20\d{2}|\d{2})\b/, // DD/MM/YYYY
    /\b(20\d{2})[\/\-\.](0?[1-9]|1[0-2])[\/\-\.](0?[1-9]|[12][0-9]|3[01])\b/,       // YYYY-MM-DD
    /\b(0?[1-9]|[12][0-9]|3[01])\s+(Jan|Feb|Mar|Apr|Mei|May|Jun|Jul|Agu|Ags|Aug|Sep|Okt|Oct|Nov|Des|Dec)[a-z]*\s+(20\d{2}|\d{2})\b/i
  ];

  for (const line of lines) {
    let matched = false;
    for (const pattern of datePatterns) {
      const match = line.match(pattern);
      if (match) {
        try {
          if (pattern === datePatterns[0]) {
            const day = match[1].padStart(2, '0');
            const month = match[2].padStart(2, '0');
            let year = match[3];
            if (year.length === 2) year = '20' + year;
            date = `${year}-${month}-${day}`;
          } else if (pattern === datePatterns[1]) {
            const year = match[1];
            const month = match[2].padStart(2, '0');
            const day = match[3].padStart(2, '0');
            date = `${year}-${month}-${day}`;
          }
          matched = true;
          break;
        } catch (e) {
          console.warn('Date parsing issue:', e);
        }
      }
    }
    if (matched) break;
  }

  // 3. Ekstraksi Total Nominal Pembayaran
  let detectedAmount = 0;
  const totalKeywords = [
    'TOTAL AKHIR',
    'GRAND TOTAL',
    'TOTAL HARGA',
    'TOTAL BELANJA',
    'TOTAL',
    'HARGA JUAL',
    'JUMLAH',
    'TAGIHAN',
    'SUBTOTAL',
    'BAYAR',
    'CASH',
    'TUNAI',
    'DEBIT',
    'QRIS'
  ];

  // Prioritas 1: Cari baris dengan kata kunci TOTAL / BAYAR
  for (let i = 0; i < lines.length; i++) {
    const lineUpper = lines[i].toUpperCase();
    for (const kw of totalKeywords) {
      if (lineUpper.includes(kw)) {
        const currentLineNums = extractNumbersFromString(lines[i]);
        if (currentLineNums.length > 0) {
          detectedAmount = Math.max(...currentLineNums);
          break;
        }
        // Jika angka berada di baris setelahnya
        if (i + 1 < lines.length) {
          const nextLineNums = extractNumbersFromString(lines[i + 1]);
          if (nextLineNums.length > 0) {
            detectedAmount = Math.max(...nextLineNums);
            break;
          }
        }
      }
    }
    if (detectedAmount > 0) break;
  }

  // Prioritas 2 (Fallback): Cari angka terbesar yang valid dari seluruh baris
  if (detectedAmount === 0) {
    const allNumbers = [];
    for (const line of lines) {
      allNumbers.push(...extractNumbersFromString(line));
    }
    if (allNumbers.length > 0) {
      const reasonableNumbers = allNumbers.filter((n) => n > 500 && n !== 2024 && n !== 2025 && n !== 2026);
      detectedAmount = reasonableNumbers.length > 0 ? Math.max(...reasonableNumbers) : Math.max(...allNumbers);
    }
  }

  // 4. Auto-Categorization berdasarkan Analisis Merchant & Keywords
  const merchantUpper = merchant.toUpperCase();
  const fullTextUpper = rawText.toUpperCase();
  let category = 'groceries';

  if (/INDOMARET|ALFAMART|SUPERINDO|HYPERMART|TRANSMART|FARMERS|MINIMARKET|HERO|LION/.test(merchantUpper) || /INDOMARET|ALFAMART|SUPERINDO|HYPERMART|TRANSMART|FARMERS|MINIMARKET/.test(fullTextUpper)) {
    category = 'groceries';
  } else if (/RESTO|CAFE|KOPI|WARUNG|FOOD|KFC|MCDONALD|BAKSO|MIE|KULINER|DAPUR/.test(merchantUpper) || /RESTO|CAFE|KOPI|WARUNG|FOOD|KFC|MCDONALD|BAKSO|MIE|KULINER|DAPUR/.test(fullTextUpper)) {
    category = 'food';
  } else if (/SPBU|PERTAMINA|SHELL|PARKIR|GRAB|GOJEK|TOLL|TOL|BENSIN|SERVICE/.test(fullTextUpper)) {
    category = 'transport';
  } else if (/APOTEK|PHARMACY|KIMIA FARMA|GUARDIAN|WATSON|KLINIK|DOKTER|OBAT|RUMAH SAKIT/.test(fullTextUpper)) {
    category = 'health';
  } else if (/PLN|LISTRIK|TELKOM|INDIHOME|PBB|PDAM|AIR|PULSA|TOKEN/.test(fullTextUpper)) {
    category = 'utilities';
  } else if (/BIOSKOP|XXI|CGV|CINEMA|KARAOKE|GAME|TIMEZONE|TIKET/.test(fullTextUpper)) {
    category = 'entertainment';
  } else if (/MALL|FASHION|ZARA|UNIQLO|H&M|SEPATU|BAJU|OUTLET|CLOTHING/.test(fullTextUpper)) {
    category = 'shopping';
  }

  return {
    merchant,
    amount: detectedAmount,
    date,
    category,
    confidence: detectedAmount > 0 ? 0.92 : 0.45,
    rawLines: lines
  };
};
