import { Body, Controller, Get, HttpCode, HttpStatus, Param, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { Public } from '@/common/decorators/public.decorator';
import { ReferralRegisterDto } from './dto';
import { ReferralsService } from './referrals.service';

/** Endpoints públicos (sin login) del enlace de invitación personal. */
@ApiTags('Public referrals')
@Controller('public/referrals')
export class PublicReferralsController {
  constructor(private readonly referralsService: ReferralsService) {}

  @Public()
  @Get(':code')
  @Throttle({ short: { limit: 5, ttl: 1000 }, medium: { limit: 30, ttl: 60000 } })
  @ApiOperation({ summary: 'Datos mínimos de quien invita (sin información sensible)' })
  async getInfo(@Param('code') code: string) {
    return this.referralsService.getPublicInfo(code);
  }

  @Public()
  @Post(':code/register')
  @HttpCode(HttpStatus.CREATED)
  @Throttle({ short: { limit: 2, ttl: 1000 }, medium: { limit: 10, ttl: 60000 } })
  @ApiOperation({ summary: 'Registro de un invitado como activista' })
  async register(@Param('code') code: string, @Body() dto: ReferralRegisterDto) {
    return this.referralsService.register(code, dto);
  }
}
