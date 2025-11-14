const dotenv = require("dotenv");
dotenv.config();

const Hapi = require("@hapi/hapi");
const Jwt = require("@hapi/jwt");

const AlbumsService = require("./src/services/albumsService");
const SongsService = require("./src/services/songsService");
const UsersService = require("./src/services/usersService");
const PlaylistsService = require("./src/services/playlistsService");
const AuthenticationsService = require("./src/services/authenticationsService");
const CollaborationsService = require("./src/services/collaborationsService");
const ActivitiesService = require("./src/services/activitiesService");

const albums = require("./src/api/albums");
const songs = require("./src/api/songs");
const users = require("./src/api/users");
const playlists = require("./src/api/playlists");
const authentications = require("./src/api/authentications");
const collaborations = require("./src/api/collaborations");
const activities = require("./src/api/activities");

const pool = require("./src/config/config");
const ClientError = require("./src/exceptions/ClientError");


const init = async () => {
  const usersService = new UsersService(pool);
  const authenticationsService = new AuthenticationsService(pool);
  const collaborationsService = new CollaborationsService(pool);
  const playlistsService = new PlaylistsService(pool);
  const albumsService = new AlbumsService(pool);
  const songsService = new SongsService(pool);
  const activitiesService = new ActivitiesService(pool);

  const server = Hapi.server({
    port: process.env.PORT || 5000,
    host: process.env.HOST,
    routes: {
      cors: {
        origin: ["*"],
      },
    },
  });

  server.route({
    method: "GET",
    path: "/",
    handler: () => {
      return "Server is running successfully.";
    },
  });

  await server.register([
    {
      plugin: Jwt,
    },
  ]);

  server.auth.strategy("openmusic_jwt", "jwt", {
    keys: process.env.ACCESS_TOKEN_KEY,
    verify: {
      aud: false,
      iss: false,
      sub: false,
      maxAgeSec: process.env.ACCESS_TOKEN_AGE,
    },
    validate: (artifacts) => ({
      isValid: true,
      credentials: {
        userId: artifacts.decoded.payload.userId,
        username: artifacts.decoded.payload.username,
      },
    }),
  });

  await server.register([
    {
      plugin: albums,
      options: { service: albumsService },
    },
    {
      plugin: songs,
      options: { service: songsService },
    },
    {
      plugin: users,
      options: { service: usersService },
    },
    {
      plugin: authentications,
      options: { service: authenticationsService },
    },
    {
      plugin: playlists,
      options: { service: playlistsService },
    },
    {
      plugin: collaborations,
      options: { service: collaborationsService },
    },
    {
      plugin: activities,
      options: { service: activitiesService },
    },
  ]);

  server.ext("onPreResponse", (request, h) => {
    const { response } = request;

    if (response instanceof ClientError) {
      const newResponse = h.response({
        status: "fail",
        message: response.message,
      });
      newResponse.code(response.statusCode);
      return newResponse;
    }

    return h.continue;
  });

  await server.start();
  console.log(`Server berjalan pada ${server.info.uri}`);
};

init();
