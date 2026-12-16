/**
 * Business & Format Validators (F01-F28)
 */

export function isValidMobile(mobile) {
  if (!mobile) return false;
  const cleaned = String(mobile).replace(/\D/g, '');
  return cleaned.length === 10 || (cleaned.length === 12 && cleaned.startsWith('91'));
}

export function isValidGST(gst) {
  if (!gst) return true; // optional when not GST registered
  return /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/.test(String(gst).toUpperCase());
}

export function isValidPAN(pan) {
  if (!pan) return true;
  return /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/.test(String(pan).toUpperCase());
}

export function isValidDigiPin(pin) {
  if (!pin) return false;
  const str = String(pin).trim();
  // India Post DigiPin (10-char alphanumeric with optional hyphens) or 6-digit pincode fallback
  return /^[A-Z0-9-]{6,14}$/i.test(str);
}

export function isPositiveNumber(val) {
  const n = Number(val);
  return !Number.isNaN(n) && n > 0;
}

export function isNonNegativeNumber(val) {
  const n = Number(val);
  return !Number.isNaN(n) && n >= 0;
}
