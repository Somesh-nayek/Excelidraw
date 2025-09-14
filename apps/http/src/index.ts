import express, { Router } from "express";
import {UserRouter} from "./routes/userRoutes";
import dotenv from "dotenv";
import cors from "cors"
dotenv.config();
const HTTP_PORT=process.env.HTTP_PORT;
const app= express();
app.use(express.json());
app.use(cors());
app.use(express.urlencoded({extended:true}));
app.use("/api/v1/user",UserRouter);
app.listen(parseInt(HTTP_PORT!),()=>{
    console.log(`HTTP Server is running on port ${HTTP_PORT}`);
});