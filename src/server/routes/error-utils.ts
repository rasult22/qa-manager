import type { Response } from 'express';

export function classifyError(err: any, res: Response): void {
  const msg = err.message || String(err);

  // Not found errors
  if (
    msg.includes('ENOENT') ||
    msg.includes('not found') ||
    msg.includes('Not found') ||
    msg.includes('Target not found')
  ) {
    res.status(404).json({ error: msg });
    return;
  }

  // Validation errors
  if (
    msg.includes('Invalid') ||
    msg.includes('required') ||
    err.name === 'ValidationError'
  ) {
    res.status(400).json({ error: msg });
    return;
  }

  // Default: internal server error
  res.status(500).json({ error: msg });
}
