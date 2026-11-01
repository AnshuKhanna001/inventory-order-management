type RegistrationInput = {
  name: string;
  email: string;
  password: string;
};

type ValidationResult =
  | { success: false; message: string }
  | { success: true; data: RegistrationInput };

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

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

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
