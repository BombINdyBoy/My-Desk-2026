const fs = require('fs')
fs.copyFileSync('electron/preload.cjs', 'dist-electron/preload.cjs')
console.log('Copied preload.cjs to dist-electron/')
