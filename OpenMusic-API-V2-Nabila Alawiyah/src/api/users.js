const UsersHandler = require("../handlers/usersHandler");
const routes = require("../routes/usersRoute");

module.exports = {
  name: "users",
  version: "1.0.0",
  register: async (server, { service }) => {
    const usersHandler = new UsersHandler(service);
    server.route(routes(usersHandler));
  },
};
