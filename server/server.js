require('dotenv').config();
const app = require('./app');
const { connectDB } = require('./config/db');
const BusinessSettings = require('./models/BusinessSettings');
const { seedDatabase } = require('./utils/seed');

const PORT = process.env.PORT || 5000;

async function startServer() {
  try {
    await connectDB();
    await BusinessSettings.getOrCreate();

    if (process.env.USE_MEMORY_DB === 'true') {
      await seedDatabase();
    }

    app.listen(PORT, () => {
      console.log(`[Server] Running on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('[Server] Startup error:', err.message);
    process.exit(1);
  }
}

startServer();
