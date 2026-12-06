
const port = Number(process.env.PORT ?? 5000);

const mongoUri = process.env.MONGO_URI;
const jwtSecret = process.env.JWT_SECRET;
const jwtExpiresIn = process.env.JWT_EXPIRES_IN ?? "1d";
const frontendUrl = process.env.FRONTEND_URL ?? "http://localhost:3000";

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error("PORT must be a valid port number.");
}

if (!mongoUri || !/^mongodb(\+srv)?:\/\//.test(mongoUri)) {
  throw new Error("A valid MONGO_URI is required.");
}

if (!jwtSecret || Buffer.byteLength(jwtSecret, "utf8") < 32) {
  throw new Error("JWT_SECRET must contain at least 32 bytes.");
}

if (
  !/^\d+(s|m|h|d)$/.test(jwtExpiresIn)
) {
  throw new Error("JWT_EXPIRES_IN must use a format such as 15m, 1h, or 1d.");
}

let parsedFrontendUrl: URL;

try {
  parsedFrontendUrl = new URL(frontendUrl);

  if (
    !["http:", "https:"].includes(parsedFrontendUrl.protocol) ||
    parsedFrontendUrl.origin !== frontendUrl
  ) {
    throw new Error();
  }
} catch {
  throw new Error("FRONTEND_URL must be a valid frontend origin.");
}

export const env = {
  PORT: port,
  MONGO_URI: mongoUri,
  JWT_SECRET: jwtSecret,
  JWT_EXPIRES_IN: jwtExpiresIn,
  FRONTEND_URL: parsedFrontendUrl.origin,
};
