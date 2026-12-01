import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderToString } from "react-dom/server";
import { hydrateRoot } from "react-dom/client";
import { act, type ReactNode } from "react";
import { AuthForm } from "@/components/edmovinn/authentication";
import {
  normalizePhone,
  readRoomIntent,
  saveRoomIntent,
  signupFields,
  validateRoomIntent,
} from "@/lib/auth-ui";
const mocks = vi.hoisted(() => ({ navigate: vi.fn() }));
vi.mock("@tanstack/react-router", async (original) => ({
  ...(await original<typeof import("@tanstack/react-router")>()),
  useNavigate: () => mocks.navigate,
}));
const session = {
  user: { id: 7, name: "Test Student", email: "student@example.invalid", phone: "+905551234567" },
  csrf: "local-test-token",
};
let calls: { url: string; body: unknown; credentials: unknown }[] = [];
beforeEach(() => {
  calls = [];
  mocks.navigate.mockReset();
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, options: RequestInit = {}) => {
      calls.push({
        url: String(url),
        body: options.body ? JSON.parse(String(options.body)) : null,
        credentials: options.credentials,
      });
      return new Response(
        JSON.stringify({
          data: String(url).includes("auth-options")
            ? { google: false, password_reset: false }
            : session,
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    }),
  );
});
afterEach(() => {
  cleanup();
  sessionStorage.clear();
  vi.unstubAllGlobals();
});
function wrapper(
  children: ReactNode,
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } }),
) {
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}
describe("API student authentication", () => {
  it("requires the API password policy and matching confirmation", () => {
    const student = {
      fullName: "Test Student",
      email: "student@example.invalid",
      phone: "+905551234567",
      password: "Test937!",
      confirmPassword: "Test937!",
    };
    expect(signupFields.safeParse(student).success).toBe(true);
    expect(signupFields.safeParse({ ...student, password: "too-long-password" }).success).toBe(
      false,
    );
    expect(signupFields.safeParse({ ...student, confirmPassword: "Test938!" }).success).toBe(false);
  });
  it("validates country-specific phone numbers", () => {
    expect(normalizePhone("5551234567", "TR")).toBe("+905551234567");
    expect(normalizePhone("123", "TR")).toBeNull();
  });
  it("preserves only validated room identifiers and the selected offer", () => {
    const intent = { residenceSlug: "published-residence", roomId: "17", priceId: 28 };
    expect(validateRoomIntent({ ...intent, roomId: "../admin" })).toBeNull();
    saveRoomIntent(intent);
    expect(readRoomIntent()).toEqual(intent);
    saveRoomIntent(null);
    expect(readRoomIntent()).toBeNull();
  });
  it("creates an API session and never persists credentials in browser storage", async () => {
    render(wrapper(<AuthForm initialMode="signup" />));
    fireEvent.change(screen.getByLabelText("Email Address"), {
      target: { value: "student@example.invalid" },
    });
    fireEvent.change(screen.getByLabelText("Full Name"), { target: { value: "Test Student" } });
    fireEvent.change(screen.getByLabelText("Phone Number"), { target: { value: "5551234567" } });
    fireEvent.change(screen.getByLabelText("Password", { exact: true }), {
      target: { value: "Test937!" },
    });
    fireEvent.change(screen.getByLabelText("Confirm Password"), { target: { value: "Test937!" } });
    fireEvent.click(screen.getByRole("button", { name: "Create Account" }));
    await waitFor(() => expect(mocks.navigate).toHaveBeenCalledWith({ to: "/dashboard" }));
    const signup = calls.find((call) => call.url.endsWith("/tenant/register"));
    expect(signup?.body).toEqual({
      name: "Test Student",
      email: "student@example.invalid",
      phone: "+905551234567",
      password: "Test937!",
      password_confirmation: "Test937!",
    });
    expect(signup?.credentials).toBe("include");
    expect(sessionStorage.length).toBe(0);
    expect(calls.every((call) => !call.url.includes("supabase"))).toBe(true);
  });
  it("does not offer unconfigured password recovery or Google sign-in", async () => {
    render(wrapper(<AuthForm initialMode="login" />));
    await waitFor(() => expect(calls.some((call) => call.url.includes("auth-options"))).toBe(true));
    expect(screen.queryByRole("button", { name: /forgot password/i })).not.toBeInTheDocument();
    expect(screen.queryByText("Continue with Google")).not.toBeInTheDocument();
  });
  it("hydrates with stable country labels when server and browser ICU differ", async () => {
    const client = new QueryClient();
    const ui = wrapper(<AuthForm initialMode="signup" />, client);
    const container = document.createElement("div");
    container.innerHTML = renderToString(ui);
    document.body.appendChild(container);
    const Real = Intl.DisplayNames;
    const spy = vi.spyOn(Intl, "DisplayNames").mockImplementation(function (locales, options) {
      const names = new Real(locales, options);
      const original = names.of.bind(names);
      names.of = (code) => "Browser: " + original(code);
      return names;
    });
    const onRecoverableError = vi.fn();
    try {
      let root: ReturnType<typeof hydrateRoot> | undefined;
      await act(async () => {
        root = hydrateRoot(container, ui, { onRecoverableError });
      });
      await act(async () => root?.unmount());
      expect(onRecoverableError).not.toHaveBeenCalled();
    } finally {
      spy.mockRestore();
      container.remove();
    }
  });
});
