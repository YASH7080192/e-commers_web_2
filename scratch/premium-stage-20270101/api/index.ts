// Visual-only staging: never initialize the application API or database.
export default function handler(_req: unknown, res: any) {
  res.setHeader('Cache-Control', 'no-store');
  res.status(503).json({ error: 'Visual preview only: the store backend is disabled.' });
}
