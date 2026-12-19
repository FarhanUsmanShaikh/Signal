// Let a fresh checkout start with npm start. Only install missing dependencies.
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

for (const dir of ['.', 'backend', 'frontend']) {
  const cwd = path.resolve(__dirname, dir);
  const pkg = require(path.join(cwd, 'package.json'));
  const dependencies = { ...pkg.dependencies, ...pkg.devDependencies };
  const missing = Object.keys(dependencies).some(
    (name) => !fs.existsSync(path.join(cwd, 'node_modules', name, 'package.json')),
  );
  if (missing || process.argv.includes('--all')) {
    console.log('Installing locked dependencies for ' + pkg.name);
    execFileSync(
      process.execPath,
      [process.env.npm_execpath, 'ci', '--prefer-offline', '--no-fund', '--no-audit'],
      {
        cwd,
        stdio: 'inherit',
      },
    );
  }
}
