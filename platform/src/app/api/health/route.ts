import { prisma } from '@/lib/db';

export const dynamic = 'force-dynamic';

/** Liveness + readiness probe used by Docker/Kubernetes health checks. */
export async function GET() {
  const started = Date.now();
  try {
    await prisma.$queryRaw`SELECT 1`;
    return Response.json({
      status: 'ok',
      database: 'up',
      latencyMs: Date.now() - started,
      uptimeSec: Math.round(process.uptime()),
      version: process.env.npm_package_version ?? '1.0.0',
      timestamp: new Date().toISOString(),
    });
  } catch {
    return Response.json({ status: 'degraded', database: 'down' }, { status: 503 });
  }
}
