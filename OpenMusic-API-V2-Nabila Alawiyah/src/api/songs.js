const SongsHandler = require("../handlers/songsHandler");
const routes = require("../routes/songsRoute");

module.exports = {
  name: "songs",
  version: "1.0.0",
  register: async (server, { service }) => {
    const songsHandler = new SongsHandler(service);
    server.route(routes(songsHandler));
  },
};
