const Hapi = require("@hapi/hapi");
const dotenv = require("dotenv");
const pool = require("./src/config/config");

const AlbumsPlugin = require("./src/api/albums");
const SongsPlugin = require("./src/api/songs");

const AlbumsService = require("./src/services/albumsService");
const SongsService = require("./src/services/songsService");

const ClientError = require("./src/exceptions/ClientError");

dotenv.config();

const init = async () => {
  const albumService = new AlbumsService(pool);
  const songService = new SongsService(pool);

  const server = Hapi.server({
    port: process.env.PORT || 5000,
    host: process.env.HOST,
    routes: { cors: { origin: ["*"] } },
  });

  server.route({
    method: "GET",
    path: "/",
    handler: () => "Server aktif pada endpoint /albums dan /songs",
  });

  await server.register([
    { plugin: AlbumsPlugin, options: { service: albumService } },
    { plugin: SongsPlugin, options: { service: songService } },
  ]);

  server.ext("onPreResponse", (request, h) => {
    const res = request.response;
    if (res instanceof ClientError) {
      const formatted = h.response({
        status: "fail",
        message: res.message,
      });
      formatted.code(res.statusCode);
      return formatted;
    }
    return h.continue;
  });

  await server.start();
  console.log(`Server aktif di ${server.info.uri}`);
};

init();
