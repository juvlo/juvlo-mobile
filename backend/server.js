import express from 'express'
import AuthRoutes from './src/routes/AuthRoutes.js'

const app = express()
app.use("/api/auth", AuthRoutes)

app.listen(5000, () => {
    console.log("Listening on port 5000")
})