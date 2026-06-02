export const handleSocketConnections = (io) => {
  io.on('connection', (socket) => {
    console.log(`Client connected: ${socket.id}`);

    // Welcome client and send status
    socket.emit('connectionStatus', { status: 'connected', time: new Date() });

    // Handle joining room for specific city or bus if needed (optional optimization)
    socket.on('joinBusTrack', (busId) => {
      socket.join(`bus:${busId}`);
      console.log(`Client ${socket.id} joined tracking for bus ${busId}`);
    });

    socket.on('leaveBusTrack', (busId) => {
      socket.leave(`bus:${busId}`);
      console.log(`Client ${socket.id} left tracking for bus ${busId}`);
    });

    socket.on('disconnect', () => {
      console.log(`Client disconnected: ${socket.id}`);
    });
  });
};
