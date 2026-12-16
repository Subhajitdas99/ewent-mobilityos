import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { api } from "../lib/api";

const fetchMock = vi.fn();

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

describe("ApiClient token handling", () => {
  beforeEach(() => {
    api.clearAccessToken();
    fetchMock.mockReset();
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("logs in with credentials included and keeps the access token in memory", async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse({
        access_token: "access-token",
        token_type: "bearer",
        expires_in: 1800,
      })
    );

    const result = await api.login({
      email: "admin@test.com",
      password: "password123",
    });

    expect(result.access_token).toBe("access-token");
    expect(api.getAccessToken()).toBe("access-token");

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toContain("/auth/login");
    expect(init.credentials).toBe("include");
    expect(localStorage.length).toBe(0);
    expect(sessionStorage.length).toBe(0);
  });

  it("refreshes on 401 and retries the original request once", async () => {
    api.setAccessToken("expired-token");
    fetchMock
      .mockResolvedValueOnce(jsonResponse({ detail: "Invalid or expired token" }, 401))
      .mockResolvedValueOnce(
        jsonResponse({
          access_token: "fresh-token",
          token_type: "bearer",
          expires_in: 1800,
        })
      )
      .mockResolvedValueOnce(
        jsonResponse({
          id: "1",
          email: "admin@test.com",
          full_name: "Admin User",
          role: "admin",
          is_active: true,
          created_at: "2026-01-01T00:00:00Z",
          updated_at: "2026-01-01T00:00:00Z",
          last_login_at: null,
        })
      );

    const user = await api.getCurrentUser();

    expect(user.email).toBe("admin@test.com");
    expect(api.getAccessToken()).toBe("fresh-token");
    expect(fetchMock).toHaveBeenCalledTimes(3);

    const refreshCall = fetchMock.mock.calls[1] as [string, RequestInit];
    expect(refreshCall[0]).toContain("/auth/refresh");
    expect(refreshCall[1].credentials).toBe("include");

    const retryCall = fetchMock.mock.calls[2] as [string, RequestInit];
    const headers = new Headers(retryCall[1].headers);
    expect(headers.get("Authorization")).toBe("Bearer fresh-token");
  });

  it("clears the access token when refresh fails", async () => {
    api.setAccessToken("expired-token");
    fetchMock
      .mockResolvedValueOnce(jsonResponse({ detail: "Invalid or expired token" }, 401))
      .mockResolvedValueOnce(jsonResponse({ detail: "Refresh session is invalid" }, 401));

    await expect(api.getCurrentUser()).rejects.toThrow(
      "Invalid or expired token"
    );
    expect(api.getAccessToken()).toBeNull();
  });
});
