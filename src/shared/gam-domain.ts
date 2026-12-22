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

export const isGamDomainMigration = (previous: string, current: string): boolean => {
  const before = gamUrl(previous);
  const after = gamUrl(current);
  return before?.hostname === GAM_LEGACY_HOSTNAME && after?.hostname === GAM_CANONICAL_HOSTNAME &&
    before.pathname === after.pathname && before.search === after.search && before.hash === after.hash;
};


export const matchesGamSourceUrl = (current: string, recorded: string): boolean =>
  current === recorded || isGamDomainMigration(recorded, current);

export const legacyGamSourceUrl = (current: string): string | null => {
  const url = gamUrl(current);
  if (!url || url.hostname !== GAM_CANONICAL_HOSTNAME) return null;
  url.hostname = GAM_LEGACY_HOSTNAME;
  return url.href;
};

export const isGamProductRouteMigration = (previous: string, current: string, reference: string): boolean => {
  const before = gamUrl(previous);
  const after = gamUrl(current);
  if (!before || !after || before.hostname !== GAM_LEGACY_HOSTNAME ||
    after.hostname !== GAM_CANONICAL_HOSTNAME || !/^[0-9]+$/u.test(reference) ||
    before.search !== after.search || before.hash !== after.hash) return false;
  const matches = (url: URL): boolean => {
    const segments = url.pathname.split("/").filter(Boolean);
    return segments.length === 3 && segments[0] === "es" &&
      (segments[1]?.length ?? 0) > 0 && (segments[2] ?? "").startsWith(`${reference}-`) &&
      (segments[2]?.length ?? 0) > reference.length + 1;
  };
  return matches(before) && matches(after);
};
