import { API_URL } from "./api";

export type AuthCustomer = {
  id: string;
  name: string;
  email: string;
  role: "customer" | "admin";
};

type ApiResponse<T> = {
  success: boolean;
  message?: string;
  error?: string;
  data?: T;
};

export type LoginResult = {
  token: string;
  customer: AuthCustomer;
};

export type RegisterResult = {
  id: string;
  name: string;
  email: string;
};

async function authRequest<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  let response: Response;

  try {
    response = await fetch(`${API_URL}/auth${path}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...options.headers,
      },
    });
  } catch {
    throw new Error("Unable to connect to the server. Please try again.");
  }

  const body = (await response
    .json()
    .catch(() => null)) as ApiResponse<T> | null;

  if (!response.ok || !body?.success) {
    throw new Error(body?.message || body?.error || "Something went wrong.");
  }

  if (!body.data) {
    throw new Error("The server returned an invalid response.");
  }

  return body.data;
}

export function login(email: string, password: string) {
  return authRequest<LoginResult>("/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
}

export function register(name: string, email: string, password: string) {
  return authRequest<RegisterResult>("/register", {
    method: "POST",
    body: JSON.stringify({ name, email, password }),
  });
}

export async function verifyToken(token: string): Promise<AuthCustomer> {
  const response = await fetch(`${API_URL}/auth/me`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  const body: ApiResponse<AuthCustomer> = await response.json();

  if (!response.ok || !body.success || !body.data) {
    throw new Error(body.message || "Token verification failed.");
  }

  return body.data;
}