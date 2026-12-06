// Proof that a member owns the Codeforces handle they registered with.
//
// How it works: the member starts a check and gets a short random token such as
// ICPC-7K3Q2M. They put it in the "First name" (or "Organisation") field of
// their Codeforces profile for a minute. The server reads that profile back
// through the public API, looks for the token, and clears it again. The
// Codeforces profile is the only place that only the account owner can write,
// which is why it is the proof.
//
// Everything in this file is pure so it can be tested without the network.

import crypto from 'node:crypto';

// No I, O, 0 or 1: the token gets typed by hand into another website.
const TOKEN_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const TOKEN_PREFIX = 'ICPC-';
const TOKEN_LENGTH = 6;

// A token stays valid for half an hour: long enough for someone who gets
// interrupted, short enough that a forgotten token is not left on a public
// profile for weeks.
export const TOKEN_TTL_MS = 30 * 60 * 1000;

export function newToken() {
  let body = '';
  for (let i = 0; i < TOKEN_LENGTH; i += 1) {
    body += TOKEN_ALPHABET[crypto.randomInt(TOKEN_ALPHABET.length)];
  }
  return `${TOKEN_PREFIX}${body}`;
}

// Both sides of the comparison go through this: uppercase, letters and digits
// only. Someone who types "icpc 7k3q2m" or "ICPC-7K3Q2M" still matches, and a
// stray space or hyphen in the profile field does not break the check.
export function normalizeField(value) {
  return String(value ?? '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');
}

// The two Codeforces fields a member can edit that nobody else can see the
// inside of before it goes live. Either one is enough.
export function profileFields(info) {
  if (!info) return [];
  return [info.firstName, info.lastName, info.organization].filter(
    (v) => typeof v === 'string' && v.trim() !== ''
  );
}

// True when the token appears in one of the editable profile fields.
export function tokenPresent(info, token) {
  const needle = normalizeField(token);
  if (!needle) return false;
  return profileFields(info).some((field) => normalizeField(field).includes(needle));
}

// What the member sees after a check that did not find the token yet. It names
// the fields the server actually read, so "I put it in my last name" turns into
// a useful answer instead of "not found".
export function inspectProfile(info, token) {
  return {
    matched: tokenPresent(info, token),
    firstName: (info && info.firstName) || '',
    lastName: (info && info.lastName) || '',
    organization: (info && info.organization) || '',
  };
}

export function tokenExpired(expiresAt, now = Date.now()) {
  if (!expiresAt) return true;
  const at = expiresAt instanceof Date ? expiresAt.getTime() : new Date(expiresAt).getTime();
  if (Number.isNaN(at)) return true;
  return at <= now;
}
