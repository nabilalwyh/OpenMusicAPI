const CollaborationsHandler = require("../handlers/collaborations");
const routes = require("../routes/collaborations");

module.exports = {
  name: "collaborations",
  version: "1.0.0",
  register: async (server, { service }) => {
    const collaborationsHandler = new CollaborationsHandler(service);
    server.route(routes(collaborationsHandler));
  },
};
