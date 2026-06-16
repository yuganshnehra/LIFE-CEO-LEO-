/**
 * Exec Tool — Run shell commands
 */
import { exec as execCb } from 'child_process';
import { promisify } from 'util';
import { registerTool } from './registry.js';

const execAsync = promisify(execCb);

export function registerExecTool() {
  registerTool('exec', {
    description: 'Execute a shell command on the host system. Use for file operations, package management, git, etc.',
    parameters: {
      type: 'object',
      properties: {
        command: { type: 'string', description: 'The shell command to execute' },
        cwd: { type: 'string', description: 'Working directory (optional)' },
        timeout: { type: 'number', description: 'Timeout in ms (default 30000)' },
      },
      required: ['command'],
    },
  }, async (args) => {
    const { command, cwd, timeout = 30000 } = args;

    // Safety check
    const denied = ['rm -rf /', 'format c:', 'del /f /s /q'];
    if (denied.some(d => command.toLowerCase().includes(d))) {
      return { error: 'Command blocked for safety' };
    }

    try {
      const { stdout, stderr } = await execAsync(command, { cwd, timeout, maxBuffer: 1024 * 1024 });
      return { stdout: stdout.slice(0, 5000), stderr: stderr.slice(0, 2000), exitCode: 0 };
    } catch (err) {
      return { stdout: err.stdout?.slice(0, 5000) || '', stderr: err.stderr?.slice(0, 2000) || err.message, exitCode: err.code || 1 };
    }
  });
}
