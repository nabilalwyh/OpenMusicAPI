const dotenv = require("dotenv");
const Hapi = require("@hapi/hapi");
const Inert = require("@hapi/inert");
const Jwt = require("@hapi/jwt");
const path = require("path");

const AlbumsService = require("./src/services/albums");
const SongsService = require("./src/services/songs");
const UsersService = require("./src/services/users");
const PlaylistsService = require("./src/services/playlists");
const AuthenticationsService = require("./src/services/authentications");
const CollaborationsService = require("./src/services/collaborations");
const ActivitiesService = require("./src/services/activities");
const CachesService = require("./src/services/cache/caches");

const albums = require("./src/api/albums");
const songs = require("./src/api/songs");
const users = require("./src/api/users");
const playlists = require("./src/api/playlists");
const authentications = require("./src/api/authentications");
const collaborations = require("./src/api/collaborations");
const activities = require("./src/api/activities");

const pool = require("./src/config/config");

const ClientError = require("./src/exceptions/ClientError");

dotenv.config();

const init = async () => {
  const cachesService = new CachesService();
  const albumsService = new AlbumsService(
    pool,
    cachesService,
    path.resolve(__dirname, "src", "images")
  );
  const songsService = new SongsService(pool);
  const usersService = new UsersService(pool);
  const playlistsService = new PlaylistsService(pool);
  const authenticationsService = new AuthenticationsService(pool);
  const collaborationsService = new CollaborationsService(pool);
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
      return "Server is ready...";
    },
  });

  await server.register([
    {
      plugin: Jwt,
    },
    {
      plugin: Inert,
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
      options: {
        service: albumsService,
      },
    },
    {
      plugin: songs,
      options: {
        service: songsService,
      },
    },
    {
      plugin: users,
      options: {
        service: usersService,
      },
    },
    {
      plugin: playlists,
      options: {
        service: playlistsService,
      },
    },
    {
      plugin: authentications,
      options: {
        service: authenticationsService,
      },
    },
    {
      plugin: collaborations,
      options: {
        service: collaborationsService,
      },
    },
    {
      plugin: activities,
      options: {
        service: activitiesService,
      },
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
