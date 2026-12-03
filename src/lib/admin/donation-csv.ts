import {parse} from 'csv-parse/browser/esm/sync';
export type DonationCopy = {title: string; author: string; class_name: string};

type Field = keyof DonationCopy;
/** Headings people really type in Excel, compared without capitals, spaces or punctuation. */
const headings: Record<Field, string[]> = {
  title: ['title', 'booktitle', 'bookname', 'book'],
  author: ['author', 'authorname', 'writer'],
  class_name: ['classname', 'class', 'category', 'classcategory', 'classorcategory', 'standard'],
};
const plain = (text: string) => text.toLowerCase().replace(/[^a-z]/g, '');

/** Excel saves with commas, semicolons or tabs depending on the computer: use whichever the heading row has. */
function delimiterOf(text: string) {
  const first = text.split(/\r?\n/).find((line) => line.trim()) || '';
  return [',', ';', '\t'].sort((a, b) => first.split(b).length - first.split(a).length)[0];
}

export function parseDonationCsv(text: string): DonationCopy[] {
  if (new TextEncoder().encode(text).length > 200000) throw Error('CSV must be under 200 KB.');
  // A file that was not saved as UTF-8 turns letters into a question mark; importing it would store broken names.
  if (text.includes('\uFFFD'))
    throw Error(
      'Some letters in this file cannot be read. In Excel choose Save As > “CSV UTF-8”, then import again.',
    );
  let records: {record: string[]; info: {lines: number}}[];
  try {
    records = parse(text, {
      delimiter: delimiterOf(text.replace(/^\uFEFF/, '')),
      skip_empty_lines: true,
      skip_records_with_empty_values: true,
      relax_column_count: true,
      trim: true,
      bom: true,
      info: true,
    }) as unknown as typeof records;
  } catch {
    throw Error(
      'This file could not be read as CSV. Check for a stray quotation mark (") and save it again.',
    );
  }
  if (!records.length)
    throw Error('The file is empty. Use 1–200 rows under the headings title, author, class_name.');
  const [header, ...rows] = records;
  const names = header.record.map(plain);
  const columns = {} as Record<Field, number>;
  for (const field of Object.keys(headings) as Field[]) {
    columns[field] = names.findIndex((name) => headings[field].includes(name));
    if (columns[field] < 0)
      throw Error(
        `The first row must have the headings title, author, class_name. “${field}” was not found.`,
      );
  }
  if (!rows.length || rows.length > 200) throw Error('Use 1–200 rows with title,author,class_name headers.');
  return rows.map(({record, info}) => {
    const copy = {} as DonationCopy;
    for (const field of Object.keys(headings) as Field[]) {
      const value = record[columns[field]]?.trim();
      if (!value) throw Error(`Row ${info.lines}: title, author and class_name are required.`);
      if (value.length > 250)
        throw Error(
          `Row ${info.lines}: ${field} must be 250 characters or fewer. Please shorten it before importing.`,
        );
      copy[field] = value;
    }
    return copy;
  });
}
