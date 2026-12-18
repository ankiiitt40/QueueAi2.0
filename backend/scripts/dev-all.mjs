import { spawn } from 'child_process';

const services = [
  { script: 'start', tag: '[API]' },
  { script: 'generation', tag: '[GENERATION]' },
  { script: 'worker', tag: '[PUBLICATION]' },
  { script: 'scheduler', tag: '[SCHEDULER]' },
];

const children = [];

function pipeWithPrefix(stream, tag, target) {
  let buf = '';
  stream.on('data', (chunk) => {
    buf += chunk.toString();
    const lines = buf.split(/\r?\n/);
    buf = lines.pop() ?? '';
    for (const line of lines) {
      if (line.trim()) target.write(`${tag} ${line}\n`);
    }
  });
  stream.on('end', () => {
    if (buf.trim()) target.write(`${tag} ${buf}\n`);
  });
}

for (const { script, tag } of services) {
  const child = spawn('npm.cmd', ['run', script], {
    stdio: ['ignore', 'pipe', 'pipe'],
    shell: true,
    env: { ...process.env, SERVICE_NAME: tag.replace(/\[|\]/g, '') },
  });
  pipeWithPrefix(child.stdout, tag, process.stdout);
  pipeWithPrefix(child.stderr, tag, process.stderr);
  child.on('exit', (code) => {
    console.log(`${tag} exited with code ${code}`);
    if (code && code !== 0) process.exitCode = code;
  });
  children.push(child);
}

const shutdown = () => {
  for (const child of children) child.kill('SIGINT');
  process.exit(0);
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
