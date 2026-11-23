type Header = Readonly<{ key: string; value: string }>;

const buildContentSecurityPolicy = (isDevelopment: boolean) => {
  const evalSource = isDevelopment ? " 'unsafe-eval'" : "";
  const scriptSources = `'self' 'unsafe-inline'${evalSource}`;
  return [
    "default-src 'self'",
    `script-src ${scriptSources}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' blob: data:",
    "media-src 'self' blob:",
    "font-src 'self'",
    "connect-src 'self'",
    "worker-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join("; ");
};

const fixedHeaders = {
  "X-Frame-Options": "DENY",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
};

const buildSecurityHeaders = (isDevelopment: boolean): readonly Header[] => {
  const values = {
    "Content-Security-Policy": buildContentSecurityPolicy(isDevelopment),
    ...fixedHeaders,
  };
  return Object.entries(values).map(([key, value]) => ({ key, value }));
};

export default buildSecurityHeaders;
