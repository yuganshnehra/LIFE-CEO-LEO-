/**
 * File System Tools — Read, write, edit, list files
 */
import fs from 'fs';
import path from 'path';
import { registerTool } from './registry.js';

export function registerFsTools() {
  registerTool('read_file', {
    description: 'Read the contents of a file',
    parameters: {
      type: 'object',
      properties: {
        path: { type: 'string', description: 'File path to read' },
      },
      required: ['path'],
    },
  }, async (args) => {
    try {
      const content = fs.readFileSync(path.resolve(args.path), 'utf-8');
      if (content.length > 20000) return content.slice(0, 20000) + '\n... [truncated]';
      return content;
    } catch (err) {
      return { error: err.message };
    }
  });

  registerTool('write_file', {
    description: 'Write content to a file (creates parent directories)',
    parameters: {
      type: 'object',
      properties: {
        path: { type: 'string', description: 'File path to write' },
        content: { type: 'string', description: 'Content to write' },
      },
      required: ['path', 'content'],
    },
  }, async (args) => {
    try {
      const filePath = path.resolve(args.path);
      fs.mkdirSync(path.dirname(filePath), { recursive: true });
      fs.writeFileSync(filePath, args.content, 'utf-8');
      return { success: true, path: filePath };
    } catch (err) {
      return { error: err.message };
    }
  });

  registerTool('list_directory', {
    description: 'List files and directories in a path',
    parameters: {
      type: 'object',
      properties: {
        path: { type: 'string', description: 'Directory path to list' },
      },
      required: ['path'],
    },
  }, async (args) => {
    try {
      const dirPath = path.resolve(args.path);
      const entries = fs.readdirSync(dirPath, { withFileTypes: true });
      return entries.map(e => ({
        name: e.name,
        type: e.isDirectory() ? 'directory' : 'file',
        size: e.isFile() ? fs.statSync(path.join(dirPath, e.name)).size : undefined,
      }));
    } catch (err) {
      return { error: err.message };
    }
  });
}
