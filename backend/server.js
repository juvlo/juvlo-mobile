import 'dotenv/config';
import express from 'express'
import AuthRoutes from './src/routes/AuthRoutes.js'
import cors from 'cors'

const app = express();

app.use(express.json());
app.use(cors())
app.use("/api/auth", AuthRoutes);


app.listen(5000, '0.0.0.0', () => {
    console.log("Listening on port 5000")
})