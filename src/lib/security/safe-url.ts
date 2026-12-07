import "server-only";
import { lookup as dnsLookup, type LookupAddress } from "node:dns";
import { request } from "node:https";
import { BlockList, isIP, type LookupFunction } from "node:net";
import { AppError } from "@/lib/errors";

const blockedV4 = new BlockList();
for (const [network, prefix] of [
  ["0.0.0.0", 8],
  ["10.0.0.0", 8],
  ["100.64.0.0", 10],
  ["127.0.0.0", 8],
  ["169.254.0.0", 16], // includes cloud metadata endpoints
  ["172.16.0.0", 12],
  ["192.0.0.0", 24],
  ["192.0.2.0", 24],
  ["192.168.0.0", 16],
  ["198.18.0.0", 15],
  ["198.51.100.0", 24],
  ["203.0.113.0", 24],
  ["224.0.0.0", 4],
  ["240.0.0.0", 4],
] as const) {
  blockedV4.addSubnet(network, prefix, "ipv4");
}

// IPv6 is allow-listed to global unicast, minus ranges that tunnel to other addresses.
const globalV6 = new BlockList();
globalV6.addSubnet("2000::", 3, "ipv6");
const blockedV6 = new BlockList();
blockedV6.addSubnet("2001::", 32, "ipv6");
blockedV6.addSubnet("2001:db8::", 32, "ipv6");
blockedV6.addSubnet("2002::", 16, "ipv6");

export function isPublicAddress(address: string): boolean {
  const family = isIP(address);
  if (family === 4) return !blockedV4.check(address, "ipv4");
  if (family === 6) return globalV6.check(address, "ipv6") && !blockedV6.check(address, "ipv6");
  return false;
}

const unsafe = (reason: string) => new AppError("unsafe_content", `URL not allowed: ${reason}`);

/** Static checks on a user-supplied URL. DNS answers are checked again at connect time. */
export function parseExternalUrl(input: string, allowedHosts?: readonly string[]): URL {
  if (!URL.canParse(input)) throw unsafe("not a valid URL");
  const url = new URL(input);
  if (url.protocol !== "https:") throw unsafe("only https is accepted");
  if (url.username || url.password) throw unsafe("embedded credentials");
  if (url.port) throw unsafe("non-standard port");

  const host = url.hostname.replace(/^\[|\]$/g, "").replace(/\.$/, "");
  if (isIP(host)) {
    if (!isPublicAddress(host)) throw unsafe("non-public address");
  } else if (!host.includes(".") || /\.(local|localhost|internal|home\.arpa)$/i.test(host)) {
    throw unsafe("internal host name");
  }
  if (allowedHosts && !allowedHosts.includes(host.toLowerCase())) throw unsafe("host not allowed");
  return url;
}

/** Rejects the connection if any resolved address is non-public (defeats DNS rebinding). */
const guardedLookup: LookupFunction = (hostname, options, callback) => {
  dnsLookup(hostname, { ...options, all: true }, (error, addresses: LookupAddress[]) => {
    if (error) return callback(error, "", 4);
    const first = addresses[0];
    if (!first || !addresses.every((a) => isPublicAddress(a.address))) {
      return callback(unsafe("resolves to a non-public address"), "", 4);
    }
    if (options.all) return callback(null, addresses);
    callback(null, first.address, first.family);
  });
};

/** GET an external resource with SSRF protection, no redirects, a deadline and a size cap. */
export function safeFetch(
  input: string,
  options: { maxBytes: number; timeoutMs?: number; allowedHosts?: readonly string[] },
): Promise<{ status: number; contentType: string; body: Buffer }> {
  const url = parseExternalUrl(input, options.allowedHosts);
  return new Promise((resolve, reject) => {
    const req = request(
      url,
      { lookup: guardedLookup, signal: AbortSignal.timeout(options.timeoutMs ?? 10_000) },
      (res) => {
        const status = res.statusCode ?? 0;
        if (status >= 300 && status < 400) {
          res.destroy();
          return reject(unsafe("redirects are not followed"));
        }
        const chunks: Buffer[] = [];
        let size = 0;
        res.on("data", (chunk: Buffer) => {
          size += chunk.length;
          if (size > options.maxBytes) {
            res.destroy();
            return reject(new AppError("payload_too_large", "Remote file is too large"));
          }
          chunks.push(chunk);
        });
        res.on("end", () =>
          resolve({
            status,
            contentType: res.headers["content-type"] ?? "",
            body: Buffer.concat(chunks),
          }),
        );
        res.on("error", reject);
      },
    );
    req.on("error", reject);
    req.end();
  });
}
