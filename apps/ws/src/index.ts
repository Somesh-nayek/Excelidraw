import WebSocket, { WebSocketServer } from "ws";
import jwt from "jsonwebtoken";
import dotenv from "dotenv";
import { prisma } from "@repo/db";

dotenv.config();

const JWT_SECRET = process.env.JWT_SECRET ?? "myJwtSecret";
const WS_PORT = parseInt(process.env.WS_PORT ?? "8081");
const {userSocket,rooms}=require("./connection");
const wss = new WebSocketServer({ port: WS_PORT });
console.log(`WebSocket server is running on port ${WS_PORT}`);

wss.on("connection", function connection(ws, request) {
  try {
    const url = request.url;
    if (!url) {
      console.log("Connection without URL");
      ws.close(4000, "Missing URL");
      return;
    }

    const queryParams = new URLSearchParams(url.split("?")[1]);
    const token = queryParams.get("token");
    if (!token) {
      console.log("Connection without token");
      ws.close(4000, "Missing token");
      return;
    }

    let decoded: any;
    try {
      decoded = jwt.verify(token, JWT_SECRET);
    } catch (err) {
      ws.send(JSON.stringify({ error: "Invalid token" }));
      ws.close(4000, "Invalid token");
      return;
    }

    const userId: string = decoded.id;
    (ws as any).userId = userId; // Store for disconnect logging

    if (!userSocket.has(userId)) {
      userSocket.set(userId, new Set());
    }
    userSocket.get(userId)?.add(ws);
    console.log(`User ${userId} connected`);

    // Heartbeat to prevent idle timeout
    const pingInterval = setInterval(() => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.ping();
      }
    }, 30000);

    ws.on("error", console.error);

    ws.on("message", async function message(msg) {
      let data: any;
      try {
        data = JSON.parse(msg.toString());
      } catch (err) {
        ws.send(JSON.stringify({ error: "Invalid JSON format" }));
        return;
      }

      const roomId = parseInt(data.roomId);
      const validTypes = ["joinRoom", "chat", "leaveRoom"];
      if (!validTypes.includes(data.type)) {
        ws.send(JSON.stringify({ error: "Invalid message type" }));
        return;
      }

      switch (data.type) {
        case "joinRoom": {
          const room = await prisma.room.findUnique({ where: { id: roomId } });
          if (!room) {
            ws.send(JSON.stringify({ message: "Room not found" }));
            return;
          }

          if (!rooms.has(roomId)) {
            rooms.set(roomId, new Set());
          }
          rooms.get(roomId)!.add(ws);
          console.log(`User ${userId} joined room ${roomId}`);

          await Promise.all([
            prisma.room.update({
              where: { id: roomId },
              data: { members: { connect: { id: userId } } },
            }),
            prisma.user.update({
              where: { id: userId },
              data: { rooms: { connect: { id: roomId } } },
            }),
          ]);

          ws.send(
            JSON.stringify({
              message: "Joined room successfully",
              roomId,
            })
          );
          break;
        }

        case "chat": {
          if (!rooms.has(roomId) || !rooms.get(roomId)!.has(ws)) {
            ws.send(JSON.stringify({ message: "You are not in this room" }));
            return;
          }
          const receipts = rooms.get(roomId)!;
          for (const client of receipts) {
            if (client.readyState === WebSocket.OPEN && client!==ws) {
              client.send(
                JSON.stringify({
                  type:"chat",
                  message: data.message,
                  sender: userId,
                  roomId,
                })
              );
            }
          }

          // const chat = await prisma.chat.create({
          //   data: { roomId, userId, message: data.message },
          // });

          // await prisma.room.update({
          //   where: { id: roomId },
          //   data: { chats: { connect: { id: chat.id } } },
          // });

          console.log(`User ${userId} sent message to room ${roomId}`);
          break;
        }
        case "leaveRoom": {
          if (!rooms.has(roomId)) {
            ws.send(JSON.stringify({ message: "You are not in this room" }));
            return;
          }

          rooms.get(roomId)!.delete(ws);
          if (rooms.get(roomId)!.size === 0) {
            rooms.delete(roomId);
          }

          await Promise.all([
            prisma.room.update({
              where: { id: roomId },
              data: { members: { disconnect: { id: userId } } },
            }),
            prisma.user.update({
              where: { id: userId },
              data: { rooms: { disconnect: { id: roomId } } },
            }),
            prisma.user.update({
              where: { id: userId },
              data: { adminRooms: { disconnect: { id: roomId } } },
            }),
          ]);

          ws.send(JSON.stringify({ message: "Left room successfully" }));
          break;
        }
      }
    });

    ws.on("close", () => {
      const userId = (ws as any).userId;

      // Remove ws from userSocket
      if (userSocket.has(userId)) {
        userSocket.get(userId)!.delete(ws);
        if (userSocket.get(userId)!.size === 0) {
          userSocket.delete(userId);
        }
      }

      // Remove ws from all rooms
      rooms.forEach((clients:Set<WebSocket>,roomId:number) => {
        clients.delete(ws);
        if (clients.size === 0) {
          rooms.delete(roomId);
        }
      });

      clearInterval(pingInterval);
      console.log(`User ${userId} disconnected`);
    });
  } catch (err) {
    console.error("WebSocket connection error:", err);
    ws.send(JSON.stringify({ error: "Internal server error or bad input" }));
    ws.close(4000, "Error during connection setup");
  }
});

export { userSocket, rooms };
