import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;
const distPath = path.join(__dirname, 'dist');

// Serve static assets from dist folder with long cache
app.use(express.static(distPath, {
  maxAge: '1y',
  index: false
}));

// SPA Routing: Forward all direct route visits (/table/1, /admin, /chef, etc.) to index.html
app.get('*', (req, res) => {
  res.sendFile(path.join(distPath, 'index.html'));
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`CBLOCK Cafe OS Production Server listening on http://0.0.0.0:${PORT}`);
});
