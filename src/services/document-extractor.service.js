import path from 'node:path';
import { TextDecoder } from 'node:util';
import { PDFParse } from 'pdf-parse';

export const MAX_DOCUMENT_BYTES = 10 * 1024 * 1024;

export class DocumentInputError extends Error {
  constructor(message, statusCode = 400) {
    super(message);
    this.name = 'DocumentInputError';
    this.statusCode = statusCode;
  }
}

function normalizeText(text) {
  return text
    .replace(/\r\n?/g, '\n')
    .replace(/[ \t]+\n/g, '\n')
    .trim();
}

async function extractPdfText(buffer) {
  if (buffer.subarray(0, 5).toString('ascii') !== '%PDF-') {
    throw new DocumentInputError('The file does not have a valid PDF header.');
  }

  let parser;

  try {
    parser = new PDFParse({ data: buffer });
    const result = await parser.getText();
    const text = normalizeText(result.text ?? '');

    if (!text) {
      throw new DocumentInputError(
        'No selectable text was found in this PDF. Scanned PDFs need OCR, which is not supported yet.',
        422,
      );
    }

    return text;
  } catch (error) {
    if (error instanceof DocumentInputError) {
      throw error;
    }

    throw new DocumentInputError(
      'Could not extract text from this PDF. It may be malformed or password-protected.',
      422,
    );
  } finally {
    if (parser) {
      await parser.destroy().catch(() => {});
    }
  }
}

function extractPlainText(buffer) {
  try {
    const decoder = new TextDecoder('utf-8', { fatal: true });
    const text = normalizeText(decoder.decode(buffer));

    if (!text || text.includes('\u0000')) {
      throw new DocumentInputError('The text file is empty or contains invalid text data.', 422);
    }

    return text;
  } catch (error) {
    if (error instanceof DocumentInputError) {
      throw error;
    }

    throw new DocumentInputError('Text files must use UTF-8 encoding.', 422);
  }
}

export async function extractDocument({ buffer, originalFilename }) {
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
    throw new DocumentInputError('The uploaded file is empty.');
  }

  if (buffer.length > MAX_DOCUMENT_BYTES) {
    throw new DocumentInputError('The file exceeds the 10 MB size limit.', 413);
  }

  const extension = path.extname(originalFilename ?? '').toLowerCase();

  if (extension === '.pdf') {
    return {
      mimeType: 'application/pdf',
      text: await extractPdfText(buffer),
    };
  }

  if (extension === '.txt') {
    return {
      mimeType: 'text/plain',
      text: extractPlainText(buffer),
    };
  }

  throw new DocumentInputError('Unsupported file type. Upload a PDF or .txt file.');
}
