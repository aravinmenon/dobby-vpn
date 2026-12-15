import { ServerTier, SubscriptionStatus } from '@prisma/client';
import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import {
  allocateNextPeerIp,
  buildWireGuardConfig,
  generateWireGuardKeyPair,
} from '../lib/wireguard.js';
import { authenticate, requireApproved } from '../middleware/authenticate.js';

const createDeviceSchema = z.object({
  deviceName: z.string().trim().min(1).max(64),
  nodeId: z.string().min(1),
});

export async function vpnRoutes(app: FastifyInstance): Promise<void> {
  app.get('/nodes', async () => {
    const nodes = await prisma.vpnNode.findMany({
      where: { isActive: true },
      include: {
        _count: {
          select: { peers: { where: { isActive: true } } },
        },
      },
      orderBy: [{ tier: 'asc' }, { countryCode: 'asc' }],
    });

    return {
      nodes: nodes.map((n) => ({
        id: n.id,
        name: n.name,
        countryCode: n.countryCode,
        city: n.city,
        publicIp: n.publicIp,
        endpointPort: n.endpointPort,
        tier: n.tier,
        isSimulated: n.isSimulated,
        maxPeers: n.maxPeers,
        activePeers: n._count.peers,
        loadPercent: Math.min(100, Math.round((n._count.peers / Math.max(1, n.maxPeers)) * 100)),
      })),
    };
  });

  app.get('/devices', { preHandler: [authenticate, requireApproved] }, async (request) => {
    const devices = await prisma.vpnPeer.findMany({
      where: { userId: request.authUser!.sub, isActive: true },
      include: {
        node: {
          select: {
            id: true,
            name: true,
            countryCode: true,
            city: true,
            publicIp: true,
            endpointPort: true,
            tier: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return { devices };
  });

  app.post('/devices', { preHandler: [authenticate, requireApproved] }, async (request, reply) => {
    const body = createDeviceSchema.parse(request.body);
    const userId = request.authUser!.sub;

    const [subscription, node, activeDevices] = await Promise.all([
      prisma.subscription.findFirst({
        where: { userId, status: SubscriptionStatus.ACTIVE },
        include: { plan: true },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.vpnNode.findUnique({ where: { id: body.nodeId } }),
      prisma.vpnPeer.count({ where: { userId, isActive: true } }),
    ]);

    if (!node || !node.isActive) {
      return reply.code(404).send({
        error: 'NODE_NOT_FOUND',
        message: 'Selected VPN node was not found or is inactive',
      });
    }

    const maxDevices = subscription?.plan.maxDevices ?? 1;
    const allowedTier = subscription?.plan.serverTier ?? ServerTier.STANDARD;

    if (activeDevices >= maxDevices) {
      return reply.code(403).send({
        error: 'DEVICE_LIMIT_REACHED',
        message: `Your current plan allows up to ${maxDevices} active device(s). Remove a device or upgrade to add more.`,
      });
    }

    if (allowedTier === ServerTier.STANDARD && node.tier === ServerTier.ALL) {
      return reply.code(403).send({
        error: 'PLAN_UPGRADE_REQUIRED',
        message: `${node.name} requires a Pro plan.`,
      });
    }

    const existingNodePeers = await prisma.vpnPeer.findMany({
      where: { nodeId: node.id },
      select: { assignedIp: true },
    });

    if (existingNodePeers.length >= node.maxPeers) {
      return reply.code(503).send({
        error: 'NODE_AT_CAPACITY',
        message: `${node.name} is currently at peer capacity`,
      });
    }

    const assignedIp = allocateNextPeerIp(existingNodePeers.map((p) => p.assignedIp));
    if (!assignedIp) {
      return reply.code(503).send({
        error: 'NO_IP_AVAILABLE',
        message: 'No tunnel IP addresses remaining on this node',
      });
    }

    const keyPair = generateWireGuardKeyPair();

    const device = await prisma.vpnPeer.create({
      data: {
        userId,
        nodeId: node.id,
        deviceName: body.deviceName,
        publicKey: keyPair.publicKey,
        assignedIp,
      },
      include: {
        node: {
          select: {
            id: true,
            name: true,
            countryCode: true,
            city: true,
            publicIp: true,
            endpointPort: true,
            tier: true,
          },
        },
      },
    });

    const config = buildWireGuardConfig({
      clientPrivateKey: keyPair.privateKey,
      assignedIp: device.assignedIp,
      nodePublicKey: node.publicKey,
      nodeIp: node.publicIp,
      nodePort: node.endpointPort,
      nodeLabel: `${node.name} (${node.city}, ${node.countryCode})`,
    });

    return reply.code(201).send({ device, config });
  });

  app.delete('/devices/:id', { preHandler: [authenticate, requireApproved] }, async (request, reply) => {
    const params = z.object({ id: z.string().min(1) }).parse(request.params);
    const userId = request.authUser!.sub;

    const existing = await prisma.vpnPeer.findFirst({
      where: { id: params.id, userId },
    });
    if (!existing) {
      return reply.code(404).send({
        error: 'DEVICE_NOT_FOUND',
        message: 'Device not found',
      });
    }

    await prisma.vpnPeer.delete({ where: { id: existing.id } });
    return reply.code(204).send();
  });
}
