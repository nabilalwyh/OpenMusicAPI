const ActivitiesHandler = require("../handlers/activities");
const routes = require("../routes/activities");

module.exports = {
  name: "activities",
  version: "1.0.0",
  register: async (server, { service }) => {
    const activitiesHandler = new ActivitiesHandler(service);
    server.route(routes(activitiesHandler));
  },
};
