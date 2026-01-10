import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { JwtPayload } from '@/modules/auth/interfaces/jwt-payload.interface';

/**
 * Ensures the user has access to a campaign (tenant isolation)
 */
@Injectable()
export class TenantGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const user = request.user as JwtPayload;

    if (!user) {
      throw new ForbiddenException('User not authenticated');
    }

    // SuperAdmin can access all campaigns
    if (user.role === 'SUPER_ADMIN') {
      return true;
    }

    // Campaign users must have a campaignId in their token
    if (!user.campaignId) {
      throw new ForbiddenException('No campaign access');
    }

    // Check if trying to access a different campaign
    const requestedCampaignId = request.params.campaignId || request.body.campaignId;
    if (requestedCampaignId && requestedCampaignId !== user.campaignId) {
      throw new ForbiddenException('Cannot access different campaign');
    }

    return true;
  }
}
