const routes = (handler) => [
  {
    method: "POST",
    path: "/albums",
    handler: handler.addAlbumHandler,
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
];

module.exports = routes;
