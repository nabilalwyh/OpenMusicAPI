
const routes = (handler) => [
  {
    method: "POST",
    path: "/users",
    handler: handler.addUserHandler,
  },
  {
    method: "GET",
    path: "/users/{searchQuery}",
    handler: handler.getUserByNameHandler,
    options: {
      auth: "openmusic_jwt",
    },
  },
];

module.exports = routes;
