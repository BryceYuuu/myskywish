import { existsSync, readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';
import { loadEnvFile } from 'node:process';
import { evaluateServiceReadiness, expectedMigrationFiles, getServiceReadiness } from '../src/lib/server/service-readiness';

// Local only. --template never loads .env/.env.local or uses shell credentials.
const args = new Set(process.argv.slice(2));
if ([...args].some(arg => !['--template', '--json', '--migrations'].includes(arg))) {
  console.error('仅支持 --template、--json、--migrations；本检查不会连接外部服务。');
  process.exitCode = 2;
} else {
  const migrations = expectedMigrationFiles();
  if (args.has('--migrations')) {
    console.log(migrations.join('\n'));
    if (!migrations.length) process.exitCode = 1;
  } else {
    if (!args.has('--template')) {
      for (const path of ['.env.local', '.env']) if (existsSync(path)) loadEnvFile(path);
    }
    const result = args.has('--template')
      ? evaluateServiceReadiness(parseEnv(readFileSync('.env.example', 'utf8')), migrations, 'demo')
      : getServiceReadiness();
    if (args.has('--json')) console.log(JSON.stringify(result, null, 2));
    else {
      console.log(`灵感星球 · ${args.has('--template') ? '示例模板' : '本地配置'}检查`);
      console.log('不调用任何外部服务；配置齐全不代表联通、迁移已应用或邮件已送达。\n');
      const labels = { missing: '待配置', configured: '字段已配置（未联通验证）', unverified: '待外部验证' };
      for (const service of result.services) {
        console.log(`${labels[service.status]} · ${service.id}${service.missing.length ? `：${service.missing.join('、')}` : ''}`);
        for (const issue of service.issues) console.log(`  ${issue}`);
      }
      console.log(`\n本地发现 ${result.expectedMigrations.length} 份迁移；远端应用状态、Storage 私有桶与调度均未验证。`);
      console.log('请查阅 README.md 的自行部署说明。本命令不会修改当前模式、数据库或部署。');
    }
    process.exitCode = result.configured ? 0 : 1;
  }
}
