import Docker from 'dockerode';
import crypto from 'crypto';
import path from 'path';
import {fileURLToPath} from 'url';

const docker = new Docker(); 
const IMAGE = 'node:22-alpine';
const HARNESS_PATH = path.join(path.dirname(fileURLToPath(import.meta.url)), 'harness.mjs');
const TIME_LIMIT_MS = 10000;

export const runSubmission = async ({code, problem}) => {
  const total = problem.testCases.length;

  // Secret token so user code can't print a fake result
  const token = crypto.randomBytes(16).toString('hex');
  const submission = JSON.stringify({
    code,
    functionName: problem.functionName,
    testCases: problem.testCases,
    token
  });

  const container = await docker.createContainer({
    Image: IMAGE,
    Cmd: ['node', '/runner/harness.mjs'],
    Env: [`SUBMISSION=${submission}`],
    Tty: true, // logs come back as plain text
    User: 'node',
    NetworkDisabled: true,
    HostConfig: {
      Binds: [`${HARNESS_PATH}:/runner/harness.mjs:ro`],
      Memory: 128 * 1024 * 1024,
      MemorySwap: 128 * 1024 * 1024, 
      NanoCpus: 500000000,
      PidsLimit: 64,
      ReadonlyRootfs: true,
      CapDrop: ['ALL'],
      SecurityOpt: ['no-new-privileges']
    }
  });

  try {
    await container.start();

    // Kill the container if it runs too long
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      container.kill().catch(() => {});
    }, TIME_LIMIT_MS);
    const {StatusCode} = await container.wait();
    clearTimeout(timer);

    if (timedOut) {
      return {passed: 0, total, runtimeMs: TIME_LIMIT_MS, error: 'Time limit exceeded'};
    }
    if (StatusCode === 137) {
      return {passed: 0, total, runtimeMs: 0, error: 'Memory limit exceeded'};
    }

    const logs = await container.logs({stdout: true, stderr: true, tail: 50});
    const marker = `__RESULT_${token}__`;
    const line = logs.toString().split(/\r?\n/).find((l) => l.startsWith(marker));
    if (!line) {
      return {passed: 0, total, runtimeMs: 0, error: 'Runner failed'};
    }
    return JSON.parse(line.slice(marker.length));
  } finally {
    await container.remove({force: true}).catch(() => {});
  }
};
