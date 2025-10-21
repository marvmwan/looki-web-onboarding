import { instance } from "@/api/client";

export type IgSession = {
  linked: boolean;
  username?: string;
  needsCode?: boolean;
  loginToken?: string;
};

export type IgLoginStartResponse = {
  attempt_id: string;
};

export type IgLoginStatusResponse = {
  status: "PENDING" | "AWAITING_CODE" | "PROCESSING" | "SUCCESS" | "FAILED";
  step?: string | null;
  method?: string | null;
  allowed_methods?: string[];
  message?: string | null;
};

export type TrackedUser = {
  username: string;
  displayName?: string;
  avatarUrl?: string;
  id: string;
  followersCount?: number;
  followingCount?: number;
};

export type RecentFollow = {
  username: string;
  gender?: "female" | "male" | "other" | null;
  id: string;
  pk: string;
  is_private: boolean;
  is_verified: boolean;
  full_name?: string;
  profile_pic_url?: string;
};

export type UserProfile = {
  username: string;
  full_name?: string;
  profile_pic_url?: string;
  is_private: boolean;
  follower_count?: number;
  following_count?: number;
};

// IG Login flow
export async function igLoginStart(
  ig_username: string,
  ig_password: string,
): Promise<IgLoginStartResponse> {
  const { data } = await instance.post("/ig/login/start", {
    ig_username,
    ig_password,
  });
  return data;
}

export async function igLoginStatus(
  attempt_id: string,
): Promise<IgLoginStatusResponse> {
  const { data } = await instance.get("/ig/login/status", {
    params: { attempt_id },
  });
  return data;
}

export async function igLoginSubmitCode(
  attempt_id: string,
  code: string,
  method?: string,
): Promise<IgLoginStatusResponse> {
  const { data } = await instance.post("/ig/login/submit_code", {
    attempt_id,
    code,
    method,
  });
  return data;
}

// Tracked users / subscriptions
export async function getSubscribed(): Promise<TrackedUser[]> {
  const { data } = await instance.get("/subscribe");
  return data;
}

export async function subscribe(
  username: string,
  opts?: { notify_new_followers?: boolean; notify_new_following?: boolean },
): Promise<void> {
  await instance.post("/subscribe", { username, ...opts });
}

export async function unsubscribe(username: string): Promise<void> {
  await instance.delete("/subscribe", { data: { username } });
}

// Fetch a user's profile
export async function getUserProfile(username: string): Promise<UserProfile> {
  const { data } = await instance.post("/fetch", { username: username });
  return data;
}

// Recent follows for a user
export async function getRecentFollows(
  username: string,
): Promise<RecentFollow[]> {
  const { data } = await instance.get("/recent-follows", {
    params: { username },
  });
  return data;
}
