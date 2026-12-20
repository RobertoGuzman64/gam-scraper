export const GAM_CANONICAL_HOSTNAME = "online.gamsoluciones.com";
export const GAM_LEGACY_HOSTNAME = "online.gamrentals.com";
export const GAM_HOSTNAMES = [GAM_CANONICAL_HOSTNAME, GAM_LEGACY_HOSTNAME] as const;
export const GAM_CANONICAL_ORIGIN = `https://${GAM_CANONICAL_HOSTNAME}`;

export const isGamHostname = (hostname: string): boolean =>
  hostname === GAM_CANONICAL_HOSTNAME || hostname === GAM_LEGACY_HOSTNAME;

export const gamUrl = (value: string): URL | null => {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && isGamHostname(url.hostname) &&
      !url.username && !url.password && !url.port ? url : null;
  } catch {
    return null;
  }
};

export const isGamHttpsUrl = (value: string): boolean => gamUrl(value) !== null;

export const isGamSpanishUrl = (value: string): boolean => {
  const url = gamUrl(value);
  return url !== null && url.pathname.startsWith("/es/");
};

export const isGamUrlPathPrefix = (value: string, pathnamePrefix: string): boolean => {
  const url = gamUrl(value);
  return url !== null && url.pathname.startsWith(pathnamePrefix);
};
