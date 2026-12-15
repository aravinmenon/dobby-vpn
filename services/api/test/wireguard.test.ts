import assert from 'node:assert/strict';
import test from 'node:test';
import {
  allocateNextPeerIp,
  buildWireGuardConfig,
  generateWireGuardKeyPair,
} from '../src/lib/wireguard.js';

test('generateWireGuardKeyPair returns valid 32-byte base64 keys', () => {
  const pair = generateWireGuardKeyPair();
  assert.notEqual(pair.privateKey, pair.publicKey);
  assert.equal(Buffer.from(pair.privateKey, 'base64').length, 32);
  assert.equal(Buffer.from(pair.publicKey, 'base64').length, 32);
});

test('allocateNextPeerIp skips used IPs and returns next /32 address', () => {
  const nextIp = allocateNextPeerIp(['10.8.0.2/32', '10.8.0.3/32']);
  assert.equal(nextIp, '10.8.0.4/32');
});

test('buildWireGuardConfig formats a valid WireGuard configuration', () => {
  const conf = buildWireGuardConfig({
    clientPrivateKey: 'CLIENT_PRIV',
    assignedIp: '10.8.0.2/32',
    nodePublicKey: 'NODE_PUB',
    nodeIp: '203.0.113.10',
    nodePort: 51820,
    nodeLabel: 'Mumbai-01',
  });
  assert.match(conf, /\[Interface\]/);
  assert.match(conf, /PrivateKey = CLIENT_PRIV/);
  assert.match(conf, /Endpoint = 203\.0\.113\.10:51820/);
});
