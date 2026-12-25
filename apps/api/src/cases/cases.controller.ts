import { BadRequestException, Body, Controller, Get, Headers, Post, Query, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard';
import { Ctx, RequestContext } from '../auth/request-context';
import { CasesService, CreateCaseSchema } from './cases.service';

const STATUSES = ['open', 'in_progress', 'closed'];

@Controller('v1/cases')
@UseGuards(AuthGuard)
export class CasesController {
  constructor(private readonly cases: CasesService) {}

  @Post()
  create(
    @Ctx() ctx: RequestContext,
    @Headers('idempotency-key') idemKey: string | undefined,
    @Body() body: unknown,
  ) {
    if (!idemKey || idemKey.length < 8 || idemKey.length > 100) {
      throw new BadRequestException('Idempotency-Key header is required');
    }
    const parsed = CreateCaseSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException(parsed.error.flatten().fieldErrors);
    return this.cases.create(ctx, idemKey, parsed.data);
  }

  @Get()
  list(@Ctx() ctx: RequestContext, @Query('status') status?: string) {
    if (status && !STATUSES.includes(status)) throw new BadRequestException('Unknown status');
    return this.cases.list(ctx, status);
  }
}
