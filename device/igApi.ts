import { RecentFollow } from "@/api/ig";
import {
  buildCookieHeaderFromBlob,
  CookieBlob,
  loadCookieBlob,
} from "./igCookies";

const IG_BASE = "https://www.instagram.com";

async function buildHeaders(
  cookieBlob: CookieBlob,
): Promise<Record<string, string>> {
  const csrftoken = cookieBlob?.csrftoken?.value || "";
  //   const ua = (await loadUserAgent()) || '';
  const ua =
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36";
  return {
    Accept: "*/*",
    "X-Requested-With": "XMLHttpRequest",
    "X-CSRFToken": csrftoken,
    Referer: "https://www.instagram.com/",
    "User-Agent": ua,
    Cookie: buildCookieHeaderFromBlob(cookieBlob),
    "Accept-Language": "en-US,en;q=0.9",
    "X-IG-App-ID": "936619743392459",
  };
}

// Warm-up: hit IG home once per session and wait a small human-like delay
let lastWarmUpAt: number | null = null;
const WARMUP_COOLDOWN_MS = 5 * 60 * 1000; // 5 minutes

async function warmUpIfNeeded(cookieBlob: CookieBlob): Promise<void> {
  try {
    const now = Date.now();
    if (lastWarmUpAt && now - lastWarmUpAt < WARMUP_COOLDOWN_MS) return;
    console.log("warming up IG session", { lastWarmUpAt });
    const headers = await buildHeaders(cookieBlob);
    await fetch(IG_BASE + "/", { method: "GET", headers });
    const jitter = 2000 + Math.floor(Math.random() * 2000); // 2-4s
    await new Promise((r) => setTimeout(r, jitter));
    lastWarmUpAt = Date.now();
  } catch {
    // ignore warm-up failures; continue
    console.log("failed to warm up IG session");
  }
}

export async function getUserIdByUsername(username: string): Promise<string> {
  const cookieBlob = await loadCookieBlob();
  if (!cookieBlob) throw new Error("no_session");
  const headers = await buildHeaders(cookieBlob);
  const url = `${IG_BASE}/web/search/topsearch/?query=${encodeURIComponent(username)}`;
  const res = await fetch(url, { headers, method: "GET" });
  if (!res.ok) {
    if (res.status === 403)
      throw Object.assign(new Error("forbidden"), { code: "invalid_session" });
    throw new Error(`search_failed_${res.status}`);
  }
  const json = await res.json();
  const user = (json?.users || []).find(
    (u: any) => u?.user?.username?.toLowerCase() === username.toLowerCase(),
  );
  if (user?.user?.pk) return String(user.user.pk);
  throw new Error("user_not_found");
}

function buildVariables(userId: string, first = 24, after?: string | null) {
  const v: any = {
    id: String(userId),
    include_reel: true,
    fetch_mutual: false,
    first: Number(first),
  };
  if (after) v.after = after;
  return v;
}

export async function fetchRecentFollowings(
  userId: string,
  opts: { first?: number; after?: string | null } = {},
): Promise<any> {
  const cookieBlob = await loadCookieBlob();
  if (!cookieBlob) throw new Error("no_session");
  await warmUpIfNeeded(cookieBlob);
  const headers = await buildHeaders(cookieBlob);
  console.log("fetchRecentFollowings HEADERS", { headers });
  const first = opts.first ?? 24;
  const variables = buildVariables(userId, first, opts.after);
  const variablesEncoded = encodeURIComponent(JSON.stringify(variables));
  const queryHash = "d04b0a864b4b54837c0d870b0e77e076";
  const url = `${IG_BASE}/graphql/query/?query_hash=${queryHash}&variables=${variablesEncoded}`;
  const res = await fetch(url, { method: "GET", headers });
  if (!res.ok) {
    const body = await res.text();
    console.log("fetchRecentFollowings failed", { status: res.status, body });
    if (res.status === 403)
      throw Object.assign(new Error("forbidden"), { code: "invalid_session" });

    console.log("ig_graphql_failed", { status: res.status, body });
    throw Object.assign(new Error("ig_graphql_failed"), {
      status: res.status,
      body,
    });
  }
  return res.json();
}

export async function fetchRecentFollowedBy(
  userId: string,
  opts: { first?: number; after?: string | null } = {},
): Promise<any> {
  const cookieBlob = await loadCookieBlob();
  if (!cookieBlob) throw new Error("no_session");
  await warmUpIfNeeded(cookieBlob);
  const headers = await buildHeaders(cookieBlob);
  console.log("fetchRecentFollowings HEADERS", { headers });
  const first = opts.first ?? 24;
  const variables = buildVariables(userId, first, opts.after);
  const variablesEncoded = encodeURIComponent(JSON.stringify(variables));
  const queryHash = "37479f2b8209594dde7facb0d904896a";
  const url = `${IG_BASE}/graphql/query/?query_hash=${queryHash}&variables=${variablesEncoded}`;
  const res = await fetch(url, { method: "GET", headers });
  if (!res.ok) {
    if (res.status === 403)
      throw Object.assign(new Error("forbidden"), { code: "invalid_session" });
    const body = await res.text();
    console.log("ig_graphql_failed", { status: res.status, body });
    throw Object.assign(new Error("ig_graphql_failed"), {
      status: res.status,
      body,
    });
  }
  return res.json();
}

export async function fetchRecentFollowingsForIGUserId(
  igUserId: string,
): Promise<RecentFollow[]> {
  let after: string | null | undefined = null;
  const out: RecentFollow[] = [];

  for (let i = 0; i < 2; i++) {
    // fetch up to 2 pages to keep it quick
    const json = await fetchRecentFollowings(igUserId, { first: 24, after });
    // console.log("fetchRecentFollowings", { json });
    const node =
      json?.data?.user?.edge_follow || json?.data?.user?.edge_followed_by;
    const edges = node?.edges || [];
    for (const e of edges) {
      const n = e?.node;
      if (!n) continue;
      out.push({
        username: n.username,
        full_name: n.full_name,
        profile_pic_url: n.profile_pic_url,
        id: String(n.id || n.pk || ""),
        pk: String(n.id || n.pk || ""),
        is_private: !!n.is_private,
        is_verified: !!n.is_verified,
        gender: null,
      });
    }
    const pageInfo = node?.page_info;
    if (pageInfo?.has_next_page) {
      after = pageInfo.end_cursor;
    } else {
      break;
    }
  }
  //   console.log("fetchRecentFollowingsForIGUserId", { out });
  return out;
}

export async function fetchRecentFollowedByForIGUserId(
  igUserId: string,
): Promise<RecentFollow[]> {
  let after: string | null | undefined = null;
  const out: RecentFollow[] = [];

  for (let i = 0; i < 2; i++) {
    // fetch up to 2 pages to keep it quick
    const json = await fetchRecentFollowedBy(igUserId, { first: 24, after });
    // console.log("fetchRecentFollowings", { json });
    const node = json?.data?.user?.edge_followed_by;
    const edges = node?.edges || [];
    for (const e of edges) {
      const n = e?.node;
      if (!n) continue;
      out.push({
        username: n.username,
        full_name: n.full_name,
        profile_pic_url: n.profile_pic_url,
        id: String(n.id || n.pk || ""),
        pk: String(n.id || n.pk || ""),
        is_private: !!n.is_private,
        is_verified: !!n.is_verified,
        gender: null,
      });
    }
    const pageInfo = node?.page_info;
    if (pageInfo?.has_next_page) {
      after = pageInfo.end_cursor;
    } else {
      break;
    }
  }
  //   console.log("fetchRecentFollowedByForIGUserId", { out });
  return out;
}
