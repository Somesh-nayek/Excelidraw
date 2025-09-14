import { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import dotenv from "dotenv";
dotenv.config();
const JWT_SECRET=process.env.JWT_SECRET;
declare global {
    namespace Express {
        interface Request {
            userId?: string;
        }
    }
}
export async function authMiddleware(req:Request, res:Response, next:NextFunction) {
    const token = req.headers["authorization"];
    if (!token) {
        res.status(401).json({ message: "Unauthorized" });
        return;
    }
    try {
        const decoded =jwt.verify(token, JWT_SECRET as string) as {id:string};
        if (decoded) {
            req.userId = decoded.id;
            next();
        }else{
            res.status(401).json({ message: "Unauthorized" });
            return;
        }
    } catch (error) {
        res.status(401).json({ message: "Invalid token" });
        return;
    }
}