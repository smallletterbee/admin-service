import http from 'http';
import { v4 as uuidv4 } from 'uuid';

const BASE_URL = 'http://localhost:3006';
const TEST_ADMIN_ID = uuidv4();
const TEST_USER_ID = uuidv4();

interface TestResult {
  name: string;
  passed: boolean;
  error?: string;
}

const results: TestResult[] = [];

function makeRequest(
  method: string,
  path: string,
  body?: unknown,
  headers?: Record<string, string>
): Promise<{ statusCode: number; data: unknown }> {
  return new Promise((resolve, reject) => {
    const url = new URL(path, BASE_URL);
    const options = {
      method,
      hostname: url.hostname,
      port: url.port,
      path: url.pathname + url.search,
      headers: {
        'Content-Type': 'application/json',
        ...headers
      }
    };

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => {
        data += chunk;
      });
      res.on('end', () => {
        try {
          const parsedData = data ? JSON.parse(data) : {};
          resolve({ statusCode: res.statusCode || 500, data: parsedData });
        } catch (error) {
          resolve({ statusCode: res.statusCode || 500, data: { raw: data } });
        }
      });
    });

    req.on('error', reject);

    if (body) {
      req.write(JSON.stringify(body));
    }

    req.end();
  });
}

async function testHealthCheck() {
  try {
    const response = await makeRequest('GET', '/api/health');
    const passed = response.statusCode === 200 && 
                   (response.data as { status: string }).status === 'ok';
    results.push({
      name: 'Health check endpoint',
      passed
    });
  } catch (error) {
    results.push({
      name: 'Health check endpoint',
      passed: false,
      error: String(error)
    });
  }
}

async function testUnauthorizedAccess() {
  try {
    const response = await makeRequest('GET', '/api/admin/config/test');
    const passed = response.statusCode === 401;
    results.push({
      name: 'Unauthorized access without admin ID',
      passed
    });
  } catch (error) {
    results.push({
      name: 'Unauthorized access without admin ID',
      passed: false,
      error: String(error)
    });
  }
}

async function testForbiddenAccess() {
  try {
    const response = await makeRequest('GET', '/api/admin/config/test', undefined, {
      'x-admin-id': TEST_ADMIN_ID,
      'x-is-admin': 'false'
    });
    const passed = response.statusCode === 403;
    results.push({
      name: 'Forbidden access without admin role',
      passed
    });
  } catch (error) {
    results.push({
      name: 'Forbidden access without admin role',
      passed: false,
      error: String(error)
    });
  }
}

async function testCreateConfig() {
  try {
    const response = await makeRequest('PUT', '/api/admin/config/game_rtp_settings', {
      configValue: {
        defaultRTP: 0.96,
        minRTP: 0.92,
        maxRTP: 0.98
      }
    }, {
      'x-admin-id': TEST_ADMIN_ID,
      'x-is-admin': 'true'
    });
    const passed = response.statusCode === 200 && 
                   (response.data as { success: boolean }).success === true;
    results.push({
      name: 'Create configuration',
      passed
    });
  } catch (error) {
    results.push({
      name: 'Create configuration',
      passed: false,
      error: String(error)
    });
  }
}

async function testGetConfig() {
  try {
    const response = await makeRequest('GET', '/api/admin/config/game_rtp_settings', undefined, {
      'x-admin-id': TEST_ADMIN_ID,
      'x-is-admin': 'true'
    });
    const passed = response.statusCode === 200 && 
                   (response.data as { config: { configKey: string } }).config.configKey === 'game_rtp_settings';
    results.push({
      name: 'Get configuration',
      passed
    });
  } catch (error) {
    results.push({
      name: 'Get configuration',
      passed: false,
      error: String(error)
    });
  }
}

async function testUpdateConfig() {
  try {
    const response = await makeRequest('PUT', '/api/admin/config/game_rtp_settings', {
      configValue: {
        defaultRTP: 0.965,
        minRTP: 0.93,
        maxRTP: 0.99
      }
    }, {
      'x-admin-id': TEST_ADMIN_ID,
      'x-is-admin': 'true'
    });
    const passed = response.statusCode === 200 && 
                   (response.data as { success: boolean }).success === true;
    results.push({
      name: 'Update configuration',
      passed
    });
  } catch (error) {
    results.push({
      name: 'Update configuration',
      passed: false,
      error: String(error)
    });
  }
}

async function testConfigNotFound() {
  try {
    const response = await makeRequest('GET', '/api/admin/config/nonexistent_config', undefined, {
      'x-admin-id': TEST_ADMIN_ID,
      'x-is-admin': 'true'
    });
    const passed = response.statusCode === 404;
    results.push({
      name: 'Config not found returns 404',
      passed
    });
  } catch (error) {
    results.push({
      name: 'Config not found returns 404',
      passed: false,
      error: String(error)
    });
  }
}

async function testSuspendPlayer() {
  try {
    const response = await makeRequest('POST', `/api/admin/players/${TEST_USER_ID}/suspend`, {
      reason: 'Violation of terms of service',
      duration: 86400000
    }, {
      'x-admin-id': TEST_ADMIN_ID,
      'x-is-admin': 'true'
    });
    const passed = response.statusCode === 200 && 
                   (response.data as { success: boolean }).success === true;
    results.push({
      name: 'Suspend player',
      passed
    });
  } catch (error) {
    results.push({
      name: 'Suspend player',
      passed: false,
      error: String(error)
    });
  }
}

async function testSuspendAlreadySuspendedPlayer() {
  try {
    const response = await makeRequest('POST', `/api/admin/players/${TEST_USER_ID}/suspend`, {
      reason: 'Another reason',
      duration: 86400000
    }, {
      'x-admin-id': TEST_ADMIN_ID,
      'x-is-admin': 'true'
    });
    const passed = response.statusCode === 400;
    results.push({
      name: 'Cannot suspend already suspended player',
      passed
    });
  } catch (error) {
    results.push({
      name: 'Cannot suspend already suspended player',
      passed: false,
      error: String(error)
    });
  }
}

async function testGetPlayerDetails() {
  try {
    const response = await makeRequest('GET', `/api/admin/players/${TEST_USER_ID}`, undefined, {
      'x-admin-id': TEST_ADMIN_ID,
      'x-is-admin': 'true'
    });
    const passed = response.statusCode === 200 && 
                   (response.data as { player: { userId: string } }).player.userId === TEST_USER_ID;
    results.push({
      name: 'Get player details',
      passed
    });
  } catch (error) {
    results.push({
      name: 'Get player details',
      passed: false,
      error: String(error)
    });
  }
}

async function testUnsuspendPlayer() {
  try {
    const response = await makeRequest('POST', `/api/admin/players/${TEST_USER_ID}/unsuspend`, undefined, {
      'x-admin-id': TEST_ADMIN_ID,
      'x-is-admin': 'true'
    });
    const passed = response.statusCode === 200 && 
                   (response.data as { success: boolean }).success === true;
    results.push({
      name: 'Unsuspend player',
      passed
    });
  } catch (error) {
    results.push({
      name: 'Unsuspend player',
      passed: false,
      error: String(error)
    });
  }
}

async function testUnsuspendNotSuspendedPlayer() {
  try {
    const response = await makeRequest('POST', `/api/admin/players/${TEST_USER_ID}/unsuspend`, undefined, {
      'x-admin-id': TEST_ADMIN_ID,
      'x-is-admin': 'true'
    });
    const passed = response.statusCode === 400;
    results.push({
      name: 'Cannot unsuspend not suspended player',
      passed
    });
  } catch (error) {
    results.push({
      name: 'Cannot unsuspend not suspended player',
      passed: false,
      error: String(error)
    });
  }
}

async function testAdjustCredits() {
  try {
    const response = await makeRequest('POST', `/api/admin/players/${TEST_USER_ID}/adjust-credits`, {
      amount: 1000,
      reason: 'Compensation for service outage'
    }, {
      'x-admin-id': TEST_ADMIN_ID,
      'x-is-admin': 'true'
    });
    const passed = response.statusCode === 200 && 
                   (response.data as { success: boolean }).success === true;
    results.push({
      name: 'Adjust player credits',
      passed
    });
  } catch (error) {
    results.push({
      name: 'Adjust player credits',
      passed: false,
      error: String(error)
    });
  }
}

async function testAdjustCreditsInvalidAmount() {
  try {
    const response = await makeRequest('POST', `/api/admin/players/${TEST_USER_ID}/adjust-credits`, {
      amount: 'invalid',
      reason: 'Test'
    }, {
      'x-admin-id': TEST_ADMIN_ID,
      'x-is-admin': 'true'
    });
    const passed = response.statusCode === 400;
    results.push({
      name: 'Invalid credit amount returns 400',
      passed
    });
  } catch (error) {
    results.push({
      name: 'Invalid credit amount returns 400',
      passed: false,
      error: String(error)
    });
  }
}

async function testAdjustCreditsNoReason() {
  try {
    const response = await makeRequest('POST', `/api/admin/players/${TEST_USER_ID}/adjust-credits`, {
      amount: 500,
      reason: ''
    }, {
      'x-admin-id': TEST_ADMIN_ID,
      'x-is-admin': 'true'
    });
    const passed = response.statusCode === 400;
    results.push({
      name: 'Missing reason returns 400',
      passed
    });
  } catch (error) {
    results.push({
      name: 'Missing reason returns 400',
      passed: false,
      error: String(error)
    });
  }
}

async function testGetAuditLog() {
  try {
    const response = await makeRequest('GET', '/api/admin/audit-log?limit=10', undefined, {
      'x-admin-id': TEST_ADMIN_ID,
      'x-is-admin': 'true'
    });
    const passed = response.statusCode === 200 && 
                   Array.isArray((response.data as { logs: unknown[] }).logs);
    results.push({
      name: 'Get audit log',
      passed
    });
  } catch (error) {
    results.push({
      name: 'Get audit log',
      passed: false,
      error: String(error)
    });
  }
}

async function testGetAuditLogWithFilters() {
  try {
    const response = await makeRequest('GET', `/api/admin/audit-log?limit=5&adminId=${TEST_ADMIN_ID}`, undefined, {
      'x-admin-id': TEST_ADMIN_ID,
      'x-is-admin': 'true'
    });
    const passed = response.statusCode === 200 && 
                   Array.isArray((response.data as { logs: unknown[] }).logs);
    results.push({
      name: 'Get audit log with filters',
      passed
    });
  } catch (error) {
    results.push({
      name: 'Get audit log with filters',
      passed: false,
      error: String(error)
    });
  }
}

async function testSystemHealth() {
  try {
    const response = await makeRequest('GET', '/api/admin/system-health', undefined, {
      'x-admin-id': TEST_ADMIN_ID,
      'x-is-admin': 'true'
    });
    const passed = response.statusCode === 200 && 
                   (response.data as { health: { uptime: number } }).health.uptime !== undefined;
    results.push({
      name: 'Get system health',
      passed
    });
  } catch (error) {
    results.push({
      name: 'Get system health',
      passed: false,
      error: String(error)
    });
  }
}

async function testSystemHealthMemory() {
  try {
    const response = await makeRequest('GET', '/api/admin/system-health', undefined, {
      'x-admin-id': TEST_ADMIN_ID,
      'x-is-admin': 'true'
    });
    const passed = response.statusCode === 200 && 
                   (response.data as { health: { memory: { used: number } } }).health.memory.used > 0;
    results.push({
      name: 'System health includes memory usage',
      passed
    });
  } catch (error) {
    results.push({
      name: 'System health includes memory usage',
      passed: false,
      error: String(error)
    });
  }
}

async function testInvalidConfigValue() {
  try {
    const response = await makeRequest('PUT', '/api/admin/config/test_config', {
      configValue: 'not an object'
    }, {
      'x-admin-id': TEST_ADMIN_ID,
      'x-is-admin': 'true'
    });
    const passed = response.statusCode === 400;
    results.push({
      name: 'Invalid config value returns 400',
      passed
    });
  } catch (error) {
    results.push({
      name: 'Invalid config value returns 400',
      passed: false,
      error: String(error)
    });
  }
}

async function testPermanentSuspension() {
  const permanentUserId = uuidv4();
  try {
    const response = await makeRequest('POST', `/api/admin/players/${permanentUserId}/suspend`, {
      reason: 'Permanent ban for cheating'
    }, {
      'x-admin-id': TEST_ADMIN_ID,
      'x-is-admin': 'true'
    });
    const passed = response.statusCode === 200 && 
                   (response.data as { suspendedUntil: null }).suspendedUntil === null;
    results.push({
      name: 'Permanent suspension (no duration)',
      passed
    });
  } catch (error) {
    results.push({
      name: 'Permanent suspension (no duration)',
      passed: false,
      error: String(error)
    });
  }
}

async function runTests() {
  console.log('Starting Admin Service Tests...\n');

  await testHealthCheck();
  await new Promise(resolve => setTimeout(resolve, 100));
  
  await testUnauthorizedAccess();
  await new Promise(resolve => setTimeout(resolve, 100));
  
  await testForbiddenAccess();
  await new Promise(resolve => setTimeout(resolve, 100));
  
  await testCreateConfig();
  await new Promise(resolve => setTimeout(resolve, 100));
  
  await testGetConfig();
  await new Promise(resolve => setTimeout(resolve, 100));
  
  await testUpdateConfig();
  await new Promise(resolve => setTimeout(resolve, 100));
  
  await testConfigNotFound();
  await new Promise(resolve => setTimeout(resolve, 100));
  
  await testSuspendPlayer();
  await new Promise(resolve => setTimeout(resolve, 100));
  
  await testSuspendAlreadySuspendedPlayer();
  await new Promise(resolve => setTimeout(resolve, 100));
  
  await testGetPlayerDetails();
  await new Promise(resolve => setTimeout(resolve, 100));
  
  await testUnsuspendPlayer();
  await new Promise(resolve => setTimeout(resolve, 100));
  
  await testUnsuspendNotSuspendedPlayer();
  await new Promise(resolve => setTimeout(resolve, 100));
  
  await testAdjustCredits();
  await new Promise(resolve => setTimeout(resolve, 100));
  
  await testAdjustCreditsInvalidAmount();
  await new Promise(resolve => setTimeout(resolve, 100));
  
  await testAdjustCreditsNoReason();
  await new Promise(resolve => setTimeout(resolve, 100));
  
  await testGetAuditLog();
  await new Promise(resolve => setTimeout(resolve, 100));
  
  await testGetAuditLogWithFilters();
  await new Promise(resolve => setTimeout(resolve, 100));
  
  await testSystemHealth();
  await new Promise(resolve => setTimeout(resolve, 100));
  
  await testSystemHealthMemory();
  await new Promise(resolve => setTimeout(resolve, 100));
  
  await testInvalidConfigValue();
  await new Promise(resolve => setTimeout(resolve, 100));
  
  await testPermanentSuspension();

  console.log('\n========== TEST RESULTS ==========\n');

  const passed = results.filter(r => r.passed).length;
  const failed = results.filter(r => !r.passed).length;

  results.forEach((result, index) => {
    const status = result.passed ? '✓' : '✗';
    const color = result.passed ? '\x1b[32m' : '\x1b[31m';
    console.log(`${color}${status}\x1b[0m ${index + 1}. ${result.name}`);
    if (!result.passed && result.error) {
      console.log(`   Error: ${result.error}`);
    }
  });

  console.log(`\n${'='.repeat(35)}`);
  console.log(`Total: ${results.length} | Passed: ${passed} | Failed: ${failed}`);
  console.log(`${'='.repeat(35)}\n`);

  if (failed > 0) {
    process.exit(1);
  }
}

runTests();
