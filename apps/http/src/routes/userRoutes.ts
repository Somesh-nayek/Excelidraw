import { Router } from "express";
import { prisma } from "@repo/db";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { authMiddleware } from "../middlewares/auth";
import {
  signUpSchema,
  signInSchema,
  createRoomSchema,
  getMessagesSchema,
  getRoomIdSchema,
} from "@repo/common/commom";
import dotenv from "dotenv";
dotenv.config();
const JWT_SECRET = process.env.JWT_SECRET;
export const UserRouter: Router = Router();
UserRouter.post("/signup", async (req, res) => {
  try {
    const { name, email, password } = req.body;
    const result = signUpSchema.safeParse(req.body);
    if (!result.success) {
      res.status(400).json({
        message: "Input Validation failed",
        error: result.error.format(),
      });
      return;
    }
    const existingUser = await prisma.user.findFirst({
      where: { email: email },
    });
    if (existingUser) {
      res.status(400).json({
        message: "User already exists",
      });
      return;
    }
    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({
      data: {
        username: name,
        email: email,
        password: hashedPassword,
      },
    });
    if (!user) {
      res.status(500).json({
        message: "User creation failed",
      });
      return;
    }
    const tokenData = {
      id: user.id,
    };
    const token = jwt.sign(tokenData, JWT_SECRET as string, {
      expiresIn: "1h",
    });
    res.status(200).json({
      message: "Signup Successfull!",
      token: token,
    });
    return;
  } catch (e) {
    console.log("error occured:", e);
    res.status(500).json({
      message: "Internal Server error",
    });
    return;
  }
});
UserRouter.post("/signin", async (req, res) => {
  try {
    const { email, password } = req.body;
    const result = signInSchema.safeParse(req.body);
    if (result.success == false) {
      res.status(400).json({
        message: "Input Validation failed",
        error: result.error.format(),
      });
      return;
    }
    const existingUser = await prisma.user.findFirst({
      where: { email: email },
    });
    if (!existingUser) {
      res.status(400).json({
        message: "User does not exists",
      });
      return;
    }
    const isPasswordValid = await bcrypt.compare(
      password,
      existingUser.password
    );
    if (!isPasswordValid) {
      res.status(400).json({
        message: "Invalid password",
      });
      return;
    }
    const token = jwt.sign({ id: existingUser.id }, JWT_SECRET as string, {
      expiresIn: "1h",
    });
    res.status(200).json({
      message: "Signin Successfull!",
      token: token,
    });
    return;
  } catch (e) {
    console.log("error occured:", e);
    res.status(500).json({
      message: "Internal Server error",
    });
    return;
  }
});
UserRouter.post("/createRoom", authMiddleware, async (req, res) => {
  try {
    const { RoomName, description } = req.body;
    const userId = req.userId;
    const result = createRoomSchema.safeParse({ RoomName, description });
    if (!result.success) {
      res.status(400).json({
        message: "Input Validation failed",
        error: result.error.format(),
      });
      return;
    }
    if (typeof RoomName !== "string") {
      res.status(400).json({
        message: "Room name must be string",
      });
      return;
    }
    const existingUser = await prisma.room.findFirst({
      where: { slug: RoomName },
    });
    if (existingUser) {
      res.status(400).json({
        message: "Room already exists with this name",
      });
      return;
    }
    const room = await prisma.room.create({
      data: {
        slug: RoomName,
        admin: { connect: { id: userId } },
        members: { connect: { id: userId } },
        description: description,
      },
      include: {
        admin: true,
        members: true,
      },
    });
    if (!room) {
      res.status(500).json({
        message: "Room creation failed",
      });
      return;
    }
    const token = jwt.sign({ id: room.id }, JWT_SECRET as string, {
      expiresIn: "1h",
    });
    res.status(200).json({
      message: "Room created successfully",
      roomToken: token,
    });
    return;
  } catch (e) {
    console.log("error occured:", e);
    res.status(500).json({
      message: "Internal Server error",
    });
    return;
  }
});
UserRouter.post("/getMessages", authMiddleware, async (req, res) => {
  try {
    const { roomId } = req.body;
    const result = getMessagesSchema.safeParse(req.body);
    if (!result.success) {
      res.status(400).json({
        message: "Input Validation failed",
        error: result.error.format(),
      });
    }
    const messages = await prisma.chat.findMany({
      where: { roomId: parseInt(roomId) },
      orderBy: { createdAt: "desc" },
      take: 50,
    });
    res.status(200).json({
      message: "Messages fetched successfully",
      messages: messages,
    });
    return;
  } catch (e) {
    console.log("error occured:", e);
    res.status(500).json({
      message: "Internal Server error",
    });
    return;
  }
});
UserRouter.post("/getRoomId", authMiddleware, async (req, res) => {
  try {
    const { RoomName } = req.body;
    const result = getRoomIdSchema.safeParse(req.body);
    if (!result.success) {
      res.status(400).json({
        message: "Input Validation failed",
        error: result.error.format(),
      });
    }
    const room = await prisma.room.findFirst({ where: { slug: RoomName } });
    if (!room) {
      res.status(400).json({
        message: "Room not found",
      });
      return;
    }
    res.status(200).json({
      message: "Room found",
      roomId: room.id,
    });
    return;
  } catch (e) {
    console.log("error occured:", e);
    res.status(500).json({
      message: "Internal Server error",
    });
    return;
  }
});
UserRouter.get("/getRooms", authMiddleware, async (req, res) => {
  try {
    const userId = req.userId;
    const rooms = await prisma.room.findMany({
      where: { members: { some: { id: userId } } },
    });
    res.status(200).json({
      Rooms: rooms,
    });
    return;
  } catch (e) {
    res.status(500).json({
      Error: e,
    });
    return;
  }
});
UserRouter.get("/getAdminRooms", authMiddleware, async (req, res) => {
  try {
    const userId = req.userId;
    const rooms = await prisma.room.findMany({ where: { adminId: userId } });
    res.status(200).json({
      Rooms: rooms,
    });
    return;
  } catch (e) {
    res.status(500).json({
      Error: e,
    });
    return;
  }
});
UserRouter.get("/getUser", authMiddleware, async (req, res) => {
  try {
    const userId = req.userId;
    const user = await prisma.user.findFirst({ where: { id: userId } });
    if (!user) {
      res.status(401).json({
        message: "User doesn't exists",
      });
      return;
    }
    res.status(200).json({
      user: user,
    });
    return;
  } catch (e) {
    res.status(500).json({
      error: e,
    });
    return;
  }
});
UserRouter.post("/joinRoom", authMiddleware, async (req, res) => {
  try {
    const userId = req.userId;
    const roomName = req.body.RoomName;
    const response = await prisma.user.update({
      where: { id: userId },
      data: { rooms: { connect: { slug: roomName } } },
    });
    if (response) {
      res.status(200).json({
        message: "Room Joined",
      });
      return;
    } else {
      res.status(500).json({
        message: "Pata nhi kya hua",
      });
      return;
    }
  } catch (e) {
    res.status(200).json({
      error: e,
    });
    return;
  }
});
