import { ApprovalStatus, SubscriptionStatus } from '@prisma/client';
import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { authenticate, requireAdmin } from '../middleware/authenticate.js';

const approvalBodySchema = z.object({
  status: z.enum([ApprovalStatus.APPROVED, ApprovalStatus.REJECTED, ApprovalStatus.PENDING]),
});

export async function adminRoutes(app: FastifyInstance): Promise<void> {
  app.get(
    '/admin/users',
    { preHandler: [authenticate, requireAdmin] },
    async () => {
      const users = await prisma.user.findMany({
        select: {
          id: true,
          email: true,
          name: true,
          role: true,
          approvalStatus: true,
          approvedAt: true,
          createdAt: true,
          subscriptions: {
            where: { status: SubscriptionStatus.ACTIVE },
            include: { plan: { select: { name: true, code: true } } },
            take: 1,
            orderBy: { createdAt: 'desc' },
          },
          _count: {
            select: { vpnPeers: true },
          },
        },
        orderBy: { createdAt: 'desc' },
      });

      return {
        users: users.map((u) => ({
          id: u.id,
          email: u.email,
          name: u.name,
          role: u.role,
          approvalStatus: u.approvalStatus,
          approvedAt: u.approvedAt,
          createdAt: u.createdAt,
          activePlan: u.subscriptions[0]?.plan.name ?? 'None',
          deviceCount: u._count.vpnPeers,
        })),
      };
    },
  );

  app.patch(
    '/admin/users/:id/approval',
    { preHandler: [authenticate, requireAdmin] },
    async (request, reply) => {
      const params = z.object({ id: z.string().min(1) }).parse(request.params);
      const body = approvalBodySchema.parse(request.body);

      const existing = await prisma.user.findUnique({ where: { id: params.id } });
      if (!existing) {
        return reply.code(404).send({
          error: 'USER_NOT_FOUND',
          message: 'User not found',
        });
      }

      const updated = await prisma.user.update({
        where: { id: params.id },
        data: {
          approvalStatus: body.status,
          approvedAt: body.status === ApprovalStatus.APPROVED ? new Date() : null,
        },
        select: {
          id: true,
          email: true,
          name: true,
          role: true,
          approvalStatus: true,
          approvedAt: true,
        },
      });

      await prisma.auditLog.create({
        data: {
          actorEmail: request.authUser!.email,
          action: `USER_${body.status}`,
          targetId: updated.id,
          details: `${updated.email} marked as ${body.status}`,
        },
      });

      return reply.send({ user: updated });
    },
  );

  app.get(
    '/admin/audit-logs',
    { preHandler: [authenticate, requireAdmin] },
    async () => {
      const logs = await prisma.auditLog.findMany({
        orderBy: { createdAt: 'desc' },
        take: 25,
      });
      return { logs };
    },
  );

  app.get(
    '/admin/nodes',
    { preHandler: [authenticate, requireAdmin] },
    async () => {
      const nodes = await prisma.vpnNode.findMany({
        include: {
          _count: { select: { peers: { where: { isActive: true } } } },
        },
        orderBy: { countryCode: 'asc' },
      });
      return {
        nodes: nodes.map((n) => ({
          id: n.id,
          name: n.name,
          countryCode: n.countryCode,
          city: n.city,
          publicIp: n.publicIp,
          tier: n.tier,
          isSimulated: n.isSimulated,
          isActive: n.isActive,
          activePeers: n._count.peers,
          maxPeers: n.maxPeers,
          loadPercent: Math.min(100, Math.round((n._count.peers / Math.max(1, n.maxPeers)) * 100)),
        })),
      };
    },
  );
}
