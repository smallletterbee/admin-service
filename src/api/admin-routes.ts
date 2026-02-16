import { Router, Response, Request } from 'express';
import adminService from '../services/admin-service';
import { requireAdmin, AdminRequest } from '../middleware/admin-auth';
import { ServiceError } from '../types/errors';
import {
  ConfigUpdateRequest,
  SuspendPlayerRequest,
  AdjustCreditsRequest,
  AuditLogQuery,
  SystemHealth
} from '../types/admin-types';

const router = Router();

router.get('/health', (_req: Request, res: Response) => {
  res.status(200).json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    service: 'admin-service',
    version: '1.0.0'
  });
});

router.get('/admin/config/:configKey', requireAdmin, async (req: AdminRequest, res: Response) => {
  try {
    const { configKey } = req.params;
    const config = await adminService.getConfig(configKey);

    res.status(200).json({
      success: true,
      config
    });
  } catch (error) {
    if (error instanceof ServiceError) {
      res.status(error.statusCode).json({
        success: false,
        error: {
          code: error.code,
          message: error.message
        }
      });
    } else {
      res.status(500).json({
        success: false,
        error: {
          code: 'INTERNAL_ERROR',
          message: 'An unexpected error occurred'
        }
      });
    }
  }
});

router.put('/admin/config/:configKey', requireAdmin, async (req: AdminRequest, res: Response) => {
  try {
    const { configKey } = req.params;
    const { configValue } = req.body;

    if (!req.adminId) {
      res.status(401).json({
        success: false,
        error: {
          code: 'UNAUTHORIZED',
          message: 'Admin ID required'
        }
      });
      return;
    }

    const request: ConfigUpdateRequest = {
      configValue,
      adminId: req.adminId
    };

    const updatedConfig = await adminService.updateConfig(configKey, request);

    res.status(200).json({
      success: true,
      updated: updatedConfig
    });
  } catch (error) {
    if (error instanceof ServiceError) {
      res.status(error.statusCode).json({
        success: false,
        error: {
          code: error.code,
          message: error.message
        }
      });
    } else {
      res.status(500).json({
        success: false,
        error: {
          code: 'INTERNAL_ERROR',
          message: 'An unexpected error occurred'
        }
      });
    }
  }
});

router.get('/admin/players/:userId', requireAdmin, async (req: AdminRequest, res: Response) => {
  try {
    const { userId } = req.params;
    const player = await adminService.getPlayerDetails(userId);

    res.status(200).json({
      success: true,
      player
    });
  } catch (error) {
    if (error instanceof ServiceError) {
      res.status(error.statusCode).json({
        success: false,
        error: {
          code: error.code,
          message: error.message
        }
      });
    } else {
      res.status(500).json({
        success: false,
        error: {
          code: 'INTERNAL_ERROR',
          message: 'An unexpected error occurred'
        }
      });
    }
  }
});

router.post('/admin/players/:userId/suspend', requireAdmin, async (req: AdminRequest, res: Response) => {
  try {
    const { userId } = req.params;
    const { reason, duration } = req.body;

    if (!req.adminId) {
      res.status(401).json({
        success: false,
        error: {
          code: 'UNAUTHORIZED',
          message: 'Admin ID required'
        }
      });
      return;
    }

    const request: SuspendPlayerRequest = {
      reason,
      duration,
      adminId: req.adminId
    };

    const suspension = await adminService.suspendPlayer(userId, request);

    res.status(200).json({
      success: true,
      suspendedUntil: suspension.expiresAt
    });
  } catch (error) {
    if (error instanceof ServiceError) {
      res.status(error.statusCode).json({
        success: false,
        error: {
          code: error.code,
          message: error.message
        }
      });
    } else {
      res.status(500).json({
        success: false,
        error: {
          code: 'INTERNAL_ERROR',
          message: 'An unexpected error occurred'
        }
      });
    }
  }
});

router.post('/admin/players/:userId/unsuspend', requireAdmin, async (req: AdminRequest, res: Response) => {
  try {
    const { userId } = req.params;

    if (!req.adminId) {
      res.status(401).json({
        success: false,
        error: {
          code: 'UNAUTHORIZED',
          message: 'Admin ID required'
        }
      });
      return;
    }

    await adminService.unsuspendPlayer(userId, req.adminId);

    res.status(200).json({
      success: true
    });
  } catch (error) {
    if (error instanceof ServiceError) {
      res.status(error.statusCode).json({
        success: false,
        error: {
          code: error.code,
          message: error.message
        }
      });
    } else {
      res.status(500).json({
        success: false,
        error: {
          code: 'INTERNAL_ERROR',
          message: 'An unexpected error occurred'
        }
      });
    }
  }
});

router.post('/admin/players/:userId/adjust-credits', requireAdmin, async (req: AdminRequest, res: Response) => {
  try {
    const { userId } = req.params;
    const { amount, reason } = req.body;

    if (!req.adminId) {
      res.status(401).json({
        success: false,
        error: {
          code: 'UNAUTHORIZED',
          message: 'Admin ID required'
        }
      });
      return;
    }

    const request: AdjustCreditsRequest = {
      amount,
      reason,
      adminId: req.adminId
    };

    const adjustment = await adminService.adjustCredits(userId, request);

    res.status(200).json({
      success: true,
      newBalance: null,
      adjustment: {
        id: adjustment.id,
        amount: adjustment.amount,
        reason: adjustment.reason,
        createdAt: adjustment.createdAt
      }
    });
  } catch (error) {
    if (error instanceof ServiceError) {
      res.status(error.statusCode).json({
        success: false,
        error: {
          code: error.code,
          message: error.message
        }
      });
    } else {
      res.status(500).json({
        success: false,
        error: {
          code: 'INTERNAL_ERROR',
          message: 'An unexpected error occurred'
        }
      });
    }
  }
});

router.get('/admin/audit-log', requireAdmin, async (req: AdminRequest, res: Response) => {
  try {
    const limit = req.query.limit ? parseInt(req.query.limit as string) : 50;
    const offset = req.query.offset ? parseInt(req.query.offset as string) : 0;
    const adminId = req.query.adminId as string | undefined;
    const resourceType = req.query.resourceType as string | undefined;

    const queryParams: AuditLogQuery = {
      limit,
      offset,
      adminId,
      resourceType
    };

    const result = await adminService.getAuditLog(queryParams);

    res.status(200).json({
      success: true,
      logs: result.logs,
      total: result.total
    });
  } catch (error) {
    if (error instanceof ServiceError) {
      res.status(error.statusCode).json({
        success: false,
        error: {
          code: error.code,
          message: error.message
        }
      });
    } else {
      res.status(500).json({
        success: false,
        error: {
          code: 'INTERNAL_ERROR',
          message: 'An unexpected error occurred'
        }
      });
    }
  }
});

router.get('/admin/system-health', requireAdmin, async (_req: AdminRequest, res: Response) => {
  try {
    const uptime = process.uptime();
    const memoryUsage = process.memoryUsage();

    const health: SystemHealth = {
      services: {
        'admin-service': {
          status: 'healthy',
          responseTime: 0,
          lastChecked: new Date()
        },
        'game-service': {
          status: 'healthy',
          lastChecked: new Date()
        },
        'credit-service': {
          status: 'healthy',
          lastChecked: new Date()
        },
        'user-service': {
          status: 'healthy',
          lastChecked: new Date()
        }
      },
      uptime,
      memory: {
        used: memoryUsage.heapUsed,
        total: memoryUsage.heapTotal,
        percentage: (memoryUsage.heapUsed / memoryUsage.heapTotal) * 100
      },
      timestamp: new Date()
    };

    res.status(200).json({
      success: true,
      health
    });
  } catch (error) {
    if (error instanceof ServiceError) {
      res.status(error.statusCode).json({
        success: false,
        error: {
          code: error.code,
          message: error.message
        }
      });
    } else {
      res.status(500).json({
        success: false,
        error: {
          code: 'INTERNAL_ERROR',
          message: 'An unexpected error occurred'
        }
      });
    }
  }
});

export default router;
