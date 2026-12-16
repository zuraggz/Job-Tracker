// @vitest-environment happy-dom
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import SignUp from "@/app/sign-up/page";

const { signUpEmail, push } = vi.hoisted(() => ({
  signUpEmail: vi.fn(),
  push: vi.fn(),
}));

vi.mock("@/lib/auth/auth-client", () => ({ signUp: { email: signUpEmail } }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

const EXISTING_USER = {
  data: null,
  error: {
    status: 422,
    code: "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL",
    message: "User already exists. Use another email.",
  },
};

function submit({ name = "Ana" } = {}) {
  const fill = (label: string, value: string) =>
    fireEvent.change(screen.getByLabelText(label), { target: { value } });

  fill("Name", name);
  fill("Email", "ana@example.com");
  fill("Password", "password123");
  const button = screen.getByRole("button");
  fireEvent.submit(button.closest("form")!);
}

const password = () => screen.getByLabelText<HTMLInputElement>("Password");
const button = () => screen.getByRole<HTMLButtonElement>("button");

beforeEach(() => {
  signUpEmail.mockReset();
  push.mockReset();
  render(<SignUp />);
});

afterEach(cleanup);

describe("sign-up page", () => {
  it("opens the dashboard and clears the password", async () => {
    signUpEmail.mockResolvedValue({ data: {}, error: null });

    submit({ name: "  Ana " });

    await waitFor(() => expect(push).toHaveBeenCalledWith("/dashboard"));
    expect(signUpEmail).toHaveBeenCalledWith({
      name: "Ana",
      email: "ana@example.com",
      password: "password123",
    });
    expect(password().value).toBe("");
  });

  it("shows a warning, not an error, when the user already exists", async () => {
    signUpEmail.mockResolvedValue(EXISTING_USER);

    submit();

    const warning = await screen.findByRole("status");
    expect(warning.textContent).toContain("User already exists.");
    expect(
      screen.getByRole("link", { name: "Sign in instead" }).getAttribute("href")
    ).toBe("/sign-in");
    expect(screen.queryByRole("alert")).toBeNull();
    expect(push).not.toHaveBeenCalled();
    expect(button().disabled).toBe(false); // they can try another email
  });

  it("removes the warning on the next attempt", async () => {
    signUpEmail.mockResolvedValueOnce(EXISTING_USER);
    submit();
    await screen.findByRole("status");

    signUpEmail.mockResolvedValueOnce({ data: {}, error: null });
    submit();

    await waitFor(() => expect(push).toHaveBeenCalledWith("/dashboard"));
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("shows other failures as errors", async () => {
    signUpEmail.mockResolvedValue({
      data: null,
      error: { status: 400, message: "Password too short" },
    });

    submit();

    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toBe("Password too short");
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("shows an error when the server can't be reached", async () => {
    signUpEmail.mockRejectedValue(new TypeError("Failed to fetch"));

    submit();

    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toMatch(/couldn't reach the server/i);
    expect(button().disabled).toBe(false);
  });

  it("asks for a name when it's only spaces", async () => {
    submit({ name: "   " });

    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toBe("Please enter your name");
    expect(signUpEmail).not.toHaveBeenCalled();
  });

  it("disables the button while signing up", async () => {
    let finish!: (result: object) => void;
    signUpEmail.mockReturnValue(new Promise((resolve) => (finish = resolve)));

    submit();
    await waitFor(() => expect(button().disabled).toBe(true));

    finish({ data: {}, error: null });
    await waitFor(() => expect(button().disabled).toBe(false));
  });
});
