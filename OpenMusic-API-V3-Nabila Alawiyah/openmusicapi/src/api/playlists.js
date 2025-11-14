const PlaylistsHandler = require("../handlers/playlists");
const routes = require("../routes/playlists");

module.exports = {
  name: "playlists",
  version: "1.0.0",
  register: async (server, { service }) => {
    const playlistsHandler = new PlaylistsHandler(service);
    server.route(routes(playlistsHandler));
  },
};
