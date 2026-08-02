import "dotenv/config";

import app from "./app.js";
import { connectDB } from "./config/db.config.js";

const PORT = process.env.PORT || 8080;

connectDB();

app.listen(PORT, () => {
  console.log(`Servidor corriendo en el puerto ${PORT}`);
});