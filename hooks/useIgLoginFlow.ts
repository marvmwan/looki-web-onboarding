import {
  igLoginStart,
  igLoginStatus,
  IgLoginStatusResponse,
  igLoginSubmitCode,
} from "@/api/ig";
import {
  trackInstagramCodeRequired,
  trackInstagramCodeSubmitted,
  trackInstagramCredentialsEntered,
  trackInstagramLoginFailed,
  trackInstagramLoginPolling,
  trackInstagramLoginStarted,
  trackInstagramLoginSuccess,
} from "@/lib/analytics";
import * as Sentry from "@sentry/react-native";
import { useCallback, useEffect, useRef, useState } from "react";

export type FlowMode =
  | "idle"
  | "login"
  | "polling"
  | "code"
  | "success"
  | "error";

export type CodeContext = {
  attemptId: string;
  step: "" | "two_factor" | "challenge";
  method: "" | "sms" | "email" | "app";
  allowedMethods: string[];
};

export function useIgLoginFlow() {
  const [mode, setMode] = useState<FlowMode>("idle");
  const [attemptId, setAttemptId] = useState<string | null>(null);
  const [status, setStatus] = useState<string>("");
  const [errorMessage, setErrorMessage] = useState<string>("");
  const [codeCtx, setCodeCtx] = useState<CodeContext | null>(null);

  const pollTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const pollStartMs = useRef<number | null>(null);

  const reset = useCallback(() => {
    setMode("idle");
    setAttemptId(null);
    setStatus("");
    setErrorMessage("");
    setCodeCtx(null);
    if (pollTimer.current) {
      clearInterval(pollTimer.current);
      pollTimer.current = null;
    }
  }, []);

  const stopPolling = useCallback(() => {
    if (pollTimer.current) {
      clearInterval(pollTimer.current);
      pollTimer.current = null;
    }
  }, []);

  const handleStatus = useCallback(
    (resp: IgLoginStatusResponse) => {
      setStatus(resp.status);
      if (resp.status === "SUCCESS" || resp.status === "success") {
        stopPolling();
        trackInstagramLoginSuccess("");
        setMode("success");
      } else if (resp.status === "error" || resp.status === "expired") {
        stopPolling();
        setErrorMessage(resp.message ?? "Something went wrong");
        trackInstagramLoginFailed(resp.message);
        setMode("error");
      } else if (
        resp.status === "AWAITING_CODE" ||
        resp.status === "awaiting_code"
      ) {
        stopPolling();
        const step = (resp.step as any) ?? "";
        const method = (resp.method as any) ?? "";
        trackInstagramCodeRequired(step, method);
        setCodeCtx({
          attemptId: attemptId as string,
          step: (resp.step as any) ?? "",
          method: (resp.method as any) ?? "",
          allowedMethods: resp.allowed_methods ?? [],
        });
        setMode("code");
      } else {
        // pending / processing
        setMode("polling");
      }
    },
    [attemptId, stopPolling],
  );

  const beginPolling = useCallback(
    (id: string) => {
      setMode("polling");
      setAttemptId(id);
      pollStartMs.current = Date.now();
      const pollOnce = async () => {
        try {
          const resp = await igLoginStatus(id);
          handleStatus(resp);
        } catch {
          // ignore transient errors and keep polling
        }
        // timeout after 15 minutes
        if (
          pollStartMs.current &&
          Date.now() - pollStartMs.current > 15 * 60 * 1000
        ) {
          stopPolling();
          setErrorMessage("Login timed out. Please try again.");
          setMode("error");
        }
      };
      // immediate poll
      pollOnce();
      pollTimer.current = setInterval(pollOnce, 2000);
    },
    [handleStatus, stopPolling],
  );

  const startLogin = useCallback(
    async (igUsername: string, igPassword: string) => {
      trackInstagramLoginStarted();
      trackInstagramCredentialsEntered(igUsername);
      setErrorMessage("");
      setStatus("pending");
      setMode("polling");
      try {
        const res = await igLoginStart(igUsername, igPassword);
        if (res?.attempt_id) {
          trackInstagramLoginPolling(res.attempt_id);
          beginPolling(res.attempt_id);
        } else {
          setErrorMessage("Login failed to start");
          trackInstagramLoginFailed("No attempt ID returned");
          setMode("error");
        }
      } catch (e: any) {
        setErrorMessage(e?.message || "Login failed");
        trackInstagramLoginFailed(e?.message);
        Sentry.captureException(e);
        setMode("error");
      }
    },
    [beginPolling],
  );

  const submitCode = useCallback(
    async (code: string, method?: string) => {
      if (!attemptId) return;
      trackInstagramCodeSubmitted("", method || "");
      setMode("polling");
      try {
        await igLoginSubmitCode(attemptId, code, method);
        beginPolling(attemptId);
      } catch (e: any) {
        setErrorMessage(e?.message || "Failed to submit code");
        trackInstagramLoginFailed(e?.message);
        Sentry.captureException(e);
        setMode("error");
      }
    },
    [attemptId, beginPolling],
  );

  useEffect(() => () => stopPolling(), [stopPolling]);

  return {
    mode,
    status,
    errorMessage,
    codeCtx,
    startLogin,
    submitCode,
    beginPolling,
    reset,
  };
}
