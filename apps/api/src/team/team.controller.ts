import { BadRequestException, Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard';
import { Ctx, RequestContext } from '../auth/request-context';
import { AddMemberSchema, TeamService, UpdateMemberSchema } from './team.service';

@Controller('v1/team')
@UseGuards(AuthGuard)
export class TeamController {
  constructor(private readonly team: TeamService) {}

  @Get()
  list(@Ctx() ctx: RequestContext) {
    return this.team.list(ctx);
  }

  @Post()
  add(@Ctx() ctx: RequestContext, @Body() body: unknown) {
    const parsed = AddMemberSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException(parsed.error.flatten().fieldErrors);
    return this.team.add(ctx, parsed.data);
  }

  @Patch(':userId')
  update(@Ctx() ctx: RequestContext, @Param('userId', ParseUUIDPipe) userId: string, @Body() body: unknown) {
    const parsed = UpdateMemberSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException(parsed.error.flatten());
    return this.team.update(ctx, userId, parsed.data);
  }
}
