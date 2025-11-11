import { instance } from "@/api/client";

export type GuestSignInResponse = {
  user: { id: string; username: string; is_guest: boolean };
  access: string;
  refresh: string;
};

export async function guestSignIn(
  deviceId: string,
): Promise<GuestSignInResponse> {
  console.log("guestSignIn", deviceId);
  const { data } = await instance.post("/auth/guest", { device_id: deviceId });
  return data as GuestSignInResponse;
}

export async function refreshAuthToken(
  refreshToken: string,
): Promise<{ access: string; refresh?: string }> {
  const { data } = await instance.post("/api/jwt/refresh", {
    token: refreshToken,
  });
  return data;
}

export async function verifyToken(
  token: string,
): Promise<{ success: boolean }> {
  const res = await instance.post("/api/jwt/verify", { token });
  return { success: res.status === 200 };
}
