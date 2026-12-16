const packageJson = require('../package.json');
const child_process = require('child_process');
const fs = require('fs');
const packages = Object.keys(packageJson.docDependencies)
  .map((key) => `${key}@${packageJson.docDependencies[key]}`)
  .join(' ');

child_process.execSync(`npm install ${packages} --prefix ./docs/public/lib`, { stdio: [0, 1, 2] });

// npm removes the copied Harmonia dist, which the docs manifest does not list, so copy it back when it is built.
if (fs.existsSync('dist')) require('./doc-build.cjs');
