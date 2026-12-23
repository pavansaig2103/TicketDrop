import dns from "node:dns";
import { execFileSync } from "node:child_process";

/*
 * On this Windows workstation, Node's default DNS server is localhost, where
 * SRV lookups are refused. Read the OS-configured resolvers for this dev
 * process so MongoDB Atlas's mongodb+srv URI can resolve normally.
 */
if (process.platform === "win32") {
  const output = execFileSync(
    "powershell.exe",
    [
      "-NoProfile",
      "-NonInteractive",
      "-Command",
      "Get-DnsClientServerAddress -AddressFamily IPv4 | ForEach-Object { $_.ServerAddresses }",
    ],
    { encoding: "utf8" },
  );

  const resolvers = output
    .split(/\r?\n/)
    .map((value) => value.trim())
    .filter((value) => /^\d{1,3}(\.\d{1,3}){3}$/.test(value));

  if (resolvers.length > 0) {
    dns.setServers(resolvers);
  }
}

await import("./src/server.js");
