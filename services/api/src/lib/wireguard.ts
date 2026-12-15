import { generateKeyPairSync } from 'node:crypto';

export interface WireGuardKeyPair {
  privateKey: string;
  publicKey: string;
}

/**
 * Generates a standard 32-byte Curve25519 (X25519) WireGuard keypair in base64.
 */
export function generateWireGuardKeyPair(): WireGuardKeyPair {
  const { publicKey, privateKey } = generateKeyPairSync('x25519');

  // DER SPKI for X25519 has a 12-byte header followed by 32 raw key bytes.
  const pubDer = publicKey.export({ type: 'spki', format: 'der' }) as Buffer;
  const rawPub = pubDer.subarray(pubDer.length - 32);

  // DER PKCS8 for X25519 has a 16-byte header followed by 32 raw key bytes.
  const privDer = privateKey.export({ type: 'pkcs8', format: 'der' }) as Buffer;
  const rawPriv = privDer.subarray(privDer.length - 32);

  return {
    privateKey: rawPriv.toString('base64'),
    publicKey: rawPub.toString('base64'),
  };
}

/**
 * Picks the next unused 10.8.0.x/32 address on a node (range .2 to .254).
 */
export function allocateNextPeerIp(usedIps: string[]): string | null {
  const usedSet = new Set(usedIps.map((ip) => ip.split('/')[0]));
  for (let octet = 2; octet <= 254; octet += 1) {
    const candidate = `10.8.0.${octet}`;
    if (!usedSet.has(candidate)) {
      return `${candidate}/32`;
    }
  }
  return null;
}

export function buildWireGuardConfig(params: {
  clientPrivateKey: string;
  assignedIp: string;
  nodePublicKey: string;
  nodeIp: string;
  nodePort: number;
  nodeLabel: string;
}): string {
  return [
    '[Interface]',
    `PrivateKey = ${params.clientPrivateKey}`,
    `Address = ${params.assignedIp}`,
    'DNS = 1.1.1.1',
    '',
    '[Peer]',
    `# ${params.nodeLabel}`,
    `PublicKey = ${params.nodePublicKey}`,
    `Endpoint = ${params.nodeIp}:${params.nodePort}`,
    'AllowedIPs = 0.0.0.0/0, ::/0',
    'PersistentKeepalive = 25',
  ].join('\n');
}
