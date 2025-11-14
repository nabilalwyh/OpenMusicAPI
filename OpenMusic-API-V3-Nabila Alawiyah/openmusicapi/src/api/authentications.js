const AuthenticationsHandler = require("../handlers/authentications");
const routes = require("../routes/authentications");

module.exports = {
  name: "authentications",
  version: "1.0.0",
  register: async (server, { service }) => {
    const albumsHandler = new AuthenticationsHandler(service);
    server.route(routes(albumsHandler));
  },
};
