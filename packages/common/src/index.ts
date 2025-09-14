import z from  "zod";
export const signUpSchema=z.object({
    name:z.string().min(1).max(20),
    email:z.string().email(),
    password:z.string().min(8).max(20)
})
export const signInSchema=z.object({
    email:z.string().email(),
    password:z.string().min(8).max(20)
})
export const createRoomSchema=z.object({
    RoomName:z.string().min(1).max(20),
    description:z.string().min(0).max(50)
})
export const getMessagesSchema=z.object({
    roomId:z.string().min(1).max(20)
})
export const getRoomIdSchema=z.object({
    RoomName:z.string().min(1).max(20)
})
