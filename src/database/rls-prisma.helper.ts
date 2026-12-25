// [Oultra29] Wrapper Prisma $transaction dengan SET LOCAL app.current_opd_id
import { BadRequestException } from '@nestjs/common';
import { Prisma, PrismaClient } from '@prisma/client';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function withPrismaOpdRls<T>(
  prisma: PrismaClient,
  opdId: string,
  action: (tx: Prisma.TransactionClient) => Promise<T>,
): Promise<T> {
  const normalizedOpdId = opdId.trim().toLowerCase();
  if (!UUID_RE.test(normalizedOpdId)) {
    throw new BadRequestException('[Oultra29] opd_id RLS tidak valid.');
  }
  return prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT set_config('app.current_opd_id', ${normalizedOpdId}, true)`;
    await tx.$executeRaw`SELECT set_config('app.opd_id', ${normalizedOpdId}, true)`;
    return action(tx);
  });
}
