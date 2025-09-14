module.exports={
    userSocket:new Map<string,Set<WebSocket>>(),//userID:WS
    rooms: new Map<number,Set<WebSocket>>()//roomId:Set(WS)
};