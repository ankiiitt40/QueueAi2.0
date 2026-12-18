module.exports = {
  apps: ['api', 'generation', 'publication', 'scheduler'].map(role => ({
    name: 'queueai-' + role,
    node_args: '--import ./src/config/preload.js',
    cwd: __dirname,
    script: role === 'api' ? 'src/server.js' : 'src/worker/run.js',
    args: role === 'api' ? [] : [role],
    instances: 1,
    exec_mode: 'fork',
    max_memory_restart: role === 'generation' ? '768M' : '512M',
    kill_timeout: 90000,
    exp_backoff_restart_delay: 1000,
    env: { NODE_ENV: 'production' }
  }))
};
