const CollaborationsHandler = require("../handlers/collaborationsHandler");
const routes = require("../routes/collaborationsRoute");

module.exports = {
  name: "collaborations",
  version: "1.0.0",
  register: async (server, { service }) => {
    const collaborationsHandler = new CollaborationsHandler(service);
    server.route(routes(collaborationsHandler));
  },
};
