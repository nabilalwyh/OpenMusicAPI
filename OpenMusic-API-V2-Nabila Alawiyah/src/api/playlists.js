const PlaylistsHandler = require("../handlers/playlistsHandler");
const routes = require("../routes/playlistsRoute");

module.exports = {
  name: "playlists",
  version: "1.0.0",
  register: async (server, { service }) => {
    const playlistsHandler = new PlaylistsHandler(service);
    server.route(routes(playlistsHandler));
  },
};
