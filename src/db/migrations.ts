import { query } from './database';

export const runMigrations = async (): Promise<void> => {
  console.log('Running database migrations...');

  try {
    await query(`
      CREATE TABLE IF NOT EXISTS admin_configs (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        config_key VARCHAR(255) UNIQUE NOT NULL,
        config_value JSONB NOT NULL,
        last_modified_by UUID NOT NULL,
        last_modified_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    console.log('✓ Admin configs table created');

    await query(`
      CREATE TABLE IF NOT EXISTS player_suspensions (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID NOT NULL,
        reason VARCHAR(1000) NOT NULL,
        suspended_by UUID NOT NULL,
        suspended_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        expires_at TIMESTAMP,
        lifted_at TIMESTAMP
      )
    `);
    console.log('✓ Player suspensions table created');

    await query(`
      CREATE TABLE IF NOT EXISTS credit_adjustments (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID NOT NULL,
        amount INTEGER NOT NULL,
        reason VARCHAR(1000) NOT NULL,
        adjusted_by UUID NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    console.log('✓ Credit adjustments table created');

    await query(`
      CREATE TABLE IF NOT EXISTS audit_log (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        admin_id UUID NOT NULL,
        action VARCHAR(255) NOT NULL,
        resource_type VARCHAR(100) NOT NULL,
        resource_id VARCHAR(255) NOT NULL,
        changes JSONB NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    console.log('✓ Audit log table created');

    await query(`
      CREATE INDEX IF NOT EXISTS idx_admin_configs_config_key ON admin_configs(config_key)
    `);
    await query(`
      CREATE INDEX IF NOT EXISTS idx_player_suspensions_user_id ON player_suspensions(user_id)
    `);
    await query(`
      CREATE INDEX IF NOT EXISTS idx_player_suspensions_expires_at ON player_suspensions(expires_at)
    `);
    await query(`
      CREATE INDEX IF NOT EXISTS idx_credit_adjustments_user_id ON credit_adjustments(user_id)
    `);
    await query(`
      CREATE INDEX IF NOT EXISTS idx_audit_log_admin_id ON audit_log(admin_id)
    `);
    await query(`
      CREATE INDEX IF NOT EXISTS idx_audit_log_resource_type ON audit_log(resource_type)
    `);
    await query(`
      CREATE INDEX IF NOT EXISTS idx_audit_log_created_at ON audit_log(created_at)
    `);
    console.log('✓ Indexes created');

    console.log('All migrations completed successfully');
  } catch (error) {
    console.error('Migration failed:', error);
    throw error;
  }
};
