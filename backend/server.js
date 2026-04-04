import 'dotenv/config';
import express from 'express'
import authRoutes from './src/routes/authRoutes.js'
import sessionRoutes from './src/routes/sessionRoutes.js'
import cors from 'cors'
import jwtAuthFiler from './src/middleware/jwtAuthFilter.js';

const app = express();

app.use(express.json());
app.use(cors())
app.use("/api/auth", authRoutes);

app.use(jwtAuthFiler);
app.use("/api/sessions", sessionRoutes);


app.listen(5000, '0.0.0.0', () => {
    console.log("Listening on port 5000")
})