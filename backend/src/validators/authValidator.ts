type RegistrationInput = {
  name: string;
  email: string;
  password: string;
};

type LoginInput = {
  email: string;
  password: string;
};

type ValidationResult =
  | { success: false; message: string }
  | { success: true; data: RegistrationInput };

type LoginValidationResult =
  | { success: false; message: string }
  | { success: true; data: LoginInput };

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const validateRegistration = (data: unknown): ValidationResult => {
  if (typeof data !== "object" || data === null || Array.isArray(data)) {
    return {
      success: false,
      message: "Request body must be a JSON object.",
    };
  }

  const body = data as Record<string, unknown>;

  const allowedFields = ["name", "email", "password"];
  const bodyKeys = Object.keys(body);

  if (bodyKeys.length === 0) {
    return {
      success: false,
      message: "Request body cannot be empty.",
    };
  }

  const hasExtraFields = bodyKeys.some((key) => !allowedFields.includes(key));

  if (hasExtraFields) {
    return {
      success: false,
      message:
        "Only 'name', 'email', and 'password' fields are allowed and required.",
    };
  }

  const hasNonString = bodyKeys.some(
    (field) => typeof body[field] !== "string",
  );

  if (hasNonString) {
    return {
      success: false,
      message: "Input fields must be strings only.",
    };
  }

  const hasAllRequiredFields = allowedFields.every((key) => {
    const value = body[key];
    return typeof value === "string" && value.trim() !== "";
  });

  if (!hasAllRequiredFields) {
    return {
      success: false,
      message: "Required Input Fields are missing or empty.",
    };
  }

  if (!emailRegex.test(body.email as string)) {
    return {
      success: false,
      message: "Please provide a valid email address.",
    };
  }

  const password = body.password as string;
  const passwordBytes = Buffer.byteLength(password, "utf8");

  if (password.length < 8 || passwordBytes > 72) {
    return {
      success: false,
      message: "Password must be at least 8 characters and at most 72 bytes.",
    };
  }

  return {
    success: true,
    data: {
      name: body.name as string,
      email: body.email as string,
      password: body.password as string,
    },
  };
};

export const validateLogin = (data: unknown): LoginValidationResult => {
  if (
    typeof data !== "object" ||
    data === null ||
    Array.isArray(data) ||
    Object.keys(data).length === 0
  ) {
    return {
      success: false,
      message: "Request body must be a non-empty JSON object.",
    };
  }

  const body = data as Record<string, unknown>;
  const allowedFields = ["email", "password"];
  const bodyKeys = Object.keys(data);

  const hasExtraFields = bodyKeys.some((key) => !allowedFields.includes(key));

  if (hasExtraFields) {
    return {
      success: false,
      message: "Only 'email' and 'password' fields are allowed.",
    };
  }

  const hasNonString = bodyKeys.some(
    (field) => typeof body[field] !== "string",
  );

  if (hasNonString) {
    return {
      success: false,
      message: "Input fields must be strings only.",
    };
  }

  const hasAllRequiredFields = allowedFields.every((key) => {
    const value = body[key];
    return typeof value === "string" && value.trim() !== "";
  });

  if (!hasAllRequiredFields) {
    return {
      success: false,
      message: "Required Input Fields are missing or empty.",
    };
  }

  if (!emailRegex.test(body.email as string)) {
    return {
      success: false,
      message: "Please provide a valid email address.",
    };
  }

  return {
    success: true,
    data: {
      email: body.email as string,
      password: body.password as string,
    },
  };
};
