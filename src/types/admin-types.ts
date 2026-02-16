export interface AdminConfig {
  id: string;
  configKey: string;
  configValue: Record<string, unknown>;
  lastModifiedBy: string;
  lastModifiedAt: Date;
  createdAt: Date;
}

export interface PlayerSuspension {
  id: string;
  userId: string;
  reason: string;
  suspendedBy: string;
  suspendedAt: Date;
  expiresAt: Date | null;
  liftedAt: Date | null;
}

export interface CreditAdjustment {
  id: string;
  userId: string;
  amount: number;
  reason: string;
  adjustedBy: string;
  createdAt: Date;
}

export interface AuditLog {
  id: string;
  adminId: string;
  action: string;
  resourceType: string;
  resourceId: string;
  changes: Record<string, unknown>;
  createdAt: Date;
}

export interface PlayerDetails {
  userId: string;
  email: string;
  username: string;
  status: 'active' | 'suspended' | 'banned';
  createdAt: Date;
  stats: {
    totalSpins: number;
    totalWins: number;
    totalLosses: number;
    currentBalance: number;
  };
  suspension?: {
    reason: string;
    suspendedAt: Date;
    expiresAt: Date | null;
    suspendedBy: string;
  };
}

export interface SystemHealth {
  services: {
    [serviceName: string]: {
      status: 'healthy' | 'degraded' | 'down';
      responseTime?: number;
      lastChecked: Date;
    };
  };
  uptime: number;
  memory: {
    used: number;
    total: number;
    percentage: number;
  };
  timestamp: Date;
}

export interface ConfigUpdateRequest {
  configValue: Record<string, unknown>;
  adminId: string;
}

export interface SuspendPlayerRequest {
  reason: string;
  duration?: number; // in milliseconds, null for permanent
  adminId: string;
}

export interface AdjustCreditsRequest {
  amount: number;
  reason: string;
  adminId: string;
}

export interface AuditLogQuery {
  limit?: number;
  offset?: number;
  adminId?: string;
  resourceType?: string;
  startDate?: Date;
  endDate?: Date;
}
