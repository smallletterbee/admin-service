import adminRepository from '../repositories/admin-repository';
import {
  AdminConfig,
  PlayerSuspension,
  CreditAdjustment,
  AuditLog,
  AuditLogQuery,
  ConfigUpdateRequest,
  SuspendPlayerRequest,
  AdjustCreditsRequest
} from '../types/admin-types';
import { ServiceError, ErrorCodes } from '../types/errors';

export class AdminService {
  async getConfig(configKey: string): Promise<AdminConfig> {
    const config = await adminRepository.getConfig(configKey);
    
    if (!config) {
      throw new ServiceError(
        ErrorCodes.CONFIG_NOT_FOUND,
        `Configuration key '${configKey}' not found`,
        404
      );
    }

    return config;
  }

  async updateConfig(
    configKey: string,
    request: ConfigUpdateRequest
  ): Promise<AdminConfig> {
    if (!request.configValue || typeof request.configValue !== 'object') {
      throw new ServiceError(
        ErrorCodes.INVALID_CONFIG_VALUE,
        'Invalid configuration value',
        400
      );
    }

    const updatedConfig = await adminRepository.upsertConfig(
      configKey,
      request.configValue,
      request.adminId
    );

    await adminRepository.createAuditLog(
      request.adminId,
      'UPDATE_CONFIG',
      'config',
      configKey,
      {
        configKey,
        newValue: request.configValue
      }
    );

    return updatedConfig;
  }

  async suspendPlayer(
    userId: string,
    request: SuspendPlayerRequest
  ): Promise<PlayerSuspension> {
    const existingSuspension = await adminRepository.getActiveSuspension(userId);

    if (existingSuspension) {
      throw new ServiceError(
        ErrorCodes.PLAYER_ALREADY_SUSPENDED,
        'Player is already suspended',
        400
      );
    }

    const expiresAt = request.duration
      ? new Date(Date.now() + request.duration)
      : null;

    const suspension = await adminRepository.createSuspension(
      userId,
      request.reason,
      request.adminId,
      expiresAt
    );

    await adminRepository.createAuditLog(
      request.adminId,
      'SUSPEND_PLAYER',
      'player',
      userId,
      {
        reason: request.reason,
        duration: request.duration,
        expiresAt
      }
    );

    return suspension;
  }

  async unsuspendPlayer(userId: string, adminId: string): Promise<void> {
    const existingSuspension = await adminRepository.getActiveSuspension(userId);

    if (!existingSuspension) {
      throw new ServiceError(
        ErrorCodes.PLAYER_NOT_SUSPENDED,
        'Player is not currently suspended',
        400
      );
    }

    await adminRepository.liftSuspension(userId);

    await adminRepository.createAuditLog(
      adminId,
      'UNSUSPEND_PLAYER',
      'player',
      userId,
      {
        previousSuspension: existingSuspension
      }
    );
  }

  async adjustCredits(
    userId: string,
    request: AdjustCreditsRequest
  ): Promise<CreditAdjustment> {
    if (!request.amount || typeof request.amount !== 'number') {
      throw new ServiceError(
        ErrorCodes.INVALID_CREDIT_AMOUNT,
        'Invalid credit amount',
        400
      );
    }

    if (!request.reason || request.reason.trim().length === 0) {
      throw new ServiceError(
        ErrorCodes.INVALID_REQUEST,
        'Reason is required for credit adjustment',
        400
      );
    }

    const adjustment = await adminRepository.createCreditAdjustment(
      userId,
      request.amount,
      request.reason,
      request.adminId
    );

    await adminRepository.createAuditLog(
      request.adminId,
      'ADJUST_CREDITS',
      'player',
      userId,
      {
        amount: request.amount,
        reason: request.reason
      }
    );

    return adjustment;
  }

  async getAuditLog(queryParams: AuditLogQuery): Promise<{ logs: AuditLog[]; total: number }> {
    return await adminRepository.getAuditLogs(queryParams);
  }

  async getPlayerDetails(userId: string): Promise<Record<string, unknown>> {
    const suspension = await adminRepository.getActiveSuspension(userId);
    const creditAdjustments = await adminRepository.getCreditAdjustmentsByUserId(userId);

    return {
      userId,
      status: suspension ? 'suspended' : 'active',
      suspension: suspension ? {
        reason: suspension.reason,
        suspendedAt: suspension.suspendedAt,
        expiresAt: suspension.expiresAt,
        suspendedBy: suspension.suspendedBy
      } : null,
      creditAdjustments: creditAdjustments.slice(0, 10)
    };
  }
}

export default new AdminService();
