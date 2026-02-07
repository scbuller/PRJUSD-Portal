import { createRequire } from "module";
const require = createRequire(import.meta.url);
const pdfParseModule = require("pdf-parse");
const { PDFParse } = pdfParseModule;
import { format, eachDayOfInterval, isValid } from "date-fns";

async function extractTextFromPDF(buffer: Buffer): Promise<string> {
  const parser = new PDFParse({ data: new Uint8Array(buffer) });
  const doc = await parser.loadPDF();
  let fullText = "";
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const content = await page.getTextContent();
    const pageText = content.items.map((item: any) => item.str).join(" ");
    fullText += pageText + "\n";
  }
  await parser.destroy();
  return fullText;
}

export interface ParsedCalendarEvent {
  calendarDate: string;
  dayType: "school_day" | "pd_day" | "holiday" | "vacation" | "minimum_day" | "other";
  description: string;
}

const MONTH_MAP: Record<string, number> = {
  january: 0, february: 1, march: 2, april: 3, may: 4, june: 5,
  july: 6, august: 7, september: 8, october: 9, november: 10, december: 11,
  jan: 0, feb: 1, mar: 2, apr: 3, jun: 5, jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11,
};

function inferSchoolYear(text: string): { startYear: number; endYear: number } {
  const match = text.match(/(\d{4})\s*[-–]\s*(\d{4})/);
  if (match) {
    return { startYear: parseInt(match[1]), endYear: parseInt(match[2]) };
  }
  const currentYear = new Date().getFullYear();
  return { startYear: currentYear, endYear: currentYear + 1 };
}

function parseMonthDay(dateStr: string, schoolYear: { startYear: number; endYear: number }): Date | null {
  const cleaned = dateStr.trim().replace(/\s+/g, " ");

  const patterns = [
    /(\d{1,2})\/(\d{1,2})\/(\d{2,4})/,
    /(\d{1,2})\/(\d{1,2})/,
  ];

  const fullDateMatch = cleaned.match(patterns[0]);
  if (fullDateMatch) {
    const month = parseInt(fullDateMatch[1]) - 1;
    const day = parseInt(fullDateMatch[2]);
    let year = parseInt(fullDateMatch[3]);
    if (year < 100) year += 2000;
    const date = new Date(year, month, day);
    if (isValid(date)) return date;
  }

  const shortDateMatch = cleaned.match(patterns[1]);
  if (shortDateMatch) {
    const month = parseInt(shortDateMatch[1]) - 1;
    const day = parseInt(shortDateMatch[2]);
    const year = month >= 7 ? schoolYear.startYear : schoolYear.endYear;
    const date = new Date(year, month, day);
    if (isValid(date)) return date;
  }

  return null;
}

function classifyEvent(description: string): ParsedCalendarEvent["dayType"] {
  const lower = description.toLowerCase();

  if (/holiday/i.test(lower) || /independence day|labor day|veteran|thanksgiving|christmas|new year|martin luther king|mlk|lincoln|president|memorial|juneteenth/i.test(lower)) {
    return "holiday";
  }
  if (/vacation|break|winter break|spring break/i.test(lower)) {
    return "vacation";
  }
  if (/minimum day/i.test(lower)) {
    return "minimum_day";
  }
  if (/\bpd\b|professional development|staff pd|teacher work ?day|new teachers? pd/i.test(lower)) {
    return "pd_day";
  }
  if (/no school|non.?school|psps|public safety/i.test(lower)) {
    return "other";
  }
  if (/first day|last day/i.test(lower)) {
    return "school_day";
  }
  if (/conference|progress report|trimester|quarter/i.test(lower)) {
    return "other";
  }

  return "other";
}

function parseDateRange(text: string, schoolYear: { startYear: number; endYear: number }): Date[] {
  const rangeMatch = text.match(/(\d{1,2}\/\d{1,2}(?:\/\d{2,4})?)\s*[-–]\s*(\d{1,2}\/\d{1,2}(?:\/\d{2,4})?)/);
  if (rangeMatch) {
    const start = parseMonthDay(rangeMatch[1], schoolYear);
    const end = parseMonthDay(rangeMatch[2], schoolYear);
    if (start && end && start <= end) {
      try {
        return eachDayOfInterval({ start, end });
      } catch {
        return [];
      }
    }
  }
  return [];
}

export async function parseCalendarPDF(buffer: Buffer, overrideStartYear?: number): Promise<ParsedCalendarEvent[]> {
  const text = await extractTextFromPDF(buffer);
  const events: ParsedCalendarEvent[] = [];
  const seenDates = new Set<string>();

  const inferred = inferSchoolYear(text);
  const schoolYear = overrideStartYear
    ? { startYear: overrideStartYear, endYear: overrideStartYear + 1 }
    : inferred;

  const lines = text.split("\n").map((l: string) => l.trim()).filter((l: string) => l.length > 0);

  const importantDatesLines: string[] = [];
  let inImportantDates = false;

  for (const line of lines) {
    if (/important\s*dates/i.test(line)) {
      inImportantDates = true;
      const afterHeader = line.replace(/.*important\s*dates:?\s*/i, "").trim();
      if (afterHeader.length > 3) importantDatesLines.push(afterHeader);
      continue;
    }

    if (inImportantDates) {
      if (/^(elementary|junior|high school|jr\.?\s*high)\s+(trimester|quarter|conference|progress)/i.test(line)) {
        continue;
      }
      if (/^\d{1,2}(st|nd|rd|th)?\s+\d/i.test(line) && !/\d{1,2}\/\d{1,2}/.test(line)) {
        continue;
      }
      importantDatesLines.push(line);
    }
  }

  const allImportantText = importantDatesLines.join("\n");
  const dateEntries = allImportantText.split(/(?=\d{1,2}\/\d{1,2})/);

  for (const entry of dateEntries) {
    const trimmed = entry.trim();
    if (!trimmed || trimmed.length < 3) continue;

    const rangeDates = parseDateRange(trimmed, schoolYear);
    if (rangeDates.length > 0) {
      const descMatch = trimmed.match(/[-–]\s*(.+?)$/m);
      const description = descMatch ? descMatch[1].trim() : trimmed;
      const dayType = classifyEvent(description);

      for (const d of rangeDates) {
        const dateStr = format(d, "yyyy-MM-dd");
        if (!seenDates.has(dateStr)) {
          seenDates.add(dateStr);
          events.push({ calendarDate: dateStr, dayType, description });
        }
      }
      continue;
    }

    const singleDateMatch = trimmed.match(/^(\d{1,2}\/\d{1,2}(?:\/\d{2,4})?)\s*[-–]?\s*(.+)/);
    if (singleDateMatch) {
      const date = parseMonthDay(singleDateMatch[1], schoolYear);
      const description = singleDateMatch[2].trim().replace(/^[-–]\s*/, "");
      if (date && description) {
        const dateStr = format(date, "yyyy-MM-dd");
        const dayType = classifyEvent(description);
        if (!seenDates.has(dateStr)) {
          seenDates.add(dateStr);
          events.push({ calendarDate: dateStr, dayType, description });
        }
      }
    }
  }

  const firstDayMatch = text.match(/first\s+day\s+of\s+school/i);
  const lastDayMatch = text.match(/last\s+day\s+of\s+school/i);

  if (events.length > 0) {
    events.sort((a, b) => a.calendarDate.localeCompare(b.calendarDate));
  }

  return events;
}
