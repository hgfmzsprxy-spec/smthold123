const MYVOUCHES_PROFILE_SLUG =
  process.env.MYVOUCHES_PROFILE_SLUG || process.env.NEXT_PUBLIC_MYVOUCHES_PROFILE_SLUG || "phantom-cheatscom";
const MYVOUCHES_API_URL = `https://myvouch.es/api/${MYVOUCHES_PROFILE_SLUG}/vouches`;
const MYVOUCHES_ORIGIN = "https://myvouch.es";

function resolveAvatarUrl(avatarPath) {
  if (!avatarPath) {
    return "https://cdn.discordapp.com/embed/avatars/0.png";
  }

  if (avatarPath.startsWith("http://") || avatarPath.startsWith("https://")) {
    return avatarPath;
  }

  return `${MYVOUCHES_ORIGIN}${avatarPath.startsWith("/") ? avatarPath : `/${avatarPath}`}`;
}

function normalizeReview(item, index) {
  const stars = Math.min(5, Math.max(0, Number.parseInt(item.stars, 10) || 5));
  const dateRaw = item.date || "";
  const date = dateRaw.includes(" ") ? dateRaw.split(" ")[0] : dateRaw;

  return {
    id: `${item.platform_id || "user"}-${item.vouch_number || index}-${dateRaw}`,
    username: item.platform_username || "Unknown",
    avatarUrl: resolveAvatarUrl(item.platform_avatar),
    date,
    dateTime: dateRaw,
    rating: stars,
    text: item.content || "",
  };
}

async function fetchMyVouchesPayload() {
  const response = await fetch(MYVOUCHES_API_URL, {
    next: { revalidate: 300 },
    headers: { Accept: "application/json" },
  });

  if (!response.ok) {
    throw new Error(`MyVouches fetch failed with status ${response.status}`);
  }

  return response.json();
}

export function computeAverageRating(reviews) {
  if (!Array.isArray(reviews) || !reviews.length) {
    return null;
  }

  const sum = reviews.reduce((total, review) => total + (review.rating || 0), 0);
  return (sum / reviews.length).toFixed(2);
}

export async function fetchMyVouchesStats() {
  const payload = await fetchMyVouchesPayload();
  const items = Array.isArray(payload?.data) ? payload.data : [];

  if (!items.length) {
    return { reviewCount: 0, averageRating: null };
  }

  const sum = items.reduce((total, item) => {
    const stars = Math.min(5, Math.max(0, Number.parseInt(item.stars, 10) || 5));
    return total + stars;
  }, 0);

  return {
    reviewCount: items.length,
    averageRating: (sum / items.length).toFixed(2),
  };
}

export async function fetchMyVouchesReviewCount() {
  const stats = await fetchMyVouchesStats();
  return stats.reviewCount;
}

export async function fetchMyVouchesReviews() {
  const payload = await fetchMyVouchesPayload();
  const items = Array.isArray(payload?.data) ? payload.data : [];

  return items.map((item, index) => normalizeReview(item, index));
}

// Reviews with these words, or with raw Discord mentions, stay on the reviews page only.
const ROUGH_WORDS = /n[i1]gg|f[u*]ck|sh[i*]t|b[i*]tch|\bass\b|asshole|retard|f[a4]gg?|cunt|dick|pussy|cum\b|whore|slut|rape|kys\b|<[@#:a]/i;

/** For the footer: the overall score and the newest reviews that are short, clean and not repeated. */
export async function fetchLatestReviews(limit = 6) {
  const reviews = await fetchMyVouchesReviews();
  const latest = [];
  for (const review of reviews) {
    if (latest.length === limit) break;
    const text = review.text.replace(/\s+/g, " ").trim();
    const isRepeated = latest.some((other) => other.username === review.username || other.text === text);
    if (text.length < 20 || text.length > 120 || ROUGH_WORDS.test(`${text} ${review.username}`) || isRepeated) continue;
    latest.push({ ...review, text });
  }

  return { reviewCount: reviews.length, averageRating: computeAverageRating(reviews), latest };
}
