const AuthenticationsHandler = require("../handlers/authenticationsHandler");
const routes = require("../routes/authenticationsRoute");

module.exports = {
  name: "authentications",
  version: "1.0.0",
  register: async (server, { service }) => {
    const albumsHandler = new AuthenticationsHandler(service);
    server.route(routes(albumsHandler));
  },
};
