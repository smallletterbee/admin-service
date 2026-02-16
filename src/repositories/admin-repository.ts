import { query } from '../db/database';
import { QueryResult } from 'pg';
import {
  AdminConfig,
  PlayerSuspension,
  CreditAdjustment,
  AuditLog,
  AuditLogQuery
} from '../types/admin-types';

export class AdminRepository {
  async getConfig(configKey: string): Promise<AdminConfig | null> {
    const result = await query(
      'SELECT * FROM admin_configs WHERE config_key = $1',
      [configKey]
    ) as QueryResult;

    if (result.rows.length === 0) {
      return null;
    }

    const row = result.rows[0];
    return {
      id: row.id,
      configKey: row.config_key,
      configValue: row.config_value,
      lastModifiedBy: row.last_modified_by,
      lastModifiedAt: row.last_modified_at,
      createdAt: row.created_at
    };
  }

  async upsertConfig(
    configKey: string,
    configValue: Record<string, unknown>,
    adminId: string
  ): Promise<AdminConfig> {
    const result = await query(
      `INSERT INTO admin_configs (config_key, config_value, last_modified_by)
       VALUES ($1, $2, $3)
       ON CONFLICT (config_key)
       DO UPDATE SET
         config_value = $2,
         last_modified_by = $3,
         last_modified_at = CURRENT_TIMESTAMP
       RETURNING *`,
      [configKey, JSON.stringify(configValue), adminId]
    ) as QueryResult;

    const row = result.rows[0];
    return {
      id: row.id,
      configKey: row.config_key,
      configValue: row.config_value,
      lastModifiedBy: row.last_modified_by,
      lastModifiedAt: row.last_modified_at,
      createdAt: row.created_at
    };
  }

  async getActiveSuspension(userId: string): Promise<PlayerSuspension | null> {
    const result = await query(
      `SELECT * FROM player_suspensions
       WHERE user_id = $1
       AND lifted_at IS NULL
       AND (expires_at IS NULL OR expires_at > CURRENT_TIMESTAMP)
       ORDER BY suspended_at DESC
       LIMIT 1`,
      [userId]
    ) as QueryResult;

    if (result.rows.length === 0) {
      return null;
    }

    const row = result.rows[0];
    return {
      id: row.id,
      userId: row.user_id,
      reason: row.reason,
      suspendedBy: row.suspended_by,
      suspendedAt: row.suspended_at,
      expiresAt: row.expires_at,
      liftedAt: row.lifted_at
    };
  }

  async createSuspension(
    userId: string,
    reason: string,
    suspendedBy: string,
    expiresAt: Date | null
  ): Promise<PlayerSuspension> {
    const result = await query(
      `INSERT INTO player_suspensions (user_id, reason, suspended_by, expires_at)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [userId, reason, suspendedBy, expiresAt]
    ) as QueryResult;

    const row = result.rows[0];
    return {
      id: row.id,
      userId: row.user_id,
      reason: row.reason,
      suspendedBy: row.suspended_by,
      suspendedAt: row.suspended_at,
      expiresAt: row.expires_at,
      liftedAt: row.lifted_at
    };
  }

  async liftSuspension(userId: string): Promise<void> {
    await query(
      `UPDATE player_suspensions
       SET lifted_at = CURRENT_TIMESTAMP
       WHERE user_id = $1
       AND lifted_at IS NULL
       AND (expires_at IS NULL OR expires_at > CURRENT_TIMESTAMP)`,
      [userId]
    );
  }

  async createCreditAdjustment(
    userId: string,
    amount: number,
    reason: string,
    adjustedBy: string
  ): Promise<CreditAdjustment> {
    const result = await query(
      `INSERT INTO credit_adjustments (user_id, amount, reason, adjusted_by)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [userId, amount, reason, adjustedBy]
    ) as QueryResult;

    const row = result.rows[0];
    return {
      id: row.id,
      userId: row.user_id,
      amount: row.amount,
      reason: row.reason,
      adjustedBy: row.adjusted_by,
      createdAt: row.created_at
    };
  }

  async createAuditLog(
    adminId: string,
    action: string,
    resourceType: string,
    resourceId: string,
    changes: Record<string, unknown>
  ): Promise<AuditLog> {
    const result = await query(
      `INSERT INTO audit_log (admin_id, action, resource_type, resource_id, changes)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [adminId, action, resourceType, resourceId, JSON.stringify(changes)]
    ) as QueryResult;

    const row = result.rows[0];
    return {
      id: row.id,
      adminId: row.admin_id,
      action: row.action,
      resourceType: row.resource_type,
      resourceId: row.resource_id,
      changes: row.changes,
      createdAt: row.created_at
    };
  }

  async getAuditLogs(queryParams: AuditLogQuery): Promise<{ logs: AuditLog[]; total: number }> {
    const limit = queryParams.limit || 50;
    const offset = queryParams.offset || 0;

    let whereConditions: string[] = [];
    let params: unknown[] = [];
    let paramIndex = 1;

    if (queryParams.adminId) {
      whereConditions.push(`admin_id = $${paramIndex}`);
      params.push(queryParams.adminId);
      paramIndex++;
    }

    if (queryParams.resourceType) {
      whereConditions.push(`resource_type = $${paramIndex}`);
      params.push(queryParams.resourceType);
      paramIndex++;
    }

    if (queryParams.startDate) {
      whereConditions.push(`created_at >= $${paramIndex}`);
      params.push(queryParams.startDate);
      paramIndex++;
    }

    if (queryParams.endDate) {
      whereConditions.push(`created_at <= $${paramIndex}`);
      params.push(queryParams.endDate);
      paramIndex++;
    }

    const whereClause = whereConditions.length > 0
      ? `WHERE ${whereConditions.join(' AND ')}`
      : '';

    const countResult = await query(
      `SELECT COUNT(*) FROM audit_log ${whereClause}`,
      params
    ) as QueryResult;

    const total = parseInt(countResult.rows[0].count);

    const logsResult = await query(
      `SELECT * FROM audit_log
       ${whereClause}
       ORDER BY created_at DESC
       LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`,
      [...params, limit, offset]
    ) as QueryResult;

    const logs: AuditLog[] = logsResult.rows.map(row => ({
      id: row.id,
      adminId: row.admin_id,
      action: row.action,
      resourceType: row.resource_type,
      resourceId: row.resource_id,
      changes: row.changes,
      createdAt: row.created_at
    }));

    return { logs, total };
  }

  async getCreditAdjustmentsByUserId(userId: string): Promise<CreditAdjustment[]> {
    const result = await query(
      `SELECT * FROM credit_adjustments
       WHERE user_id = $1
       ORDER BY created_at DESC`,
      [userId]
    ) as QueryResult;

    return result.rows.map(row => ({
      id: row.id,
      userId: row.user_id,
      amount: row.amount,
      reason: row.reason,
      adjustedBy: row.adjusted_by,
      createdAt: row.created_at
    }));
  }
}

export default new AdminRepository();
