import bcrypt from "bcryptjs";

export const normalizeName = (name: string): string => {
  return name.trim().toLowerCase();
};

export const normalizeEmail = (email: string): string => {
  return email.trim().toLowerCase();
};

export const hashPassword = async (password: string): Promise<string> => {
  const saltRounds = 12;

  const hashedPassword = await bcrypt.hash(password, saltRounds);

  return hashedPassword;
};

export const comparePassword = async (
  password: string,
  hashedPassword: string,
): Promise<boolean> => {
  return await bcrypt.compare(password, hashedPassword);
};
