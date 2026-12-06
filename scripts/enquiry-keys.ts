/**
 * Makes the key pair for organisation enquiries.
 *   npx tsx scripts/enquiry-keys.ts [path-for-private-key]
 * Writes the private key to a file (default ./enquiry-private-key.json, ignored by git)
 * and prints the public key to set as ENQUIRY_PUBLIC_KEY. Keep the private key off the
 * server: it is pasted into the dashboard page only, and stays in that browser tab.
 */
import { existsSync, writeFileSync } from "node:fs";
import { newKeyPair } from "../src/lib/enquiry/seal";

const out = process.argv[2] ?? "enquiry-private-key.json";
if (existsSync(out)) {
  console.error(`${out} already exists. Move it away first; enquiries sealed with its public key need it to be read.`);
  process.exit(1);
}
async function main() {
  const { publicJwk, privateJwk } = await newKeyPair();
  writeFileSync(out, JSON.stringify(privateJwk), { mode: 0o600 });
  console.log(`Private key written to ${out}. Store it somewhere safe and never on the server.`);
  console.log("Set this as ENQUIRY_PUBLIC_KEY (one line):");
  console.log(JSON.stringify({ kty: publicJwk.kty, n: publicJwk.n, e: publicJwk.e }));
}
void main();
