const HIGH_AUTOMATION_KEYWORDS = [
  "manufacturer", "manufacturing", "electronics", "automation",
  "packaging", "industrial", "factory", "production", "fabricat",
];

function hasWebsite(lead: { website?: string | null; address?: string | null }): boolean {
  if (lead.website && lead.website.trim()) return true;
  const addr = lead.address || "";
  return /https?:\/\/|www\.|\.com\b|\.in\b|\.co\.in\b/i.test(addr);
}

function isValidPhone(phone: string | null | undefined): boolean {
  if (!phone) return false;
  const cleaned = phone.replace(/[\s\-.()+]/g, "");
  return cleaned.length >= 7;
}

export function calculatePainScore(lead: {
  rating?: number | null;
  website?: string | null;
  phone?: string | null;
  address?: string | null;
  name?: string;
}): number {
  let score = 0;

  const rating = Number(lead.rating ?? 0);
  if (rating > 0 && rating < 3) score += 3;

  if (!hasWebsite(lead)) score += 2;

  if (!isValidPhone(lead.phone)) score += 2;

  const addr = lead.address || "";
  if (addr.length < 20) score += 1;

  const combined = ((lead.name || "") + " " + addr).toLowerCase();
  if (HIGH_AUTOMATION_KEYWORDS.some((kw) => combined.includes(kw))) score += 2;

  return Math.min(score, 10);
}

export function enrichLead<T extends {
  website?: string | null;
  phone?: string | null;
  address?: string | null;
  name?: string;
  rating?: number | null;
}>(lead: T): T & { painScore: number } {
  return {
    ...lead,
    painScore: calculatePainScore(lead),
  };
}
