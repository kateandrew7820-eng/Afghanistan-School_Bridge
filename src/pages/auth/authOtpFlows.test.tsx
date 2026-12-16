import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import ForgotPasswordPage from "./ForgotPassword";
import SignupPage from "./Signup";

const mocks = vi.hoisted(() => ({
  resetPasswordForEmail: vi.fn(),
  verifyOtp: vi.fn(),
  updateUser: vi.fn(),
  resend: vi.fn(),
  signUp: vi.fn(),
}));

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    auth: {
      resetPasswordForEmail: mocks.resetPasswordForEmail,
      verifyOtp: mocks.verifyOtp,
      updateUser: mocks.updateUser,
      resend: mocks.resend,
    },
  },
}));

vi.mock("@/contexts/AuthContext", () => ({
  useAuth: () => ({
    user: { id: "verified-user" },
    profile: { role: "province_admin", status: "verified" },
    profileLoading: false,
    roleTier: "province",
    signUp: mocks.signUp,
  }),
}));

vi.mock("@/contexts/LocalizationContext", () => ({
  useLocalization: () => ({ language: "en", isRTL: false }),
}));

vi.mock("@/components/auth/AuthShell", () => ({
  AuthShell: ({ children }: { children: ReactNode }) => <>{children}</>,
}));

vi.mock("@/hooks/use-toast", () => ({
  useToast: () => ({ toast: vi.fn() }),
}));

function renderFlow(page: ReactNode) {
  return render(
    <MemoryRouter initialEntries={["/"]}>
      <Routes>
        <Route path="/" element={page} />
        <Route path="/province" element={<p>Province dashboard</p>} />
        <Route path="/setup-profile" element={<p>Profile setup</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("email OTP authentication flows", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal("ResizeObserver", class {
      observe() {}
      unobserve() {}
      disconnect() {}
    });
    Object.defineProperty(document, "elementFromPoint", {
      configurable: true,
      value: () => null,
    });
    mocks.resetPasswordForEmail.mockResolvedValue({ error: null });
    mocks.verifyOtp.mockResolvedValue({ data: { session: { access_token: "test-session" } }, error: null });
    mocks.updateUser.mockResolvedValue({ error: null });
    mocks.resend.mockResolvedValue({ error: null });
    mocks.signUp.mockResolvedValue({ error: null, requiresEmailVerification: true });
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("recovers a password with a recovery OTP and routes through the verified role", async () => {
    renderFlow(<ForgotPasswordPage />);

    fireEvent.change(screen.getByLabelText("Email address"), { target: { value: "member@example.org" } });
    fireEvent.click(screen.getByRole("button", { name: "Send verification code" }));
    await waitFor(() => expect(mocks.resetPasswordForEmail).toHaveBeenCalledWith("member@example.org"));

    fireEvent.change(screen.getByLabelText("Six-digit recovery code"), { target: { value: "123456" } });
    fireEvent.click(screen.getByRole("button", { name: "Verify code" }));
    await waitFor(() => expect(mocks.verifyOtp).toHaveBeenCalledWith({
      email: "member@example.org",
      token: "123456",
      type: "recovery",
    }));

    fireEvent.change(screen.getByLabelText("New password"), { target: { value: "StrongPass!234" } });
    fireEvent.change(screen.getByLabelText("Confirm new password"), { target: { value: "StrongPass!234" } });
    fireEvent.click(screen.getByRole("button", { name: "Reset password" }));
    await waitFor(() => expect(mocks.updateUser).toHaveBeenCalledWith({ password: "StrongPass!234" }));

    fireEvent.click(screen.getByRole("button", { name: "Continue to SchoolBridge" }));
    expect(await screen.findByText("Province dashboard")).toBeInTheDocument();
  });

  it("verifies signup OTPs using the signup type before continuing onboarding", async () => {
    renderFlow(<SignupPage />);

    fireEvent.change(screen.getByLabelText("Full name"), { target: { value: "Test User" } });
    fireEvent.change(screen.getByLabelText("Email address"), { target: { value: "new@example.org" } });
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));

    fireEvent.change(screen.getByLabelText("Password"), { target: { value: "StrongPass!234" } });
    fireEvent.change(screen.getByLabelText("Confirm password"), { target: { value: "StrongPass!234" } });
    fireEvent.click(screen.getByRole("button", { name: "Create account" }));
    await waitFor(() => expect(mocks.signUp).toHaveBeenCalledWith("new@example.org", "StrongPass!234", "Test User"));

    fireEvent.change(screen.getByLabelText("Six-digit email verification code"), { target: { value: "654321" } });
    fireEvent.click(screen.getByRole("button", { name: "Verify email" }));
    await waitFor(() => expect(mocks.verifyOtp).toHaveBeenCalledWith({
      email: "new@example.org",
      token: "654321",
      type: "signup",
    }));

    expect(await screen.findByText("Profile setup")).toBeInTheDocument();
  });

  it("does not advance after an incorrect recovery code", async () => {
    mocks.verifyOtp.mockResolvedValue({
      data: { session: null },
      error: { message: "Token has expired or is invalid" },
    });
    renderFlow(<ForgotPasswordPage />);

    fireEvent.change(screen.getByLabelText("Email address"), { target: { value: "member@example.org" } });
    fireEvent.click(screen.getByRole("button", { name: "Send verification code" }));
    await screen.findByLabelText("Six-digit recovery code");
    fireEvent.change(screen.getByLabelText("Six-digit recovery code"), { target: { value: "000000" } });
    fireEvent.click(screen.getByRole("button", { name: "Verify code" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("incorrect or has expired");
    expect(screen.queryByLabelText("New password")).not.toBeInTheDocument();
  });
});
