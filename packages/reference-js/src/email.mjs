const SIMPLE_EMAIL = /^[^\s@]+@[^\s@]+$/u;

export function canonicalizeEmail(input, policy) {
  if (typeof input !== "string") throw new TypeError("email must be a string");
  if (!policy || typeof policy !== "object") throw new TypeError("email policy is required");

  const value = policy.trim === false ? input : input.trim();
  if (!SIMPLE_EMAIL.test(value)) throw new TypeError("email has an invalid shape");
  const at = value.lastIndexOf("@");
  let local = value.slice(0, at);
  let domain = value.slice(at + 1);
  if (policy.domainCase === "lower") domain = domain.toLowerCase();
  if (policy.localPartCase === "lower-for-account-match") local = local.toLowerCase();

  const gmail = policy.gmailAliases;
  if (gmail?.enabled && gmail.domains.map((item) => item.toLowerCase()).includes(domain)) {
    domain = gmail.canonicalDomain.toLowerCase();
    if (gmail.removePlusSuffix) local = local.split("+", 1)[0];
    if (gmail.removeDots) local = local.replaceAll(".", "");
  }
  if (!local || !domain) throw new TypeError("email has an empty local or domain part");
  return `${local}@${domain}`;
}
