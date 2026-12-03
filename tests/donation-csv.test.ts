import test from 'node:test';
import assert from 'node:assert/strict';
import {parseDonationCsv} from '../src/lib/admin/donation-csv';
test('donation CSV accepts BOM, quoted commas and multiline book titles', () => {
  const rows = parseDonationCsv(
    '\ufefftitle,author,class_name\n"Science, Part 1",An Author,10\n"Two\nlines",Another Author,11\n',
  );
  assert.equal(rows.length, 2);
  assert.equal(rows[0].title, 'Science, Part 1');
  assert.equal(rows[1].title, 'Two\nlines');
});
test('donation CSV rejects empty fields and long text without truncating it', () => {
  assert.throws(() => parseDonationCsv('title,author,class_name\nBook,,10'), /Row 2/);
  assert.throws(
    () => parseDonationCsv('title,author,class_name\n' + 'B'.repeat(251) + ',Author,10'),
    /250 characters/,
  );
  assert.throws(() => parseDonationCsv('title,author\nBook,Author'), /class_name/);
});
test('donation CSV bounds copy count and byte size before accepting an import', () => {
  assert.throws(
    () => parseDonationCsv('title,author,class_name\n' + 'Book,Author,10\n'.repeat(201)),
    /1–200/,
  );
  assert.throws(() => parseDonationCsv('x'.repeat(200001)), /200 KB/);
});
test('donation CSV accepts the files Excel really produces', () => {
  const one = [{title: 'Maths', author: 'R. Rao', class_name: 'Class 9'}];
  assert.deepEqual(parseDonationCsv('﻿title,author,class_name\r\nMaths,R. Rao,Class 9\r\n\r\n,,\r\n'), one);
  assert.deepEqual(parseDonationCsv('Title,Author,Class\nMaths,R. Rao,Class 9'), one);
  assert.deepEqual(
    parseDonationCsv('Book Title , Author Name,Class / Category,Remarks\nMaths,R. Rao,Class 9,old'),
    one,
  );
  assert.deepEqual(parseDonationCsv('title;author;class_name\nMaths;R. Rao;Class 9'), one);
  assert.deepEqual(parseDonationCsv('title\tauthor\tclass_name\nMaths\tR. Rao\tClass 9'), one);
  assert.deepEqual(parseDonationCsv('class,title,author\nClass 9,Maths,R. Rao'), one);
});

test('donation CSV explains unreadable files and names the real row', () => {
  assert.throws(() => parseDonationCsv(''), /empty/);
  assert.throws(() => parseDonationCsv('name,price\nx,1'), /headings/);
  assert.throws(() => parseDonationCsv('title,author,class_name'), /1–200/);
  assert.throws(() => parseDonationCsv('title,author,class_name\n"Maths,R,9'), /quotation/);
  assert.throws(() => parseDonationCsv('title,author,class_name\nCaf�,A,9'), /UTF-8/);
  assert.throws(() => parseDonationCsv('title,author,class_name\nA,B,9\n\nMaths,,9'), /Row 4/);
});
