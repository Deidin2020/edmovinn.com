module.exports = {
  apps: [{
    name: 'edmovinn-website',
    cwd: '/var/www/edmovinn-new',
    script: '.output/server/index.mjs',
    interpreter: process.execPath,
    instances: 1,
    exec_mode: 'fork',
    autorestart: true,
    env: {NODE_ENV:'production',HOST:'127.0.0.1',PORT:'8000',NITRO_HOST:'127.0.0.1',NITRO_PORT:'8000'},
  }],
};
