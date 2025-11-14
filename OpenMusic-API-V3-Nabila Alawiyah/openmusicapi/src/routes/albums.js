const routes = (handler) => [
  {
    method: "POST",
    path: "/albums",
    handler: handler.createAlbumHandler,
  },
  {
    method: "GET",
    path: "/albums",
    handler: handler.getAllAlbumsHandler,
  },
  {
    method: "GET",
    path: "/albums/{album_id}",
    handler: handler.getAlbumByIdHandler,
  },
  {
    method: "PUT",
    path: "/albums/{album_id}",
    handler: handler.updateAlbumByIdHandler,
  },
  {
    method: "DELETE",
    path: "/albums/{album_id}",
    handler: handler.deleteAlbumByIdHandler,
  },
  {
    method: "POST",
    path: "/albums/{album_id}/likes",
    handler: handler.addAlbumLikesHandler,
    options: {
      auth: "openmusic_jwt",
    },
  },
  {
    method: "GET",
    path: "/albums/{album_id}/likes",
    handler: handler.getAlbumLikesHandler,
  },
  {
    method: "DELETE",
    path: "/albums/{album_id}/likes",
    handler: handler.deleteAlbumLikesHandler,
    options: {
      auth: "openmusic_jwt",
    },
  },
  {
    method: "POST",
    path: "/albums/{album_id}/covers",
    handler: handler.uploadAlbumCoverHandler,
    options: {
      payload: {
        allow: "multipart/form-data",
        multipart: true,
        output: "stream",
        maxBytes: 512000,
      },
    },
  },
  {
    method: "GET",
    path: "/albums/covers/{file}",
    handler: {
      directory: {
        path: require("path").resolve(
          __dirname,
          "..",
          "images"
        ),
        redirectToSlash: true,
      },
    },
  },
];

module.exports = routes;
