// [Oultra29] Interceptor NestJS untuk mengekstrak opd_id dari JWT/session ke AsyncLocalStorage
import {
  BadRequestException,
  CallHandler,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { opdContextStorage } from './opd-context.storage';
import type { RlsContext } from '../rls-pg.service';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

interface AuthUserPayload {
  sub?: string;
  userId?: string;
  opdId?: string;
  opd_id?: string;
  roleCode?: string;
  role_code?: string;
  tahunAnggaran?: number;
  tahun_anggaran?: number;
}

interface RequestWithAuth {
  user?: AuthUserPayload;
  session?: { user?: AuthUserPayload; opdId?: string; opd_id?: string };
  headers?: Record<string, string | string[] | undefined>;
}

function normalizeUuid(raw: unknown, label: string): string {
  if (typeof raw !== 'string') {
    throw new BadRequestException(`[Oultra29] ${label} wajib berupa string UUID.`);
  }
  const trimmed = raw.trim().toLowerCase();
  if (!UUID_RE.test(trimmed)) {
    throw new BadRequestException(`[Oultra29] Format ${label} tidak valid.`);
  }
  return trimmed;
}

@Injectable()
export class OpdRlsInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const req = context.switchToHttp().getRequest<RequestWithAuth>();
    const user = req.user ?? req.session?.user;

    const rawOpdId =
      user?.opdId ??
      user?.opd_id ??
      req.session?.opdId ??
      req.session?.opd_id;

    if (!rawOpdId) {
      throw new ForbiddenException('[Oultra29] Klaim opd_id tidak ditemukan pada JWT/session.');
    }

    const opdId = normalizeUuid(rawOpdId, 'opd_id');

    // Jika header override dikirim, tolak bila berbeda dari klaim JWT/session
    const headerOpd = req.headers?.['x-opd-id'];
    if (typeof headerOpd === 'string' && headerOpd.trim()) {
      const normalizedHeader = normalizeUuid(headerOpd, 'x-opd-id');
      if (normalizedHeader !== opdId) {
        throw new ForbiddenException('[Oultra29] x-opd-id tidak sesuai dengan klaim JWT/session.');
      }
    }

    const rawUserId = user?.userId ?? user?.sub;
    const rawRole = user?.roleCode ?? user?.role_code;
    const rawYear = user?.tahunAnggaran ?? user?.tahun_anggaran;

    const ctx: RlsContext = {
      opdId,
      userId: rawUserId ? normalizeUuid(rawUserId, 'user_id') : undefined,
      roleCode: typeof rawRole === 'string' && rawRole.trim() ? rawRole.trim() : undefined,
      tahunAnggaran: typeof rawYear === 'number' && Number.isFinite(rawYear) ? rawYear : undefined,
    };

    return new Observable((subscriber) => {
      opdContextStorage.run(ctx, () => {
        const sub = next.handle().subscribe({
          next: (val) => subscriber.next(val),
          error: (err) => subscriber.error(err),
          complete: () => subscriber.complete(),
        });
        return () => sub.unsubscribe();
      });
    });
  }
}